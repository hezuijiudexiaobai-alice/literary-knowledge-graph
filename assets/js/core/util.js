/* 文学知识图谱 · 通用工具（无依赖，浏览器直接加载） */
(function (L) {
  'use strict';

  var U = L.util = {};

  /* ---------- 字符串与安全 ---------- */

  // 所有写入 innerHTML 的文本都必须经过这里
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.attr = U.esc;

  // 把类名拼起来，跳过空值
  U.cls = function () {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (!v) continue;
      if (Array.isArray(v)) v = v.filter(Boolean).join(' ');
      if (typeof v === 'object') {
        Object.keys(v).forEach(function (k) { if (v[k]) out.push(k); });
        continue;
      }
      out.push(v);
    }
    return out.join(' ');
  };

  U.lc = function (s) { return String(s == null ? '' : s).toLowerCase(); };

  /* ---------- DOM 构造 ---------- */

  // 轻量 hyperscript：el('div.card.wide', {onclick}, child, [more children])
  // 第一个是标签名，后面用点分隔的都是 class
  U.el = function (spec, props) {
    var parts = String(spec).split('.');
    var node = document.createElement(parts[0] || 'div');
    if (parts.length > 1) node.className = parts.slice(1).filter(Boolean).join(' ');
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class' || k === 'className') node.className = U.cls(node.className, v);
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k === 'dataset') Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
      else if (k === 'html') node.innerHTML = v;
      else if (k === 'text') node.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'for') node.htmlFor = v;
      else if (k in node && typeof v !== 'string' && k !== 'list' && k !== 'form') node[k] = v;
      else node.setAttribute(k, v === true ? '' : v);
    });
    U.append(node, Array.prototype.slice.call(arguments, 2));
    return node;
  };

  U.append = function (node, children) {
    children.forEach(function (c) { U.appendOne(node, c); });
    return node;
  };

  U.appendOne = function (node, c) {
    if (c == null || c === false || c === true) return;
    if (Array.isArray(c)) { c.forEach(function (x) { U.appendOne(node, x); }); return; }
    if (c instanceof Node) { node.appendChild(c); return; }
    node.appendChild(document.createTextNode(String(c)));
  };

  U.frag = function (children) {
    var f = document.createDocumentFragment();
    U.append(f, children || []);
    return f;
  };

  U.svg = function (tag, attrs, text) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    if (text != null) node.textContent = text;
    return node;
  };

  U.$ = function (sel, root) { return (root || document).querySelector(sel); };
  U.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- 数值与集合 ---------- */

  U.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  U.debounce = function (fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  };

  U.uniq = function (arr) { return Array.from(new Set(arr)); };

  U.sortBy = function (arr, fn) {
    return arr.slice().sort(function (a, b) {
      var x = fn(a), y = fn(b);
      return x < y ? -1 : x > y ? 1 : 0;
    });
  };

  U.range = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };

  // 稳定的字符串哈希，用来给布局生成可复现的随机序列
  U.hash32 = function (str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  };

  // mulberry32：可复现的伪随机数
  U.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  var counter = 0;
  U.uid = function (prefix) {
    counter = (counter + 1) % 1000;
    return (prefix || 'n') + '-' + Date.now().toString(36) + '-' + counter.toString(36) + '-' + Math.floor(Math.random() * 1296).toString(36);
  };

  /* ---------- 日期 ---------- */

  // '1815' / '1815-02' / '1815-02-28' → 可比较的定长键
  U.dateKey = function (s) {
    if (!s) return '';
    var m = /^(\d{1,4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/.exec(String(s).trim());
    if (!m) return '';
    return ('0000' + m[1]).slice(-4) + ('00' + (m[2] || 0)).slice(-2) + ('00' + (m[3] || 0)).slice(-2);
  };

  U.fmtDate = function (s) {
    if (!s) return '';
    var m = /^(\d{1,4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/.exec(String(s).trim());
    if (!m) return String(s);
    var out = parseInt(m[1], 10) + '年';
    if (m[2]) out += parseInt(m[2], 10) + '月';
    if (m[3]) out += parseInt(m[3], 10) + '日';
    return out;
  };

  U.fmtWhen = function (ts) {
    var d = new Date(ts);
    var p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };

  /* ---------- 下载与剪贴板 ---------- */

  U.download = function (filename, content, mime) {
    var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  U.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (e) { reject(e); }
      ta.remove();
    });
  };

  U.isNarrow = function () { return window.matchMedia('(max-width: 900px)').matches; };
})(window.LKG = window.LKG || {});

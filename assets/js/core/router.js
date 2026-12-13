/* 文学知识图谱 · 路由
 *
 * 用 URL 的 hash 做路由，双击打开本地文件也能用，每个页面都能收藏和分享。
 *   #/                          首页
 *   #/characters                人物图谱（事件：events；家族：families；信息流：info……）
 *   #/character/dantes          人物传记
 *   #/event/<id> #/theme/<id> #/secret/<id> #/family/<id> #/decision/<id> #/chapter/12
 *   #/characters?t=p5&sel=dantes  问号后面是视图状态（时刻、选中项）
 * 收录多本书时，路径前会多一段 #/book/<书id>/…
 */
(function (L) {
  'use strict';

  var R = L.router = { _subs: [], current: null };

  R.VIEWS = {
    overview: { title: '总览', nav: true },
    characters: { title: '人物图谱', nav: true },
    events: { title: '事件图谱', nav: true },
    families: { title: '家族图谱', nav: true },
    info: { title: '信息流', nav: true },
    mind: { title: '人性与心理', nav: true },
    themes: { title: '主题', nav: true },
    chapters: { title: '章节索引', nav: true },
    reader: { title: '阅读研究', nav: true },
    search: { title: '搜索', nav: false },
    diagnose: { title: '数据校验', nav: false },
  };

  R.parse = function (hash) {
    // 只有以 #/ 开头的才是路由；页内锚点（例如「跳到正文」的 #main）不参与
    if (!/^#\//.test(String(hash || ''))) return null;
    var h = String(hash).replace(/^#/, '');
    var qi = h.indexOf('?');
    var path = (qi >= 0 ? h.slice(0, qi) : h).replace(/^\/+|\/+$/g, '');
    var query = (qi >= 0 ? h.slice(qi + 1) : '');
    var segs = path ? path.split('/').map(function (s) {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    }) : [];
    var out = { book: null, view: 'overview', type: null, id: null, q: {} };
    if (segs[0] === 'book' && segs.length > 1) {
      out.book = segs[1];
      segs = segs.slice(2);
    }
    if (segs.length && R.VIEWS[segs[0]]) {
      out.view = segs[0];
      if (segs[1] != null) out.id = segs[1];
    } else if (segs.length && L.registry.TYPES[segs[0]]) {
      out.type = segs[0];
      out.id = segs[1] != null ? segs[1] : null;
    } else if (segs.length === 1 && segs[0] !== '') {
      // 省略类型的短链接：#/dantes 直接按 id 找实体
      out.type = '@';
      out.id = segs[0];
    }
    query.split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      var k = decodeURIComponent(p[0]);
      var v = p.slice(1).join('=');
      try { out.q[k] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { out.q[k] = v; }
    });
    return out;
  };

  R.queryString = function (q) {
    return Object.keys(q || {}).filter(function (k) {
      var v = q[k];
      return v != null && v !== '' && !(Array.isArray(v) && !v.length);
    }).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]);
    }).join('&');
  };

  // 当前是否需要在链接里带书 id（只有一本时省略，链接更短）
  R.needBook = function () { return L.registry.catalogList.length > 1; };

  R.href = function (path, q) {
    var qs = R.queryString(q);
    return '#/' + path + (qs ? '?' + qs : '');
  };

  R.viewHref = function (bookId, view, q) {
    return R.href((R.needBook() && bookId ? 'book/' + encodeURIComponent(bookId) + '/' : '') + view, q);
  };

  R.entityHref = function (bookId, type, id, q) {
    var key = type === 'chapter' ? id : encodeURIComponent(id);
    return R.viewHref(bookId, type + '/' + key, q);
  };

  R.go = function (href) {
    if (location.hash === href) R.emit();
    else location.hash = href;
  };

  R.onChange = function (fn) {
    R._subs.push(fn);
    return function () { R._subs = R._subs.filter(function (x) { return x !== fn; }); };
  };

  // 把地址栏里的 hash 变成要渲染的路由。刚打开页面时地址里还没有 #，
  // 这时按首页处理；页内锚点（#main）仍然不触发渲染。
  R.resolve = function (hash) {
    var route = R.parse(hash);
    if (route) return route;
    return hash == null || hash === '' || hash === '#' ? R.parse('#/') : null;
  };

  R.emit = function () {
    var route = R.resolve(location.hash);
    if (!route) return;
    R.current = route;
    R._subs.forEach(function (fn) { fn(R.current); });
  };

  R.start = function () {
    window.addEventListener('hashchange', R.emit);
    R.emit();
  };
})(window.LKG = window.LKG || {});

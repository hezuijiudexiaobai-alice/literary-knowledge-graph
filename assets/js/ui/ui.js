/* 文学知识图谱 · 界面基础组件
 *
 * 文本块类型（kind）：数据里的每一段文字都可以标明自己的性质，
 * 让「原著事实」「情节推断」「解读」「待核实」「延伸思考」在页面上分得清清楚楚。
 */
(function (L) {
  'use strict';

  var U = L.util;

  L.KINDS = {
    fact: { label: '原著事实', hint: '原著明确写到的内容', cls: 'k-fact' },
    inference: { label: '情节推断', hint: '由原著情节可以确定，但原著没有直接写明', cls: 'k-inference' },
    reading: { label: '解读', hint: '图谱编制者对人物与主题的理解，不是作者原话', cls: 'k-reading' },
    verify: { label: '待核实', hint: '尚未对照原著核实，或不同版本之间存在差异', cls: 'k-verify' },
    thought: { label: '延伸思考', hint: '假设与推演，已经超出原著范围', cls: 'k-thought' },
  };

  // 读者笔记的四种类型
  L.NOTE_KINDS = {
    fact: { label: '原著事实', hint: '原著白纸黑字写到的内容，最好记下章节', cls: 'k-fact' },
    judgment: { label: '我的判断', hint: '我自己的理解和评价，不代表作者', cls: 'k-reading' },
    verify: { label: '待核实信息', hint: '记不清或存疑，回头要查原著', cls: 'k-verify' },
    thought: { label: '延伸思考', hint: '由书中内容引出的联想、问题与假设', cls: 'k-thought' },
  };

  var UI = (L.ui = {});

  /* ---------- 文本块 ---------- */

  UI.text = function (v, defaultKind) {
    if (v == null || v === '') return { text: '', kind: defaultKind || 'fact', chapters: null };
    if (typeof v === 'string') return { text: v, kind: defaultKind || 'fact', chapters: null };
    if (typeof v === 'object') return { text: v.text || '', kind: v.kind || defaultKind || 'fact', chapters: v.chapters || null };
    return { text: String(v), kind: defaultKind || 'fact', chapters: null };
  };

  U.unesc = function (s) {
    return String(s).replace(/&(amp|lt|gt|quot|#39);/g, function (m, k) {
      return { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[k];
    });
  };

  UI.kindTag = function (kind) {
    var k = L.KINDS[kind] || L.KINDS.fact;
    return '<span class="kind ' + k.cls + '" title="' + U.attr(k.hint) + '">' + k.label + '</span>';
  };

  UI.link = function (book, type, id, opts) {
    opts = opts || {};
    var e = type === 'chapter' ? book.maps.chapter.get(id) : book.byId.get(id);
    if (!e) return '<span class="wl-missing">' + U.esc(opts.label || id) + '</span>';
    var label = opts.label || (type === 'chapter' ? '第' + id + '章' : L.registry.label(type, e));
    return '<a class="wl wl-' + type + (opts.cls ? ' ' + opts.cls : '') + '" href="' + U.attr(L.router.entityHref(book.id, type, id, opts.q)) + '">' + U.esc(label) + '</a>';
  };

  UI.entityLink = function (book, id, opts) {
    var e = book.byId.get(id);
    if (!e) return '<span class="wl-missing">' + U.esc((opts && opts.label) || id) + '</span>';
    return UI.link(book, e._type, e._type === 'chapter' ? e.n : e.id, opts);
  };

  // 富文本：[[实体id]] 或 [[实体id|显示文字]] 生成跳转链接，**粗体**，空行分段
  UI.rich = function (book, text) {
    var s = U.esc(String(text == null ? '' : text));
    s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function (m, id, label) {
      var key = U.unesc(id.trim());
      var e = book.byId.get(key);
      if (!e) return '<span class="wl-missing" title="数据中找不到这个 id">[[' + U.esc(label || id) + ']]</span>';
      return UI.link(book, e._type, e._type === 'chapter' ? e.n : e.id, { label: label ? U.unesc(label) : undefined });
    });
    s = s.replace(/§\s*(\d{1,3})(?:\s*[-–~到]\s*(\d{1,3}))?/g, function (m, a, b) {
      a = parseInt(a, 10);
      b = b ? parseInt(b, 10) : a;
      if (b < a) { var t = a; a = b; b = t; }
      if (b - a > 6) return UI.link(book, 'chapter', a, { label: '第' + a + '–' + b + '章' });
      var out = [];
      for (var n = a; n <= b; n++) out.push(UI.link(book, 'chapter', n));
      return out.join('–');
    });
    s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>');
    return s.split(/\n{2,}/).map(function (p) {
      return '<p>' + p.replace(/\n/g, '<br>') + '</p>';
    }).join('');
  };

  // 渲染一段「可能带类型标记」的文字；非原著事实的内容会在开头显示类型标签
  UI.block = function (book, v, defaultKind, opts) {
    opts = opts || {};
    var t = UI.text(v, defaultKind);
    if (!t.text) return '';
    var tag = t.kind !== 'fact' || opts.alwaysTag ? '<div class="kindline">' + UI.kindTag(t.kind) + '</div>' : '';
    var ch = t.chapters && t.chapters.length ? '<div class="evline">原著依据：' + t.chapters.map(function (n) { return UI.link(book, 'chapter', n); }).join(' ') + '</div>' : '';
    return '<div class="txtblock ' + (t.kind !== 'fact' ? 'is-' + t.kind : '') + '">' + tag + '<div class="txt">' + UI.rich(book, t.text) + '</div>' + ch + '</div>';
  };

  // 章节依据行
  UI.chaptersLine = function (book, list, label) {
    if (!list || !list.length) return '';
    return '<div class="evline"><span class="evlabel">' + U.esc(label || '原著依据') + '</span>' + list.map(function (n) { return UI.link(book, 'chapter', n); }).join('') + '</div>';
  };

  /* ---------- 小部件 ---------- */

  UI.pill = function (text, cls, title) {
    return '<span class="pill' + (cls ? ' ' + cls : '') + '"' + (title ? ' title="' + U.attr(title) + '"' : '') + '>' + U.esc(text) + '</span>';
  };

  UI.personChips = function (book, ids, opts) {
    opts = opts || {};
    return '<span class="chips">' + (ids || []).map(function (id) {
      var c = book.maps.character.get(id);
      if (!c) return '';
      return '<a class="chip person" href="' + U.attr(L.router.entityHref(book.id, 'character', id)) + '"' + (opts.title ? ' title="' + U.attr(opts.title) + '"' : '') + '>' + '<i class="dot" style="background:' + U.attr(L.ui.groupColor(book, c.group)) + '"></i>' + U.esc(c.short || c.name) + '</a>';
    }).join('') + '</span>';
  };

  UI.groupColor = function (book, groupId) {
    var groups = (book.meta.groups || []).filter(function (g) { return g.id === groupId; });
    return groups.length ? groups[0].color : '#8a9aaf';
  };

  UI.groupMeta = function (book, groupId) {
    return (book.meta.groups || []).filter(function (g) { return g.id === groupId; })[0] || { id: groupId, label: groupId || '未分组', color: '#8a9aaf' };
  };

  UI.relTypeMeta = function (book, typeId) {
    return (book.meta.relationTypes || []).filter(function (t) { return t.id === typeId; })[0] || { id: typeId, label: typeId || '关系', color: '#9db1cc' };
  };

  UI.toneMeta = function (book, tone) {
    var tones = book.meta.tones || [];
    for (var i = 0; i < tones.length; i++) if (tones[i].v === tone) return tones[i];
    return { v: tone, label: tone > 0 ? '亲近' : tone < 0 ? '疏远' : '中立' };
  };

  UI.icon = function (name) {
    var paths = {
      prev: '<path d="M15 18l-6-6 6-6"/>',
      next: '<path d="M9 18l6-6-6-6"/>',
      zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
      zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
      fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
      close: '<path d="M18 6L6 18M6 6l12 12"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      check: '<path d="M20 6L9 17l-5-5"/>',
      edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
      download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z"/><path d="M20 17v4H6.5"/>',
      note: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      star: '<path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.8l-5.8 3 1.1-6.4L2.6 9.8l6.5-.9Z"/>',
      question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.7.3-.9.8-.9 1.7M12 17h.01"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
      warn: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
      up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
      down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
      both: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
    };
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  };

  /* ---------- 悬浮提示 ---------- */

  var tipEl = null;
  function placeTip(x, y) {
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    var left = Math.min(Math.max(8, x + 16), window.innerWidth - w - 8);
    var top = y + 20;
    if (top + h > window.innerHeight - 8) top = Math.max(8, y - h - 16);
    tipEl.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  }
  UI.tip = function (html, x, y) {
    if (!tipEl) tipEl = U.$('#tooltip');
    if (!tipEl) return;
    tipEl.innerHTML = html;
    tipEl.classList.add('show');
    placeTip(x, y);
  };
  UI.moveTip = function (x, y) {
    if (tipEl && tipEl.classList.contains('show')) placeTip(x, y);
  };
  UI.hideTip = function () {
    if (tipEl) tipEl.classList.remove('show');
  };

  /* ---------- 轻提示 ---------- */

  UI.toast = function (msg, type, ms) {
    var root = U.$('#toast');
    if (!root) return;
    var el = U.el('div.toast.' + (type || 'info'), { role: 'status', text: msg });
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () {
      el.classList.remove('in');
      setTimeout(function () { el.remove(); }, 300);
    }, ms || 2600);
  };

  /* ---------- 对话框 ---------- */

  var modalState = null;
  UI.modal = function (opts) {
    var root = U.$('#modal-root');
    if (modalState) modalState.close();
    var body = U.el('div.modal-body');
    if (typeof opts.content === 'string') body.innerHTML = opts.content;
    else U.append(body, [opts.content]);
    var title = U.el('div.modal-title', { id: 'modal-title', text: opts.title || '' });
    var closeBtn = U.el('button.modal-close.btn-icon', { type: 'button', 'aria-label': '关闭', html: UI.icon('close') });
    var actions = U.el('div.modal-actions');
    (opts.actions || []).forEach(function (a) {
      actions.appendChild(U.el('button.btn.' + (a.cls || ''), { type: 'button', text: a.label, onclick: function () { if (a.onClick && a.onClick() === false) return; api.close(); } }));
    });
    var panel = U.el('div.modal-panel.' + (opts.cls || ''), { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' }, [
      U.el('div.modal-head', null, title, closeBtn), body, actions.childNodes.length ? actions : null,
    ]);
    var backdrop = U.el('div.modal-backdrop', null, panel);
    root.appendChild(backdrop);
    requestAnimationFrame(function () { backdrop.classList.add('in'); });
    var lastFocus = document.activeElement;
    var api = {
      panel: panel,
      body: body,
      close: function () {
        if (modalState !== api) return;
        modalState = null;
        backdrop.classList.remove('in');
        setTimeout(function () { backdrop.remove(); }, 180);
        document.removeEventListener('keydown', onKey);
        document.body.classList.remove('modal-open');
        if (opts.onClose) opts.onClose();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      },
    };
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); api.close(); } }
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop && opts.dismissable !== false) api.close(); });
    closeBtn.addEventListener('click', api.close);
    modalState = api;
    var focusable = panel.querySelector('textarea, input, select, button:not(.modal-close)');
    if (focusable) setTimeout(function () { focusable.focus(); }, 60);
    return api;
  };

  /* ---------- 打印 / 另存为 PDF ---------- */

  // 把一段内容放进打印区并调出浏览器的打印窗口（在打印窗口里可以选「另存为 PDF」）
  UI.print = function (html) {
    var root = U.$('#print-root');
    if (!root) {
      root = U.el('div#print-root');
      document.body.appendChild(root);
    }
    root.innerHTML = html;
    document.body.classList.add('printing');
    var done = function () {
      document.body.classList.remove('printing');
      root.innerHTML = '';
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 60);
  };

  // 直接打印当前页面（打印样式表会把导航、画布、按钮收起来，只留下正文）
  UI.printPage = function () {
    setTimeout(function () { window.print(); }, 30);
  };

  UI.confirm = function (message, yesLabel) {
    return new Promise(function (resolve) {
      UI.modal({
        title: '请确认',
        content: U.el('p', { text: message }),
        actions: [
          { label: '取消', cls: 'btn-ghost', onClick: function () { resolve(false); } },
          { label: yesLabel || '确定', cls: 'btn-danger', onClick: function () { resolve(true); } },
        ],
        onClose: function () { resolve(false); },
      });
    });
  };

  /* ---------- 页面骨架 ---------- */

  UI.viewHead = function (o) {
    return '<header class="view-head"><div>' +
      (o.kicker ? '<div class="kicker">' + U.esc(o.kicker) + '</div>' : '') +
      '<h1>' + U.esc(o.title) + '</h1>' +
      (o.desc ? '<div class="lead">' + (o.rich ? UI.rich(o.book, o.desc) : U.esc(o.desc)) + '</div>' : '') +
      '</div>' + (o.aside || '') + '</header>';
  };

  UI.section = function (title, inner, cls) {
    return '<section class="card ' + (cls || '') + '">' + (title ? '<h3>' + U.esc(title) + '</h3>' : '') + inner + '</section>';
  };

  UI.empty = function (msg) { return '<div class="empty">' + U.esc(msg) + '</div>'; };

  UI.phaseName = function (book, id) {
    var p = L.time.phaseById(book, id);
    return p ? p.label : '';
  };

  UI.timeLabel = function (book, ev) {
    var p = L.time.phaseOf(book, ev);
    return (ev.dateLabel || U.fmtDate(ev.date) || '时间不详') + (p && p.short ? ' · ' + p.short : '');
  };
})(window.LKG = window.LKG || {});

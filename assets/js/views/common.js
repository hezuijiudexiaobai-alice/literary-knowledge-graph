/* 文学知识图谱 · 视图共用的小部件 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common = {};

  /* ---------- 缩放按钮 ---------- */

  // o.fit / o.fitLabel：换掉「适应画布」的行为（比如纵向很长的时间线图，适应高度会缩成一条线）
  C.zoomControls = function (graph, o) {
    o = o || {};
    var pct = U.el('span.zoom-pct', { 'aria-live': 'off' });
    var box = U.el('div.zoom-controls', { role: 'group', 'aria-label': '图谱缩放' });
    [
      { icon: 'zoomOut', label: '缩小', fn: function () { graph.zoomBy(0.8); } },
      { icon: 'zoomIn', label: '放大', fn: function () { graph.zoomBy(1.25); } },
      { icon: 'fit', label: o.fitLabel || '适应画布', fn: o.fit || function () { graph.fit(); } },
    ].forEach(function (b) {
      box.appendChild(U.el('button.btn-icon', { type: 'button', title: b.label, 'aria-label': b.label, html: UI.icon(b.icon), onclick: b.fn }));
    });
    box.appendChild(pct);
    return {
      el: box,
      update: function (s) { pct.textContent = Math.round(s * 100) + '%'; },
    };
  };

  /* ---------- 图例 ---------- */

  C.dot = function (color, extra) { return '<i class="dot' + (extra ? ' ' + extra : '') + '" style="background:' + U.attr(color) + '"></i>'; };

  // i.html 是可信的 HTML（调用方自己负责转义其中的文字）；没有它时把 label 当纯文字
  C.legend = function (items) {
    return '<div class="legend">' + items.map(function (i) {
      return '<span class="legend-item">' + (i.line ? '<i class="line ' + U.attr(i.line) + '"></i>' : C.dot(i.color)) + (i.html || U.esc(i.label)) + '</span>';
    }).join('') + '</div>';
  };

  C.groupLegend = function (book) {
    return C.legend((book.meta.groups || []).map(function (g) { return { label: g.label, color: g.color }; }));
  };

  C.relTypeLegend = function (book, extra) {
    return C.legend((book.meta.relationTypes || []).map(function (t) { return { label: t.label, color: t.color }; }).concat(extra || []));
  };

  /* ---------- 右侧档案面板 ---------- */

  C.sidePanel = function () {
    var inner = U.el('div.side-inner');
    var el = U.el('aside.side', { 'aria-label': '详情面板' }, inner);
    return { el: el, inner: inner };
  };

  // sections[].title 按纯文字显示；需要带 <span class="muted"> 这类小标注时用 titleHtml（里面的文字由调用方转义）
  C.dossier = function (o) {
    return '<div class="card dossier">' +
      (o.kicker ? '<div class="kicker">' + U.esc(o.kicker) + '</div>' : '') +
      '<h2 class="dossier-title">' + (o.titleHtml || U.esc(o.title || '')) + '</h2>' +
      (o.meta ? '<div class="dossier-meta">' + o.meta + '</div>' : '') +
      (o.actions ? '<div class="dossier-actions">' + o.actions + '</div>' : '') +
      (o.sections || []).map(function (s) {
        return '<div class="dsec' + (s.cls ? ' ' + s.cls : '') + '"><b>' + (s.titleHtml || U.esc(s.title)) + '</b>' + s.html + '</div>';
      }).join('') +
      '</div>';
  };

  /* ---------- 小标签 ---------- */

  C.tone = function (book, tone) {
    var t = UI.toneMeta(book, tone);
    return '<span class="tone tone-' + (tone > 0 ? 'p' : tone < 0 ? 'n' : '0') + (Math.abs(tone) >= 2 ? ' strong' : '') + '">' + U.esc(t.label) + '</span>';
  };

  C.relType = function (book, type) {
    var t = UI.relTypeMeta(book, type);
    return '<span class="reltype"' + (t.color ? ' style="--c:' + U.attr(t.color) + '"' : '') + '>' + C.dot(t.color || '#9db1cc') + U.esc(t.label) + '</span>';
  };

  C.KN = {
    unaware: { label: '不知情', cls: 'kn-unaware', hint: '此刻还不知道这件事' },
    knows: { label: '知情', cls: 'kn-knows', hint: '知道这件事' },
    hides: { label: '知情且隐瞒', cls: 'kn-hides', hint: '知道，并且在主动隐瞒或否认' },
    mistaken: { label: '误解', cls: 'kn-mistaken', hint: '相信了一个错误版本' },
    public: { label: '已公开', cls: 'kn-public', hint: '这件事已经公开' },
  };
  C.knBadge = function (state) {
    var k = C.KN[state] || C.KN.unaware;
    return '<span class="kn ' + k.cls + '" title="' + U.attr(k.hint) + '">' + k.label + '</span>';
  };

  /* ---------- 事件链接 ---------- */

  C.eventChip = function (book, ev, o) {
    if (!ev) return '';
    o = o || {};
    var p = L.time.phaseOf(book, ev);
    return '<a class="evchip' + (o.cls ? ' ' + o.cls : '') + '" href="' + U.attr(L.router.entityHref(book.id, 'event', ev.id)) + '">' +
      '<span class="ev-when">' + U.esc(o.when || ev.dateLabel || U.fmtDate(ev.date) || '时间不详') + '</span>' +
      '<span class="ev-name">' + U.esc(ev.name) + '</span>' +
      (ev.chapters && ev.chapters.length && !o.noChapter ? '<span class="ev-ch">第' + ev.chapters[0] + '章</span>' : '') + '</a>';
  };

  /* 整块可点击、里面又可以放链接的卡片。
     <a> 里不能再嵌 <a>（浏览器会把它强行拆开），所以用一层铺满卡片的透明链接。 */
  C.linkBox = function (href, cls, inner, label, attrs) {
    return '<div class="linkbox ' + (cls || '') + '"><a class="stretch" href="' + U.attr(href) + '"' +
      (label ? ' aria-label="' + U.attr(label) + '"' : '') + (attrs ? ' ' + attrs : '') + '></a>' + inner + '</div>';
  };

  // 一条时间轴（用于关系历史、信息传播、人物经历）
  C.timeline = function (book, items, tPos, o) {
    o = o || {};
    return '<ol class="tline' + (o.cls ? ' ' + o.cls : '') + '">' + items.map(function (it) {
      var rel = it.pos == null ? null : it.pos < tPos ? 'past' : it.pos === tPos ? 'now' : 'future';
      return '<li class="titem ' + (rel || '') + (it.cls ? ' ' + it.cls : '') + '">' +
        '<div class="t-dot">' + (it.marker || '') + '</div>' +
        '<div class="t-body">' + (it.when ? '<div class="t-when">' + it.when + '</div>' : '') +
        (it.head ? '<div class="t-head">' + it.head + '</div>' : '') +
        (it.body ? '<div class="t-text">' + it.body + '</div>' : '') + '</div></li>';
    }).join('') + '</ol>';
  };

  C.kv = function (pairs) {
    return '<dl class="kv">' + pairs.filter(function (p) { return p && p.v; }).map(function (p) {
      return '<div class="kv-row"><dt>' + U.esc(p.k) + '</dt><dd>' + (p.raw ? p.v : U.esc(p.v)) + '</dd></div>';
    }).join('') + '</dl>';
  };

  C.chaptersOf = function (book, ev) {
    return (ev.chapters || []).map(function (n) { return UI.link(book, 'chapter', n); }).join(' ');
  };

  C.personName = function (book, id) {
    var c = book.maps.character.get(id);
    return c ? (c.short || c.name) : id;
  };

  C.breadcrumb = function (items) {
    return '<nav class="crumbs" aria-label="位置">' + items.map(function (it, i) {
      return i === items.length - 1 ? '<span class="cur">' + U.esc(it.label) + '</span>' : '<a href="' + U.attr(it.href) + '">' + U.esc(it.label) + '</a>' + UI.icon('next');
    }).join('') + '</nav>';
  };
})(window.LKG = window.LKG || {});

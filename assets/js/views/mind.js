/* 视图 · 人性与心理
 *
 * 欲望、恐惧、弱点、代价；人物弧光；以及「假如当时做了另一个选择」。
 * 这一页的内容全部是解读性质的，每一行都尽量给出判断所依据的章节。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  function esc(s) { return U.esc(s); }
  function txt(v) { return UI.text(v).text; }

  L.views.mind = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var who = book.maps.character.has(q.who) ? q.who : null;

    /* ---------- 心理对照表 ---------- */
    var rows = book.characters.filter(function (c) {
      var p = c.personality || {};
      return p.desire || p.fear || p.weakness || p.cost || p.fate;
    });
    var table = '<section class="card"><div class="card-head"><div><h3>人物心理对照表</h3><p class="muted">每个欲望和弱点都是从人物在原著中的言行里归纳出来的</p></div>' + UI.kindTag('reading') + '</div>' +
      '<div class="table-wrap"><table class="data-table mind-table"><thead><tr><th>人物</th><th>核心欲望</th><th>最大恐惧</th><th>性格弱点</th><th>最终代价</th></tr></thead><tbody>' +
      rows.map(function (c) {
        var p = c.personality;
        var basis = arr(p.basis).map(function (n) { return UI.link(book, 'chapter', n); }).join(' ');
        function cell(v) { return v ? '<div class="mind-cell">' + UI.rich(book, txt(v)) + '</div>' : '<span class="muted">—</span>'; }
        return '<tr' + (who === c.id ? ' class="sel"' : '') + '><td>' + C.dot(UI.groupColor(book, c.group)) + ' ' + UI.link(book, 'character', c.id, { label: c.name }) +
          (basis ? '<div class="evline"><span class="evlabel">依据</span>' + basis + '</div>' : '') + '</td>' +
          '<td>' + cell(p.desire) + '</td><td>' + cell(p.fear) + '</td><td>' + cell(p.weakness) + '</td><td>' + cell(p.cost) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';

    /* ---------- 人物弧光 ---------- */
    function arcH(book, arc) {
      return '<ol class="arc-h">' + arc.map(function (s, i) {
        return (i ? '<li class="arrow" aria-hidden="true">→</li>' : '') + '<li class="step">' + (s.at ? UI.link(book, 'event', s.at, { label: s.stage }) : esc(s.stage)) + '</li>';
      }).join('') + '</ol>';
    }
    var arcs = book.characters.filter(function (c) { return arr(c.arc).length >= 2; });
    var arcCard = '<section class="card"><h3>人物弧光 <span class="muted" style="font-weight:400;font-size:13px">从故事开始到结束，一个人怎样变了</span></h3><div class="arc-grid">' +
      arcs.map(function (c) {
        return '<div class="arc-row' + (who === c.id ? ' sel' : '') + '"><a class="arc-name" href="' + U.attr(L.router.entityHref(book.id, 'character', c.id)) + '">' + esc(c.name) + '</a>' + arcH(book, c.arc) + '</div>';
      }).join('') + '</div></section>';

    /* ---------- 决策 ---------- */
    var decs = book.decisions.filter(function (d) { return !who || arr(d.who).indexOf(who) >= 0; });
    var people = {};
    book.decisions.forEach(function (d) { arr(d.who).forEach(function (id) { people[id] = (people[id] || 0) + 1; }); });
    var whoChips = '<button type="button" class="fchip' + (!who ? ' on' : '') + '" data-who="">全部人物</button>' + Object.keys(people).filter(function (id) { return book.maps.character.has(id); }).map(function (id) {
      var c = book.maps.character.get(id);
      return '<button type="button" class="fchip' + (who === id ? ' on' : '') + '" data-who="' + U.attr(id) + '">' + esc(c.short || c.name) + ' <span class="n">' + people[id] + '</span></button>';
    }).join('');
    var decCard = '<section class="card"><div class="card-head"><div><h3>关键决策与「假如」</h3><p class="muted">先看人物实际为什么这样选，再推演另一种可能。「假如」是延伸思考，不是原著内容。</p></div><div class="chips" id="dec-who">' + whoChips + '</div></div>' +
      (decs.length ? '<div class="card-grid">' + decs.map(function (dc) {
        var actual = arr(dc.options).filter(function (o) { return o.actual; })[0];
        var ev = dc.at ? book.maps.event.get(dc.at) : null;
        var alt = arr(dc.options).filter(function (o) { return !o.actual; });
        return C.linkBox(L.router.entityHref(book.id, 'decision', dc.id), 'card entity-card dec-card',
          '<div class="kicker">' + arr(dc.who).map(function (id) { var c = book.maps.character.get(id); return c ? esc(c.short || c.name) : ''; }).join('、') + (ev ? ' · ' + esc(UI.timeLabel(book, ev)) : '') + '</div>' +
          '<h3>' + esc(dc.title) + '</h3>' +
          '<p>实际选择：<b>' + esc(actual ? actual.label : '') + '</b></p>' +
          (dc.whatIf ? '<p class="whatif-q">假如：' + esc(dc.whatIf.question || '') + '</p>' : '') +
          '<div class="foot"><span class="kind k-thought">延伸思考</span>' + C.chaptersOf(book, dc) + '</div>', '打开决策：' + dc.title);
      }).join('') + '</div>' : UI.empty('这部分人物还没有整理决策')) + '</section>';

    /* ---------- 人性观察 ---------- */
    var notes = arr(book.meta.mind).map(function (m) {
      return '<div class="dsec"><b>' + esc(m.title) + '</b>' + UI.block(book, m.text, m.kind || 'reading') + '</div>';
    }).join('');

    host.innerHTML = UI.viewHead({
      kicker: '人性与心理 · 人物为什么这样选',
      title: '欲望、恐惧、弱点与代价',
      desc: '这一页研究的是「人」：每个人真正想要什么、最怕失去什么、性格里的哪一点把他推向了结局。从这里可以进入每个人的关键决策，也可以做一点「假如」的推演。',
      book: book,
    }) + table + arcCard + decCard + (notes ? '<section class="card"><h3>人性观察</h3>' + notes + '</section>' : '');

    U.$$('#dec-who', host).forEach(function (box) {
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-who]');
        if (!b) return;
        L.router.go(L.router.viewHref(book.id, 'mind', b.dataset.who ? { who: b.dataset.who } : {}));
      });
    });
  };
})(window.LKG = window.LKG || {});

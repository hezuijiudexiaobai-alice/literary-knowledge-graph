/* 列表与总览页面：总览、主题库、章节索引、搜索结果、数据校验 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  function esc(s) { return U.esc(s); }
  function timeParam(book, t) { return t >= L.time.end(book) ? '' : book.timeline[t].id; }

  /* ====================================================================
     总览
     ==================================================================== */

  L.views.overview = function (host, ctx) {
    var book = ctx.book, meta = book.meta;
    var s = Q.stats(book);
    var st = L.store.book(book.id);
    var phases = book.phases;
    var kinds = Object.keys(L.KINDS).map(function (k) { return '<span class="legend-item">' + UI.kindTag(k) + '<span>' + esc(L.KINDS[k].hint) + '</span></span>'; }).join('');

    var stat = function (n, label, href) {
      var inner = '<strong>' + n + '</strong><span>' + esc(label) + '</span>';
      return '<div class="stat">' + (href ? '<a href="' + U.attr(href) + '">' + inner + '</a>' : inner) + '</div>';
    };

    var modules = [
      { view: 'characters', kicker: '01 · 关系网络', title: '人物图谱', text: '在故事的每一刻，谁和谁是什么关系；点击连线看完整的关系历史' },
      { view: 'events', kicker: '02 · 因果链', title: '事件图谱', text: '事件按时间铺开，一根根箭头是「它导致了什么」' },
      { view: 'families', kicker: '03 · 谱系', title: '家族图谱', text: '血缘、婚姻与藏在体面之下的秘密联系' },
      { view: 'info', kicker: '04 · 信息流', title: '谁知道什么', text: '谁知情、谁隐瞒、谁误解，以及消息是怎样传开的' },
      { view: 'mind', kicker: '05 · 人性', title: '人性与心理', text: '欲望、恐惧、弱点、代价，以及「假如当时……」' },
      { view: 'themes', kicker: '06 · 思想', title: '主题库', text: '从复仇、正义、知识这些角度重新进入这本书' },
      { view: 'chapters', kicker: '07 · 原著', title: '章节索引', text: s.chapters + ' 章的情节梗概，每章关联人物与事件' },
      { view: 'reader', kicker: '08 · 研究', title: '阅读研究', text: '阅读进度、笔记、收藏、问题清单，区分事实与判断' },
    ].map(function (m) {
      return '<a class="module" href="' + U.attr(L.router.viewHref(book.id, m.view)) + '"><div class="kicker">' + esc(m.kicker) + '</div><b>' + esc(m.title) + '</b><span>' + esc(m.text) + '</span></a>';
    }).join('');

    host.innerHTML =
      '<header class="view-head book-hero"><div>' +
      '<div class="kicker">' + esc(meta.author || '') + (meta.origin ? ' · ' + esc(meta.origin) : '') + '</div>' +
      '<h1>' + esc(meta.title) + '</h1>' +
      (meta.blurb ? '<div class="lead">' + UI.rich(book, meta.blurb) + '</div>' : '') +
      '<div class="chips" style="margin-top:12px">' +
      (meta.spoiler !== false ? UI.pill('包含完整剧透', 'pill-warn') : '') +
      (st.progress.chapter ? UI.pill('我读到第 ' + st.progress.chapter + ' 章', 'pill-solid') : UI.pill('还没有记录阅读进度')) +
      (book.issues.length ? UI.pill(book.issues.filter(function (x) { return x.level === 'error'; }).length + ' 错误 / ' + book.issues.filter(function (x) { return x.level === 'warning'; }).length + ' 提醒', 'pill-dim') : '') +
      '</div></div></header>' +

      (meta.thesis ? '<div class="thesis">' + UI.block(book, meta.thesis, 'reading') + '</div>' : '') +

      '<div class="stats">' +
      stat(s.characters, '人物档案（全部在图谱上）', L.router.viewHref(book.id, 'characters')) +
      stat(s.relations, '人物关系', L.router.viewHref(book.id, 'characters')) +
      stat(s.events, '事件', L.router.viewHref(book.id, 'events')) +
      stat(s.secrets, '秘密与信息流', L.router.viewHref(book.id, 'info')) +
      stat(s.themes, '主题', L.router.viewHref(book.id, 'themes')) +
      stat(s.families, '家族', L.router.viewHref(book.id, 'families')) +
      stat(s.decisions, '关键决策', L.router.viewHref(book.id, 'mind')) +
      stat(s.chapters, '章节', L.router.viewHref(book.id, 'chapters')) +
      '</div>' +

      '<section class="card"><h3>这张知识库可以回答的问题</h3><div class="module-map">' + modules + '</div></section>' +

      '<section class="card" style="margin-top:16px"><div class="card-head"><div><h3>故事时间：' + phases.length + ' 个阶段</h3><p class="muted">点击任意阶段，回到人物图谱上看「那一刻」的关系</p></div></div>' +
      '<ol class="phase-list">' + phases.map(function (p) {
        var n = p._to - p._from + 1;
        return '<li><a class="phase-item" href="' + U.attr(L.router.viewHref(book.id, 'characters', { t: p.id })) + '">' +
          '<span class="phase-idx">' + (p.idx + 1) + '</span><span class="phase-main"><b>' + esc(p.label) + '</b>' +
          (p.when ? '<span class="phase-when">' + esc(p.when) + '</span>' : '') +
          (p.summary ? '<div class="phase-sum">' + UI.rich(book, p.summary) + '</div>' : '') + '</span>' +
          '<span class="phase-n">' + n + ' 个事件</span></a></li>';
      }).join('') + '</ol></section>' +

      (arr(meta.reading).length ? '<section class="card" style="margin-top:16px"><h3>阅读提示</h3>' + arr(meta.reading).map(function (r) {
        return '<div class="dsec"><b>' + esc(r.title) + '</b>' + UI.block(book, r.text, r.kind || 'reading') + '</div>';
      }).join('') + '</section>' : '') +

      '<div class="grid2" style="margin-top:16px">' +
      '<section class="card"><h3>页面上的标记是什么意思</h3><p class="muted">为了不把自己的解读当成作者写明的东西，每一段文字都标明了性质：</p><div class="legend legend-kinds">' + kinds + '</div>' +
      (meta.namesNote ? '<div class="dsec"><b>译名说明</b>' + UI.block(book, meta.namesNote) + '</div>' : '') + '</section>' +
      '<section class="card"><h3>数据从哪里来</h3>' + (meta.sources ? UI.block(book, meta.sources) : '') +
      '<div class="evline"><a class="linkbtn" href="' + U.attr(L.router.viewHref(book.id, 'diagnose')) + '">查看数据校验结果</a></div>' +
      '<p class="muted small">页面上的所有数字都由数据实时计算，档案与图谱永远使用同一份人物名单。</p></section>' +
      '</div>';
  };

  /* ====================================================================
     主题库
     ==================================================================== */

  L.views.themes = function (host, ctx) {
    var book = ctx.book;
    var groups = {};
    book.themes.forEach(function (t) { var k = t.group || '全书主题'; (groups[k] = groups[k] || []).push(t); });
    host.innerHTML = UI.viewHead({
      kicker: '主题库 · 思想结构', title: '从不同的角度重新进入这本书',
      desc: '每个主题提出一个核心问题，并把它落到具体的人物、事件和章节上。点击主题可以反向找到所有相关内容。',
      book: book,
    }) + Object.keys(groups).map(function (k) {
      return '<h2 class="group-title">' + esc(k) + '</h2><div class="theme-grid">' + groups[k].map(function (t) {
        return '<a class="card theme-card" href="' + U.attr(L.router.entityHref(book.id, 'theme', t.id)) + '">' +
          '<div class="kicker">核心问题</div><h3>' + esc(t.name) + '</h3><p class="question">' + esc(t.question || '') + '</p>' +
          '<div class="chips">' + t._chars.slice(0, 6).map(function (x) { var c = book.maps.character.get(x.id); return c ? '<span class="chip person">' + C.dot(UI.groupColor(book, c.group)) + esc(c.short || c.name) + '</span>' : ''; }).join('') + '</div>' +
          '<div class="foot"><span>' + t._chars.length + ' 个人物</span><span>' + t._events.length + ' 个事件</span>' + (t.chapters && t.chapters.length ? '<span>' + t.chapters.length + ' 章</span>' : '') + '</div></a>';
      }).join('') + '</div>';
    }).join('');
  };

  /* ====================================================================
     章节索引
     ==================================================================== */

  L.views.chapters = function (host, ctx) {
    var book = ctx.book;
    var st = L.store.book(book.id);
    var filter = ctx.q.phase || 'all';
    var cur = st.progress.chapter || 0;

    var sel = '<select class="field" id="phase-select" aria-label="按阶段筛选"><option value="all">全部阶段</option>' + book.phases.map(function (p) {
      return '<option value="' + U.attr(p.id) + '"' + (filter === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
    }).join('') + '</select>';

    function rows() {
      return book.chapters.filter(function (ch) { return filter === 'all' || ch.phase === filter; }).map(function (ch) {
        var evs = Q.eventsInChapter(book, ch.n);
        var who = Array.from(book.d.chapterChars.get(ch.n) || []).filter(function (id) { return book.maps.character.has(id); });
        var isCur = cur === ch.n;
        return '<a class="chapter-row' + (isCur ? ' current' : '') + (ch.n <= cur ? ' read' : '') + '" href="' + U.attr(L.router.entityHref(book.id, 'chapter', ch.n)) + '">' +
          '<span class="chapter-no">' + (isCur ? '<i class="you-are" title="你读到这里"></i>' : '') + '第' + ch.n + '章</span>' +
          '<span class="chapter-main"><b>' + esc(ch.zh || '') + '</b>' + (ch.fr ? '<span class="chapter-fr">' + esc(ch.fr) + '</span>' : '') +
          '<span class="chapter-sum">' + esc(ch.summary || '') + '</span>' +
          (evs.length ? '<span class="chips">' + evs.map(function (e) { return '<span class="chip">' + esc(e.name) + '</span>'; }).join('') + '</span>' : '') + '</span>' +
          '<span class="chapter-side">' + (ch.dateLabel || U.fmtDate(ch.date) ? '<span class="ev-when">' + esc(ch.dateLabel || U.fmtDate(ch.date)) + '</span>' : '') +
          (who.length ? '<span class="chips">' + who.slice(0, 7).map(function (id) { var c = book.maps.character.get(id); return '<span class="chip person">' + C.dot(UI.groupColor(book, c.group)) + esc(c.short || c.name) + '</span>'; }).join('') + (who.length > 7 ? '<span class="chip">+' + (who.length - 7) + '</span>' : '') + '</span>' : '') + '</span></a>';
      }).join('');
    }

    host.innerHTML = UI.viewHead({
      kicker: '章节索引 · 原著依据', title: '全书 ' + book.chapterCount + ' 章',
      desc: '章号沿用法文原著的分章；章名据法文原题译出，不同中译本的译法会有出入，可以凭章号和情节梗概对照。',
      book: book,
      aside: '<div class="toolbar" style="margin:0">' + sel + '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'reader')) + '">' + UI.icon('book') + '<span>' + (cur ? '我读到第 ' + cur + ' 章' : '记录阅读进度') + '</span></a></div>',
    }) + '<div class="chapter-list">' + rows() + '</div>';

    U.$('#phase-select', host).addEventListener('change', function () {
      L.router.go(L.router.viewHref(book.id, 'chapters', this.value === 'all' ? {} : { phase: this.value }));
    });
  };

  /* ====================================================================
     搜索结果
     ==================================================================== */

  L.views.search = function (host, ctx) {
    var book = ctx.book;
    var q = ctx.q.q || '';
    var types = ctx.q.type ? ctx.q.type.split(',') : null;
    host.innerHTML = UI.viewHead({ kicker: '联合搜索', title: q ? '「' + esc(q) + '」的搜索结果' : '搜索整本书', book: book }) +
      '<div class="toolbar"><input class="field search" id="big-search" type="search" value="' + U.attr(q) + '" placeholder="人物、事件、主题、秘密、章节、我的笔记……" aria-label="搜索"><span class="muted" id="search-count"></span></div>' +
      '<div id="search-out"></div>';

    var input = U.$('#big-search', host), out = U.$('#search-out', host), count = U.$('#search-count', host);

    function run() {
      var res = L.search.run(book, q, { withNotes: true, types: types });
      if (!q) { out.innerHTML = UI.empty('输入关键词开始搜索。可以搜人名、化名、事件内容、章节号，也可以搜自己写的笔记。'); count.textContent = ''; return; }
      count.textContent = res.length + ' 条结果';
      if (!res.length) { out.innerHTML = UI.empty('没有找到与「' + q + '」相关的内容'); return; }
      var groups = [];
      res.forEach(function (r) {
        var g = groups.filter(function (x) { return x.type === r.type; })[0];
        if (!g) { g = { type: r.type, items: [] }; groups.push(g); }
        g.items.push(r);
      });
      out.innerHTML = groups.map(function (g) {
        var label = g.type === 'note' ? '我的笔记' : L.registry.TYPE_LABEL[g.type];
        return '<section class="card"><h3>' + esc(label) + ' <span class="count">' + g.items.length + '</span></h3><div class="result-list">' + g.items.map(function (r) {
          var href, name, sub = '';
          if (r.type === 'note') {
            href = L.router.viewHref(book.id, 'reader', { note: r.entity.id });
            name = (L.NOTE_KINDS[r.entity.kind] || {}).label;
            sub = r.entity.text;
          } else {
            href = L.router.entityHref(book.id, r.type, r.type === 'chapter' ? r.entity.n : r.entity.id);
            name = L.registry.label(r.type, r.entity);
            sub = L.search.snippet(r.entity, r.type, q);
          }
          var target = r.type === 'note' ? (function () {
            var e = book.byId.get(r.entity.ref);
            return e ? '关于「' + L.registry.label(e._type, e) + '」' : '';
          })() : '';
          return '<a class="result" href="' + U.attr(href) + '"><span class="result-name">' + esc(name) + '</span>' + (target ? '<span class="muted">' + esc(target) + '</span>' : '') + '<span class="result-snippet">' + sub + '</span></a>';
        }).join('') + '</div></section>';
      }).join('');
    }
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { L.router.go(L.router.viewHref(book.id, 'search', { q: input.value.trim() })); }, 220);
    });
    run();
    if (!q) input.focus();
  };

  /* ====================================================================
     数据校验
     ==================================================================== */

  L.views.diagnose = function (host, ctx) {
    var book = ctx.book;
    var s = Q.stats(book);
    var errs = book.issues.filter(function (x) { return x.level === 'error'; });
    var warns = book.issues.filter(function (x) { return x.level === 'warning'; });
    var row = function (x) {
      return '<li class="issue ' + x.level + '"><span class="issue-path">' + esc(x.path) + '</span><span class="issue-msg">' + esc(x.message) + '</span></li>';
    };
    host.innerHTML = UI.viewHead({
      kicker: '数据校验', title: errs.length ? '数据有 ' + errs.length + ' 处错误' : '数据校验通过',
      desc: '每次加载都会自动检查：引用是否完整、章节号是否正确、人物是否都出现在图谱上、时间顺序是否自相矛盾。新增或修改数据后，先看这一页。',
      book: book,
    }) +
      '<div class="stats">' +
      '<div class="stat"><strong>' + errs.length + '</strong><span>错误（必须修）</span></div>' +
      '<div class="stat"><strong>' + warns.length + '</strong><span>提醒（建议看）</span></div>' +
      '<div class="stat"><strong>' + s.isolated.length + '</strong><span>没出现在图谱上的人物</span></div>' +
      '<div class="stat"><strong>' + s.characters + ' / ' + s.inGraph + '</strong><span>档案人数 / 图谱人数</span></div>' +
      '</div>' +
      (s.isolated.length ? '<section class="card"><h3>没有进入图谱的人物</h3><p class="muted">这些人物在档案里，但没有出现在任何关系、事件或信息流中。给 TA 补上至少一条关系或事件，图谱和档案的人数才会一致。</p><div class="chips">' + s.isolated.map(function (id) { return UI.link(book, 'character', id, { cls: 'chip' }); }).join('') + '</div></section>' : '') +
      '<section class="card"><h3>问题列表</h3>' + (book.issues.length ? '<ul class="issues">' + book.issues.map(row).join('') + '</ul>' : UI.empty('没有发现任何问题。')) + '</section>' +
      '<section class="card"><h3>各部件数量</h3>' + C.kv([
        { k: '人物 characters', v: book.characters.length }, { k: '关系 relations', v: book.relations.length }, { k: '事件 events', v: book.events.length },
        { k: '信息条目 knowledge.states', v: book.states.length }, { k: '主题 themes', v: book.themes.length }, { k: '家族 families', v: book.families.length },
        { k: '决策 decisions', v: book.decisions.length }, { k: '章节 chapters', v: book.chapters.length }, { k: '阶段 phases', v: book.phases.length },
      ]) + '</section>';
  };
})(window.LKG = window.LKG || {});

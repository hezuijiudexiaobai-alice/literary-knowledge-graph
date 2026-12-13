/* 视图 · 人物图谱
 *
 * 不只是「谁和谁有什么关系」，而是「在故事的这一刻，他们是什么关系」：
 *   - 拖动时间滑杆，连线会随关系的建立、变化、结束而改变
 *   - 点击人物 → 右侧人物档案卡；点击连线 → 两个人的完整关系历史
 *   - 悬停显示人物摘要，滚轮缩放，拖动平移或挪动节点
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  var W = 1400, H = 950;

  function degree(book, id) { return (book.d.charRels.get(id) || []).length; }

  function sizeOf(book, c) {
    var label = c.short || c.name || c.id;
    var deg = degree(book, c.id);
    var tier = c.hero || deg >= (book.meta.hubDegree || 8) ? 1 : deg >= 3 ? 2 : 3;
    var fs = tier === 1 ? 20 : tier === 2 ? 16.5 : 14.5;
    return {
      w: L.layout.measure(label, fs, tier === 1 ? 42 : 30, tier === 1 ? 150 : 92, 270),
      h: c.role ? (tier === 1 ? 80 : 60) : 48,
      tier: tier,
      fs: fs,
    };
  }

  // 整本书的「基准布局」：用全部关系算一次，之后不管调到哪个时刻，节点都尽量留在原位
  function homeLayout(book) {
    if (book._home) return book._home;
    var nodes = book.characters.map(function (c) {
      var s = sizeOf(book, c), hint = c.layout || {};
      return { id: c.id, w: s.w, h: s.h, x0: hint.x != null ? hint.x * W : null, y0: hint.y != null ? hint.y * H : null };
    });
    var links = book.relations.map(function (r) {
      return { a: r.a, b: r.b, strength: 1, len: (r.weight || 1) >= 3 ? 0.86 : 1 };
    });
    var tier = {};
    nodes.forEach(function (n) { tier[n.id] = sizeOf(book, book.maps.character.get(n.id)).tier; });
    L.layout.force(nodes, links, {
      width: W, height: H, iterations: 1100, charge: 330000, spring: 0.035, gravity: 0.03,
      linkDistance: function (lk) { return 235 * lk.len * (tier[lk.a] === 1 || tier[lk.b] === 1 ? 1.18 : 1); },
    });
    var map = {};
    nodes.forEach(function (n) { map[n.id] = { x: n.x, y: n.y }; });
    book._home = map;
    return map;
  }

  L.views.characters = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var chars = book.maps.character;
    var home = homeLayout(book);
    var endPos = L.time.end(book);

    var state = {
      t: L.time.posOf(book, q.t),
      sel: chars.has(q.sel) ? q.sel : null,
      rel: null,
      group: q.group || 'all',
      type: q.type || 'all',
      query: q.q || '',
      latent: q.latent === '1',
      ended: q.ended !== '0',
    };
    if (q.rel) {
      var all = book.d.relMap.get(String(q.rel).split('|').sort().join('|')) || book.relations.filter(function (r) { return r.id === q.rel; })[0];
      if (all) state.rel = all;
    }

    var stats = Q.stats(book);
    var phaseNow = L.ui.phaseAt(book, state.t);

    /* ---------- 页面骨架 ---------- */

    host.innerHTML = UI.viewHead({
      kicker: '人物图谱 · 动态关系网络',
      title: '在故事的每一刻，他们是什么关系',
      desc: '点击人物查看档案卡，点击连线查看两个人的完整关系历史。拖动下方的时间滑杆，关系会随剧情推进而建立、变化或结束。',
      book: book,
    });

    var slider = UI.timeslider(book, { value: state.t, onChange: onTime });
    host.appendChild(slider.el);

    var toolbar = U.el('div.toolbar');
    var search = U.el('input.field.search', { type: 'search', placeholder: '在图里找人：维尔福、海黛……', value: state.query, 'aria-label': '在图中查找人物' });
    toolbar.appendChild(search);
    var groupChips = U.el('div.chips.filters', { role: 'group', 'aria-label': '按阵营筛选' });
    toolbar.appendChild(groupChips);
    var typeChips = U.el('div.chips.filters', { role: 'group', 'aria-label': '按关系类型筛选' });
    toolbar.appendChild(typeChips);
    var toggles = U.el('div.chips.filters.toggles');
    toolbar.appendChild(toggles);
    var jump = U.el('a.btn', { href: L.router.viewHref(book.id, 'events', jumpQuery('events')), title: '带着当前时刻和选中的人物切换到事件图谱' });
    jump.innerHTML = '切换到事件图谱 ' + UI.icon('next');
    toolbar.appendChild(jump);
    host.appendChild(toolbar);

    var split = U.el('div.split.graph-split');
    var left = U.el('div.split-main');
    var canvasWrap = U.el('div.canvas-wrap');
    var canvas = U.el('div.canvas', { tabindex: '-1' });
    canvasWrap.appendChild(canvas);
    var zoom = null;
    left.appendChild(canvasWrap);
    var legend = U.el('div.legend-row');
    left.appendChild(legend);
    var panel = C.sidePanel();
    split.appendChild(left);
    split.appendChild(panel.el);
    host.appendChild(split);

    var tableWrap = U.el('section.card.rel-table-card');
    host.appendChild(tableWrap);

    /* ---------- 画布 ---------- */

    var graph = L.graph.create(canvas, {
      width: W, height: H,
      ariaLabel: '人物关系图谱，可以使用键盘 Tab 在人物之间移动',
      nodeSize: function (n) { return n.size; },
      onView: function (s) { if (zoom) zoom.update(s); },
      renderNode: function (g, n) {
        g.classList.add('tier-' + n.tier);
        g.appendChild(U.svg('rect', { class: 'box', x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx: '16', ry: '16', style: '--c:' + n.color }));
        g.appendChild(U.svg('text', { class: 'label', y: n.sub ? -2 : 6, 'text-anchor': 'middle' }, n.label));
        if (n.sub) g.appendChild(U.svg('text', { class: 'sub', y: 18, 'text-anchor': 'middle' }, n.sub));
      },
      tipNode: function (n) {
        var c = n.char;
        var g = UI.groupMeta(book, c.group);
        return '<div class="tip-title">' + C.dot(g.color) + U.esc(c.name) + '</div>' +
          (c.role ? '<div class="tip-sub">' + U.esc(c.role) + ' · ' + U.esc(g.label) + '</div>' : '') +
          (c.summary ? '<div class="tip-text">' + U.esc(c.summary) + '</div>' : '') +
          '<div class="tip-hint">' + (n._nb.size ? '此刻有 ' + n._nb.size + ' 条连线 · ' : '') + '点击查看档案卡</div>';
      },
      tipEdge: function (e) {
        var a = chars.get(e.a), b = chars.get(e.b);
        return '<div class="tip-title">' + U.esc(a.short || a.name) + ' ↔ ' + U.esc(b.short || b.name) + '</div>' +
          '<div class="tip-text"><b>' + U.esc(e.st.started ? e.st.state : '尚未开始') + '</b>' +
          (e.st.started ? ' · ' + U.esc(UI.relTypeMeta(book, e.st.type).label) + ' · ' + U.esc(UI.toneMeta(book, e.st.tone).label) : '') + '</div>' +
          (e.st.started && e.st.ended ? '<div class="tip-sub">这段关系到此时已经结束</div>' : '') +
          '<div class="tip-hint">点击查看完整关系历史</div>';
      },
      onNodeClick: function (n) { select(n.id); },
      onEdgeClick: function (e) { selectRel(e.rel); },
      onBackgroundClick: function () { if (state.sel || state.rel) { state.sel = null; state.rel = null; syncUrl(); paintSelection(); renderPanel(); } },
    });
    zoom = C.zoomControls(graph);
    zoom.el.classList.add('on-canvas');
    canvasWrap.appendChild(zoom.el);

    var nodes = book.characters.map(function (c) {
      var s = sizeOf(book, c);
      var sub = c.role ? String(c.role).split('｜')[0] : '';
      var maxChars = Math.floor((s.w - 22) / 11);
      if (sub.length > maxChars) sub = sub.slice(0, Math.max(1, maxChars - 1)) + '…';
      return { id: c.id, char: c, label: c.short || c.name, sub: sub, color: UI.groupColor(book, c.group), size: s, tier: s.tier,
        aria: (c.name) + '，' + (c.role || UI.groupMeta(book, c.group).label) + '。按回车查看' };
    });
    var edges = book.relations.map(function (r) {
      return { id: r.id, rel: r, a: r.a, b: r.b, strength: 1, len: (r.weight || 1) >= 3 ? 0.86 : 1 };
    });
    graph.setData({ nodes: nodes, edges: edges });

    /* ---------- 筛选控件 ---------- */

    function chip(label, on, attrs) {
      return '<button type="button" class="fchip' + (on ? ' on' : '') + '" ' + attrs + ' aria-pressed="' + on + '">' + label + '</button>';
    }

    function paintChips() {
      groupChips.innerHTML = chip('全部人物', state.group === 'all', 'data-group="all"') +
        (book.meta.groups || []).map(function (g) {
          return chip(C.dot(g.color) + U.esc(g.label) + ' <span class="n">' + (stats.groups[g.id] || 0) + '</span>', state.group === g.id, 'data-group="' + U.attr(g.id) + '"');
        }).join('');
      typeChips.innerHTML = '<span class="filters-label">关系类型</span>' + chip('全部', state.type === 'all', 'data-type="all"') +
        (book.meta.relationTypes || []).map(function (t) {
          return chip(C.dot(t.color) + U.esc(t.label), state.type === t.id, 'data-type="' + U.attr(t.id) + '"');
        }).join('');
      toggles.innerHTML = chip('显示尚未开始的关系', state.latent, 'data-toggle="latent"') + chip('显示已结束的关系', state.ended, 'data-toggle="ended"');
    }

    groupChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]');
      if (!b) return;
      state.group = b.dataset.group;
      paintChips(); syncUrl(); applyVisibility();
    });
    typeChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]');
      if (!b) return;
      state.type = b.dataset.type;
      paintChips(); syncUrl(); rebuild();
    });
    toggles.addEventListener('click', function (e) {
      var b = e.target.closest('[data-toggle]');
      if (!b) return;
      state[b.dataset.toggle] = !state[b.dataset.toggle];
      paintChips(); syncUrl(); rebuild();
    });
    search.addEventListener('input', U.debounce(function () {
      state.query = search.value.trim();
      syncUrl(); applyVisibility();
    }, 120));

    function matchChar(c) {
      if (!state.query) return true;
      var hay = U.lc([c.name, c.short, c.role, c.summary, (c.aliases || []).join(' ')].join(' '));
      return U.lc(state.query).split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
    }
    function nodeShown(id) {
      var c = chars.get(id);
      return state.group === 'all' || (c && c.group === state.group);
    }
    function edgeVisible(e) {
      if (!nodeShown(e.a) || !nodeShown(e.b)) return false;
      if (state.type !== 'all' && e.st.type !== state.type) return false;
      if (!e.st.started) return state.latent;
      if (e.st.ended && !state.ended) return false;
      return true;
    }

    /* ---------- 数据 → 画布 ---------- */

    function rebuild() {
      edges.forEach(function (e) {
        e.st = Q.relState(book, e.rel, state.t);
        var live = e.st.started && !e.st.ended;
        e.color = UI.relTypeMeta(book, e.st.type).color;
        e.label = e.st.started ? e.st.state : '';
        e.dir = live ? (e.st.dir || 'both') : 'none';
        e.dashed = e.st.started && e.st.ended;
        e.latent = !e.st.started;
        e.cls = (e.st.started ? (e.st.ended ? 'ended' : 'live') : 'latent') + ' tone-' + e.st.tone;
        e.width = 1.4 + (e.rel.weight || 1) * 0.7;
        e.ghost = !edgeVisible(e);
      });
      graph.nodes.forEach(function (n) { n.x0 = home[n.id].x; n.y0 = home[n.id].y; });
      graph.layout({ anchor: 0.55, iterations: 240, gravity: 0.03 });
      graph.render();
      applyVisibility();
      slider.set(state.t, 'silent');
    }

    function applyVisibility() {
      edges.forEach(function (e) {
        graph.hideEdge(e.id, e.ghost);
        var g = graph.edgeEl(e.id);
        if (g) g.classList.toggle('faded', !!state.query && !(matchChar(chars.get(e.a)) || matchChar(chars.get(e.b))));
      });
      graph.nodes.forEach(function (n) {
        graph.hide(n.id, !nodeShown(n.id));
        if (n.g) n.g.classList.toggle('faded', !!state.query && !matchChar(n.char));
      });
      paintLegend();
      paintTable();
      paintSelection();
      renderPanel();
    }

    function paintSelection() {
      graph.select(state.rel ? [state.rel.a, state.rel.b] : state.sel ? [state.sel] : []);
    }

    function paintLegend() {
      var shown = edges.filter(function (e) { return !e.ghost; });
      var types = {};
      shown.forEach(function (e) { types[e.st.type] = (types[e.st.type] || 0) + 1; });
      legend.innerHTML = '<div class="legend-block"><b>阵营</b>' + C.groupLegend(book) + '</div>' +
        '<div class="legend-block"><b>此刻的关系类型</b>' + C.legend((book.meta.relationTypes || []).filter(function (t) { return types[t.id]; }).map(function (t) {
          return { label: t.label, html: U.esc(t.label) + ' <span class="n">' + types[t.id] + '</span>', color: t.color };
        }).concat([{ label: '已结束', line: 'dashed' }, { label: '尚未开始', line: 'dotted' }])) + '</div>' +
        '<div class="legend-block"><b>怎样看</b>' + C.legend([{ label: '箭头：指向被帮助、被背叛、被疏远的一方', line: 'arrow' }, { label: '双箭头：相互', line: 'both' }, { label: '悬停高亮，点击查看', line: 'plain' }]) + '</div>';
    }

    /* ---------- 选择与面板 ---------- */

    function select(id) {
      state.sel = id;
      state.rel = null;
      syncUrl(); paintSelection(); renderPanel();
    }

    function selectRel(rel) {
      state.rel = rel;
      state.sel = null;
      syncUrl(); paintSelection(); renderPanel();
    }

    function onTime(v) {
      state.t = v;
      syncUrl();
      rebuild();
    }

    function renderPanel() {
      var narrow = U.isNarrow();
      var had = !!panel.inner.firstChild;
      panel.inner.innerHTML = state.rel ? relPanel(state.rel) : state.sel ? charPanel(chars.get(state.sel)) : introPanel();
      if (narrow && (state.rel || state.sel)) panel.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      else if (!narrow && !had) panel.el.scrollTop = 0;
    }

    panel.inner.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('[data-sel]'))) { select(el.dataset.sel); if (!U.isNarrow()) graph.centerOn(el.dataset.sel, Math.max(graph.scale(), 0.9)); return; }
      if ((el = e.target.closest('[data-rel]'))) { selectRel(book.relations.filter(function (r) { return r.id === el.dataset.rel; })[0]); return; }
      if ((el = e.target.closest('[data-jump]'))) { state.t = parseInt(el.dataset.jump, 10); syncUrl(); rebuild(); return; }
      if ((el = e.target.closest('[data-focus]'))) { graph.centerOn(el.dataset.focus, Math.max(graph.scale(), 1)); return; }
    });

    function charPanel(c) {
      var g = UI.groupMeta(book, c.group);
      var rels = Q.relationsOf(book, c.id).map(function (r) { return { rel: r, st: Q.relState(book, r, state.t) }; }).filter(function (x) { return x.st.started; });
      rels.sort(function (a, b) { return (a.st.ended - b.st.ended) || (b.st.tone - a.st.tone); });
      var relHtml = rels.length ? '<ul class="rel-list">' + rels.map(function (x) {
        var other = chars.get(Q.otherOf(x.rel, c.id));
        return '<li class="rel-item' + (x.st.ended ? ' ended' : '') + '"><button type="button" class="rel-btn" data-rel="' + U.attr(x.rel.id) + '">' +
          C.dot(UI.groupColor(book, other.group)) + '<b>' + U.esc(other.short || other.name) + '</b><span class="rel-state">' + U.esc(x.st.state) + '</span>' + C.tone(book, x.st.tone) + '</button></li>';
      }).join('') + '</ul>' : UI.empty('此刻还没有开始的关系');

      var kn = Q.knOf(book, c.id);
      var knRows = [];
      kn.forEach(function (x) {
        if (!x.secret || x.pos > state.t) return;
        var last = knRows.filter(function (r) { return r.secret === x.secret; })[0];
        if (last) { last.s = x.s; last.pos = x.pos; } else knRows.push({ secret: x.secret, s: x.s, pos: x.pos });
      });
      var knHtml = knRows.length ? '<ul class="kn-list">' + knRows.map(function (r) {
        return '<li><a class="kn-row" href="' + U.attr(L.router.viewHref(book.id, 'info', { secret: r.secret.id, t: timeRef() })) + '">' + C.knBadge(r.s.state) + '<span>' + U.esc(r.secret.title || r.secret.name) + '</span></a></li>';
      }).join('') + '</ul>' : UI.empty('此刻没有牵涉任何秘密');

      var arc = c.arc || [];
      var arcHtml = arc.length ? '<ol class="arc-mini">' + arc.map(function (s, i) {
        var p = s.at ? Q.pos(book, s.at) : (i ? Q.pos(book, arc[i - 1].at) : -1);
        return '<li class="' + (p <= state.t ? 'done' : '') + (p === state.t ? ' now' : '') + '">' + (s.at ? UI.link(book, 'event', s.at, { label: U.esc(s.stage) }) : U.esc(s.stage)) + '</li>';
      }).join('') + '</ol>' : '';

      return C.dossier({
        kicker: g.label + ' · 人物档案卡',
        titleHtml: U.esc(c.name),
        meta: (c.role ? UI.pill(c.role) : '') + (c.aliases || []).map(function (a) { return UI.pill(a, 'pill-alias', '别名 / 化名'); }).join(''),
        actions: '<a class="btn" href="' + U.attr(L.router.entityHref(book.id, 'character', c.id)) + '">完整传记</a>' +
          '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'info', { who: c.id, t: timeRef() })) + '">TA 知道什么</a>' +
          '<button type="button" class="btn btn-ghost" data-focus="' + U.attr(c.id) + '" title="把图移到以 TA 为中心">' + UI.icon('fit') + '<span>聚焦</span></button>',
        sections: [
          { title: '人物定位', html: UI.rich(book, c.intro || c.summary || '') },
          c.motive ? { title: '核心动机', html: UI.block(book, c.motive, 'reading') } : null,
          { titleHtml: '此刻的关系 <span class="muted">· ' + U.esc(phaseNow ? phaseNow.label : '') + '</span>', html: relHtml },
          { title: '此刻知道 / 隐瞒 / 误解', html: knHtml },
          arc.length ? { title: '人物弧光', html: arcHtml } : null,
        ].filter(Boolean),
      });
    }

    function relPanel(rel) {
      var a = chars.get(rel.a), b = chars.get(rel.b);
      var st = Q.relState(book, rel, state.t);
      var hist = Q.relHistory(book, rel);
      var items = hist.map(function (h) {
        var ev = h.ev;
        return {
          pos: h.pos,
          when: ev ? C.eventChip(book, ev, { cls: 'small' }) : '',
          head: '<b>' + U.esc(h.entry.state) + '</b> ' + C.relType(book, h.entry.kind || rel.type) + C.tone(book, h.entry.tone == null ? 0 : h.entry.tone) +
            (h.entry.dir && h.entry.dir !== 'both' ? '<span class="muted">' + U.esc(Q.dirLabel(book, rel, h.entry.dir)) + '</span>' : ''),
          body: UI.rich(book, h.entry.note || '') + (h.pos <= state.t ? '<button type="button" class="linkbtn" data-jump="' + h.pos + '">回到这一刻</button>' : '<span class="future-tag">尚未发生</span>') +
            (h.entry.until ? '<div class="muted">持续到 ' + UI.entityLink(book, h.entry.until) + '</div>' : ''),
        };
      });
      var both = Q.eventsOf(book, rel.a).filter(function (x) { return x.ev._parts.some(function (p) { return p.id === rel.b; }); });
      return C.dossier({
        kicker: '关系档案',
        titleHtml: '<button type="button" class="namebtn" data-sel="' + U.attr(rel.a) + '">' + U.esc(a.name) + '</button><span class="rel-x">与</span><button type="button" class="namebtn" data-sel="' + U.attr(rel.b) + '">' + U.esc(b.name) + '</button>',
        meta: C.relType(book, st.started ? st.type : rel.type) + (st.started ? C.tone(book, st.tone) : UI.pill('尚未开始', 'pill-dim')) +
          (st.started && st.dir && st.dir !== 'both' ? UI.pill('方向：' + Q.dirLabel(book, rel, st.dir)) : '') + (st.ended ? UI.pill('此时已结束', 'pill-dim') : ''),
        actions: '<button type="button" class="btn" data-focus="' + U.attr(rel.a) + '">聚焦两人</button>' +
          '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'events', { t: timeRef(), who: rel.a, and: rel.b })) + '">共同经历</a>' +
          '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'characters')) + '">关闭</a>',
        sections: [
          st.started ? { titleHtml: '此刻 <span class="muted">· ' + U.esc(UI.timeLabel(book, book.timeline[state.t])) + '</span>', html: '<p class="big-state">' + U.esc(st.state) + '</p>' + (st.entry && st.entry.note ? UI.rich(book, st.entry.note) : '') } : { title: '此刻', html: UI.empty('这两人的关系到此时还没有开始。' + (st.future ? '以后会是：' + U.esc(st.future.state) : '')) },
          { titleHtml: '关系历史 <span class="muted">· ' + hist.length + ' 个阶段</span>', html: C.timeline(book, items, state.t, { cls: 'rel-tline' }) },
          both.length ? { title: '共同经历的事件', html: '<div class="evchips">' + both.map(function (x) { return C.eventChip(book, x.ev); }).join('') + '</div>' } : null,
        ].filter(Boolean),
      });
    }

    function introPanel() {
      var live = edges.filter(function (e) { return e.st && e.st.started && !e.st.ended && !e.ghost; });
      var top = graph.nodes.slice().sort(function (x, y) { return y._nb.size - x._nb.size; }).slice(0, 8);
      return C.dossier({
        kicker: '人物档案卡',
        title: '点一个人，或点一条连线',
        sections: [
          { titleHtml: '此刻 <span class="muted">· ' + U.esc(phaseNow ? phaseNow.label : '') + '</span>', html: C.kv([
            { k: '图谱收录的人物', v: stats.characters + ' 人（与档案完全一致）' },
            { k: '此刻正在进行的关系', v: live.length + ' 条' },
            { k: '已经结束的关系', v: edges.filter(function (e) { return e.st && e.st.ended; }).length + ' 条' },
            { k: '还没有开始的关系', v: edges.filter(function (e) { return e.st && !e.st.started; }).length + ' 条' },
          ]) },
          { title: '连线最多的人物', html: '<div class="chips">' + top.map(function (n) {
            return '<button type="button" class="chip person" data-sel="' + U.attr(n.id) + '">' + C.dot(n.color) + U.esc(n.label) + ' <span class="n">' + n._nb.size + '</span></button>';
          }).join('') + '</div>' },
          { title: '怎样操作', html: '<ul class="howto"><li>滚轮缩放，拖动空白处平移，拖动节点可以挪位置</li><li>悬停人物：高亮 TA 和 TA 的所有关系</li><li>点击连线：看两个人从相识到结局的完整变化</li><li>键盘：Tab 到人物，回车选中，左右方向键在邻居间移动</li></ul>' },
        ],
      });
    }

    /* ---------- 关系一览表 ---------- */

    // 条目不多时直接展开；书大了（几百段关系）先收起，免得把页面拉得很长
    var TABLE_AUTO = 24;
    var tableOpen = null;

    function tableRows() { return edges.filter(function (e) { return e.st.started && !e.ghost; }); }
    function tableIsOpen() { return tableOpen == null ? tableRows().length <= TABLE_AUTO : tableOpen; }

    function paintTable() {
      var rows = tableRows();
      var open = tableIsOpen();
      tableWrap.innerHTML = '<div class="card-head"><div><h3>此刻的关系一览</h3><p class="muted">与上图使用同一个时刻和同一套筛选，共 ' + rows.length + ' 条。点任意一行可以在图上查看它的完整历史。</p></div>' +
        (rows.length ? '<button type="button" class="btn btn-sm" data-table-toggle="1" aria-expanded="' + open + '">' + (open ? '收起列表' : '展开列表') + '</button>' : '') + '</div>' +
        (!open || !rows.length ? '' : '<div class="table-wrap"><table class="data-table rel-table"><thead><tr><th>人物 A</th><th>人物 B</th><th>类型</th><th>此刻的状态</th><th>自何时</th><th>强度</th></tr></thead><tbody>' +
        rows.map(function (e) {
          var a = chars.get(e.a), b = chars.get(e.b);
          var since = book.maps.event.get(e.st.since);
          var until = e.st.ended && e.st.until ? book.maps.event.get(e.st.until) : null;
          return '<tr class="rel-row' + (e.st.ended ? ' ended' : '') + (state.rel === e.rel ? ' sel' : '') + '" data-rel="' + U.attr(e.rel.id) + '" tabindex="0">' +
            '<td>' + UI.link(book, 'character', a.id) + '</td><td>' + UI.link(book, 'character', b.id) + '</td>' +
            '<td>' + C.relType(book, e.st.type) + '</td>' +
            '<td><b>' + U.esc(e.st.state) + '</b>' + (e.st.ended ? ' <span class="muted">（已结束）</span>' : '') + '</td>' +
            '<td class="nowrap">' + (since ? UI.link(book, 'event', since.id, { label: UI.timeLabel(book, since), cls: 'wl-plain' }) : '') +
              (until ? '<span class="muted"> 至 ' + UI.link(book, 'event', until.id, { label: UI.timeLabel(book, until), cls: 'wl-plain' }) + '</span>' : '') + '</td>' +
            '<td>' + C.tone(book, e.st.tone) + '</td></tr>';
        }).join('') + '</tbody></table></div>');
    }

    tableWrap.addEventListener('click', function (e) {
      var toggle = e.target.closest('[data-table-toggle]');
      if (toggle) { tableOpen = !tableIsOpen(); paintTable(); return; }
      var row = e.target.closest('.rel-row');
      if (!row || e.target.closest('a')) return;
      var rel = book.relations.filter(function (r) { return r.id === row.dataset.rel; })[0];
      if (rel) selectRel(rel);
    });
    tableWrap.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var row = e.target.closest('.rel-row');
      if (!row) return;
      e.preventDefault();
      var rel = book.relations.filter(function (r) { return r.id === row.dataset.rel; })[0];
      if (rel) selectRel(rel);
    });

    /* ---------- 网址状态 ---------- */

    function timeRef() { return state.t >= endPos ? '' : book.timeline[state.t].id; }

    function jumpQuery(view) {
      var p = {};
      if (timeRef()) p.t = timeRef();
      if (state.sel) p.who = state.sel;
      return p;
    }

    function syncUrl() {
      var p = {};
      if (timeRef()) p.t = timeRef();
      if (state.sel) p.sel = state.sel;
      if (state.rel) p.rel = state.rel.id;
      if (state.group !== 'all') p.group = state.group;
      if (state.type !== 'all') p.type = state.type;
      if (state.query) p.q = state.query;
      if (state.latent) p.latent = '1';
      if (!state.ended) p.ended = '0';
      try { history.replaceState(null, '', L.router.viewHref(book.id, 'characters', p)); } catch (e) { /* 某些环境不允许改写地址，忽略 */ }
    }

    paintChips();
    rebuild();
    if (state.sel) graph.centerOn(state.sel, Math.max(graph.scale(), 0.95));
    else if (state.rel) graph.centerOn(state.rel.a, Math.max(graph.scale(), 0.95));
    else requestAnimationFrame(function () { graph.fit(null, 1); });

    return function cleanup() {};
  };
})(window.LKG = window.LKG || {});

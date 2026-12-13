/* 视图 · 事件图谱
 *
 * 事件才是推动故事的动力。这里把事件按时间从上到下排开，按故事线分泳道，
 * 箭头表示「导致了」。点一个事件，可以顺着箭头一路追到最初的远因，或追到最后的后果。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  // 世界坐标：每条故事线一条泳道，从上到下是时间；整张图默认按宽度缩放显示，所以字号取得偏大
  var ROW = 104, TOP = 104, BOTTOM = 90, SIDE = 56, LANE_W = 248, NODE_MAX_W = 236, BAND_PAD = 58;
  var CAUSE_COLOR = '#f4c77d';

  function sizeOf(ev) {
    var imp = ev.importance || 1;
    var fs = imp >= 3 ? 20 : imp === 2 ? 18.5 : 17;
    var lines = L.layout.wrap(ev.name, Math.floor((NODE_MAX_W - 28) / fs), 3);
    return {
      w: L.layout.measure(lines.join(''), fs, 28, 124, NODE_MAX_W),
      h: 16 + lines.length * (fs + 3) + (ev.dateLabel || ev.date ? 18 : 0),
      fs: fs, imp: imp, lines: lines,
    };
  }

  function lanes(book) { return book.meta.branches && book.meta.branches.length ? book.meta.branches : [{ id: 'main', label: '主线', color: '#6e9fe9' }]; }
  function laneOf(book, ev) {
    var ls = lanes(book);
    for (var i = 0; i < ls.length; i++) if (ls[i].id === ev.branch) return { lane: ls[i], index: i };
    return { lane: ls[0], index: 0 };
  }

  L.views.events = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var chars = book.maps.character;
    var endPos = L.time.end(book);
    var ls = lanes(book);
    var laneW = LANE_W, W = SIDE * 2 + ls.length * LANE_W;

    var state = {
      t: L.time.posOf(book, q.t),
      sel: book.maps.event.has(q.sel) ? q.sel : null,
      who: chars.has(q.who) ? q.who : null,
      and: chars.has(q.and) ? q.and : null,
      branch: q.branch || 'all',
      key: q.key === '1',
      query: q.q || '',
    };

    host.innerHTML = UI.viewHead({
      kicker: '事件图谱 · 剧情因果链',
      title: '每一件事，是被什么推着发生的',
      desc: '从上到下是时间，左右是不同的故事线。箭头从「原因」指向「结果」。点击事件看它的来龙去脉，点击箭头看它连接的两个事件。',
      book: book,
    });

    var slider = UI.timeslider(book, { value: state.t, onChange: onTime });
    host.appendChild(slider.el);

    var toolbar = U.el('div.toolbar');
    var search = U.el('input.field.search', { type: 'search', placeholder: '搜索事件：决斗、宝藏、审判……', value: state.query, 'aria-label': '搜索事件' });
    toolbar.appendChild(search);
    var branchChips = U.el('div.chips.filters', { role: 'group', 'aria-label': '按故事线筛选' });
    toolbar.appendChild(branchChips);
    var toggles = U.el('div.chips.filters');
    toolbar.appendChild(toggles);
    var whoSel = U.el('select.field', { 'aria-label': '只看与某个人物有关的事件' });
    toolbar.appendChild(whoSel);
    var jump = U.el('a.btn', { href: L.router.viewHref(book.id, 'characters', timeQuery()), title: '带着当前时刻切换到人物图谱' });
    jump.innerHTML = '切换到人物图谱 ' + UI.icon('next');
    toolbar.appendChild(jump);
    host.appendChild(toolbar);

    var split = U.el('div.split.graph-split');
    var left = U.el('div.split-main');
    var canvasWrap = U.el('div.canvas-wrap');
    var canvas = U.el('div.canvas');
    canvasWrap.appendChild(canvas);
    left.appendChild(canvasWrap);
    var legend = U.el('div.legend-row');
    left.appendChild(legend);
    var panel = C.sidePanel();
    split.appendChild(left);
    split.appendChild(panel.el);
    host.appendChild(split);

    var listHost = U.el('section.card.tl-card');
    host.appendChild(listHost);

    /* ---------- 画布 ---------- */

    var graph = L.graph.create(canvas, {
      width: W, height: TOP + book.events.length * ROW + (book.phases.length + 1) * BAND_PAD + BOTTOM,
      ariaLabel: '事件因果图谱，可以使用键盘 Tab 在事件之间移动',
      nodeSize: function (n) { return n.size; },
      onView: function (s) { if (zoom) zoom.update(s); },
      renderNode: function (g, n) {
        g.classList.add('ev-node');
        g.appendChild(U.svg('rect', { class: 'box', x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx: '14', ry: '14', style: '--c:' + n.color }));
        var lh = n.size.fs + 3, top = -n.h / 2 + 16, label = U.svg('text', { class: 'label', y: top + n.size.fs * 0.78, 'text-anchor': 'middle' });
        n.size.lines.forEach(function (line, i) { label.appendChild(U.svg('tspan', { x: 0, y: i * lh }, line)); });
        g.appendChild(label);
        if (n.sub) g.appendChild(U.svg('text', { class: 'sub', y: top + n.size.lines.length * lh + 11, 'text-anchor': 'middle' }, n.sub));
      },
      tipNode: function (n) {
        var ev = n.ev;
        var up = Q.causesOf(book, ev.id), down = Q.effectsOf(book, ev.id);
        return '<div class="tip-title">' + C.dot(n.color) + U.esc(ev.name) + '</div>' +
          '<div class="tip-sub">' + U.esc(UI.timeLabel(book, ev)) + ' · ' + U.esc(laneOf(book, ev).lane.label) + (ev.chapters && ev.chapters.length ? ' · 第' + ev.chapters[0] + '章' : '') + '</div>' +
          (ev.summary ? '<div class="tip-text">' + U.esc(ev.summary) + '</div>' : '') +
          '<div class="tip-hint">上游 ' + up.length + ' · 下游 ' + down.length + ' · 点击查看来龙去脉</div>';
      },
      tipEdge: function (e) {
        var a = book.maps.event.get(e.a), b = book.maps.event.get(e.b);
        return '<div class="tip-title">' + U.esc(a.name) + '</div><div class="tip-sub">导致了 ↓</div><div class="tip-title">' + U.esc(b.name) + '</div>' +
          (e.note ? '<div class="tip-text">' + U.esc(e.note) + '</div>' : '') + '<div class="tip-hint">点击查看后者</div>';
      },
      onNodeClick: function (n) { select(n.id, false); },
      onEdgeClick: function (e) { select(e.b, false); },
      onBackgroundClick: function () { if (state.sel) { state.sel = null; syncUrl(); paintSelection(); renderPanel(); } },
    });
    var zoom = C.zoomControls(graph, { fitLabel: '回到时间线开头', fit: function () { graph.fitWidth(TOP + 120); } });
    zoom.el.classList.add('on-canvas');
    canvasWrap.appendChild(zoom.el);

    /* ---------- 筛选 ---------- */

    function visibleEvents() {
      return book.timeline.filter(function (ev) {
        if (state.branch !== 'all' && laneOf(book, ev).lane.id !== state.branch) return false;
        if (state.key && (ev.importance || 1) < 2) return false;
        if (state.who && !ev._parts.some(function (p) { return p.id === state.who; })) return false;
        if (state.and && !ev._parts.some(function (p) { return p.id === state.and; })) return false;
        if (state.query) {
          var hay = U.lc([ev.name, ev.summary, ev.detail, ev.place].join(' ') + ' ' + ev._parts.map(function (p) { var c = chars.get(p.id); return c ? c.name + c.short : ''; }).join(' '));
          if (!U.lc(state.query).split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; })) return false;
        }
        return true;
      });
    }

    function paintChips() {
      branchChips.innerHTML = '<span class="filters-label">故事线</span><button type="button" class="fchip' + (state.branch === 'all' ? ' on' : '') + '" data-branch="all">全部</button>' +
        ls.map(function (b) {
          return '<button type="button" class="fchip' + (state.branch === b.id ? ' on' : '') + '" data-branch="' + U.attr(b.id) + '">' + C.dot(b.color) + U.esc(b.label) + '</button>';
        }).join('');
      toggles.innerHTML = '<button type="button" class="fchip' + (state.key ? ' on' : '') + '" data-toggle="key">只看关键事件</button>' +
        (state.who ? '<button type="button" class="fchip on" data-clear="who">' + UI.icon('close') + '与「' + U.esc(chars.get(state.who).short || chars.get(state.who).name) + '」有关</button>' : '');
    }

    function paintWho() {
      whoSel.innerHTML = '<option value="">只看与某人有关的事件…</option>' + book.characters.map(function (c) {
        return '<option value="' + U.attr(c.id) + '"' + (state.who === c.id ? ' selected' : '') + '>' + U.esc(c.short || c.name) + '</option>';
      }).join('');
    }

    branchChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-branch]');
      if (!b) return;
      state.branch = b.dataset.branch;
      paintChips(); syncUrl(); rebuild();
    });
    toggles.addEventListener('click', function (e) {
      var t = e.target.closest('[data-toggle]');
      var clr = e.target.closest('[data-clear]');
      if (t) { state[t.dataset.toggle] = !state[t.dataset.toggle]; }
      else if (clr) { state.who = null; state.and = null; paintWho(); }
      else return;
      paintChips(); syncUrl(); rebuild();
    });
    whoSel.addEventListener('change', function () { state.who = whoSel.value || null; state.and = null; paintChips(); syncUrl(); rebuild(); });
    search.addEventListener('input', U.debounce(function () { state.query = search.value.trim(); syncUrl(); rebuild(); }, 120));

    /* ---------- 重绘 ---------- */

    function rebuild() {
      var evs = visibleEvents();
      // 每个阶段的第一件事上方留一条空带，放阶段名和起止时间
      var phSeq = [];
      evs.forEach(function (ev) { if (phSeq[phSeq.length - 1] !== ev.phase) phSeq.push(ev.phase); });
      function rowTop(i) { return TOP + i * ROW + (phSeq.indexOf(evs[i].phase) + 1) * BAND_PAD; }
      function band(phaseId, a, b) {
        var p = L.time.phaseById(book, phaseId);
        return {
          type: 'band',
          y0: a === 0 ? TOP - 8 : rowTop(a) - BAND_PAD,
          y1: b >= evs.length ? rowTop(b - 1) + ROW + 16 : rowTop(b) - BAND_PAD,
          label: p ? p.label : phaseId, sub: p && p.when ? p.when : '',
        };
      }
      var nodes = evs.map(function (ev, i) {
        var s = sizeOf(ev), l = laneOf(book, ev);
        return { id: ev.id, ev: ev, label: ev.name, sub: ev.dateLabel || U.fmtDate(ev.date) || '', color: l.lane.color, size: s, cls: 'imp-' + s.imp,
          x: SIDE + l.index * laneW + laneW / 2, y: rowTop(i) + ROW / 2,
          aria: ev.name + '，' + (ev.dateLabel || U.fmtDate(ev.date) || '时间不详') + '。按回车查看' };
      });
      var ids = new Set(nodes.map(function (n) { return n.id; }));
      var edges = [];
      evs.forEach(function (ev) {
        ev._causes.forEach(function (c) {
          if (!ids.has(c.id)) return;
          edges.push({ id: 'c:' + c.id + '>' + ev.id, a: c.id, b: ev.id, dir: 'ab', curve: 'v', color: CAUSE_COLOR, width: 1.2 + (ev.importance || 1) * 0.5, label: c.note || '导致', note: c.note });
        });
      });
      graph.setData({ nodes: nodes, edges: edges });
      graph.nodes.forEach(function (n) { n.x0 = n.x; n.y0 = n.y; });
      graph.render();

      // 阶段色带与泳道
      var bg = ls.map(function (b, i) {
        return { type: 'head', x: SIDE + i * laneW + laneW / 2, y: 46, label: b.label, color: b.color };
      });
      for (var i = 1; i < ls.length; i++) bg.push({ type: 'sep', x: SIDE + i * laneW, y0: TOP - 30, y1: (evs.length ? rowTop(evs.length - 1) + ROW : TOP) + 28 });
      bg.push({ type: 'line', y: TOP - 26, x0: SIDE - 20, x1: W - SIDE + 20 });
      var ph = null, start = 0;
      nodes.forEach(function (n, k) {
        if (n.ev.phase !== ph) {
          if (ph != null) bg.push(band(ph, start, k));
          ph = n.ev.phase; start = k;
        }
      });
      if (ph != null) bg.push(band(ph, start, nodes.length));
      graph.setBackground(bg);

      paintSelection();
      slider.set(state.t, 'silent');
      renderLegend(evs, edges);
      renderPanel();
      renderList(evs);
      jump.href = L.router.viewHref(book.id, 'characters', timeQuery());
    }

    function renderLegend(evs, edges) {
      legend.innerHTML = '<div class="legend-block"><b>故事线</b>' + C.legend(ls.map(function (b) { return { label: b.label, color: b.color }; })) + '</div>' +
        '<div class="legend-block"><b>因果</b>' + C.legend([{ label: '箭头：原因 → 结果', line: 'arrow' }, { label: '线越粗，结果越关键', line: 'plain' }]) + '</div>' +
        '<div class="legend-block"><b>此刻</b><span class="muted">' + evs.length + ' 个事件、' + edges.length + ' 条因果连线' + (state.t < endPos ? '（' + U.esc(book.timeline[state.t].dateLabel || U.fmtDate(book.timeline[state.t].date)) + ' 之后的事件以半透明显示）' : '') + '</span></div>';
    }

    function paintSelection() {
      graph.select(state.sel ? [state.sel] : []);
      graph.nodes.forEach(function (n) {
        if (n.g) n.g.classList.toggle('future', n.ev._pos > state.t);
      });
    }

    function select(id, scroll) {
      state.sel = id;
      syncUrl();
      paintSelection();
      renderPanel();
      U.$$('.tlrow', listHost).forEach(function (r) { r.classList.toggle('sel', r.dataset.ev === id); });
      if (scroll !== false) graph.scrollEdge(id);
      if (U.isNarrow()) panel.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function onTime(v) {
      state.t = v;
      syncUrl();
      paintSelection();
      renderLegend(visibleEvents(), graph.edges);
      renderPanel();
    }

    /* ---------- 面板 ---------- */

    function linkRow(book, ev, note, arrow) {
      return C.linkBox(L.router.entityHref(book.id, 'event', ev.id), 'evrow',
        '<span class="ev-arrow">' + arrow + '</span><span class="ev-name">' + U.esc(ev.name) + '</span>' +
        '<span class="ev-when">' + U.esc(UI.timeLabel(book, ev)) + '</span>' + (note ? '<div class="ev-note">' + UI.rich(book, note) + '</div>' : ''),
        '在图里选中：' + ev.name, 'data-ev="' + U.attr(ev.id) + '"');
    }

    panel.inner.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-ev]');
      if (!a || e.metaKey || e.ctrlKey) return;
      // 按住修饰键或在当前页内点击：直接在图里选中，不跳转
      e.preventDefault();
      select(a.dataset.ev);
    });

    function renderPanel() {
      var narrow = U.isNarrow();
      var had = !!panel.inner.firstChild;
      if (state.sel) {
        var ev = book.maps.event.get(state.sel);
        var up = Q.causesOf(book, ev.id), down = Q.effectsOf(book, ev.id);
        var allUp = Q.trace(book, ev.id, 'up').length, allDown = Q.trace(book, ev.id, 'down').length;
        var phase = L.time.phaseOf(book, ev);
        panel.inner.innerHTML = C.dossier({
          kicker: (phase ? phase.label + ' · ' : '') + '事件档案',
          titleHtml: U.esc(ev.name),
          meta: (ev.place ? UI.pill(ev.place) : '') + UI.pill(UI.timeLabel(book, ev)) + (ev.importance >= 3 ? UI.pill('关键转折', 'pill-solid') : '') + (ev._pos > state.t ? UI.pill('此刻尚未发生', 'pill-dim') : ''),
          actions: '<a class="btn" href="' + U.attr(L.router.entityHref(book.id, 'event', ev.id)) + '">完整事件档案</a>' +
            '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'characters', { t: ev.id })) + '">此刻的人物关系</a>' +
            '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'info', { t: ev.id })) + '">此刻的信息流</a>',
          sections: [
            { title: '概要', html: UI.rich(book, ev.summary || '') },
            ev._parts.length ? { title: '参与人物', html: UI.personChips(book, ev._parts.map(function (p) { return p.id; })) } : null,
            { titleHtml: '上游 · 是什么导致了它' + (allUp > up.length ? ' <span class="muted">（一路追溯共 ' + allUp + ' 个远因）</span>' : ''), html: up.length ? '<div class="evrows">' + up.map(function (x) { return linkRow(book, x.ev, x.note, '↑'); }).join('') + '</div>' : UI.empty('没有标注上游：它是这条线的起点') },
            { titleHtml: '下游 · 它又导致了什么' + (allDown > down.length ? ' <span class="muted">（一路追踪共 ' + allDown + ' 个后果）</span>' : ''), html: down.length ? '<div class="evrows">' + down.map(function (x) { return linkRow(book, x.ev, x.note, '↓'); }).join('') + '</div>' : UI.empty('没有标注下游') },
            arr(ev.chapters).length ? { title: '原著依据', html: '<div class="evline">' + ev.chapters.map(function (n) { return UI.link(book, 'chapter', n); }).join(' ') + '</div>' } : null,
          ].filter(Boolean),
        });
      } else {
        var key = book.events.filter(function (e) { return (e.importance || 1) >= 3; });
        panel.inner.innerHTML = C.dossier({
          kicker: '事件档案',
          title: '点一个事件，看它的来龙去脉',
          sections: [
            { title: '全书结构', html: C.kv([
              { k: '事件', v: book.events.length + ' 个，分布在 ' + book.phases.length + ' 个阶段' },
              { k: '因果连线', v: book.events.reduce(function (n, e) { return n + e._causes.length; }, 0) + ' 条' },
              { k: '故事线', v: ls.map(function (b) { return b.label; }).join('、') },
            ]) },
            { title: '关键转折', html: '<div class="evchips">' + key.map(function (e) { return '<a class="evchip" href="' + U.attr(L.router.entityHref(book.id, 'event', e.id)) + '" data-ev="' + U.attr(e.id) + '"><span class="ev-when">' + U.esc(UI.timeLabel(book, e)) + '</span><span class="ev-name">' + U.esc(e.name) + '</span></a>'; }).join('') + '</div>' },
            { title: '怎样操作', html: '<ul class="howto"><li>上下拖动空白处沿时间浏览，左右拖动切换故事线</li><li>点事件 → 右侧列出它的上游与下游，可以一路点下去</li><li>「只看关键事件」会把图精简到最重要的节点</li><li>在上方的下拉框里选一个人物，只看与 TA 有关的事件</li></ul>' },
          ],
        });
      }
      if (narrow && state.sel) panel.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      else if (!narrow && !had) panel.el.scrollTop = 0;
    }

    /* ---------- 时间线列表 ---------- */

    var LIST_AUTO = 24, listOpen = null;
    // 用户没点过展开/收起时：条目不多就全显示；选中的事件排在后面时也自动展开，免得在列表里找不到它
    function listIsOpen(evs) {
      if (listOpen != null) return listOpen;
      return evs.length <= LIST_AUTO || (!!state.sel && evs.slice(LIST_AUTO).some(function (e) { return e.id === state.sel; }));
    }
    function toggleBtn(evs, open, bottom) {
      if (evs.length <= LIST_AUTO) return '';
      return '<button type="button" class="btn btn-sm btn-ghost tl-toggle' + (bottom ? ' bottom' : '') + '" data-list-toggle="1" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        (open ? '只留前 ' + LIST_AUTO + ' 个' : (bottom ? '展开其余 ' + (evs.length - LIST_AUTO) + ' 个事件' : '展开全部 ' + evs.length + ' 个事件')) + '</button>';
    }

    function renderList(all) {
      var open = listIsOpen(all);
      var evs = open ? all : all.slice(0, LIST_AUTO);
      var html = '<div class="card-head"><div><h3>事件时间线</h3><p class="muted">与上图使用同一套筛选。点一行可以在图上定位。</p></div>' + toggleBtn(all, open, false) + '</div>' +
        (evs.length ? '<ol class="tl-list">' : UI.empty('没有符合条件的事件。'));
      var ph = null;
      evs.forEach(function (ev) {
        if (ev.phase !== ph) {
          ph = ev.phase;
          var p = L.time.phaseById(book, ph);
          if (html.indexOf('<li') >= 0) html += '</ul></li>';
          html += '<li class="tl-phase"><div class="tl-phase-head"><b>' + U.esc(p ? p.label : ph) + '</b>' + (p && p.when ? '<span class="ev-when">' + U.esc(p.when) + '</span>' : '') + '</div><ul>';
        }
        html += '<li class="tlrow' + (state.sel === ev.id ? ' sel' : '') + (ev._pos > state.t ? ' future' : '') + '" data-ev="' + U.attr(ev.id) + '" tabindex="0">' +
          '<span class="tl-dot"></span><span class="tl-when">' + U.esc(ev.dateLabel || U.fmtDate(ev.date) || '时间不详') + '</span>' +
          '<div class="tl-main"><a class="tl-name" href="' + U.attr(L.router.entityHref(book.id, 'event', ev.id)) + '">' + U.esc(ev.name) + '</a>' +
          (ev.importance >= 3 ? UI.pill('关键转折', 'pill-solid') : '') +
          '<div class="tl-sum">' + UI.rich(book, ev.summary || '') + '</div>' +
          '<div class="chips">' + UI.personChips(book, ev._parts.map(function (p) { return p.id; })) + arr(ev.chapters).map(function (n) { return UI.link(book, 'chapter', n, { cls: 'chip' }); }).join('') + '</div></div></li>';
      });
      if (html.indexOf('<li') >= 0) html += '</ul></li>';
      html += '</ol>' + toggleBtn(all, open, true);
      listHost.innerHTML = html;
    }

    listHost.addEventListener('click', function (e) {
      if (e.target.closest('[data-list-toggle]')) { listOpen = !listIsOpen(visibleEvents()); renderList(visibleEvents()); return; }
      var row = e.target.closest('.tlrow');
      if (!row || e.target.closest('a')) return;
      select(row.dataset.ev, true);
      canvas.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    listHost.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var row = e.target.closest('.tlrow');
      if (row) { e.preventDefault(); select(row.dataset.ev, true); }
    });

    /* ---------- 网址状态 ---------- */

    function timeQuery() {
      var p = {};
      if (state.t < endPos) p.t = book.timeline[state.t].id;
      if (state.sel) p.sel = state.sel;
      if (state.who) p.who = state.who;
      return p;
    }

    function syncUrl() {
      var p = timeQuery();
      if (state.and) p.and = state.and;
      if (state.branch !== 'all') p.branch = state.branch;
      if (state.key) p.key = '1';
      if (state.query) p.q = state.query;
      try { history.replaceState(null, '', L.router.viewHref(book.id, 'events', p)); } catch (e) { /* 忽略 */ }
    }

    paintChips();
    paintWho();
    rebuild();
    var first = state.sel ? graph.node(state.sel) : null;
    requestAnimationFrame(function () {
      graph.fitWidth(first ? Math.max(first.y, TOP + 120) : TOP + 120);
    });
    if (state.sel) U.$$('.tlrow.sel', listHost).forEach(function (r) { r.scrollIntoView({ block: 'nearest' }); });

    return function cleanup() {};
  };

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
})(window.LKG = window.LKG || {});

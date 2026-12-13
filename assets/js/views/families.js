/* 视图 · 家族图谱
 *
 * 把血缘、婚姻和「不能明说的联系」画在同一张画布上：
 * 上下是辈分，左右是不同家族；实线是血缘与婚姻，虚线是私情或不被承认的血缘。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  // 世界坐标。家族块从左到右排，一行排不下就另起一行；显示时再整体缩放到刚好放下
  var W = 1400, H = 900;
  var SHELF_W = 1340, ROW_PITCH = 104, HEAD_H = 54, FAM_GAP = 44, SHELF_GAP = 30, MARGIN = 40;

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }

  // 亲子关系：relation.parent = 'a' | 'b' 指明哪一端是长辈
  function parentOf(rel, childId) {
    if (!rel.parent) return null;
    return rel.parent === 'a' ? rel.a : rel.b;
  }

  // 生成辈分：数据里写了 gen 就用，否则顺着亲子关系往下推
  function generations(book, members) {
    var ids = new Set(members.map(function (m) { return m.id; }));
    var gen = new Map();
    members.forEach(function (m) { if (m.gen != null) gen.set(m.id, m.gen); });
    var ties = book.relations.filter(function (r) { return ids.has(r.a) && ids.has(r.b) && UI.relTypeMeta(book, r.type).family; });
    for (var round = 0; round < 6; round++) {
      ties.forEach(function (r) {
        var p = parentOf(r);
        if (!p) return;
        var child = p === r.a ? r.b : r.a;
        if (gen.has(p) && !gen.has(child)) gen.set(child, gen.get(p) + 1);
      });
    }
    members.forEach(function (m) { if (!gen.has(m.id)) gen.set(m.id, 1); });
    return gen;
  }

  // 名字一行、身份说明一行（放不下就省略）；字号偏大是因为整张图默认会缩小显示
  function sizeOf(c, sub) {
    var subLine = sub ? L.layout.wrap(sub, 12, 1)[0] : '';
    return {
      w: Math.max(L.layout.measure(c.short || c.name, 20, 30, 112, 200), subLine ? L.layout.measure(subLine, 14.5, 30, 112, 200) : 0),
      h: subLine ? 62 : 44, sub: subLine,
    };
  }

  L.views.families = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var chars = book.maps.character;
    var endPos = L.time.end(book);
    var t = L.time.posOf(book, q.t);
    var fams = book.families;

    var state = {
      fam: book.maps.family.has(q.fam) ? q.fam : 'all',
      sel: chars.has(q.sel) ? q.sel : null,
      rel: null,
      secrets: q.secrets !== '0',
    };
    if (q.rel) state.rel = book.relations.filter(function (r) { return r.id === q.rel; })[0] || null;

    host.innerHTML = UI.viewHead({
      kicker: '家族图谱 · 血缘与秘密',
      title: '体面之下的家族结构',
      desc: '从上到下是辈分，从左到右是不同家族。点击人物查看 TA 的家庭关系，点击连线查看这段关系的完整历史。',
      book: book,
    });

    var toolbar = U.el('div.toolbar');
    var famChips = U.el('div.chips.filters', { role: 'group', 'aria-label': '选择家族' });
    toolbar.appendChild(famChips);
    var toggles = U.el('div.chips.filters');
    toolbar.appendChild(toggles);
    var sliderBox = U.el('div.ts-inline');
    toolbar.appendChild(sliderBox);
    host.appendChild(toolbar);

    var split = U.el('div.split.graph-split');
    var left = U.el('div.split-main');
    var canvasWrap = U.el('div.canvas-wrap');
    var canvas = U.el('div.canvas');
    canvas.classList.add('tall');
    canvasWrap.appendChild(canvas);
    left.appendChild(canvasWrap);
    var legend = U.el('div.legend-row');
    left.appendChild(legend);
    var panel = C.sidePanel();
    split.appendChild(left);
    split.appendChild(panel.el);
    host.appendChild(split);

    var cardsHost = U.el('section.card.fam-cards');
    host.appendChild(cardsHost);

    var slider = L.ui.timeslider(book, { value: t, onChange: function (v) { t = v; syncUrl(); rebuild(); } });
    slider.el.classList.add('compact');
    sliderBox.appendChild(slider.el);

    /* ---------- 画布 ---------- */

    var graph = L.graph.create(canvas, {
      width: W, height: H,
      ariaLabel: '家族谱系图',
      nodeSize: function (n) { return n.size; },
      onView: function (s) { if (zoom) zoom.update(s); },
      renderNode: function (g, n) {
        g.classList.add('fam-node');
        g.appendChild(U.svg('rect', { class: 'box', x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx: 14, ry: 14, style: '--c:' + n.color }));
        g.appendChild(U.svg('text', { class: 'label', y: n.sub ? -6 : 7, 'text-anchor': 'middle' }, n.label));
        if (n.sub) g.appendChild(U.svg('text', { class: 'sub', y: 15, 'text-anchor': 'middle' }, n.sub));
      },
      tipNode: function (n) {
        var c = n.char;
        return '<div class="tip-title">' + C.dot(n.color) + U.esc(c.name) + '</div>' +
          (n.famName ? '<div class="tip-sub">' + U.esc(n.famName) + (n.note ? ' · ' + U.esc(n.note) : '') + '</div>' : '') +
          (c.summary ? '<div class="tip-text">' + U.esc(c.summary) + '</div>' : '') + '<div class="tip-hint">点击查看家庭关系</div>';
      },
      tipEdge: function (e) {
        var a = chars.get(e.a), b = chars.get(e.b);
        return '<div class="tip-title">' + U.esc(a.name) + ' 与 ' + U.esc(b.name) + '</div><div class="tip-text"><b>' + U.esc(e.st.state) + '</b> · ' + U.esc(UI.relTypeMeta(book, e.st.type).label) + ' · ' + U.esc(UI.toneMeta(book, e.st.tone).label) + '</div>' +
          (e.secret ? '<div class="tip-sub">这是一段不被家族承认的联系</div>' : '') + '<div class="tip-hint">点击查看完整历史</div>';
      },
      onNodeClick: function (n) { select(n.id); },
      onEdgeClick: function (e) { selectRel(e.rel); },
      onBackgroundClick: function () { if (state.sel || state.rel) { state.sel = null; state.rel = null; syncUrl(); paintSelection(); renderPanel(); } },
    });
    var zoom = C.zoomControls(graph);
    zoom.el.classList.add('on-canvas');
    canvasWrap.appendChild(zoom.el);

    /* ---------- 布局 ---------- */

    function membersOf(f) { return f._members.map(function (m) { return { id: m.id, note: m.note, gen: m.gen }; }); }
    function subOf(m, c) { return m.note || String(c.role || '').split('｜')[0]; }
    function shelfWidth(line) { return line.reduce(function (w, b) { return w + b.w; }, 0) + (line.length - 1) * FAM_GAP; }

    function rebuild() {
      var shown = state.fam === 'all' ? fams : fams.filter(function (f) { return f.id === state.fam; });
      var nodes = [], edges = [], ids = new Set(), bg = [];

      // ① 每个家族排成一个小块：同辈一行，越往下辈分越低；列宽取这一家最宽的节点
      var blocks = shown.map(function (f) {
        var members = membersOf(f).filter(function (m) { return chars.has(m.id); });
        var gen = generations(book, members);
        var rows = {};
        members.forEach(function (m) { var g = gen.get(m.id); (rows[g] = rows[g] || []).push({ m: m, c: chars.get(m.id) }); });
        var list = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return rows[k]; });
        var colW = 0, cols = 1;
        list.forEach(function (row) {
          cols = Math.max(cols, row.length);
          row.forEach(function (it) { it.size = sizeOf(it.c, subOf(it.m, it.c)); colW = Math.max(colW, it.size.w); });
        });
        return {
          f: f, rows: list, colW: colW + 46,
          w: Math.max((colW + 46) * cols + 12, L.layout.measure(f.name, 18, 0, 0, 9999), L.layout.measure(f.thesis || '', 14, 0, 0, 9999)) + 24,
          h: HEAD_H + (list.length - 1) * ROW_PITCH + 80,
        };
      });

      // ② 小块按先后顺序放进第一条还放得下的行，哪一行都放不下就另起一行
      var shelves = [];
      blocks.forEach(function (b) {
        var line = shelves.filter(function (l) { return shelfWidth(l) + FAM_GAP + b.w <= SHELF_W; })[0];
        if (!line) { line = []; shelves.push(line); }
        line.push(b);
      });
      var worldW = Math.max(W, Math.max.apply(null, shelves.map(shelfWidth)) + MARGIN * 2);
      var y = MARGIN;
      shelves.forEach(function (line) {
        var x = (worldW - shelfWidth(line)) / 2, h = 0;
        line.forEach(function (b) {
          h = Math.max(h, b.h);
          bg.push({ type: 'head', x: x + b.w / 2, y: y + 20, label: b.f.name, sub: b.f.thesis || '', color: '#f4c77d' });
          b.rows.forEach(function (row, ri) {
            var cy = y + HEAD_H + ri * ROW_PITCH + ROW_PITCH / 2;
            row.forEach(function (it, ci) {
              var c = it.c;
              nodes.push({
                id: c.id, char: c, label: c.short || c.name, sub: it.size.sub,
                color: state.secrets && isSecretChild(book, c.id) ? '#f0a1a8' : UI.groupColor(book, c.group),
                size: it.size, famName: b.f.name, note: it.m.note, fam: b.f.id,
                x0: x + 6 + b.colW * ci + b.colW / 2, y0: cy,
              });
              ids.add(c.id);
            });
            // 辈分分隔线画在两行之间
            if (ri < b.rows.length - 1) bg.push({ type: 'line', y: cy + ROW_PITCH / 2, x0: x + 8, x1: x + b.w - 8 });
          });
          x += b.w + FAM_GAP;
        });
        y += h + SHELF_GAP;
      });
      graph.setBackground(bg);

      // 家族内部与跨家族的家庭类关系（只画此刻已经开始的）
      book.relations.forEach(function (r) {
        if (!ids.has(r.a) || !ids.has(r.b)) return;
        var meta = UI.relTypeMeta(book, r.type);
        if (!meta.family) return;
        var st = Q.relState(book, r, t);
        if (!st.started) return;
        var typeMeta = UI.relTypeMeta(book, st.type);
        var parent = parentOf(r, '');
        var dir = typeMeta.parentChild && parent ? (parent === r.a ? 'ab' : 'ba') : 'none';
        edges.push({ id: r.id, rel: r, a: r.a, b: r.b, dir: dir, color: typeMeta.color || meta.color, dashed: !!typeMeta.secret || st.ended, width: typeMeta.marriage ? 2.6 : 1.8,
          st: st, secret: !!typeMeta.secret, cls: (typeMeta.secret ? 'secret' : '') + (st.ended ? ' ended' : ''), label: st.state });
      });
      graph.setData({ nodes: nodes, edges: edges });
      // 位置是按辈分算好的，不需要再做力导向，直接落位
      graph.nodes.forEach(function (n) { n.x = n.x0; n.y = n.y0; });
      graph.render();

      graph.nodes.forEach(function (n) { n.g.classList.toggle('secret-child', state.secrets && isSecretChild(book, n.id)); });
      paintSelection();
      renderLegend();
      renderPanel();
      renderCards(shown);
    }

    // 缩放到刚好放下所有家族块：家族少时放大，家族多时缩小
    function fitAll() {
      if (!graph.nodes.length) return;
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      graph.nodes.forEach(function (n) {
        x0 = Math.min(x0, n.x - n.w / 2); x1 = Math.max(x1, n.x + n.w / 2);
        y0 = Math.min(y0, n.y - n.h / 2); y1 = Math.max(y1, n.y + n.h / 2);
      });
      var r = canvas.getBoundingClientRect();
      var s = Math.min((r.width || 1) / (x1 - x0 + 60), (r.height || 1) / (y1 - y0 + HEAD_H + 40), 1.1);
      graph.setView({ s: Math.max(s, 0.2), cx: (x0 + x1) / 2, cy: (y0 + y1 - HEAD_H) / 2 });
    }

    function isSecretChild(book, id) {
      return book.relations.some(function (r) {
        var m = UI.relTypeMeta(book, r.type);
        return m.secret && m.parentChild && r.parent && (r.parent === 'a' ? r.b : r.a) === id;
      });
    }

    function renderLegend() {
      var types = (book.meta.relationTypes || []).filter(function (tp) { return tp.family; });
      legend.innerHTML = '<div class="legend-block"><b>关系</b>' + C.legend(types.map(function (tp) { return { label: tp.label, color: tp.color, line: tp.secret ? 'dashed' : null }; })) + '</div>' +
        '<div class="legend-block"><b>画法</b>' + C.legend([{ label: '辈分从上到下', line: 'plain' }, { label: '虚线：私情或不被承认的血缘', line: 'dashed' }, { label: '金色名字：上一代的秘密落到了这个孩子身上', line: 'secret-name' }]) + '</div>';
    }

    function paintChips() {
      famChips.innerHTML = '<span class="filters-label">家族</span><button type="button" class="fchip' + (state.fam === 'all' ? ' on' : '') + '" data-fam="all">全部</button>' +
        fams.map(function (f) { return '<button type="button" class="fchip' + (state.fam === f.id ? ' on' : '') + '" data-fam="' + U.attr(f.id) + '">' + U.esc(f.name) + '</button>'; }).join('');
      toggles.innerHTML = '<button type="button" class="fchip' + (state.secrets ? ' on' : '') + '" data-toggle="secrets">突出秘密血缘</button>';
    }

    famChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fam]');
      if (!b) return;
      state.fam = b.dataset.fam;
      paintChips(); syncUrl(); rebuild();
      fitAll();
    });
    toggles.addEventListener('click', function (e) {
      var b = e.target.closest('[data-toggle]');
      if (!b) return;
      state[b.dataset.toggle] = !state[b.dataset.toggle];
      paintChips(); syncUrl(); rebuild();
    });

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

    function paintSelection() {
      graph.select(state.rel ? [state.rel.a, state.rel.b] : state.sel ? [state.sel] : []);
    }

    function renderPanel() {
      var narrow = U.isNarrow();
      panel.inner.innerHTML = state.rel ? relPanel(state.rel) : state.sel ? charPanel(chars.get(state.sel)) : introPanel();
      if (narrow && (state.rel || state.sel)) panel.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    panel.inner.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('[data-sel]'))) { select(el.dataset.sel); if (!U.isNarrow()) graph.centerOn(el.dataset.sel, Math.max(graph.scale(), 0.9)); return; }
      if ((el = e.target.closest('[data-rel]'))) { var r = book.relations.filter(function (x) { return x.id === el.dataset.rel; })[0]; if (r) selectRel(r); return; }
      if ((el = e.target.closest('[data-jump]'))) { t = parseInt(el.dataset.jump, 10); slider.set(t, 'silent'); syncUrl(); rebuild(); return; }
    });

    function famTies(id) {
      return book.relations.filter(function (r) { return (r.a === id || r.b === id) && UI.relTypeMeta(book, r.type).family; });
    }

    function charPanel(c) {
      var f = Q.familyOf(book, c.id);
      var ties = famTies(c.id).map(function (r) { return { rel: r, st: Q.relState(book, r, t) }; }).filter(function (x) { return x.st.started; });
      ties.sort(function (a, b) { return (a.st.ended - b.st.ended) || (b.st.tone - a.st.tone); });
      var children = book.relations.filter(function (r) { return parentOf(r) === c.id; }).map(function (r) { return r.parent === 'a' ? r.b : r.a; });
      var parents = book.relations.filter(function (r) { return r.parent && (r.parent === 'a' ? r.b : r.a) === c.id; }).map(function (r) { return parentOf(r); });
      return C.dossier({
        kicker: (f ? f.name : '家族图谱') + ' · 人物',
        titleHtml: U.esc(c.name),
        meta: (c.role ? UI.pill(c.role) : ''),
        actions: '<a class="btn" href="' + U.attr(L.router.entityHref(book.id, 'character', c.id)) + '">完整传记</a>' +
          '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'characters', { sel: c.id })) + '">在关系图中定位</a>',
        sections: [
          { title: '在家族中的位置', html: C.kv([
            parents.length ? { k: '长辈', v: parents.map(function (id) { return UI.link(book, 'character', id); }).join('、'), raw: true } : null,
            children.length ? { k: '子女', v: children.map(function (id) { return UI.link(book, 'character', id); }).join('、'), raw: true } : null,
            f ? { k: '家族', v: UI.link(book, 'family', f.id), raw: true } : null,
          ]) || UI.empty('数据里没有标注 TA 的家庭关系') },
          { titleHtml: '家庭关系 <span class="muted">· 此刻</span>', html: ties.length ? '<ul class="rel-list">' + ties.map(function (x) {
            var other = chars.get(Q.otherOf(x.rel, c.id));
            var m = UI.relTypeMeta(book, x.st.type);
            return '<li class="rel-item' + (x.st.ended ? ' ended' : '') + '"><button type="button" class="rel-btn" data-rel="' + U.attr(x.rel.id) + '">' + C.dot(m.color) + '<b>' + U.esc(other.name) + '</b><span class="rel-state">' + U.esc(x.st.state) + '</span>' + (m.secret ? UI.pill('不被承认', 'pill-alias') : C.tone(book, x.st.tone)) + '</button></li>';
          }).join('') + '</ul>' : UI.empty('此刻没有已开始的家庭关系') },
          c.summary ? { title: '人物定位', html: UI.rich(book, c.summary) } : null,
        ].filter(Boolean),
      });
    }

    function relPanel(rel) {
      var a = chars.get(rel.a), b = chars.get(rel.b);
      var st = Q.relState(book, rel, t);
      var m = UI.relTypeMeta(book, st.started ? st.type : rel.type);
      var hist = Q.relHistory(book, rel);
      return C.dossier({
        kicker: '家庭关系 · ' + m.label + (m.secret ? '（不被家族承认）' : ''),
        titleHtml: '<button type="button" class="namebtn" data-sel="' + U.attr(rel.a) + '">' + U.esc(a.name) + '</button><span class="rel-x">与</span><button type="button" class="namebtn" data-sel="' + U.attr(rel.b) + '">' + U.esc(b.name) + '</button>',
        meta: C.relType(book, m.id) + (st.started ? C.tone(book, st.tone) : UI.pill('尚未开始', 'pill-dim')),
        actions: '<a class="btn" href="' + U.attr(L.router.viewHref(book.id, 'characters', { rel: rel.id, t: t < endPos ? book.timeline[t].id : '' })) + '">在人物图谱中查看</a>',
        sections: [
          { title: '此刻', html: st.started ? '<p class="big-state">' + U.esc(st.state) + '</p>' + (st.entry && st.entry.note ? UI.rich(book, st.entry.note) : '') : UI.empty('这段关系到此时还没有开始') },
          { title: '关系历史', html: C.timeline(book, hist.map(function (h) {
            return { pos: h.pos, when: h.ev ? C.eventChip(book, h.ev, { cls: 'small' }) : '', head: '<b>' + U.esc(h.entry.state) + '</b> ' + C.tone(book, h.entry.tone == null ? 0 : h.entry.tone),
              body: UI.rich(book, h.entry.note || '') + (h.pos <= t ? '<button type="button" class="linkbtn" data-jump="' + h.pos + '">回到这一刻</button>' : '<span class="future-tag">尚未发生</span>') };
          }), t) },
        ],
      });
    }

    function introPanel() {
      return C.dossier({
        kicker: '家族图谱',
        title: '点一个人物，或点一条连线',
        sections: [
          { title: '收录的家族', html: C.kv(fams.map(function (f) { return { k: f.name, v: f.thesis || '', raw: false }; })) },
          { title: '怎样读这张图', html: '<ul class="howto"><li>每个家族排成一小块，标题下面是这一家的核心问题；同一块里越靠下辈分越低</li><li>跨块的连线意味着两个家族被婚姻、私情或血缘连在了一起</li><li>拖动上方的时间，可以看这段家庭关系在哪一刻出了变化</li></ul>' },
        ],
      });
    }

    function renderCards(shown) {
      cardsHost.innerHTML = '<div class="card-head"><div><h3>家族档案</h3><p class="muted">每个家族的核心问题与成员</p></div></div><div class="card-grid">' + shown.map(function (f) {
        return C.linkBox(L.router.entityHref(book.id, 'family', f.id), 'card entity-card', '<div class="kicker">' + U.esc(f.thesis || '') + '</div><h3>' + U.esc(f.name) + '</h3>' +
          (f.summary ? '<div class="card-text">' + UI.rich(book, f.summary) + '</div>' : '') +
          '<div class="chips">' + f._members.map(function (m) { var c = chars.get(m.id); return c ? '<span class="chip person">' + C.dot(UI.groupColor(book, c.group)) + U.esc(c.short || c.name) + '</span>' : ''; }).join('') + '</div>', '打开家族档案：' + f.name);
      }).join('') + '</div>';
    }

    /* ---------- 网址状态 ---------- */

    function syncUrl() {
      var p = {};
      if (t < endPos) p.t = book.timeline[t].id;
      if (state.fam !== 'all') p.fam = state.fam;
      if (state.sel) p.sel = state.sel;
      if (state.rel) p.rel = state.rel.id;
      if (!state.secrets) p.secrets = '0';
      try { history.replaceState(null, '', L.router.viewHref(book.id, 'families', p)); } catch (e) { /* 忽略 */ }
    }

    paintChips();
    rebuild();
    if (state.sel) graph.centerOn(state.sel, Math.max(graph.scale(), 0.9));
    else if (state.rel) graph.centerOn(state.rel.a, Math.max(graph.scale(), 0.9));
    else fitAll();

    return function cleanup() {};
  };
})(window.LKG = window.LKG || {});

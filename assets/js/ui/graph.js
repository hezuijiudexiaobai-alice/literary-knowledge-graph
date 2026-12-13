/* 文学知识图谱 · 图谱画布
 *
 * 一套画布同时服务人物图谱、事件图谱和家族图谱：
 *   - 滚轮缩放、拖动平移、拖动节点、双指捏合
 *   - 悬停高亮「它和它的邻居」，点击节点/连线交给视图处理
 *   - 键盘可达：Tab 到节点，回车选中，左右方向键在邻居之间移动
 */
(function (L) {
  'use strict';

  var U = L.util;

  // 从节点中心朝目标方向的射线与矩形边框的交点（让连线止于方框边缘）
  function rim(node, tx, ty, gap) {
    var dx = tx - node.x, dy = ty - node.y;
    var hw = node.w / 2 + gap, hh = node.h / 2 + gap;
    var t = Infinity;
    if (Math.abs(dx) > 1e-6) t = Math.min(t, hw / Math.abs(dx));
    if (Math.abs(dy) > 1e-6) t = Math.min(t, hh / Math.abs(dy));
    if (!isFinite(t)) t = 0;
    return { x: node.x + dx * t, y: node.y + dy * t };
  }

  L.graph = {
    create: function (container, opts) {
      opts = opts || {};
      var W = opts.width || 1400, H = opts.height || 950;
      var inst = (L.graph._n = (L.graph._n || 0) + 1);
      var svg = U.svg('svg', { class: 'lkg-graph', 'aria-label': opts.ariaLabel || '图谱', preserveAspectRatio: 'xMidYMid meet' });
      var defs = U.svg('defs');
      var world = U.svg('g', { class: 'world' });
      var gBg = U.svg('g', { class: 'bg-layer' });
      var gEdges = U.svg('g', { class: 'edges' });
      var gNodes = U.svg('g', { class: 'nodes' });
      world.appendChild(gBg);
      world.appendChild(gEdges);
      world.appendChild(gNodes);
      svg.appendChild(defs);
      svg.appendChild(world);
      container.appendChild(svg);

      var view = { s: 0.8, cx: W / 2, cy: H / 2, vb: { x: 0, y: 0, w: W, h: H } };
      var nodes = [], edges = [], nodeMap = new Map(), edgeMap = new Map();
      var markers = new Map();
      var hiId = null, hiEdge = null, selIds = [];
      var cleanups = [];

      function markerFor(color) {
        if (markers.has(color)) return markers.get(color);
        var id = 'mk' + inst + '-' + U.hash32(color).toString(36);
        var m = U.svg('marker', { id: id, viewBox: '0 0 12 10', refX: '11', refY: '5', markerWidth: '11', markerHeight: '9', orient: 'auto-start-reverse', markerUnits: 'userSpaceOnUse' });
        m.appendChild(U.svg('path', { d: 'M0,0 L12,5 L0,10 Z', fill: color }));
        defs.appendChild(m);
        markers.set(color, id);
        return id;
      }

      /* ---------- 视图变换 ---------- */

      function applyView() {
        var r = container.getBoundingClientRect();
        var cw = r.width || 1, ch = r.height || 1;
        var vw = cw / view.s, vh = ch / view.s;
        view.vb = { x: view.cx - vw / 2, y: view.cy - vh / 2, w: vw, h: vh };
        svg.setAttribute('viewBox', [view.vb.x, view.vb.y, vw, vh].map(function (v) { return Math.round(v * 100) / 100; }).join(' '));
        if (opts.onView) opts.onView(view.s);
      }

      function toWorld(clientX, clientY) {
        var r = svg.getBoundingClientRect();
        return {
          x: view.vb.x + (clientX - r.left) / (r.width || 1) * view.vb.w,
          y: view.vb.y + (clientY - r.top) / (r.height || 1) * view.vb.h,
        };
      }

      function zoomAt(factor, clientX, clientY) {
        var r = svg.getBoundingClientRect();
        if (clientX == null) { clientX = r.left + r.width / 2; clientY = r.top + r.height / 2; }
        var p = toWorld(clientX, clientY);
        var sx = clientX - (r.left + r.width / 2), sy = clientY - (r.top + r.height / 2);
        view.s = U.clamp(view.s * factor, opts.minScale || 0.15, opts.maxScale || 3);
        view.cx = p.x - sx / view.s;
        view.cy = p.y - sy / view.s;
        applyView();
      }

      function fit(pad, maxScale) {
        if (!nodes.length) return;
        var xs = nodes.map(function (n) { return n.x; }), ys = nodes.map(function (n) { return n.y; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        var padW = pad == null ? 170 : pad, padH = pad == null ? 130 : pad;
        var r = container.getBoundingClientRect();
        var s = Math.min((r.width || 1) / (x1 - x0 + padW), (r.height || 1) / (y1 - y0 + padH), maxScale || 1.15);
        view.s = Math.max(s, opts.minScale || 0.15);
        view.cx = (x0 + x1) / 2;
        view.cy = (y0 + y1) / 2;
        applyView();
      }

      /* ---------- 渲染 ---------- */

      function sizeOf(node) {
        var s = opts.nodeSize ? opts.nodeSize(node) : { w: 150, h: 56 };
        node.w = s.w; node.h = s.h;
        return s;
      }

      function drawNode(node) {
        var g = U.svg('g', { class: 'node ' + (node.cls || ''), 'data-id': node.id, tabindex: '0', role: 'button', 'aria-label': node.aria || node.label, transform: 'translate(' + node.x + ',' + node.y + ')' });
        if (opts.renderNode) opts.renderNode(g, node);
        else {
          g.appendChild(U.svg('rect', { x: -node.w / 2, y: -node.h / 2, width: node.w, height: node.h, rx: '14', ry: '14', fill: node.color, stroke: node.color }));
          g.appendChild(U.svg('text', { class: 'label', y: node.sub ? '-3' : '6', 'text-anchor': 'middle' }, node.label));
          if (node.sub) g.appendChild(U.svg('text', { class: 'sub', y: '15', 'text-anchor': 'middle' }, node.sub));
        }
        node.g = g;
        gNodes.appendChild(g);
      }

      function drawEdge(e) {
        var g = U.svg('g', { class: 'edge' + (e.cls ? ' ' + e.cls : ''), 'data-id': e.id, 'data-a': e.a, 'data-b': e.b });
        var common = { fill: 'none', stroke: e.color || '#9db1cc', 'stroke-width': e.width || 2 };
        var hit = U.svg('path', { class: 'hit', fill: 'none', stroke: 'rgba(0,0,0,0)', 'stroke-width': '18', 'pointer-events': 'stroke' });
        var attrs = {};
        Object.keys(common).forEach(function (k) { attrs[k] = common[k]; });
        if (e.dashed) attrs['stroke-dasharray'] = '7 6';
        // 方向：ab = 箭头指向 b，ba = 箭头指向 a，both = 双向，none = 无方向
        if (e.dir === 'ab' || e.dir === 'both') attrs['marker-end'] = 'url(#' + markerFor(e.color || '#9db1cc') + ')';
        if (e.dir === 'ba' || e.dir === 'both') attrs['marker-start'] = 'url(#' + markerFor(e.color || '#9db1cc') + ')';
        var line = U.svg('path', attrs);
        var label = U.svg('text', { class: 'edge-label', 'text-anchor': 'middle' }, e.label || '');
        g.appendChild(hit);
        g.appendChild(line);
        g.appendChild(label);
        e.g = g; e.line = line; e.hit = hit; e.labelEl = label;
        gEdges.appendChild(g);
      }

      // 直线：止于两个方框的边缘；curve:'v'：从上面一个节点的底部出发、弧线进入下面一个节点的顶部（事件图谱用）
      function edgePath(e, a, b) {
        var ga = e.dir === 'ba' || e.dir === 'both' ? 13 : 5;
        var gb = e.dir === 'ab' || e.dir === 'both' ? 13 : 5;
        var pa, pb, d;
        if (e.curve === 'v') {
          pa = { x: a.x, y: a.y + a.h / 2 + 5 };
          pb = { x: b.x, y: b.y - b.h / 2 - gb };
          var dy = Math.max(46, Math.abs(pb.y - pa.y) * 0.55);
          d = 'M' + pa.x.toFixed(1) + ',' + pa.y.toFixed(1) + ' C' + pa.x.toFixed(1) + ',' + (pa.y + dy).toFixed(1) + ' ' + pb.x.toFixed(1) + ',' + (pb.y - dy).toFixed(1) + ' ' + pb.x.toFixed(1) + ',' + pb.y.toFixed(1);
        } else {
          pa = rim(a, b.x, b.y, ga);
          pb = rim(b, a.x, a.y, gb);
          d = 'M' + pa.x.toFixed(1) + ',' + pa.y.toFixed(1) + ' L' + pb.x.toFixed(1) + ',' + pb.y.toFixed(1);
        }
        e.labelEl.setAttribute('x', ((pa.x + pb.x) / 2).toFixed(1));
        e.labelEl.setAttribute('y', ((pa.y + pb.y) / 2 - 6).toFixed(1));
        return d;
      }

      function updateEdge(e) {
        var a = nodeMap.get(e.a), b = nodeMap.get(e.b);
        if (!a || !b) return;
        var d = edgePath(e, a, b);
        e.line.setAttribute('d', d);
        e.hit.setAttribute('d', d);
      }

      function updateAllEdges() { edges.forEach(updateEdge); }

      function paint() {
        svg.classList.toggle('has-hi', !!(hiId || hiEdge));
        // 连线上的文字只在看得清的时候出现：单指某一条连线，或者所指节点的连线不多（多了会叠成一团）
        var degOf = function (id) { var n = nodeMap.get(id); return n && n._nb ? n._nb.size : 0; };
        var showHover = !!hiId && !hiEdge && degOf(hiId) <= 5;
        var showSel = selIds.length === 1 && degOf(selIds[0]) <= 5;
        nodes.forEach(function (n) {
          var on = (!!hiId && (n.id === hiId || !!(n._nb && n._nb.has(hiId)))) || (!!hiEdge && (hiEdge.a === n.id || hiEdge.b === n.id));
          n.g.classList.toggle('hi', on);
          n.g.classList.toggle('dim', !!(hiId || hiEdge) && !on);
          n.g.classList.toggle('sel', selIds.indexOf(n.id) >= 0);
        });
        edges.forEach(function (e) {
          var on = (!!hiId && (e.a === hiId || e.b === hiId)) || e === hiEdge;
          var both = selIds.indexOf(e.a) >= 0 && selIds.indexOf(e.b) >= 0;
          var near = !both && (selIds.indexOf(e.a) >= 0 || selIds.indexOf(e.b) >= 0);
          e.g.classList.toggle('hi', on);
          e.g.classList.toggle('dim', !!(hiId || hiEdge) && !on);
          // sel：正好连接被选中的两个节点；near：连着其中一个
          e.g.classList.toggle('sel', both);
          e.g.classList.toggle('near', near);
          e.g.classList.toggle('lbl', e === hiEdge || (both && selIds.length === 2) || (showHover && on) || (showSel && near));
        });
      }

      /* ---------- 指针交互 ---------- */

      var drag = null, pointers = new Map(), pinch = null;

      function nodeFromEvent(e) {
        var g = e.target.closest && e.target.closest('.node');
        return g ? nodeMap.get(g.dataset.id) : null;
      }

      svg.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        var node = nodeFromEvent(e);
        var w = toWorld(e.clientX, e.clientY);
        if (pointers.size === 2) {
          var pts = Array.from(pointers.values());
          pinch = { d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), s0: view.s, cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2, vcx: view.cx, vcy: view.cy };
          drag = null;
          return;
        }
        if (node) drag = { type: 'node', node: node, dx: node.x - w.x, dy: node.y - w.y, sx: e.clientX, sy: e.clientY, moved: false };
        else {
          var ez = zoneOf(e.target);
          if (ez && ez.classList.contains('edge')) drag = { type: 'edge', edge: edgeMap.get(ez.dataset.id), sx: e.clientX, sy: e.clientY, moved: false };
          else drag = { type: 'pan', sx: e.clientX, sy: e.clientY, cx: view.cx, cy: view.cy, moved: false };
        }
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* 某些环境不支持捕获 */ }
      });

      svg.addEventListener('pointermove', function (e) {
        if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pointers.size >= 2) {
          var pts = Array.from(pointers.values());
          var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
          view.s = U.clamp(pinch.s0 * (d / (pinch.d0 || 1)), opts.minScale || 0.15, opts.maxScale || 3);
          view.cx = pinch.vcx - (mx - pinch.cx) / view.s;
          view.cy = pinch.vcy - (my - pinch.cy) / view.s;
          applyView();
          return;
        }
        if (!drag) return;
        var moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4;
        if (moved) drag.moved = true;
        var w = toWorld(e.clientX, e.clientY);
        if (drag.type === 'node') {
          if (!drag.moved) return;
          drag.node.x = w.x + drag.dx;
          drag.node.y = w.y + drag.dy;
          drag.node.g.setAttribute('transform', 'translate(' + drag.node.x + ',' + drag.node.y + ')');
          edges.forEach(function (ed) { if (ed.a === drag.node.id || ed.b === drag.node.id) updateEdge(ed); });
        } else if (drag.moved) {
          var r = svg.getBoundingClientRect();
          view.cx = drag.cx - (e.clientX - drag.sx) / view.s;
          view.cy = drag.cy - (e.clientY - drag.sy) / view.s;
          applyView();
        }
      });

      function endPointer(e) {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinch = null;
        if (drag && !drag.moved) {
          if (drag.type === 'node') {
            if (opts.onNodeClick) opts.onNodeClick(drag.node, e);
          } else if (drag.type === 'edge') {
            if (opts.onEdgeClick) opts.onEdgeClick(drag.edge, e);
          } else if (opts.onBackgroundClick) opts.onBackgroundClick(e);
        }
        drag = null;
      }
      svg.addEventListener('pointerup', endPointer);
      svg.addEventListener('pointercancel', function (e) { pointers.delete(e.pointerId); pinch = null; drag = null; });

      svg.addEventListener('wheel', function (e) {
        e.preventDefault();
        var factor = Math.exp(-e.deltaY * 0.0016);
        zoomAt(factor, e.clientX, e.clientY);
      }, { passive: false });

      // 悬停：只在真正的鼠标上生效，避免触摸时误触
      function zoneOf(el) {
        if (!el || !el.closest) return null;
        return el.closest('.edge') || el.closest('.node') || null;
      }
      svg.addEventListener('pointerover', function (e) {
        if (e.pointerType !== 'mouse') return;
        var z = zoneOf(e.target);
        if (!z) return;
        if (z.classList.contains('edge')) {
          var ed = edgeMap.get(z.dataset.id);
          if (!ed) return;
          hiEdge = ed;
          paint();
          if (opts.tipEdge) L.ui.tip(opts.tipEdge(ed), e.clientX, e.clientY);
          if (opts.onEdgeHover) opts.onEdgeHover(ed, e);
        } else {
          var nd = nodeMap.get(z.dataset.id);
          if (!nd) return;
          hiEdge = null;
          setHover(nd.id);
          if (opts.tipNode) L.ui.tip(opts.tipNode(nd), e.clientX, e.clientY);
        }
      });
      svg.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || drag) return;
        L.ui.moveTip(e.clientX, e.clientY);
      });
      svg.addEventListener('pointerout', function (e) {
        if (e.pointerType !== 'mouse') return;
        var from = zoneOf(e.target), to = zoneOf(e.relatedTarget);
        if (from !== to) {
          L.ui.hideTip();
          if (!to) { setHover(null); hiEdge = null; paint(); }
        }
      });
      svg.addEventListener('pointerleave', function () { L.ui.hideTip(); hiEdge = null; setHover(null); });

      // 键盘：回车选中，左右方向键在邻居间移动
      gNodes.addEventListener('keydown', function (e) {
        var g = e.target.closest('.node');
        if (!g) return;
        var node = nodeMap.get(g.dataset.id);
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (opts.onNodeClick) opts.onNodeClick(node, e); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var nb = node._nb ? Array.from(node._nb) : [];
          if (!nb.length) return;
          e.preventDefault();
          var at = nb.indexOf(hiId);
          var next = nb[(at + (e.key === 'ArrowRight' ? 1 : nb.length - 1)) % nb.length];
          var ng = nodeMap.get(next);
          if (ng) { setHover(next); ng.g.focus(); if (opts.onHover) opts.onHover(ng); }
        }
      });

      function onResize() { applyView(); }
      window.addEventListener('resize', onResize);
      var ro = window.ResizeObserver ? new ResizeObserver(function () { applyView(); }) : null;
      if (ro) ro.observe(container);

      function setHover(id) {
        hiId = id;
        paint();
      }

      /* ---------- 对外接口 ---------- */

      var api = {
        svg: svg,
        nodes: nodes,
        edges: edges,
        setData: function (data) {
          gNodes.innerHTML = '';
          gEdges.innerHTML = '';
          nodes.length = 0; edges.length = 0;
          nodeMap.clear(); edgeMap.clear();
          (data.nodes || []).forEach(function (n) {
            var node = Object.assign({}, n);
            sizeOf(node);
            node._nb = new Set();
            nodes.push(node);
            nodeMap.set(node.id, node);
          });
          // 连线对象按引用保存：视图可以随时改写它的颜色、方向、样式，然后重新渲染
          (data.edges || []).forEach(function (e, i) {
            if (!nodeMap.has(e.a) || !nodeMap.has(e.b)) return;
            if (e.id == null) e.id = 'e' + i;
            if (e.dir == null) e.dir = 'none';
            edges.push(e);
            edgeMap.set(e.id, e);
            nodeMap.get(e.a)._nb.add(e.b);
            nodeMap.get(e.b)._nb.add(e.a);
          });
          nodes.forEach(function (n) {
            var deg = n._nb.size;
            n.tier = deg >= (opts.tier1 || 8) ? 1 : deg >= (opts.tier2 || 3) ? 2 : 3;
            if (n.tier == null) n.tier = 3;
            sizeOf(n);
          });
          return api;
        },
        layout: function (opt) {
          var links = edges.filter(function (e) { return !e.latent && !e.ghost; }).map(function (e) { return { a: e.a, b: e.b, strength: e.strength || 1, len: e.len || 1 }; });
          L.layout.force(nodes, links, Object.assign({ width: W, height: H }, opt));
          nodes.forEach(function (n) { n.x0 = n.x; n.y0 = n.y; });
          return api;
        },
        render: function () {
          gNodes.innerHTML = '';
          gEdges.innerHTML = '';
          nodes.forEach(function (n) { drawNode(n); });
          edges.forEach(function (e) { drawEdge(e); });
          updateAllEdges();
          paint();
          return api;
        },
        applyLayout: function () {
          nodes.forEach(function (n) { if (n.g) n.g.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')'); });
          updateAllEdges();
          return api;
        },
        hide: function (id, hidden) {
          var n = nodeMap.get(id);
          if (n && n.g) n.g.classList.toggle('hidden', !!hidden);
          return api;
        },
        hideEdge: function (id, hidden) {
          var e = edgeMap.get(id);
          if (e && e.g) e.g.classList.toggle('hidden', !!hidden);
          return api;
        },
        hover: setHover,
        select: function (ids) {
          selIds = (ids || []).filter(Boolean);
          paint();
          return api;
        },
        centerOn: function (id, scale) {
          var n = nodeMap.get(id);
          if (!n) return api;
          if (scale) view.s = U.clamp(scale, opts.minScale || 0.15, opts.maxScale || 3);
          view.cx = n.x; view.cy = n.y;
          applyView();
          return api;
        },
        zoom: zoomAt,
        zoomBy: function (factor) { zoomAt(factor); return api; },
        fit: fit,
        node: function (id) { return nodeMap.get(id); },
        nodeEl: function (id) { var n = nodeMap.get(id); return n ? n.g : null; },
        edgeEl: function (id) { var e = edgeMap.get(id); return e ? e.g : null; },
        // 背景层：阶段色带、泳道标题、参考线（跟随画布一起缩放平移）
        setBackground: function (items) {
          gBg.innerHTML = '';
          (items || []).forEach(function (it) {
            if (it.type === 'band') {
              gBg.appendChild(U.svg('rect', { x: -4000, y: it.y0, width: W + 8000, height: Math.max(0, it.y1 - it.y0), fill: it.color || 'rgba(255,255,255,0.028)' }));
              if (it.label) gBg.appendChild(U.svg('text', { class: 'band-label', x: 18, y: it.y0 + 26 }, it.label));
              if (it.sub) gBg.appendChild(U.svg('text', { class: 'band-sub', x: 18, y: it.y0 + 46 }, it.sub));
            } else if (it.type === 'head') {
              gBg.appendChild(U.svg('text', { class: 'lane-head', x: it.x, y: it.y, 'text-anchor': 'middle', style: '--c:' + it.color }, it.label));
              if (it.sub) gBg.appendChild(U.svg('text', { class: 'lane-sub', x: it.x, y: it.y + 22, 'text-anchor': 'middle' }, it.sub));
            } else if (it.type === 'line') {
              gBg.appendChild(U.svg('line', { class: 'guide', x1: it.x0 == null ? 0 : it.x0, x2: it.x1 == null ? W : it.x1, y1: it.y, y2: it.y }));
            } else if (it.type === 'sep') {
              gBg.appendChild(U.svg('line', { class: 'lane-sep', x1: it.x, x2: it.x, y1: it.y0 == null ? 0 : it.y0, y2: it.y1 == null ? H : it.y1 }));
            }
          });
          return api;
        },
        setView: function (v) {
          if (v && v.s) view.s = U.clamp(v.s, opts.minScale || 0.15, opts.maxScale || 3);
          if (v && v.cx != null) view.cx = v.cx;
          if (v && v.cy != null) view.cy = v.cy;
          applyView();
          return api;
        },
        // 让画布的横向正好放下整个世界宽度
        fitWidth: function (cy) {
          var r = container.getBoundingClientRect();
          view.s = U.clamp((r.width || 1) / W, opts.minScale || 0.15, opts.maxScale || 3);
          view.cx = W / 2;
          view.cy = cy == null ? (r.height || 1) / 2 / view.s : cy;
          applyView();
          return api;
        },
        size: function () { return { width: W, height: H }; },
        scrollEdge: function (id, where) {
          var n = nodeMap.get(id);
          if (!n) return api;
          var r = container.getBoundingClientRect();
          var top = view.cy - (r.height || 1) / 2 / view.s;
          var bottom = view.cy + (r.height || 1) / 2 / view.s;
          var pad = 110;
          if (where === 'top' || n.y - pad < top) view.cy = n.y - pad + (r.height || 1) / 2 / view.s;
          else if (n.y + pad > bottom) view.cy = n.y + pad - (r.height || 1) / 2 / view.s;
          applyView();
          return api;
        },
        scale: function () { return view.s; },
        destroy: function () {
          window.removeEventListener('resize', onResize);
          if (ro) ro.disconnect();
          cleanups.forEach(function (fn) { fn(); });
          container.innerHTML = '';
        },
        onCleanup: function (fn) { cleanups.push(fn); },
      };
      applyView();
      return api;
    },
  };
})(window.LKG = window.LKG || {});

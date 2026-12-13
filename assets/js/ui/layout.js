/* 文学知识图谱 · 力导向布局（纯计算，不依赖 DOM）
 *
 * 节点是有宽高的矩形（里面要放人名），所以除了常规的「相互排斥 + 连线拉伸」，
 * 最后还会专门做一轮矩形防重叠，保证标签不压在一起。
 * 相同输入必然得到相同输出，布局可以复现。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var Lay = L.layout = {};

  // 根据标签长度估算节点宽度：中日韩字符约等于一个字号，其它字符约 0.58 个字号
  Lay.measure = function (label, fontSize, padX, minW, maxW) {
    var w = 0;
    var s = String(label || '');
    for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2E7F ? fontSize : fontSize * 0.58;
    return U.clamp(Math.ceil(w + (padX == null ? 28 : padX)), minW || 72, maxW || 320);
  };

  // 把放不下的标签折成几行：优先在标点处断开，没有标点就从中间断；行数不够时最后一行用省略号
  Lay.wrap = function (label, maxChars, maxLines) {
    var chars = Array.from(String(label == null ? '' : label));
    maxLines = maxLines || 3;
    var cw = function (ch) { return ch.charCodeAt(0) > 0x2E7F ? 1 : 0.58; };
    var OPEN = '：:，,、·—－「《（(；; ';
    var CLOSE = '，,、；;）)」';
    var lines = [], start = 0;
    while (start < chars.length) {
      var w = 0, end = start, cut = -1;
      while (end < chars.length) {
        w += cw(chars[end]);
        if (w > maxChars) break;
        end++;
        if (OPEN.indexOf(chars[end - 1]) >= 0 && end - start >= maxChars * 0.35) cut = end;
      }
      if (end >= chars.length) { lines.push(chars.slice(start).join('')); break; }
      if (lines.length === maxLines - 1) {
        // 最后一行：放多少算多少，后面接省略号
        var room = maxChars - 1, k = start;
        w = 0;
        while (k < chars.length && w + cw(chars[k]) <= room) { w += cw(chars[k]); k++; }
        lines.push(chars.slice(start, Math.max(k, start + 1)).join('') + '…');
        break;
      }
      if (cut < 0) cut = Math.max(end, start + 1);
      lines.push(chars.slice(start, cut).join(''));
      start = cut;
      // 收尾的标点不要落到下一行开头
      while (start < chars.length && CLOSE.indexOf(chars[start]) >= 0) { lines[lines.length - 1] += chars[start]; start++; }
    }
    return lines.length ? lines : [''];
  };

  function overlap(a, b) {
    var ox = (a.w + b.w) / 2 + 10 - Math.abs(a.x - b.x);
    var oy = (a.h + b.h) / 2 + 10 - Math.abs(a.y - b.y);
    return { x: ox, y: oy };
  }

  // 矩形防重叠：沿重叠较小的方向把两个节点推开
  Lay.collide = function (nodes, passes) {
    for (var p = 0; p < (passes || 40); p++) {
      var moved = false;
      for (var i = 0; i < nodes.length; i++) {
        for (var j = i + 1; j < nodes.length; j++) {
          var a = nodes[i], b = nodes[j];
          var o = overlap(a, b);
          if (o.x <= 0 || o.y <= 0) continue;
          moved = true;
          if (o.x < o.y) {
            var s = a.x <= b.x ? 1 : -1;
            a.x -= (o.x / 2) * s; b.x += (o.x / 2) * s;
          } else {
            var s2 = a.y <= b.y ? 1 : -1;
            a.y -= (o.y / 2) * s2; b.y += (o.y / 2) * s2;
          }
        }
      }
      if (!moved) break;
    }
    return nodes;
  };

  /* opt:
   *   width, height, padding      画布与边距
   *   charge                     斥力强度（越大越松散）
   *   linkDistance               连线理想长度，可以是数字或 fn(link)
   *   spring                     连线弹性
   *   gravity                    向中心的引力
   *   anchor                     把节点拉向初始位置 (x0,y0) 的强度，用于让不同时刻的图保持稳定
   *   fixX                       为 true 时节点的 x 固定在 x0（事件图谱按时间从左到右排）
   *   iterations, seed
   */
  Lay.force = function (nodes, links, opt) {
    opt = opt || {};
    var W = opt.width || 1400, H = opt.height || 950, pad = opt.padding || 70;
    var iters = opt.iterations || 420;
    var rnd = U.rng(opt.seed || 11);
    var n = nodes.length;
    if (!n) return nodes;

    nodes.forEach(function (nd, i) {
      if (nd.x0 != null) { nd.x = nd.x0; nd.y = nd.y0; }
      else {
        var a = i / n * Math.PI * 2 + rnd() * 0.5;
        var r = 0.3 + rnd() * 0.25;
        nd.x = W / 2 + Math.cos(a) * W * r;
        nd.y = H / 2 + Math.sin(a) * H * r;
      }
      if (nd.y0 == null && nd.x0 != null) nd.y = nd.y0 = H / 2;
    });

    var Q = opt.charge == null ? 260000 : opt.charge;
    var spring = opt.spring == null ? 0.03 : opt.spring;
    var gravity = opt.gravity == null ? 0.02 : opt.gravity;
    var anchor = opt.anchor || 0;
    var fixX = !!opt.fixX;
    var linkDist = typeof opt.linkDistance === 'function' ? opt.linkDistance : function () { return opt.linkDistance || 210; };
    var idx = new Map();
    nodes.forEach(function (nd, i) { idx.set(nd.id, i); });

    for (var it = 0; it < iters; it++) {
      var temp = Math.pow(1 - it / iters, 0.8);
      var fx = new Float64Array(n), fy = new Float64Array(n);

      for (var i = 0; i < n; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < n; j++) {
          var b = nodes[j];
          var dx = b.x - a.x, dy = b.y - a.y;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.5;
          // 用「矩形之间的空隙」代替中心距，离得近时排斥迅速变大
          var ox = Math.abs(dx) - (a.w + b.w) / 2, oy = Math.abs(dy) - (a.h + b.h) / 2;
          var gapV = Math.sqrt(Math.max(ox, 0) * Math.max(ox, 0) + Math.max(oy, 0) * Math.max(oy, 0));
          if (ox < 0 && oy < 0) gapV = -Math.min(-ox, -oy);
          var d = gapV + 90;
          var f = Q / (d * d) * (a.rep || 1) * (b.rep || 1);
          f = Math.min(f, 60);
          var ux = dx / dist, uy = dy / dist;
          fx[i] -= ux * f; fy[i] -= uy * f;
          fx[j] += ux * f; fy[j] += uy * f;
        }
      }

      links.forEach(function (lk) {
        var ia = idx.get(lk.a), ib = idx.get(lk.b);
        if (ia == null || ib == null) return;
        var a = nodes[ia], b = nodes[ib];
        var dx = b.x - a.x, dy = b.y - a.y;
        var dist = Math.sqrt(dx * dx + dy * dy) || 0.5;
        var want = linkDist(lk) * (lk.len || 1);
        var f = (dist - want) * spring * (lk.strength || 1);
        var ux = dx / dist, uy = dy / dist;
        fx[ia] += ux * f; fy[ia] += uy * f;
        fx[ib] -= ux * f; fy[ib] -= uy * f;
      });

      for (var k = 0; k < n; k++) {
        var nd = nodes[k];
        var mass = nd.mass || 1;
        fx[k] += (W / 2 - nd.x) * gravity;
        fy[k] += (H / 2 - nd.y) * gravity;
        if (anchor && nd.x0 != null) {
          fx[k] += (nd.x0 - nd.x) * anchor;
          fy[k] += (nd.y0 - nd.y) * anchor;
        }
        var step = 14 * temp;
        var mx = U.clamp(fx[k] * temp, -step, step) / mass;
        var my = U.clamp(fy[k] * temp, -step, step) / mass;
        nd.x += mx; nd.y += my;
        nd.x = U.clamp(nd.x, pad, W - pad);
        nd.y = U.clamp(nd.y, pad, H - pad);
        if (fixX && nd.x0 != null) nd.x = nd.x0;
      }
    }

    Lay.collide(nodes, 60);
    nodes.forEach(function (nd) {
      nd.x = U.clamp(nd.x, pad, W - pad);
      nd.y = U.clamp(nd.y, pad, H - pad);
      if (fixX && nd.x0 != null) nd.x = nd.x0;
    });
    return nodes;
  };
})(window.LKG = window.LKG || {});

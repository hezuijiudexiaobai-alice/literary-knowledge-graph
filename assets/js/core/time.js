/* 文学知识图谱 · 时间模型
 *
 * 每个事件落在某个「阶段」(phase) 上，可带一个尽可能精确的日期。
 * 装配时给所有事件排好序，得到一个 0..N-1 的「时间位置」。
 * 任何「时刻」都可以用一个事件 id、阶段 id 或位置数字来表达，
 * 关系变化、信息传播都以事件为锚点，所以全书共用一条时间轴。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var T = L.time = {};

  function phaseIndex(book, id) {
    var phases = book.phases;
    for (var i = 0; i < phases.length; i++) if (phases[i].id === id) return i;
    return -1;
  }

  T.build = function (book) {
    var phases = arr(book.meta.phases).slice();
    U.sortBy(phases, function (p) { return p.order == null ? 0 : p.order; })
      .forEach(function (p, i) { p.idx = i; });
    book.phases = phases;

    var rows = book.events.map(function (e, i) {
      return { e: e, i: i, ph: phaseIndex(book, e.phase), dk: U.dateKey(e.date), od: e.order == null ? 0 : e.order };
    });
    rows.sort(function (a, b) {
      if (a.ph !== b.ph) return a.ph - b.ph;
      if (a.dk !== b.dk) return a.dk < b.dk ? -1 : 1;
      if (a.od !== b.od) return a.od - b.od;
      return a.i - b.i;
    });
    rows.forEach(function (r, pos) { r.e._pos = pos; });
    book.timeline = rows.map(function (r) { return r.e; });

    phases.forEach(function (p) { p._from = Infinity; p._to = -Infinity; });
    book.timeline.forEach(function (e) {
      var p = book.phases[e.phase ? phaseIndex(book, e.phase) : -1];
      if (p) {
        p._from = Math.min(p._from, e._pos);
        p._to = Math.max(p._to, e._pos);
      }
    });
    // 没有事件的阶段也给出可用的区间，保证时间滑杆不出现空档
    var prevTo = -1;
    phases.forEach(function (p) {
      if (p._from === Infinity) { p._from = prevTo + 1; p._to = prevTo; }
      prevTo = Math.max(prevTo, p._to);
    });
    if (book.timeline.length) {
      book.dateMin = book.timeline[0].date || '';
      book.dateMax = book.timeline[book.timeline.length - 1].date || '';
    } else {
      book.dateMin = book.dateMax = '';
    }
  };

  function arr(v) { return Array.isArray(v) ? v : []; }

  T.end = function (book) { return book.events.length ? book.events.length - 1 : -1; };

  T.phaseOf = function (book, ev) {
    var i = ev && ev.phase ? phaseIndex(book, ev.phase) : -1;
    return i >= 0 ? book.phases[i] : null;
  };

  T.phaseById = function (book, id) {
    var phases = book.phases;
    for (var i = 0; i < phases.length; i++) if (phases[i].id === id) return phases[i];
    return null;
  };

  // 把任意「时刻引用」解析成时间位置：数字 / 事件 id / 阶段 id / 'start' / 'end'
  T.posOf = function (book, ref) {
    if (ref == null || ref === '') return T.end(book);
    if (typeof ref === 'number') return ref;
    if (ref === 'end') return T.end(book);
    if (ref === 'start') return -1;
    var ev = book.maps.event.get(ref);
    if (ev) return ev._pos;
    var p = T.phaseById(book, ref);
    if (p) return p._to;
    return T.end(book);
  };

  // 时间位置对应的可读标签
  T.describe = function (book, tPos) {
    var ev = book.timeline[U.clamp(tPos, 0, Math.max(0, T.end(book)))];
    if (!ev) return { label: '', phase: null };
    return { label: ev.dateLabel || U.fmtDate(ev.date) || '时间不详', phase: T.phaseOf(book, ev), event: ev };
  };

  // 某事件相对时刻的位置：之前 / 当时 / 之后
  T.relation = function (book, ev, tPos) {
    if (ev._pos < tPos) return 'past';
    if (ev._pos === tPos) return 'now';
    return 'future';
  };
})(window.LKG = window.LKG || {});

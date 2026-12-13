/* 文学知识图谱 · 时间滑杆
 *
 * 人物图谱、事件图谱、信息流共用同一个「时刻」：
 * 把全书分成若干阶段，点阶段（或在下拉里定位到具体事件）即可回到那一刻，
 * 查看「当时」的关系和「当时」谁知道什么。
 */
(function (L) {
  'use strict';

  var U = L.util;

  function phaseAt(book, tPos) {
    var phases = book.phases;
    for (var i = 0; i < phases.length; i++) if (tPos <= phases[i]._to) return phases[i];
    return phases[phases.length - 1] || null;
  }
  L.ui.phaseAt = phaseAt;

  L.ui.timeslider = function (book, opts) {
    opts = opts || {};
    var value = opts.value == null ? L.time.end(book) : opts.value;
    var root = U.el('div.timeslider', { role: 'group', 'aria-label': '故事时间' });
    var prev = U.el('button.ts-btn', { type: 'button', 'aria-label': '上一个阶段', title: '上一个阶段', html: L.ui.icon('prev') });
    var next = U.el('button.ts-btn', { type: 'button', 'aria-label': '下一个阶段', title: '下一个阶段', html: L.ui.icon('next') });
    var track = U.el('div.ts-track', { tabindex: '0', role: 'slider', 'aria-label': '故事阶段', 'aria-valuemin': '1' });
    var select = U.el('select.field.ts-select', { 'aria-label': '定位到具体事件' });
    var caption = U.el('div.ts-caption');

    var segs = book.phases.map(function (p) {
      // 阶段在轨道上的宽度与其中的事件数量成正比，一眼能看出哪一段剧情最密集
      var seg = U.el('div.ts-seg', { dataset: { phase: p.id }, style: { flexGrow: String(Math.max(1, p._to - p._from + 1)), flexBasis: '0' },
        title: (p.when || p.start || '') + (p.summary ? '\n' + p.summary : '') },
        U.el('span.ts-dot'), U.el('span.ts-label', { text: p.short || p.label }));
      seg.addEventListener('click', function () { set(L.time.posOf(book, p.id), 'phase'); });
      return seg;
    });
    segs.forEach(function (s) { track.appendChild(s); });

    book.phases.forEach(function (p) {
      var group = U.el('optgroup', { label: p.label });
      book.timeline.forEach(function (ev) {
        if (ev.phase !== p.id) return;
        group.appendChild(U.el('option', { value: String(ev._pos), text: '第' + (ev.chapters && ev.chapters.length ? ev.chapters[0] + '章 · ' : '') + ev.name }));
      });
      select.appendChild(group);
    });
    select.appendChild(U.el('option', { value: 'end', text: '—— 故事结束（全部）——' }));

    function set(v, how) {
      value = U.clamp(typeof v === 'number' ? v : L.time.posOf(book, v), 0, L.time.end(book));
      paint();
      if (opts.onChange && how !== 'silent') opts.onChange(value, how);
    }

    function paint() {
      var at = phaseAt(book, value);
      track.setAttribute('aria-valuenow', at ? String(at.idx + 1) : '1');
      track.setAttribute('aria-valuetext', at ? at.label : '');
      track.setAttribute('aria-valuemax', String(book.phases.length));
      segs.forEach(function (s, i) {
        s.classList.toggle('on', !!at && i === at.idx);
        s.classList.toggle('past', !!at && i < at.idx);
      });
      if (String(value) !== select.value) select.value = String(value);
      var ev = book.timeline[value];
      var last = value >= L.time.end(book);
      caption.innerHTML = '<b>当前时刻</b> ' + U.esc(ev ? (ev.dateLabel || U.fmtDate(ev.date) || '时间不详') : '') +
        ' · ' + U.esc(at ? at.label : '') + ' <span class="muted">（第 ' + (at ? at.idx + 1 : 1) + '/' + book.phases.length + ' 阶段' +
        (last ? '，故事结束' : '') + '）</span>';
    }

    // 上一步/下一步：在阶段内部时先回到该阶段的开头，再跳到相邻阶段的结尾
    prev.addEventListener('click', function () {
      var at = phaseAt(book, value);
      if (!at) return;
      if (value > at._from) return set(at._from, 'phase');
      for (var i = at.idx - 1; i >= 0; i--) if (book.phases[i]._to >= book.phases[i]._from) return set(book.phases[i]._to, 'phase');
    });
    next.addEventListener('click', function () {
      var at = phaseAt(book, value);
      if (!at) return;
      if (value < at._to) return set(at._to, 'phase');
      for (var i = at.idx + 1; i < book.phases.length; i++) if (book.phases[i]._to >= book.phases[i]._from) return set(book.phases[i]._to, 'phase');
    });
    select.addEventListener('change', function () {
      set(select.value === 'end' ? L.time.end(book) : parseInt(select.value, 10), 'event');
    });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    });

    root.appendChild(prev);
    root.appendChild(track);
    root.appendChild(next);
    root.appendChild(select);
    root.appendChild(caption);
    paint();

    return {
      el: root,
      get: function () { return value; },
      set: set,
    };
  };
})(window.LKG = window.LKG || {});

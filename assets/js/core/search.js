/* 文学知识图谱 · 联合搜索
 *
 * 人物、事件、主题、秘密、家族、决策、章节以及读者自己的笔记，共用一个搜索框。
 * 中文按子串匹配，多个关键词之间取「同时命中」。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var SR = L.search = {};

  function textOf(v) { return typeof v === 'string' ? v : v && typeof v === 'object' ? (v.text || '') : ''; }
  function join(v) { return Array.isArray(v) ? v.map(function (x) { return typeof x === 'string' ? x : textOf(x) || (x && x.note) || ''; }).join(' ') : textOf(v); }

  SR.build = function (book) {
    var idx = [];
    function add(type, e, label, aliases, hay, boost) {
      idx.push({ type: type, entity: e, label: label, aliases: aliases || [], hay: U.lc(label + ' ' + (aliases || []).join(' ') + ' ' + hay), boost: boost || 0 });
    }
    book.characters.forEach(function (c) {
      add('character', c, c.name, (c.aliases || []).concat(c.short ? [c.short] : []),
        [c.role, c.summary, c.intro, join(c.motive), (c.personality && (c.personality.traits || []).join(' ')) || '', c.fate ? textOf(c.fate) : ''].map(join).join(' '), 3);
    });
    book.events.forEach(function (ev) {
      add('event', ev, ev.name, [], [ev.summary, ev.detail, join(ev.effects), (ev._parts || []).map(function (p) { var c = book.maps.character.get(p.id); return c ? c.short || c.name : ''; }).join(' ')].map(join).join(' '), (ev.importance || 1) * 2);
    });
    book.themes.forEach(function (t) { add('theme', t, t.name, t.aliases, [t.question, join(t.takes)].map(join).join(' '), 2); });
    book.secrets.forEach(function (s) { add('secret', s, s.title || s.name, [], [s.question, s.fact, s.summary].map(join).join(' '), 2); });
    book.families.forEach(function (f) { add('family', f, f.name, [], [f.thesis, f.summary].map(join).join(' '), 2); });
    book.decisions.forEach(function (d) { add('decision', d, d.title, [], [d.situation, join(d.options), d.reasoning, d.consequence].map(join).join(' '), 1); });
    book.chapters.forEach(function (c) {
      add('chapter', c, '第' + c.n + '章 ' + (c.zh || ''), [String(c.n), '第' + c.n + '章', c.n + '章', c.fr || ''], c.summary || '', 0);
    });
    return idx;
  };

  SR.notesIndex = function (bookId) {
    var st = L.store.book(bookId);
    return (st.notes || []).map(function (n) {
      return { type: 'note', entity: n, label: (n.text || '').slice(0, 40), aliases: [], hay: U.lc(n.text || ''), boost: 0 };
    });
  };

  function scoreEntry(entry, term) {
    var label = U.lc(entry.label);
    var s = 0;
    if (!term) return 0;
    if (label === term) s = 100;
    else if (label.indexOf(term) === 0) s = 80;
    else if (label.indexOf(term) >= 0) s = 60;
    entry.aliases.forEach(function (a) {
      var al = U.lc(a);
      if (al === term) s = Math.max(s, 70);
      else if (al.indexOf(term) >= 0) s = Math.max(s, 40);
    });
    if (!s) {
      var count = entry.hay.split(term).length - 1;
      if (count > 0) s = 20 + Math.min(count, 4) * 2;
    }
    return s;
  }

  // q：搜索词；opts.types：限定类型；opts.limit：每类上限；opts.withNotes：是否包含笔记
  SR.run = function (book, q, opts) {
    opts = opts || {};
    var terms = U.lc(String(q || '').trim()).split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    var entries = book.searchIndex.concat(opts.withNotes ? SR.notesIndex(book.id) : []);
    var out = [];
    entries.forEach(function (entry) {
      if (opts.types && opts.types.indexOf(entry.type) < 0) return;
      var total = 0;
      var ok = terms.every(function (t) {
        var s = scoreEntry(entry, t);
        if (!s) return false;
        total += s;
        return true;
      });
      if (ok) out.push({ type: entry.type, entity: entry.entity, score: total + entry.boost });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    if (opts.limit) {
      var perType = {};
      out = out.filter(function (r) {
        perType[r.type] = (perType[r.type] || 0) + 1;
        return perType[r.type] <= opts.limit;
      });
    }
    if (opts.max) out = out.slice(0, opts.max);
    return out;
  };

  // 命中处前后截一小段，命中词用 <mark> 标出
  SR.snippet = function (entity, type, q, width) {
    var text = '';
    if (type === 'note') text = entity.text || '';
    else if (type === 'chapter') text = entity.summary || '';
    else if (type === 'event') text = (entity.summary || '') + ' ' + (typeof entity.detail === 'string' ? entity.detail : '');
    else if (type === 'character') text = (entity.intro || '') + ' ' + (entity.summary || '');
    else text = typeof entity.summary === 'string' ? entity.summary : (typeof entity.question === 'string' ? entity.question : '');
    if (!text) return '';
    var terms = U.lc(String(q || '')).split(/\s+/).filter(Boolean);
    var low = U.lc(text);
    var at = -1;
    terms.forEach(function (t) { var i = low.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; });
    if (at < 0) return U.esc(text.slice(0, width || 48)) + (text.length > (width || 48) ? '…' : '');
    var start = Math.max(0, at - 18);
    var raw = text.slice(start, start + (width || 48));
    var safe = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('(' + terms.map(function (t) { return U.lc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    return (start > 0 ? '…' : '') + U.esc(raw).replace(re, '<mark>$1</mark>') + (text.length > start + raw.length ? '…' : '');
  };
})(window.LKG = window.LKG || {});

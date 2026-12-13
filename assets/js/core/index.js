/* 文学知识图谱 · 派生索引
 *
 * 装配一本书时运行一次，把散落在各部件里的关系预先连好：
 * 谁参与了哪些事件、哪一章出现过谁、某个事件改变了哪些关系和秘密……
 */
(function (L) {
  'use strict';

  var I = L.index = {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }

  function addTo(map, key, value) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }

  function refList(v) {
    // ['a', {id:'b', role:'x'}] → [{id, ...rest}]
    return arr(v).map(function (x) {
      if (typeof x === 'string') return { id: x };
      if (x && x.id != null) return x;
      return { id: String(x) };
    });
  }

  I.build = function (book) {
    var R = L.registry;
    var byId = new Map();
    var maps = {};
    var d = book.d = {};
    Object.keys(R.TYPES).forEach(function (t) { maps[t] = new Map(); });

    function register(type, list, keyOf) {
      list.forEach(function (e, i) {
        if (!e || typeof e !== 'object') return;
        e._type = type;
        e._i = i;
        e._id = type === 'chapter' ? 'ch.' + e.n : e.id;
        maps[type].set(keyOf(e), e);
        byId.set(e._id, e);
      });
    }

    register('character', book.characters, function (e) { return e.id; });
    register('event', book.events, function (e) { return e.id; });
    register('theme', book.themes, function (e) { return e.id; });
    register('secret', book.secrets, function (e) { return e.id; });
    register('family', book.families, function (e) { return e.id; });
    register('decision', book.decisions, function (e) { return e.id; });
    register('chapter', book.chapters, function (e) { return e.n; });

    book.byId = byId;
    book.maps = maps;
    book.chapterCount = book.chapters.length;

    /* ---- 事件 ---- */
    d.charEvents = new Map();
    d.charChapters = new Map();
    d.linkIn = new Map();
    d.chapterEvents = new Map();
    d.chapterChars = new Map();

    book.events.forEach(function (ev) {
      ev._parts = refList(ev.participants);
      ev._parts.forEach(function (p) { addTo(d.charEvents, p.id, { ev: ev, role: p.role || '', note: p.note || '' }); });
      arr(ev.chapters).forEach(function (n) {
        addTo(d.chapterEvents, n, ev);
        ev._parts.forEach(function (p) {
          if (!d.charChapters.has(p.id)) d.charChapters.set(p.id, new Map());
          var m = d.charChapters.get(p.id);
          m.set(n, (m.get(n) || 0) + 1);
          if (!d.chapterChars.has(n)) d.chapterChars.set(n, new Set());
          d.chapterChars.get(n).add(p.id);
        });
      });
      ev._causes = refList(ev.causes).map(function (c) { return { id: c.id, kind: c.kind || 'cause', note: c.note || '' }; });
      // linkIn[原因] = 它引出的所有结果事件
      ev._causes.forEach(function (c) { addTo(d.linkIn, c.id, { effect: ev.id, kind: c.kind, note: c.note }); });
    });

    book.chapters.forEach(function (ch) {
      refList(ch.characters).forEach(function (p) {
        if (!d.charChapters.has(p.id)) d.charChapters.set(p.id, new Map());
        d.charChapters.get(p.id).set(ch.n, d.charChapters.get(p.id).get(ch.n) || 1);
        if (!d.chapterChars.has(ch.n)) d.chapterChars.set(ch.n, new Set());
        d.chapterChars.get(ch.n).add(p.id);
      });
      refList(ch.events).forEach(function (p) { if (!d.chapterEvents.get(ch.n) || d.chapterEvents.get(ch.n).every(function (e) { return e.id !== p.id; })) addTo(d.chapterEvents, ch.n, maps.event.get(p.id)); });
    });

    /* ---- 关系 ---- */
    d.charRels = new Map();
    d.relMap = new Map();
    d.eventRel = new Map();
    book.relations.forEach(function (rel) {
      // 历史条目按时间位置排好，查询层才能顺序扫描
      rel.history = arr(rel.history).slice().sort(function (a, b) { return pos(book, a.at) - pos(book, b.at); });
      rel._key = [rel.a, rel.b].sort().join('|');
      d.relMap.set(rel._key, rel);
      addTo(d.charRels, rel.a, rel);
      addTo(d.charRels, rel.b, rel);
      arr(rel.history).forEach(function (h) { addTo(d.eventRel, h.at, { rel: rel, entry: h }); });
    });

    /* ---- 信息流 ---- */
    d.secretEntries = new Map();
    d.personKn = new Map();
    d.eventKn = new Map();
    d.secretPeople = new Map();
    book.states.forEach(function (s) {
      addTo(d.secretEntries, s.secret, s);
      addTo(d.personKn, s.who, s);
      addTo(d.eventKn, s.at, s);
      if (!d.secretPeople.has(s.secret)) d.secretPeople.set(s.secret, new Set());
      d.secretPeople.get(s.secret).add(s.who);
    });
    d.secretEntries.forEach(function (list) { list.sort(function (a, b) { return pos(book, a.at) - pos(book, b.at); }); });

    /* ---- 其它反向索引 ---- */
    d.themesByEntity = new Map();
    book.themes.forEach(function (t) {
      t._chars = refList(t.characters);
      t._events = refList(t.events);
      t._secrets = refList(t.secrets);
      t._chars.forEach(function (c) { addTo(d.themesByEntity, c.id, { theme: t, angle: c.angle || '' }); });
      t._events.forEach(function (e) { addTo(d.themesByEntity, e.id, { theme: t, angle: e.angle || '' }); });
      t._secrets.forEach(function (e) { addTo(d.themesByEntity, e.id, { theme: t, angle: e.angle || '' }); });
    });

    d.familyOf = new Map();
    book.families.forEach(function (f) {
      f._members = refList(f.members);
      f._members.forEach(function (m) { d.familyOf.set(m.id, f); });
    });

    d.decisionsOf = new Map();
    book.decisions.forEach(function (dc) {
      arr(dc.who).forEach(function (w) { addTo(d.decisionsOf, w, dc); });
    });
  };

  function pos(book, eventId) {
    var ev = book.maps.event.get(eventId);
    return ev ? ev._pos : 1e9;
  }
})(window.LKG = window.LKG || {});

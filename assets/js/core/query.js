/* 文学知识图谱 · 查询层
 *
 * 视图只通过这里访问数据，不直接翻原始数组。
 * 所有「某时刻」的问题（当时的关系是什么、谁已经知道什么）都在这里回答。
 */
(function (L) {
  'use strict';

  var Q = L.q = {};

  function pos(book, evId) {
    var ev = book.maps.event.get(evId);
    return ev ? ev._pos : 1e9;
  }
  Q.pos = pos;

  function list(map, key) { return map.get(key) || []; }

  /* ================= 关系 ================= */

  // 关系在某个时刻的状态；尚未开始的关系 started=false
  Q.relState = function (book, rel, tPos) {
    var cur = null;
    for (var i = 0; i < rel.history.length; i++) {
      var h = rel.history[i];
      if (pos(book, h.at) <= tPos) cur = h; else break;
    }
    var base = { type: rel.type, tone: rel.tone == null ? 0 : rel.tone, dir: rel.dir || 'both' };
    if (!cur) {
      return { active: false, started: false, ended: false, entry: null, state: '', since: null, until: null, future: rel.history[0] || null, futureAt: rel.history.length ? pos(book, rel.history[0].at) : null };
    }
    var until = cur.until ? pos(book, cur.until) : Infinity;
    return {
      active: tPos < until,
      started: true,
      ended: tPos >= until,
      entry: cur,
      state: cur.state || rel.label || '',
      type: cur.kind || base.type,
      tone: cur.tone == null ? base.tone : cur.tone,
      dir: cur.dir || base.dir,
      since: cur.at,
      until: cur.until || null,
    };
  };

  Q.relHistory = function (book, rel) {
    return rel.history.map(function (h, i) {
      return { entry: h, index: i, ev: book.maps.event.get(h.at), pos: pos(book, h.at) };
    });
  };

  Q.relationBetween = function (book, a, b) {
    return book.d.relMap.get([a, b].sort().join('|')) || null;
  };

  Q.relationsOf = function (book, charId) {
    return list(book.d.charRels, charId);
  };

  Q.otherOf = function (rel, charId) {
    return rel.a === charId ? rel.b : rel.a;
  };

  // 关系变化条目的可读描述：「谁 → 谁」
  Q.dirLabel = function (book, rel, dir) {
    var a = L.registry.label('character', book.maps.character.get(rel.a));
    var b = L.registry.label('character', book.maps.character.get(rel.b));
    if (dir === 'ab') return a + ' → ' + b;
    if (dir === 'ba') return b + ' → ' + a;
    return a + ' ↔ ' + b;
  };

  Q.relationChangesAt = function (book, evId) {
    return list(book.d.eventRel, evId);
  };

  /* ================= 事件 ================= */

  Q.eventsOf = function (book, charId) {
    return list(book.d.charEvents, charId).slice().sort(function (a, b) { return a.ev._pos - b.ev._pos; });
  };

  Q.chaptersOf = function (book, charId) {
    var m = book.d.charChapters.get(charId);
    if (!m) return [];
    return Array.from(m.keys()).sort(function (a, b) { return a - b; }).map(function (n) { return { n: n, count: m.get(n), chapter: book.maps.chapter.get(n) || null }; });
  };

  Q.eventsInChapter = function (book, n) {
    return list(book.d.chapterEvents, n).slice().sort(function (a, b) { return a._pos - b._pos; });
  };

  Q.causesOf = function (book, evId) {
    var ev = book.maps.event.get(evId);
    if (!ev) return [];
    return ev._causes.map(function (c) { return { ev: book.maps.event.get(c.id), kind: c.kind, note: c.note }; }).filter(function (x) { return x.ev; });
  };

  Q.effectsOf = function (book, evId) {
    return list(book.d.linkIn, evId).map(function (x) { return { ev: book.maps.event.get(x.effect), kind: x.kind, note: x.note }; }).filter(function (x) { return x.ev; });
  };

  // 沿因果链追溯：dir='up' 找全部远因，dir='down' 找全部后果
  Q.trace = function (book, evId, dir) {
    var seen = new Set([evId]);
    var out = [];
    var queue = [evId];
    var step = dir === 'up' ? Q.causesOf : Q.effectsOf;
    while (queue.length) {
      var id = queue.shift();
      step(book, id).forEach(function (x) {
        if (seen.has(x.ev.id)) return;
        seen.add(x.ev.id);
        out.push(x.ev);
        queue.push(x.ev.id);
      });
    }
    out.sort(function (a, b) { return a._pos - b._pos; });
    return out;
  };

  // 某个时刻之前/之后，与某人物相关的事件
  Q.eventsUpTo = function (book, evs, tPos) {
    return evs.filter(function (x) { return x.ev ? x.ev._pos <= tPos : x._pos <= tPos; });
  };

  Q.hasHappened = function (book, ev, tPos) { return ev && ev._pos <= tPos; };

  /* ================= 信息流 ================= */

  Q.KN_STATES = ['unaware', 'knows', 'hides', 'mistaken'];

  // 某人在某时刻对某个秘密的状态
  Q.know = function (book, secretId, whoId, tPos) {
    var entries = list(book.d.secretEntries, secretId);
    var cur = null;
    for (var i = 0; i < entries.length; i++) {
      var s = entries[i];
      if (s.who === whoId && pos(book, s.at) <= tPos) cur = s;
    }
    var secret = book.maps.secret.get(secretId);
    var exposed = !!(secret && secret.exposedAt && pos(book, secret.exposedAt) <= tPos);
    if (!cur) return { state: exposed ? 'public' : 'unaware', entry: null, exposed: exposed };
    var state = cur.state;
    // 秘密公开之后就没有人能继续隐瞒了
    if (exposed && state === 'hides') state = 'knows';
    return { state: state, entry: cur, exposed: exposed };
  };

  Q.secretTimeline = function (book, secretId) {
    return list(book.d.secretEntries, secretId).map(function (s) {
      return { s: s, ev: book.maps.event.get(s.at), pos: pos(book, s.at) };
    });
  };

  // 秘密涉及到的所有人（任何时刻有过状态的人 + 作者指定的关注者）
  Q.secretPeople = function (book, secret) {
    var set = new Set(list(book.d.secretPeople, secret.id));
    (secret.concerned || []).forEach(function (id) { set.add(id); });
    return Array.from(set).filter(function (id) { return book.maps.character.has(id); });
  };

  // 某时刻某个秘密的「知情板」
  Q.secretBoard = function (book, secret, tPos) {
    var board = { exposed: false, public: false, knows: [], hides: [], mistaken: [], unaware: [] };
    var exposedAt = secret.exposedAt ? pos(book, secret.exposedAt) : Infinity;
    board.exposed = tPos >= exposedAt;
    Q.secretPeople(book, secret).forEach(function (who) {
      var k = Q.know(book, secret.id, who, tPos);
      if (k.state === 'public') { board.public = true; board.knows.push({ who: who, k: k }); }
      else if (board[k.state]) board[k.state].push({ who: who, k: k });
    });
    return board;
  };

  Q.knChangesAt = function (book, evId) {
    return list(book.d.eventKn, evId);
  };

  Q.knOf = function (book, whoId) {
    return list(book.d.personKn, whoId).map(function (s) {
      return { s: s, secret: book.maps.secret.get(s.secret), ev: book.maps.event.get(s.at), pos: pos(book, s.at) };
    }).sort(function (a, b) { return a.pos - b.pos; });
  };

  // 全书信息矩阵：行=秘密，列=人物（按牵涉程度排序）
  Q.matrix = function (book, tPos) {
    var involvement = new Map();
    var rows = book.secrets.map(function (secret) {
      var states = new Map();
      var exposed = false;
      Q.secretPeople(book, secret).forEach(function (who) {
        var k = Q.know(book, secret.id, who, tPos);
        states.set(who, k.state);
        if (k.state !== 'unaware' && k.state !== 'public') involvement.set(who, (involvement.get(who) || 0) + 1);
        if (k.state === 'public') { involvement.set(who, (involvement.get(who) || 0)); exposed = true; }
      });
      return { secret: secret, states: states, exposed: exposed };
    });
    var all = new Set();
    book.secrets.forEach(function (s) { Q.secretPeople(book, s).forEach(function (w) { all.add(w); }); });
    var people = Array.from(all).sort(function (a, b) {
      var d = (involvement.get(b) || 0) - (involvement.get(a) || 0);
      if (d) return d;
      return (book.maps.character.get(a)._i || 0) - (book.maps.character.get(b)._i || 0);
    });
    return { rows: rows, people: people, involvement: involvement };
  };

  /* ================= 汇总 ================= */

  Q.themesOf = function (book, entityId) {
    return list(book.d.themesByEntity, entityId);
  };

  Q.familyOf = function (book, charId) {
    return book.d.familyOf.get(charId) || null;
  };

  Q.decisionsOf = function (book, charId) {
    return list(book.d.decisionsOf, charId);
  };

  Q.involvement = function (book, charId) {
    return Q.relationsOf(book, charId).length + Q.eventsOf(book, charId).length + Q.knOf(book, charId).length;
  };

  // 首页统计一律现算，避免「档案 34、图上 25、页面写 35+」这类口径不一
  Q.stats = function (book) {
    var groups = {};
    book.characters.forEach(function (c) {
      var g = c.group || 'other';
      groups[g] = (groups[g] || 0) + 1;
    });
    var isolated = book.characters.filter(function (c) { return Q.involvement(book, c.id) === 0; }).map(function (c) { return c.id; });
    var relPeople = new Set();
    book.relations.forEach(function (r) { relPeople.add(r.a); relPeople.add(r.b); });
    return {
      characters: book.characters.length,
      groups: groups,
      relations: book.relations.length,
      events: book.events.length,
      secrets: book.secrets.length,
      themes: book.themes.length,
      families: book.families.length,
      decisions: book.decisions.length,
      chapters: book.chapters.length,
      phases: book.phases.length,
      isolated: isolated,
      inGraph: relPeople.size,
    };
  };
})(window.LKG = window.LKG || {});

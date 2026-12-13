/* 文学知识图谱 · 数据校验
 *
 * 导入一套新数据后先过一遍这里。返回问题列表：
 *   level = 'error'   会让页面显示不完整，必须修
 *   level = 'warning' 不影响运行，但通常意味着数据口径不一致
 */
(function (L) {
  'use strict';

  var V = L.validate = {};
  var U = L.util;

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  function pos(book, evId) { var ev = book.maps.event.get(evId); return ev ? ev._pos : 1e9; }

  V.run = function (book) {
    var issues = [];
    var meta = book.meta || {};

    function err(path, msg) { issues.push({ level: 'error', path: path, message: msg }); }
    function warn(path, msg) { issues.push({ level: 'warning', path: path, message: msg }); }

    function labelOf(id) {
      var e = book.byId.get(id);
      if (!e) return id;
      return L.registry.label(e._type, e);
    }

    function checkRef(where, id, types) {
      if (id == null) { err(where, '缺少引用'); return false; }
      var e = book.byId.get(id);
      if (!e) { err(where, '引用了不存在的 id「' + id + '」'); return false; }
      if (types && types.indexOf(e._type) < 0) { err(where, '「' + id + '」不是' + types.join('/') + '，而是' + L.registry.TYPE_LABEL[e._type]); return false; }
      return true;
    }

    function checkChapters(where, list) {
      arr(list).forEach(function (n) {
        if (!Number.isInteger(n) || n < 1 || n > book.chapterCount) err(where, '章节号 ' + n + ' 超出范围（全书 ' + book.chapterCount + ' 章）');
      });
    }

    // 富文本里的 [[id]] 双链必须指向真实实体
    function checkLinks(where, text) {
      if (typeof text !== 'string') return;
      var re = /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, m;
      while ((m = re.exec(text))) {
        if (!book.byId.has(m[1])) err(where, '双链 [[ ' + m[1] + ' ]] 指向不存在的实体');
      }
    }

    // 遍历一个数据对象里所有字符串（含「{kind, text}」形式的文本块）
    function walkText(obj, where, fn) {
      if (obj == null) return;
      if (typeof obj === 'string') { fn(obj, where); return; }
      if (Array.isArray(obj)) { obj.forEach(function (x, i) { walkText(x, where + '[' + i + ']', fn); }); return; }
      if (typeof obj === 'object') {
        Object.keys(obj).forEach(function (k) {
          if (k[0] === '_') return;
          walkText(obj[k], where + '.' + k, fn);
        });
      }
    }

    /* ---------- 书 ---- */
    if (!meta.title) err('book.title', '缺少书名');
    if (book.entry && book.entry.title && meta.title && book.entry.title !== meta.title) warn('book.title', '目录与部件里的书名不一致');
    if (!book.phases.length) err('book.phases', '至少需要一个阶段');
    if (!book.characters.length) err('characters', '没有任何人物');
    if (!book.events.length) err('events', '没有任何事件');

    var groupIds = new Set(arr(meta.groups).map(function (g) { return g.id; }));
    var typeIds = new Set(arr(meta.relationTypes).map(function (t) { return t.id; }));
    arr(meta.groups).forEach(function (g, i) { if (!g.id || !g.label) err('book.groups[' + i + ']', '分组需要 id 和 label'); });
    arr(meta.relationTypes).forEach(function (t, i) { if (!t.id || !t.label) err('book.relationTypes[' + i + ']', '关系类型需要 id 和 label'); });
    book.phases.forEach(function (p) {
      if (!p.label) err('book.phases[' + p.id + ']', '阶段缺少 label');
      if (p._to < p._from) warn('book.phases[' + p.id + ']', '阶段内没有任何事件');
    });

    /* ---------- id 唯一性 ---- */
    (function () {
      var seen = new Map();
      var all = book.characters.concat(book.events, book.themes, book.secrets, book.families, book.decisions);
      all.forEach(function (e) {
        if (!e || e.id == null) { err('entities', '存在没有 id 的实体'); return; }
        if (seen.has(e.id)) err('id「' + e.id + '」', 'id 重复：' + L.registry.label(seen.get(e.id)._type, seen.get(e.id)) + ' 与 ' + L.registry.label(e._type, e));
        seen.set(e.id, e);
      });
    })();

    /* ---------- 人物 ---- */
    book.characters.forEach(function (c) {
      var w = 'character.' + c.id;
      if (!c.name) err(w, '缺少 name');
      if (c.group && !groupIds.has(c.group)) err(w + '.group', '分组「' + c.group + '」未在 book.groups 中定义');
      if (L.q.involvement(book, c.id) === 0) warn(w, '「' + (c.short || c.name) + '」没有出现在任何关系、事件或信息流中——它不会出现在图谱上');
      arr(c.themes).forEach(function (t) {
        checkRef(w + '.themes', t, ['theme']);
        // 人物档案和主题库应当互相登记：只写一边，另一边的页面上就不会出现
        var th = book.maps.theme.get(t);
        if (th && th._chars.every(function (x) { return x.id !== c.id; })) warn(w + '.themes', '人物档案把「' + th.name + '」列为主题，但该主题的 characters 里没有这个人物');
      });
      arr(c.decisions).forEach(function (t) {
        checkRef(w + '.decisions', t, ['decision']);
        var dc = book.maps.decision.get(t);
        if (dc && arr(dc.who).indexOf(c.id) < 0) warn(w + '.decisions', '人物档案列出了决策「' + dc.title + '」，但该决策的 who 里没有这个人物');
      });
      arr(c.evidence).forEach(function (e, i) { checkChapters(w + '.evidence[' + i + ']', e.chapters); });
      arr(c.arc).forEach(function (s, i) { if (s.at) checkRef(w + '.arc[' + i + '].at', s.at, ['event']); });
      walkText(c, w, function (t, at) { checkLinks(at, t); });
    });

    /* ---------- 关系 ---- */
    var relSeen = new Map();
    book.relations.forEach(function (r) {
      var w = 'relation.' + (r.a || '?') + '-' + (r.b || '?');
      checkRef(w + '.a', r.a, ['character']);
      checkRef(w + '.b', r.b, ['character']);
      if (r.a === r.b) err(w, '关系两端是同一个人');
      if (r.a && r.b) {
        var key = [r.a, r.b].sort().join('|');
        if (relSeen.has(key)) err(w, '与 ' + relSeen.get(key) + ' 是同一对人物的重复关系，请合并成一段关系历史');
        relSeen.set(key, w);
      }
      if (!typeIds.has(r.type)) err(w + '.type', '关系类型「' + r.type + '」未在 book.relationTypes 中定义');
      if (!arr(r.history).length) err(w + '.history', '关系至少要有一条历史条目（写明从哪个事件开始）');
      var lastPos = -1;
      arr(r.history).forEach(function (h, i) {
        checkRef(w + '.history[' + i + '].at', h.at, ['event']);
        if (h.kind && !typeIds.has(h.kind)) err(w + '.history[' + i + '].kind', '关系类型「' + h.kind + '」未定义');
        if (h.until) checkRef(w + '.history[' + i + '].until', h.until, ['event']);
        if (h.tone != null && (h.tone < -2 || h.tone > 2)) err(w + '.history[' + i + '].tone', 'tone 取值 -2 到 2');
        if (h.dir && ['ab', 'ba', 'both', 'none'].indexOf(h.dir) < 0) err(w + '.history[' + i + '].dir', 'dir 只能是 ab / ba / both / none');
        if (h.until && pos(book, h.until) <= pos(book, h.at)) err(w + '.history[' + i + ']', 'until 不能早于 at');
        if (pos(book, h.at) < lastPos) warn(w + '.history[' + i + ']', '条目时间顺序颠倒（运行时已自动排序）');
        lastPos = Math.max(lastPos, pos(book, h.at));
      });
      walkText(r.history, w, function (t, at) { checkLinks(at, t); });
    });

    /* ---------- 事件 ---- */
    var causeEdges = [];
    book.events.forEach(function (ev) {
      var w = 'event.' + ev.id;
      if (!ev.name) err(w, '缺少 name');
      if (!ev.phase || !L.time.phaseById(book, ev.phase)) err(w + '.phase', '阶段「' + ev.phase + '」不存在');
      else if (ev.date) {
        // 阶段起止写成日期时才比较；写成「秋后」这类文字描述就跳过
        var p = L.time.phaseById(book, ev.phase);
        var dk = U.dateKey(ev.date), ps = U.dateKey(p.start), pe = U.dateKey(p.end);
        if (ps && dk && dk < ps) warn(w + '.date', '日期 ' + ev.date + ' 早于阶段起点 ' + p.start);
        if (pe && dk && dk > pe) warn(w + '.date', '日期 ' + ev.date + ' 晚于阶段终点 ' + p.end);
      }
      if (!ev.date) warn(w + '.date', '没有写日期，时间线按数据顺序排列');
      if (!ev._parts.length) warn(w + '.participants', '事件没有参与者');
      ev._parts.forEach(function (p, i) { checkRef(w + '.participants[' + i + ']', p.id, ['character']); });
      ev._causes.forEach(function (c) {
        checkRef(w + '.causes', c.id, ['event']);
        if (c.id === ev.id) err(w + '.causes', '事件不能是自己的原因');
        if (book.maps.event.has(c.id)) causeEdges.push([c.id, ev.id]);
      });
      checkChapters(w + '.chapters', ev.chapters);
      // 说明：章节索引里「这一章发生了什么」以事件的 chapters 为准，章节自己的 events 只是补充
      arr(ev.themes).forEach(function (t) { checkRef(w + '.themes', t, ['theme']); });
      arr(ev.secrets).forEach(function (t) { checkRef(w + '.secrets', t, ['secret']); });
      walkText(ev, w, function (t, at) { checkLinks(at, t); });
    });

    // 因果环
    (function () {
      var adj = new Map();
      causeEdges.forEach(function (e) {
        if (!adj.has(e[0])) adj.set(e[0], []);
        adj.get(e[0]).push(e[1]);
      });
      var state = new Map();
      var stack = [];
      function visit(id) {
        if (state.get(id) === 1) {
          var at = stack.indexOf(id);
          warn('events', '因果链成环：' + stack.slice(at).concat(id).map(function (x) { return labelOf(x); }).join(' → '));
          return;
        }
        if (state.get(id) === 2) return;
        state.set(id, 1);
        stack.push(id);
        (adj.get(id) || []).forEach(visit);
        stack.pop();
        state.set(id, 2);
      }
      Array.from(adj.keys()).forEach(visit);
    })();

    /* ---------- 信息流 ---- */
    book.secrets.forEach(function (s) {
      var w = 'secret.' + s.id;
      if (!s.title && !s.name) err(w, '缺少 title');
      if (!L.q.secretTimeline(book, s.id).length) warn(w, '这个秘密没有任何知情状态条目');
      if (s.exposedAt) checkRef(w + '.exposedAt', s.exposedAt, ['event']);
      arr(s.concerned).forEach(function (id) { checkRef(w + '.concerned', id, ['character']); });
      walkText(s, w, function (t, at) { checkLinks(at, t); });
    });
    var knSeen = new Map();
    book.states.forEach(function (s, i) {
      var w = 'knowledge.states[' + i + ']';
      checkRef(w + '.secret', s.secret, ['secret']);
      checkRef(w + '.who', s.who, ['character']);
      checkRef(w + '.at', s.at, ['event']);
      if (L.q.KN_STATES.indexOf(s.state) < 0) err(w + '.state', 'state「' + s.state + '」不合法，只能是 ' + L.q.KN_STATES.join(' / '));
      if (s.via) checkRef(w + '.via', s.via, ['character']);
      var key = s.secret + '|' + s.who + '|' + s.at;
      if (knSeen.has(key)) warn(w, '同一人物对同一秘密在同一事件上有重复条目（' + knSeen.get(key) + '）');
      knSeen.set(key, w);
      walkText(s, w, function (t, at) { checkLinks(at, t); });
    });

    /* ---------- 主题 / 家族 / 决策 ---- */
    book.themes.forEach(function (t) {
      var w = 'theme.' + t.id;
      if (!t.name) err(w, '缺少 name');
      t._chars.forEach(function (c, i) {
        checkRef(w + '.characters[' + i + ']', c.id, ['character']);
        var ch = book.maps.character.get(c.id);
        if (ch && arr(ch.themes).indexOf(t.id) < 0) warn(w + '.characters[' + i + ']', '主题库列出了「' + (ch.short || ch.name) + '」，但该人物档案的 themes 里没有这个主题');
      });
      t._events.forEach(function (c, i) { checkRef(w + '.events[' + i + ']', c.id, ['event']); });
      t._secrets.forEach(function (c, i) { checkRef(w + '.secrets[' + i + ']', c.id, ['secret']); });
      checkChapters(w + '.chapters', t.chapters);
      walkText(t, w, function (x, at) { checkLinks(at, x); });
    });
    book.families.forEach(function (f) {
      var w = 'family.' + f.id;
      if (!f.name) err(w, '缺少 name');
      f._members.forEach(function (m, i) { checkRef(w + '.members[' + i + ']', m.id, ['character']); });
      walkText(f, w, function (x, at) { checkLinks(at, x); });
    });
    book.decisions.forEach(function (dc) {
      var w = 'decision.' + dc.id;
      if (!dc.title) err(w, '缺少 title');
      if (!arr(dc.who).length) err(w + '.who', '缺少决策者');
      arr(dc.who).forEach(function (id) { checkRef(w + '.who', id, ['character']); });
      if (dc.at) checkRef(w + '.at', dc.at, ['event']);
      var actual = arr(dc.options).filter(function (o) { return o.actual; });
      if (!actual.length) err(w + '.options', '选项中需要有一个标记 actual:true（人物实际做出的选择）');
      if (actual.length > 1) err(w + '.options', '只能有一个选项标记 actual:true，现在有 ' + actual.length + ' 个');
      arr(dc.themes).forEach(function (t) { checkRef(w + '.themes', t, ['theme']); });
      checkChapters(w + '.chapters', dc.chapters);
      arr(dc.who).forEach(function (id) {
        var c = book.maps.character.get(id);
        if (c && arr(c.decisions).indexOf(dc.id) < 0) warn(id + '.decisions', '决策「' + dc.title + '」的 who 里有这个人物，但人物档案的 decisions 里没有列出它');
      });
      walkText(dc, w, function (x, at) { checkLinks(at, x); });
    });

    /* ---------- 章节 ---- */
    (function () {
      var nums = book.chapters.map(function (c) { return c.n; });
      var max = nums.length ? Math.max.apply(null, nums) : 0;
      var missing = [];
      for (var n = 1; n <= max; n++) if (nums.indexOf(n) < 0) missing.push(n);
      if (missing.length) err('chapters', '章节号不连续，缺少：' + missing.join('、'));
      book.chapters.forEach(function (ch) {
        var w = 'chapter.' + ch.n;
        if (!ch.summary) warn(w, '没有摘要');
        arr(ch.events).forEach(function (id) {
          checkRef(w + '.events', id, ['event']);
          var ev = book.maps.event.get(id);
          if (ev && arr(ev.chapters).indexOf(ch.n) < 0) warn(w + '.events', '本章列出了事件「' + ev.name + '」，但该事件的 chapters 没有包含第 ' + ch.n + ' 章');
        });
        arr(ch.characters).forEach(function (id) { checkRef(w + '.characters', id, ['character']); });
        walkText(ch, w, function (x, at) { checkLinks(at, x); });
      });
    })();

    // id 重复等错误只报一次即可
    return issues.filter(function (x, i) { return issues.findIndex(function (y) { return y.path === x.path && y.message === x.message; }) === i; });
  };

  V.summary = function (issues) {
    return {
      errors: issues.filter(function (x) { return x.level === 'error'; }).length,
      warnings: issues.filter(function (x) { return x.level === 'warning'; }).length,
    };
  };
})(window.LKG = window.LKG || {});

/* 文学知识图谱 · 数据登记与装配
 *
 * 一本书由若干「数据部件」组成（book / characters / relations / events / ...），
 * 每个部件文件通过 LKG.part(bookId, key, payload) 登记，
 * 全部到齐后调用 LKG.assemble(bookId) 装配成可查询的 book 对象。
 */
(function (L) {
  'use strict';

  var R = L.registry = { books: {}, catalogList: [], _parts: {} };

  // 实体类型 → 部件内的字段名
  R.TYPES = {
    character: 'characters',
    event: 'events',
    theme: 'themes',
    secret: 'secrets',
    family: 'families',
    decision: 'decisions',
    chapter: 'chapters',
  };
  R.TYPE_LABEL = { character: '人物', event: '事件', theme: '主题', secret: '秘密', family: '家族', decision: '决策', chapter: '章节' };

  function arr(v) { return Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []; }

  /* ---------- 登记 ---------- */

  R.catalog = function (list) { R.catalogList = arr(list); };

  R.part = function (bookId, key, payload) {
    R._parts[bookId] = R._parts[bookId] || {};
    R._parts[bookId][key] = payload;
  };

  // 数据文件里直接写 LKG.catalog(...) / LKG.part(...)
  L.catalog = R.catalog;
  L.part = R.part;

  R.hasPart = function (bookId, key) {
    return !!(R._parts[bookId] && key in R._parts[bookId]);
  };

  R.catalogEntry = function (bookId) {
    return R.catalogList.filter(function (b) { return b.id === bookId; })[0] || null;
  };

  /* ---------- 装配 ---------- */

  R.assemble = function (bookId) {
    var parts = R._parts[bookId] || {};
    var meta = parts.book || {};
    var knowledge = parts.knowledge || {};
    var book = {
      id: bookId,
      meta: meta,
      characters: arr(parts.characters),
      relations: arr(parts.relations),
      events: arr(parts.events),
      families: arr(parts.families),
      themes: arr(parts.themes),
      decisions: arr(parts.decisions),
      chapters: arr(parts.chapters),
      secrets: arr(knowledge.secrets),
      states: arr(knowledge.states),
    };
    book.entry = R.catalogEntry(bookId);
    R.books[bookId] = book;

    L.time.build(book);
    L.index.build(book);
    book.issues = L.validate.run(book);
    return book;
  };

  R.get = function (bookId) { return R.books[bookId] || null; };

  R.defaultId = function () {
    var preferred = null;
    try { preferred = L.store && L.store.prefs().book; } catch (e) { /* 存储不可用时忽略 */ }
    var ids = R.catalogList.map(function (b) { return b.id; });
    if (preferred && R.books[preferred]) return preferred;
    return ids.length ? ids[0] : null;
  };

  /* ---------- 实体查找 ---------- */

  R.find = function (book, id) {
    return id != null && book.byId.has(id) ? book.byId.get(id) : null;
  };

  R.label = function (type, e) {
    if (!e) return '';
    switch (type) {
      case 'chapter': return '第' + e.n + '章' + (e.zh ? ' ' + e.zh : '');
      case 'character': return e.short || e.name || e.id;
      default: return e.name || e.title || e.id;
    }
  };

  R.idOf = function (type, e) {
    return type === 'chapter' ? 'ch.' + e.n : e.id;
  };

  L.assemble = R.assemble;
})(window.LKG = window.LKG || {});

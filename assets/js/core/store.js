/* 文学知识图谱 · 阅读状态存储
 *
 * 阅读进度、笔记、收藏、问题清单都存在浏览器本地（localStorage），
 * 不进入仓库，也不会随数据文件一起分发。可随时导出 JSON 备份或导入恢复。
 */
(function (L) {
  'use strict';

  var S = L.store = { KEY: 'lkg.reader.v1', available: true, _subs: [] };
  var memory = null;

  function blank() {
    return { version: 1, prefs: {}, books: {} };
  }

  function blankBook() {
    return {
      progress: { chapter: 0, updatedAt: null },
      notes: [],
      bookmarks: [],
      questions: [],
    };
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(S.KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function write(state) {
    try {
      window.localStorage.setItem(S.KEY, JSON.stringify(state));
      memory = null;
      return true;
    } catch (e) {
      // 隐私模式或禁用存储时退回内存，本次会话内仍然可用
      S.available = false;
      memory = state;
      return false;
    }
  }

  S.load = function () {
    var state = read();
    if (!state || typeof state !== 'object') state = blank();
    if (!state.prefs) state.prefs = {};
    if (!state.books) state.books = {};
    S.state = state;
    if (read() === null) write(state);
    return state;
  };

  if (!S.state) S.load();

  S.save = function () {
    var ok = write(S.state);
    S._subs.forEach(function (fn) { try { fn(S.state); } catch (e) { console.error(e); } });
    return ok;
  };

  S.subscribe = function (fn) {
    S._subs.push(fn);
    return function () { S._subs = S._subs.filter(function (x) { return x !== fn; }); };
  };

  S.book = function (bookId) {
    var st = S.state.books[bookId];
    if (!st) {
      st = S.state.books[bookId] = blankBook();
      S.save();
    }
    if (!st.questions) st.questions = [];
    if (!st.bookmarks) st.bookmarks = [];
    if (!st.notes) st.notes = [];
    if (!st.progress) st.progress = { chapter: 0, updatedAt: null };
    return st;
  };

  S.prefs = function () { return S.state.prefs; };
  S.setPref = function (k, v) { S.state.prefs[k] = v; S.save(); };

  // 修改某本书的阅读状态：fn(st) 直接改动，随后自动保存并通知订阅者
  S.update = function (bookId, fn) {
    var st = S.book(bookId);
    fn(st);
    return S.save();
  };

  S.exportAll = function () {
    return JSON.parse(JSON.stringify(S.state));
  };

  // 导入：默认合并（同 id 的笔记以导入为准），replace=true 时整体替换
  S.importAll = function (obj, replace) {
    if (!obj || typeof obj !== 'object' || typeof obj.books !== 'object' || !obj.books) {
      throw new Error('文件格式不像是本系统导出的阅读数据');
    }
    if (replace) {
      S.state = { version: 1, prefs: obj.prefs || {}, books: obj.books };
    } else {
      Object.keys(obj.books).forEach(function (bid) {
        var src = obj.books[bid] || {};
        var dst = S.book(bid);
        ['notes', 'bookmarks', 'questions'].forEach(function (k) {
          var byId = new Map();
          dst[k].forEach(function (x) { byId.set(x.id, x); });
          (src[k] || []).forEach(function (x) { if (x && x.id) byId.set(x.id, x); });
          dst[k] = Array.from(byId.values());
        });
        if (src.progress && src.progress.chapter > (dst.progress.chapter || 0)) dst.progress = src.progress;
      });
    }
    S.save();
    return S.state;
  };

  S.reset = function (bookId) {
    delete S.state.books[bookId];
    S.save();
  };

  // 判断一条笔记/收藏指向哪个实体
  S.targetKey = function (type, ref) { return type + ':' + ref; };
})(window.LKG = window.LKG || {});

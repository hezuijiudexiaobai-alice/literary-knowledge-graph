/* 文学知识图谱 · 笔记与收藏
 *
 * 笔记分四种类型：原著事实 / 我的判断 / 待核实信息 / 延伸思考，
 * 这样就不会把自己的解读误当成作者写明的东西。
 * 同一套组件既出现在每个人物、事件、主题页面上（只看这一个对象的笔记），
 * 也出现在「阅读研究」里（跨对象列出全部笔记）。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var N = L.notesUI = {};

  function notesFor(bookId, type, ref) {
    return L.store.book(bookId).notes.filter(function (n) { return n.type === type && String(n.ref) === String(ref); });
  }
  N.notesFor = notesFor;

  function allNotes(bookId) {
    return L.store.book(bookId).notes.slice().sort(function (a, b) { return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0); });
  }
  N.allNotes = allNotes;

  N.isBookmarked = function (bookId, type, ref) {
    return L.store.book(bookId).bookmarks.some(function (b) { return b.type === type && String(b.ref) === String(ref); });
  };

  N.toggleBookmark = function (bookId, type, ref) {
    var on = false;
    L.store.update(bookId, function (st) {
      var at = st.bookmarks.findIndex(function (b) { return b.type === type && String(b.ref) === String(ref); });
      if (at >= 0) st.bookmarks.splice(at, 1);
      else { st.bookmarks.push({ type: type, ref: String(ref), addedAt: Date.now() }); on = true; }
    });
    L.ui.toast(on ? '已收藏' : '已取消收藏');
    document.querySelectorAll('[data-bm="' + type + ':' + ref + '"]').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    return on;
  };

  N.bookmarkButton = function (book, type, ref, label) {
    var on = N.isBookmarked(book.id, type, ref);
    return '<button type="button" class="btn btn-ghost bm' + (on ? ' on' : '') + '" data-bm="' + U.attr(type) + ':' + U.attr(ref) + '" aria-pressed="' + on + '" title="' + (on ? '取消收藏' : '收藏') + '">' + L.ui.icon('star') + '<span>' + U.esc(label || '收藏') + '</span></button>';
  };

  N.bindBookmarkButtons = function (root, book) {
    U.$$('.bm', root).forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var p = btn.dataset.bm.split(':');
        N.toggleBookmark(book.id, p[0], p.slice(1).join(':'));
      });
    });
  };

  /* ---------- 单条笔记 ---------- */

  function targetLine(book, n) {
    var e = book.byId.get(n.ref);
    if (!e) return '';
    return '<a class="note-target" href="' + U.attr(L.router.entityHref(book.id, e._type, e._type === 'chapter' ? e.n : e.id)) + '">' +
      L.ui.icon('link') + '<span>' + U.esc(L.registry.TYPE_LABEL[e._type]) + ' · ' + U.esc(L.registry.label(e._type, e)) + '</span></a>';
  }

  function noteHtml(book, n, withTarget) {
    var kind = L.NOTE_KINDS[n.kind] || L.NOTE_KINDS.judgment;
    var ch = n.chapter ? '<span class="meta">· <a href="' + U.attr(L.router.entityHref(book.id, 'chapter', n.chapter)) + '">第' + U.attr(n.chapter) + '章</a></span>' : '';
    return '<header class="note-head"><span class="kind ' + kind.cls + '" title="' + U.attr(kind.hint) + '">' + kind.label + '</span>' +
      '<span class="meta">' + U.esc(U.fmtWhen(n.updatedAt || n.createdAt)) + ch + '</span>' +
      '<span class="note-tools">' +
      '<button type="button" class="btn-icon note-edit" title="编辑" aria-label="编辑这条笔记">' + L.ui.icon('edit') + '</button>' +
      '<button type="button" class="btn-icon note-del" title="删除" aria-label="删除这条笔记">' + L.ui.icon('trash') + '</button></span></header>' +
      (withTarget ? targetLine(book, n) : '') +
      '<div class="note-text">' + L.ui.rich(book, n.text) + '</div>';
  }

  function formHtml(book, n) {
    n = n || {};
    var kinds = Object.keys(L.NOTE_KINDS).map(function (k) {
      return '<option value="' + k + '"' + (k === (n.kind || 'judgment') ? ' selected' : '') + ' title="' + U.attr(L.NOTE_KINDS[k].hint) + '">' + L.NOTE_KINDS[k].label + '</option>';
    }).join('');
    return '<div class="note-form-row"><select class="field note-kind" aria-label="笔记类型">' + kinds + '</select>' +
      '<input class="field note-chapter" type="number" min="1" max="' + book.chapterCount + '" placeholder="章节（可选）" aria-label="相关章节" value="' + U.attr(n.chapter || '') + '"></div>' +
      '<textarea class="field note-text-input" rows="3" placeholder="记下你的理解、疑问或判断……" aria-label="笔记内容">' + U.esc(n.text || '') + '</textarea>' +
      '<div class="note-form-foot"><span class="muted note-form-hint">选好类型：是原著写到的，还是你自己的判断？</span>' +
      '<span class="note-form-btns">' + (n.id ? '<button type="button" class="btn btn-ghost note-cancel">取消</button>' : '') +
      '<button type="submit" class="btn note-save">' + (n.id ? '保存修改' : '添加笔记') + '</button></span></div>';
  }

  // 在 form 元素里装上编辑器；保存后调用 onDone(笔记)
  function wireForm(book, form, n, onDone) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = U.$('.note-text-input', form).value.trim();
      if (!text) { U.$('.note-text-input', form).focus(); L.ui.toast('先写点内容再保存'); return; }
      var kind = U.$('.note-kind', form).value;
      var chapter = parseInt(U.$('.note-chapter', form).value, 10);
      if (chapter && (chapter < 1 || chapter > book.chapterCount)) { L.ui.toast('章节号应在 1 到 ' + book.chapterCount + ' 之间', 'err'); return; }
      var now = Date.now();
      var saved = null;
      L.store.update(book.id, function (st) {
        var t = n && n.id ? st.notes.filter(function (x) { return x.id === n.id; })[0] : null;
        if (t) {
          t.text = text; t.kind = kind; t.chapter = chapter || null; t.updatedAt = now;
        } else {
          t = { id: U.uid('note'), type: n.type, ref: String(n.ref), kind: kind, text: text, chapter: chapter || null, createdAt: now, updatedAt: now };
          st.notes.push(t);
        }
        saved = t;
      });
      L.ui.toast('已保存', 'ok');
      if (onDone) onDone(saved);
    });
    var cancel = U.$('.note-cancel', form);
    if (cancel) cancel.addEventListener('click', function () { if (onDone) onDone(null); });
  }

  // 在任意位置直接新建一条笔记（阅读研究页用：先选对象，再写）
  N.newNoteForm = function (book, holder, type, ref, onDone) {
    holder.innerHTML = '<form class="note-form">' + formHtml(book, null) + '</form>';
    var form = U.$('form', holder);
    wireForm(book, form, { type: type, ref: String(ref) }, onDone);
    U.$('.note-text-input', form).focus();
  };

  /* ---------- 某个对象下面的笔记区 ---------- */

  N.section = function (book, type, ref, title) {
    var host = U.el('section.card.notes-card', { id: 'notes', dataset: { type: type, ref: String(ref) } });
    var adding = false;
    function paint() {
      var list = notesFor(book.id, type, ref);
      host.innerHTML = '<div class="notes-head"><h3>' + U.esc(title || '我的笔记') + (list.length ? ' <span class="count">' + list.length + '</span>' : '') + '</h3>' +
        '<button type="button" class="btn note-add">' + L.ui.icon('plus') + '<span>添加笔记</span></button></div>' +
        '<p class="muted notes-hint">笔记只保存在这台设备的浏览器里，可以在「阅读研究」里导出备份。</p>' +
        (list.length ? '<div class="note-list">' + list.map(function (n) { return '<article class="note ' + (L.NOTE_KINDS[n.kind] || L.NOTE_KINDS.judgment).cls + '" data-note="' + U.attr(n.id) + '" id="note-' + U.attr(n.id) + '">' + noteHtml(book, n) + '</article>'; }).join('') + '</div>' : '') +
        '<div class="note-form-host"></div>';
      U.$('.note-add', host).addEventListener('click', function () { adding = true; openForm(null); });
      U.$$('.note-edit', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.closest('.note').dataset.note;
          adding = id;
          openForm(notesFor(book.id, type, ref).filter(function (n) { return n.id === id; })[0]);
        });
      });
      U.$$('.note-del', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.closest('.note').dataset.note;
          L.ui.confirm('删除这条笔记？删除后无法恢复。', '删除').then(function (ok) {
            if (!ok) return;
            L.store.update(book.id, function (st) { st.notes = st.notes.filter(function (n) { return n.id !== id; }); });
            L.ui.toast('已删除');
            paint();
          });
        });
      });
      if (adding) openForm(adding === true ? null : notesFor(book.id, type, ref).filter(function (n) { return n.id === adding; })[0]);
    }
    function openForm(n) {
      var holder = U.$('.note-form-host', host);
      holder.innerHTML = '<form class="note-form">' + formHtml(book, n) + '</form>';
      var form = U.$('form', holder);
      wireForm(book, form, n || { type: type, ref: String(ref) }, function (saved) { adding = false; paint(); });
      U.$('.note-text-input', form).focus();
    }
    paint();
    return host;
  };

  /* ---------- 跨对象的笔记列表（阅读研究页用） ----------
   * opts.filter(st) 返回要显示的笔记数组
   */
  N.list = function (book, opts) {
    var el = U.el('div.note-list.note-list-wide');
    var editingId = null;
    function paint() {
      var notes = opts.filter(L.store.book(book.id));
      if (!notes.length) { el.innerHTML = '<div class="empty">' + U.esc(opts.emptyText || '还没有笔记') + '</div>'; return; }
      el.innerHTML = '';
      notes.forEach(function (n) {
        var kind = L.NOTE_KINDS[n.kind] || L.NOTE_KINDS.judgment;
        var art = U.el('article.note.' + kind.cls, { dataset: { note: n.id }, id: 'note-' + n.id });
        if (n.id === editingId) {
          art.classList.add('editing');
          var form = U.el('form.note-form');
          form.innerHTML = formHtml(book, n);
          wireForm(book, form, n, function (saved) { editingId = null; paint(); if (opts.onChange) opts.onChange(); });
          art.appendChild(form);
        } else {
          art.innerHTML = noteHtml(book, n, true);
          U.$('.note-edit', art).addEventListener('click', function () { editingId = n.id; paint(); var f = U.$('form', el); if (f) f.scrollIntoView({ block: 'nearest' }); });
          U.$('.note-del', art).addEventListener('click', function () {
            L.ui.confirm('删除这条笔记？删除后无法恢复。', '删除').then(function (ok) {
              if (!ok) return;
              L.store.update(book.id, function (st) { st.notes = st.notes.filter(function (x) { return x.id !== n.id; }); });
              L.ui.toast('已删除');
              paint();
              if (opts.onChange) opts.onChange();
            });
          });
        }
        el.appendChild(art);
      });
    }
    paint();
    return { el: el, refresh: paint };
  };
})(window.LKG = window.LKG || {});

/* 视图 · 阅读研究
 *
 * 让知识图谱成为阅读工具：阅读进度、笔记、收藏、问题清单、导出。
 * 所有内容只保存在当前浏览器里，可以随时导出 Markdown / JSON / PDF。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  var N = L.notesUI;
  var E = L.exporter;
  L.views = L.views || {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  function esc(s) { return U.esc(s); }

  var TABS = [
    ['progress', '阅读进度', 'book'],
    ['notes', '笔记', 'note'],
    ['bookmarks', '收藏', 'star'],
    ['questions', '问题清单', 'question'],
    ['export', '导出与备份', 'download'],
  ];

  var navEl = null;

  // 顶部标签上的数字跟着变（增删之后）
  function syncNav(book, key) {
    if (!navEl) return;
    var n = L.store.book(book.id)[key].length;
    U.$$('.tab-inner', navEl).forEach(function (a) {
      if (a.getAttribute('href').indexOf('tab=' + key) < 0) return;
      var c = U.$('.count', a);
      if (c) c.textContent = String(n);
    });
  }

  // 某一章属于哪个阶段
  function phaseOfChapter(book, ch) {
    if (ch.phase) return ch.phase;
    var evs = Q.eventsInChapter(book, ch.n);
    if (evs.length) return evs[0].phase;
    for (var n = ch.n - 1; n >= 1; n--) {
      var p = book.maps.chapter.get(n);
      if (p && p.phase) return p.phase;
    }
    return book.phases.length ? book.phases[0].id : null;
  }

  L.views.reader = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var tab = TABS.some(function (t) { return t[0] === q.tab; }) ? q.tab : (q.note ? 'notes' : 'progress');
    var st = L.store.book(book.id);
    var counts = { notes: st.notes.length, bookmarks: st.bookmarks.length, questions: st.questions.length };

    var nav = '<nav class="tabs-inner" aria-label="阅读研究的分区">' + TABS.map(function (t) {
      var extra = counts[t[0]] != null ? ' <span class="count">' + counts[t[0]] + '</span>' : '';
      return '<a class="tab-inner' + (tab === t[0] ? ' active' : '') + '" href="' + U.attr(L.router.viewHref(book.id, 'reader', t[0] === 'progress' ? {} : { tab: t[0] })) + '">' + UI.icon(t[2]) + '<span>' + t[1] + '</span>' + extra + '</a>';
    }).join('') + '</nav>';

    host.innerHTML = UI.viewHead({
      kicker: '阅读研究 · 我的读书档案',
      title: '把这本书读成自己的',
      desc: '这里的东西都属于你：进度、笔记、收藏和问题。笔记分「原著事实 / 我的判断 / 待核实信息 / 延伸思考」四类，把自己的理解和作者写明的内容分开存放。',
      book: book,
    }) + nav + '<div class="reader-body"></div>';
    var body = U.$('.reader-body', host);
    navEl = U.$('.tabs-inner', host);

    if (tab === 'progress') progressTab(book, body);
    else if (tab === 'notes') notesTab(book, body, q);
    else if (tab === 'bookmarks') bookmarksTab(book, body);
    else if (tab === 'questions') questionsTab(book, body);
    else exportTab(book, body);

    return function cleanup() {};
  };

  /* ====================================================================
     阅读进度
     ==================================================================== */

  function progressTab(book, host) {
    var st = L.store.book(book.id);
    var cur = st.progress.chapter || 0, total = book.chapterCount;
    var card = U.el('section.card.progress-card');
    card.innerHTML =
      '<div class="progress-top"><div><div class="kicker">我读到哪里了</div>' +
      '<div class="progress-big"><strong id="pg-num">' + cur + '</strong><span>/ ' + total + ' 章</span></div>' +
      '<p id="pg-cap" class="muted"></p></div>' +
      '<div class="chips"><a id="pg-open" class="btn">' + UI.icon('book') + '<span>查看这一章</span></a>' +
      '<a id="pg-next" class="btn btn-ghost">' + UI.icon('next') + '<span>下一章</span></a>' +
      '<button id="pg-done" type="button" class="btn btn-ghost">' + UI.icon('check') + '<span>标记为读完</span></button></div></div>' +
      '<input id="pg-range" type="range" min="0" max="' + total + '" step="1" value="' + cur + '" aria-label="阅读进度：拖动选择读到了第几章">' +
      '<div class="progress-scale"><span>还没开始</span><span>读完了</span></div>' +
      '<p class="muted small">拖动滑块松手后自动保存。进度会显示在总览和章节索引里，也会跟着你的笔记一起导出。</p>';
    host.appendChild(card);

    var range = U.$('#pg-range', card), num = U.$('#pg-num', card), cap = U.$('#pg-cap', card), open = U.$('#pg-open', card), next = U.$('#pg-next', card);

    function caption(n) {
      var ch = n ? book.maps.chapter.get(n) : null;
      var pid = ch ? phaseOfChapter(book, ch) : null;
      var p = pid ? L.time.phaseById(book, pid) : null;
      if (!n) { cap.innerHTML = '还没有记录。拖动滑块，或者直接在章节页点「我读到了这一章」。'; open.classList.add('hidden'); next.classList.add('hidden'); return; }
      cap.innerHTML = '读到：<b>第' + n + '章 ' + esc(ch ? ch.zh || '' : '') + '</b>' + (p ? ' · 故事进行到「' + esc(p.label) + '」' : '');
      open.setAttribute('href', L.router.entityHref(book.id, 'chapter', n));
      open.classList.remove('hidden');
      var nn = n < total ? n + 1 : 0;
      if (nn) { next.setAttribute('href', L.router.entityHref(book.id, 'chapter', nn)); next.classList.remove('hidden'); }
      else next.classList.add('hidden');
      paintPhases(n);
    }
    range.addEventListener('input', function () { num.textContent = range.value; caption(parseInt(range.value, 10)); });
    range.addEventListener('change', function () {
      var n = parseInt(range.value, 10);
      L.store.update(book.id, function (s) { s.progress = { chapter: n, updatedAt: Date.now() }; });
      UI.toast(n ? '已记录：读到第 ' + n + ' 章' : '已清除阅读进度', 'ok');
    });
    U.$('#pg-done', card).addEventListener('click', function () {
      range.value = String(total);
      num.textContent = String(total);
      caption(total);
      L.store.update(book.id, function (s) { s.progress = { chapter: total, updatedAt: Date.now() }; });
      UI.toast('已标记为读完', 'ok');
    });
    // 按阶段看进度：进度一变就重画，所以和上面的滑块共用同一个「当前章」
    var card2 = U.el('section.card');
    host.appendChild(card2);
    function paintPhases(n) {
      var phases = book.phases.map(function (p) {
        var chs = book.chapters.filter(function (ch) { return phaseOfChapter(book, ch) === p.id; });
        return { p: p, chs: chs, read: chs.filter(function (ch) { return ch.n <= n; }).length };
      }).filter(function (x) { return x.chs.length; });
      if (!phases.length) { card2.classList.add('hidden'); card2.innerHTML = ''; return; }
      // 没有任何一章落在里面的阶段（比如原著略写的年份）不占进度，但要说明一下，免得看起来像漏了
      var skipped = book.phases.filter(function (p) { return !phases.some(function (x) { return x.p.id === p.id; }); });
      card2.innerHTML = '<h3>按故事阶段看进度</h3><ol class="phase-progress">' + phases.map(function (x) {
        var a = x.chs[0].n, b = x.chs[x.chs.length - 1].n;
        var pct = Math.round(x.read / x.chs.length * 100);
        var state = pct === 100 ? 'done' : pct > 0 ? 'doing' : 'todo';
        return '<li class="pp-item ' + state + '"><div class="pp-head"><b>' + esc(x.p.label) + '</b><span class="muted">第' + a + (b > a ? '–' + b : '') + '章 · 已读 ' + x.read + '/' + x.chs.length + '</span></div>' +
          '<div class="progress-line"><span style="width:' + pct + '%"></span></div></li>';
      }).join('') + '</ol>' +
        (skipped.length ? '<p class="muted small">没有列出的阶段（' + skipped.map(function (p) { return esc(p.label); }).join('、') + '）在原著里没有正面对应的章节，所以不计入阅读进度。</p>' : '');
    }
    // caption 里会顺便画出下面的阶段进度
    caption(cur);
  }

  /* ====================================================================
     笔记
     ==================================================================== */

  function notesTab(book, host, q) {
    var f = { q: '', kind: 'all', type: 'all' };
    var bar = U.el('div.toolbar');
    var search = U.el('input.field.search', { type: 'search', placeholder: '搜索笔记内容……', 'aria-label': '搜索笔记' });
    bar.appendChild(search);
    var kindChips = U.el('div.chips.filters', { role: 'group', 'aria-label': '按类型筛选' });
    bar.appendChild(kindChips);
    var typeSel = U.el('select.field', { 'aria-label': '按对象类型筛选' });
    bar.appendChild(typeSel);
    var count = U.el('span.muted');
    bar.appendChild(count);
    var exportBtn = U.el('button.btn.btn-ghost', { type: 'button', html: UI.icon('download') + '<span>导出这些笔记（Markdown）</span>' });
    bar.appendChild(exportBtn);
    var copyBtn = U.el('button.btn.btn-ghost', { type: 'button', html: UI.icon('note') + '<span>复制</span>' });
    bar.appendChild(copyBtn);
    host.appendChild(bar);

    typeSel.innerHTML = '<option value="all">全部对象</option>' + Object.keys(L.registry.TYPE_LABEL).map(function (t) {
      return '<option value="' + t + '">' + L.registry.TYPE_LABEL[t] + '</option>';
    }).join('');

    function selected(st) {
      return N.allNotes(book.id).filter(function (n) {
        if (f.kind !== 'all' && n.kind !== f.kind) return false;
        if (f.type !== 'all' && n.type !== f.type) return false;
        if (f.q) {
          var e = book.byId.get(n.ref);
          var hay = U.lc(n.text + ' ' + (e ? L.registry.label(e._type, e) : ''));
          if (!U.lc(f.q).split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; })) return false;
        }
        return true;
      });
    }

    function paintChips() {
      var st = L.store.book(book.id);
      kindChips.innerHTML = '<button type="button" class="fchip' + (f.kind === 'all' ? ' on' : '') + '" data-kind="all">全部类型</button>' +
        Object.keys(L.NOTE_KINDS).map(function (k) {
          var n = st.notes.filter(function (x) { return x.kind === k; }).length;
          return '<button type="button" class="fchip' + (f.kind === k ? ' on' : '') + '" data-kind="' + k + '" title="' + U.attr(L.NOTE_KINDS[k].hint) + '">' + L.NOTE_KINDS[k].label + ' <span class="n">' + n + '</span></button>';
        }).join('');
    }

    var list = N.list(book, { filter: selected, emptyText: '还没有符合条件的笔记。可以在任何人物、事件、主题页面底下添加笔记。', onChange: function () { paintChips(); updateCount(); syncNav(book, 'notes'); } });
    // 不必先跳到某个页面：在这里选好「关于什么」，就能直接写
    var NOTE_TYPES = ['character', 'event', 'theme', 'secret', 'family', 'decision', 'chapter'];
    var LIST_OF = { character: 'characters', event: 'events', theme: 'themes', secret: 'secrets', family: 'families', decision: 'decisions' };
    var quick = U.el('section.card.quick-note');
    quick.innerHTML = '<div class="quick-note-head"><b>写一条新笔记</b><span class="muted">先选它是关于什么的，再选类型写下去</span></div>' +
      '<div class="quick-note-bar"><select class="field" id="qn-type" aria-label="笔记关于哪一类内容">' + NOTE_TYPES.map(function (t) {
        return '<option value="' + t + '">' + esc(L.registry.TYPE_LABEL[t]) + '</option>';
      }).join('') + '</select><select class="field" id="qn-target" aria-label="笔记关于哪个对象"></select>' +
      '<button type="button" class="btn" id="qn-open">' + UI.icon('plus') + '<span>开始写</span></button></div>' +
      '<div class="note-form-host"></div>';
    var qnType = U.$('#qn-type', quick), qnTarget = U.$('#qn-target', quick);
    function fillTargets() {
      var t = qnType.value;
      var list2 = t === 'chapter'
        ? book.chapters.map(function (ch) { return { v: ch.n, label: '第' + ch.n + '章 ' + (ch.zh || '') }; })
        : (book[LIST_OF[t]] || []).map(function (e) { return { v: e.id, label: L.registry.label(t, e) }; });
      qnTarget.innerHTML = '<option value="">选择' + esc(L.registry.TYPE_LABEL[t]) + '…</option>' + list2.map(function (o) {
        return '<option value="' + U.attr(o.v) + '">' + esc(o.label) + '</option>';
      }).join('');
    }
    qnType.addEventListener('change', fillTargets);
    fillTargets();
    qnTarget.addEventListener('change', function () {
      if (qnTarget.value) U.$('#qn-open', quick).focus();
    });
    U.$('#qn-open', quick).addEventListener('click', function () {
      if (!qnTarget.value) { UI.toast('先选一个对象'); qnTarget.focus(); return; }
      N.newNoteForm(book, U.$('.note-form-host', quick), qnType.value, qnTarget.value, function (saved) {
        U.$('.note-form-host', quick).innerHTML = '';
        if (saved) { list.refresh(); paintChips(); updateCount(); syncNav(book, 'notes'); }
      });
    });
    host.appendChild(quick);

    var holder = U.el('section.card');
    holder.appendChild(list.el);
    host.appendChild(holder);

    function updateCount() { count.textContent = '共 ' + selected(L.store.book(book.id)).length + ' 条'; }
    kindChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind]');
      if (!b) return;
      f.kind = b.dataset.kind;
      paintChips(); list.refresh(); updateCount();
    });
    typeSel.addEventListener('change', function () { f.type = typeSel.value; list.refresh(); updateCount(); });
    search.addEventListener('input', U.debounce(function () { f.q = search.value.trim(); list.refresh(); updateCount(); }, 120));
    exportBtn.addEventListener('click', function () {
      var notes = selected(L.store.book(book.id));
      if (!notes.length) { UI.toast('没有可导出的笔记'); return; }
      U.download(E.safeName(book.meta.title) + '-笔记.md', E.readerMarkdown(book, { notes: notes, skipProgress: true, skipBookmarks: true, skipQuestions: true }), 'text/markdown');
      UI.toast('已导出 ' + notes.length + ' 条笔记', 'ok');
    });
    copyBtn.addEventListener('click', function () {
      var notes = selected(L.store.book(book.id));
      if (!notes.length) { UI.toast('没有可复制的笔记'); return; }
      U.copy(E.readerMarkdown(book, { notes: notes, skipProgress: true, skipBookmarks: true, skipQuestions: true })).then(function () { UI.toast('已复制到剪贴板', 'ok'); }, function () { UI.toast('复制失败，请改用导出', 'err'); });
    });
    paintChips();
    updateCount();

    // 从搜索结果跳转过来时，定位并高亮那条笔记
    if (q.note) {
      var target = U.$('#note-' + q.note, holder);
      if (target) { target.classList.add('flash'); setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); }
    }
  }

  /* ====================================================================
     收藏
     ==================================================================== */

  function bookmarksTab(book, host) {
    var bar = U.el('div.toolbar');
    var exportBtn = U.el('button.btn.btn-ghost', { type: 'button', html: UI.icon('download') + '<span>导出收藏（Markdown）</span>' });
    bar.appendChild(exportBtn);
    host.appendChild(bar);

    function entityOf(b) { return b.type === 'chapter' ? book.maps.chapter.get(parseInt(b.ref, 10)) : book.byId.get(b.ref); }

    function paint() {
      U.$$('.bm-list', host).forEach(function (x) { x.remove(); });
      var marks = L.store.book(book.id).bookmarks.slice().sort(function (a, b) { return a.type.localeCompare(b.type) || String(a.ref).localeCompare(String(b.ref), 'zh', { numeric: true }); });
      var card = U.el('section.card.bm-list');
      if (!marks.length) {
        card.innerHTML = '<h3>还没有收藏</h3><p class="muted">在任何人物、事件、主题、章节页面点「收藏」，就会出现在这里。</p>';
      } else {
        var groups = {};
        marks.forEach(function (b) { (groups[b.type] = groups[b.type] || []).push(b); });
        card.innerHTML = '<h3>我的收藏（' + marks.length + '）</h3>' + Object.keys(groups).map(function (t) {
          return '<div class="dsec"><b>' + esc(L.registry.TYPE_LABEL[t] || t) + '</b><ul class="bm-rows">' + groups[t].map(function (b) {
            var e = entityOf(b);
            if (!e) return '';
            var type = e._type;
            var href = L.router.entityHref(book.id, type, type === 'chapter' ? e.n : e.id);
            var sub = type === 'chapter' ? (e.fr || '') : type === 'event' ? UI.timeLabel(book, e) : type === 'character' ? (e.role || '') : (e.question || e.thesis || '');
            return '<li class="bm-row" data-bm-row="' + U.attr(b.type + ':' + b.ref) + '">' + UI.icon('star') + '<a href="' + U.attr(href) + '"><b>' + esc(L.registry.label(type, e)) + '</b>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</a>' +
              '<span class="muted small">' + esc(U.fmtWhen(b.addedAt)) + '</span><button type="button" class="btn-icon bm-remove" title="取消收藏" aria-label="取消收藏">' + UI.icon('close') + '</button></li>';
          }).join('') + '</ul></div>';
        }).join('') + '';
      }
      host.appendChild(card);
      U.$$('.bm-remove', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = btn.closest('.bm-row').dataset.bmRow.split(':');
          L.store.update(book.id, function (st) { st.bookmarks = st.bookmarks.filter(function (b) { return !(b.type === p[0] && String(b.ref) === p.slice(1).join(':')); }); });
          UI.toast('已取消收藏');
          paint();
        });
      });
      syncNav(book, 'bookmarks');
    }
    exportBtn.addEventListener('click', function () {
      if (!L.store.book(book.id).bookmarks.length) { UI.toast('没有可导出的收藏'); return; }
      U.download(E.safeName(book.meta.title) + '-收藏.md', E.readerMarkdown(book, { notes: [], skipProgress: true, skipQuestions: true }), 'text/markdown');
      UI.toast('已导出收藏', 'ok');
    });
    paint();
  }

  /* ====================================================================
     问题清单
     ==================================================================== */

  function questionsTab(book, host) {
    var picked = null;
    var form = U.el('section.card.q-form');
    form.innerHTML = '<h3>记下一个问题</h3>' +
      '<textarea class="field" id="q-text" rows="2" placeholder="读的时候卡住了哪里？哪个动机想不通？哪一段想回头再读？"></textarea>' +
      '<div class="q-picker"><input class="field" id="q-target" type="search" placeholder="关联到一个对象（可选）：输入人物、事件、章节……" aria-label="关联对象"><div class="chips" id="q-target-out"></div><div class="chips" id="q-picked"></div></div>' +
      '<div class="note-form-foot"><span class="muted note-form-hint">问题可以一直开着，想明白了再写「我的回答」。</span><button type="button" class="btn" id="q-add">' + UI.icon('plus') + '<span>加入问题清单</span></button></div>';
    host.appendChild(form);

    var text = U.$('#q-text', form), picker = U.$('#q-target', form), out = U.$('#q-target-out', form), pickedBox = U.$('#q-picked', form);

    function paintPicked() {
      pickedBox.innerHTML = picked ? '<span class="chip on">' + esc(L.registry.TYPE_LABEL[picked.type]) + ' · ' + esc(L.registry.label(picked.type, picked.entity)) + ' <button type="button" class="chip-x" aria-label="取消关联">' + UI.icon('close') + '</button></span>' : '';
      var x = U.$('.chip-x', pickedBox);
      if (x) x.addEventListener('click', function () { picked = null; paintPicked(); });
    }
    picker.addEventListener('input', U.debounce(function () {
      var q = picker.value.trim();
      if (!q) { out.innerHTML = ''; return; }
      var res = L.search.run(book, q, { max: 6 });
      out.innerHTML = res.map(function (r) {
        var type = r.type, e = r.entity;
        return '<button type="button" class="chip person" data-pick="' + U.attr(type + ':' + (type === 'chapter' ? e.n : e.id)) + '">' + esc(L.registry.TYPE_LABEL[type]) + ' · ' + esc(L.registry.label(type, e)) + '</button>';
      }).join('');
    }, 140));
    out.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (!b) return;
      var p = b.dataset.pick.split(':'), type = p[0], ref = p.slice(1).join(':');
      picked = { type: type, entity: type === 'chapter' ? book.maps.chapter.get(parseInt(ref, 10)) : book.byId.get(ref), ref: ref };
      picker.value = '';
      out.innerHTML = '';
      paintPicked();
    });

    U.$('#q-add', form).addEventListener('click', function () {
      var t = text.value.trim();
      if (!t) { text.focus(); UI.toast('先写下问题'); return; }
      L.store.update(book.id, function (st) {
        st.questions.unshift({ id: U.uid('q'), text: t, ref: picked ? picked.ref : null, status: 'open', answer: '', createdAt: Date.now() });
      });
      text.value = '';
      picked = null;
      paintPicked();
      UI.toast('已加入问题清单', 'ok');
      paintList();
    });

    var listCard = U.el('section.card');
    host.appendChild(listCard);

    function paintList() {
      var qs = L.store.book(book.id).questions.slice().sort(function (a, b) {
        return (a.status === 'resolved' ? 1 : 0) - (b.status === 'resolved' ? 1 : 0) || b.createdAt - a.createdAt;
      });
      listCard.innerHTML = '<h3>我的问题（' + qs.length + '）</h3>' + (qs.length ? '<ul class="q-list">' + qs.map(function (qu) {
        var e = qu.ref ? book.byId.get(qu.ref) : null;
        var resolved = qu.status === 'resolved';
        return '<li class="q-item' + (resolved ? ' resolved' : '') + '" data-q="' + U.attr(qu.id) + '">' +
          '<div class="q-head"><button type="button" class="q-toggle" title="' + (resolved ? '重新打开' : '标记为已解决') + '" aria-label="' + (resolved ? '重新打开' : '标记为已解决') + '">' + UI.icon(resolved ? 'check' : 'question') + '</button>' +
          '<div class="q-text">' + UI.rich(book, qu.text) + '</div>' +
          '<button type="button" class="btn-icon q-del" title="删除" aria-label="删除这个问题">' + UI.icon('trash') + '</button></div>' +
          (e ? '<div class="evline"><span class="evlabel">关于</span>' + UI.link(book, e._type, e._type === 'chapter' ? e.n : e.id) + '</div>' : '') +
          '<textarea class="field q-answer" rows="2" placeholder="我的回答 / 想明白之后记在这里……">' + U.esc(qu.answer || '') + '</textarea>' +
          '</li>';
      }).join('') + '</ul>' : UI.empty('还没有问题。读的时候遇到想不通的地方，随手记在这里。'));

      U.$$('.q-item', listCard).forEach(function (li) {
        var id = li.dataset.q;
        U.$('.q-toggle', li).addEventListener('click', function () {
          L.store.update(book.id, function (st) {
            var t = st.questions.filter(function (x) { return x.id === id; })[0];
            if (t) { t.status = t.status === 'resolved' ? 'open' : 'resolved'; t.resolvedAt = t.status === 'resolved' ? Date.now() : null; }
          });
          paintList();
        });
        U.$('.q-del', li).addEventListener('click', function () {
          UI.confirm('删除这个问题？', '删除').then(function (ok) {
            if (!ok) return;
            L.store.update(book.id, function (st) { st.questions = st.questions.filter(function (x) { return x.id !== id; }); });
            paintList();
          });
        });
        U.$('.q-answer', li).addEventListener('change', function () {
          L.store.update(book.id, function (st) {
            var t = st.questions.filter(function (x) { return x.id === id; })[0];
            if (t) t.answer = U.$('.q-answer', li).value.trim();
          });
          UI.toast('回答已保存', 'ok');
        });
      });
      syncNav(book, 'questions');
    }
    paintList();
  }

  /* ====================================================================
     导出与备份
     ==================================================================== */

  function exportTab(book, host) {
    var name = E.safeName(book.meta.title);
    var cards = U.el('div.grid2.export-grid');
    host.appendChild(cards);

    function card(title, desc, buttons) {
      var c = U.el('section.card.export-card');
      c.innerHTML = '<h3>' + esc(title) + '</h3><p class="muted">' + desc + '</p><div class="chips export-btns"></div>';
      U.$('.export-btns', c).appendChild(buttons);
      cards.appendChild(c);
      return c;
    }
    function btn(label, icon, fn, cls) { return U.el('button.btn.' + (cls || ''), { type: 'button', html: UI.icon(icon) + '<span>' + esc(label) + '</span>', onclick: fn }); }

    card('Markdown', '阅读进度、全部笔记、收藏和问题清单，导出为一个 .md 文件，可以放进任何笔记软件。', (function () {
      var box = U.el('div.chips');
      box.appendChild(btn('导出阅读研究', 'download', function () {
        U.download(name + '-阅读研究.md', E.readerMarkdown(book), 'text/markdown');
        UI.toast('已导出 Markdown', 'ok');
      }));
      box.appendChild(btn('复制到剪贴板', 'note', function () {
        U.copy(E.readerMarkdown(book)).then(function () { UI.toast('已复制到剪贴板', 'ok'); }, function () { UI.toast('复制失败，请改用导出', 'err'); });
      }, 'btn-ghost'));
      return box;
    })());

    card('JSON 备份', '把全部阅读数据原样备份成一个文件。换电脑或换浏览器时，用它恢复。', (function () {
      var box = U.el('div.chips');
      box.appendChild(btn('导出备份', 'download', function () {
        U.download(name + '-阅读数据备份.json', JSON.stringify(L.store.exportAll(), null, 2), 'application/json');
        UI.toast('已导出备份', 'ok');
      }));
      var file = U.el('input', { type: 'file', accept: '.json,application/json', class: 'hidden', 'aria-label': '选择备份文件' });
      box.appendChild(file);
      box.appendChild(btn('导入备份', 'plus', function () { file.click(); }, 'btn-ghost'));
      var mode = U.el('select.field', { 'aria-label': '导入方式' });
      mode.innerHTML = '<option value="merge">与现有数据合并</option><option value="replace">替换现有数据</option>';
      box.appendChild(mode);
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          var go = function () {
            try {
              var obj = JSON.parse(reader.result);
              L.store.importAll(obj, mode.value === 'replace');
              UI.toast('导入成功', 'ok');
            } catch (e) { UI.toast('导入失败：' + (e.message || e), 'err'); }
          };
          if (mode.value === 'replace') UI.confirm('替换会清掉这台设备上现有的全部阅读数据，确定吗？', '替换').then(function (ok) { if (ok) go(); });
          else go();
          file.value = '';
        };
        reader.onerror = function () { UI.toast('读取文件失败', 'err'); };
        reader.readAsText(f, 'utf-8');
      });
      return box;
    })());

    card('PDF', '把阅读研究整理成适合打印的版式，在弹出的打印窗口里选择「另存为 PDF」。人物传记等页面也可以直接用浏览器的打印功能保存。', (function () {
      var box = U.el('div.chips');
      box.appendChild(btn('打印阅读研究', 'download', function () { UI.print('<div class="print-doc">' + E.readerPrintHtml(book) + '</div>'); }));
      return box;
    })());

    card('导出某个条目', '把一个人物、事件或章节的档案导出为 Markdown。', (function () {
      var box = U.el('div.chips');
      var type = U.el('select.field', { 'aria-label': '选择条目类型' });
      type.innerHTML = ['character', 'event', 'theme', 'secret', 'family', 'decision', 'chapter'].map(function (t) { return '<option value="' + t + '">' + L.registry.TYPE_LABEL[t] + '</option>'; }).join('');
      var ent = U.el('select.field', { 'aria-label': '选择条目', style: { maxWidth: '260px' } });
      box.appendChild(type);
      box.appendChild(ent);
      function fill() {
        var t = type.value;
        var list = t === 'chapter' ? book.chapters : book[t === 'secret' ? 'secrets' : L.registry.TYPES[t]];
        ent.innerHTML = list.map(function (e) { return '<option value="' + U.attr(t === 'chapter' ? e.n : e.id) + '">' + esc(L.registry.label(t, e)) + '</option>'; }).join('');
      }
      type.addEventListener('change', fill);
      fill();
      box.appendChild(btn('导出为 Markdown', 'download', function () {
        var t = type.value, id = t === 'chapter' ? parseInt(ent.value, 10) : ent.value;
        var e = t === 'chapter' ? book.maps.chapter.get(id) : book.byId.get(id);
        U.download(name + '-' + E.safeName(L.registry.label(t, e)) + '.md', E.entityMarkdown(book, t, id), 'text/markdown');
        UI.toast('已导出', 'ok');
      }));
      return box;
    })());

    // 清空
    var danger = U.el('section.card.danger-card');
    danger.innerHTML = '<h3>清空本书的阅读数据</h3><p class="muted">删除这本书的阅读进度、笔记、收藏和问题清单。知识图谱本身的数据不受影响。建议先导出备份。</p>';
    danger.appendChild(btn('清空《' + book.meta.title + '》的阅读数据', 'trash', function () {
      UI.confirm('确定清空吗？这本书的进度、笔记、收藏和问题都会被删除，且无法恢复。', '清空').then(function (ok) {
        if (!ok) return;
        L.store.reset(book.id);
        UI.toast('已清空', 'ok');
        L.router.go(L.router.viewHref(book.id, 'reader'));
      });
    }, 'btn-danger'));
    host.appendChild(danger);
  }
})(window.LKG = window.LKG || {});

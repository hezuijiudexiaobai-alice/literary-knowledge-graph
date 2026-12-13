/* 文学知识图谱 · 应用外壳：导航、搜索框、路由调度 */
(function (L) {
  'use strict';

  var U = L.util;
  var A = L.app = { loadErrors: [], ready: false, _readyCbs: [], _cleanup: null, _booted: false };

  // 实体页面对应哪个导航标签
  var TAB_OF_TYPE = { character: 'characters', event: 'events', secret: 'info', family: 'families', decision: 'mind', theme: 'themes', chapter: 'chapters' };

  A.boot = function () {
    if (A._booted) return;
    A._booted = true;
    L.store.load();
    buildTabs();
    buildSearch();
    L.loader.load(function (errors) {
      A.loadErrors = errors;
      L.registry.catalogList.forEach(function (entry) {
        var b = L.registry.get(entry.id);
        if (b) b.searchIndex = L.search.build(b);
      });
      L.router.onChange(A.render);
      L.router.start();
      A.ready = true;
      A._readyCbs.forEach(function (cb) { try { cb(); } catch (e) { console.error(e); } });
      A._readyCbs = [];
    });
  };

  A.whenReady = function (cb) {
    if (A.ready) cb();
    else A._readyCbs.push(cb);
  };

  /* ---------- 顶栏 ---------- */

  function buildTabs() {
    var nav = U.$('#tabs');
    if (!nav) return;
    nav.innerHTML = '';
    Object.keys(L.router.VIEWS).forEach(function (name) {
      var v = L.router.VIEWS[name];
      if (!v.nav) return;
      var a = U.el('a.tab', { href: '#/' + name, dataset: { view: name }, text: v.title });
      nav.appendChild(a);
    });
    var toggle = U.$('#menu-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) { document.body.classList.remove('nav-open'); });
  }

  function markTabs(route) {
    var view = route.type ? TAB_OF_TYPE[route.type] : route.view;
    U.$$('#tabs .tab').forEach(function (a) { a.classList.toggle('active', a.dataset.view === view); a.toggleAttribute('aria-current', a.dataset.view === view); });
    if (view) document.body.classList.remove('nav-open');
  }

  function buildBookBar(book) {
    var bar = U.$('#bookbar');
    if (!bar) return;
    var list = L.registry.catalogList;
    if (list.length <= 1) { bar.innerHTML = ''; bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = '';
    var wrap = U.el('div.page.bookbar-inner');
    wrap.appendChild(U.el('span.bookbar-label', { text: '书目' }));
    list.forEach(function (entry) {
      wrap.appendChild(U.el('a.bookchip', { href: '#/book/' + encodeURIComponent(entry.id), cls: book && book.id === entry.id ? 'active' : '' }, [
        U.el('b', { text: entry.title }), U.el('span', { text: entry.author || '' }),
      ]));
    });
    bar.appendChild(wrap);
  }

  /* ---------- 搜索框 ---------- */

  function currentBookId() {
    var r = L.router.current;
    return (r && r.book) || L.registry.defaultId();
  }

  function renderResults(book, res, q) {
    var groups = [];
    var seen = {};
    res.forEach(function (r) {
      var label = r.type === 'note' ? '我的笔记' : L.registry.TYPE_LABEL[r.type];
      if (!seen[r.type]) { seen[r.type] = true; groups.push({ type: r.type, label: label, items: [] }); }
      groups[groups.length - 1].items.push(r);
    });
    return groups.map(function (g) {
      return '<div class="sr-group"><div class="sr-head">' + U.esc(g.label) + '</div>' + g.items.map(function (r) {
        var href = r.type === 'note'
          ? L.router.viewHref(book.id, 'reader', { note: r.entity.id })
          : L.router.entityHref(book.id, r.type, r.type === 'chapter' ? r.entity.n : r.entity.id);
        var name = r.type === 'note' ? (L.NOTE_KINDS[r.entity.kind] || {}).label + '笔记' : L.registry.label(r.type, r.entity);
        return '<a class="sr" href="' + U.attr(href) + '"><span class="sr-type">' + U.esc(g.label) + '</span><span class="sr-main"><span class="sr-name">' + U.esc(name) + '</span><span class="sr-snippet">' + L.search.snippet(r.entity, r.type, q) + '</span></span></a>';
      }).join('') + '</div>';
    }).join('');
  }

  function buildSearch() {
    var input = U.$('#search-input');
    var box = U.$('#search-results');
    if (!input || !box) return;
    var timer = null;
    function hide() { box.classList.remove('show'); box.innerHTML = ''; }

    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim();
        if (!q) { hide(); return; }
        var book = L.registry.get(currentBookId());
        if (!book) return;
        var res = L.search.run(book, q, { limit: 4, max: 16, withNotes: true });
        box.innerHTML = res.length ? renderResults(book, res, q) : '<div class="sr-none">没有找到与「' + U.esc(q) + '」相关的内容</div>';
        box.classList.add('show');
      }, 110);
    });
    input.addEventListener('focus', function () { if (box.innerHTML) box.classList.add('show'); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var q = input.value.trim();
        if (!q) return;
        e.preventDefault();
        L.router.go(L.router.viewHref(currentBookId(), 'search', { q: q }));
        input.blur();
        hide();
      } else if (e.key === 'Escape') {
        hide();
        input.blur();
      } else if (e.key === 'ArrowDown') {
        var first = box.querySelector('a.sr');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
    box.addEventListener('click', function (e) {
      if (e.target.closest('a')) hide();
      input.value = '';
    });
    box.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var links = U.$$('a.sr', box);
      var at = links.indexOf(document.activeElement);
      e.preventDefault();
      var next = e.key === 'ArrowDown' ? links[Math.min(links.length - 1, at + 1)] : links[Math.max(0, at - 1)];
      if (next) next.focus();
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.searchbox')) hide();
    });
    // 按 / 直接聚焦搜索框
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault();
      input.focus();
      input.select();
    });
  }

  /* ---------- 路由调度 ---------- */

  function dataBanner(book) {
    var errs = A.loadErrors.slice();
    var issues = book ? book.issues : [];
    var nErr = issues.filter(function (x) { return x.level === 'error'; }).length;
    var nWarn = issues.length - nErr;
    if (!errs.length && !nErr && !nWarn) return '';
    var bits = [];
    errs.forEach(function (e) { bits.push('「' + e.id + '」加载失败：' + e.error); });
    if (nErr) bits.push('「' + (book ? book.meta.title : '') + '」有 ' + nErr + ' 处数据错误');
    if (nWarn) bits.push(nWarn + ' ' + '处提醒');
    return '<div class="banner ' + (errs.length || nErr ? 'banner-error' : 'banner-warn') + '" role="status">' + L.ui.icon(errs.length || nErr ? 'warn' : 'info') +
      '<div>' + bits.map(function (b) { return '<div>' + U.esc(b) + '</div>'; }).join('') + '</div>' +
      (book ? '<a class="btn btn-sm" href="' + U.attr(L.router.viewHref(book.id, 'diagnose')) + '">查看详情</a>' : '') + '</div>';
  }

  A.render = function (route) {
    if (A._cleanup) {
      try { A._cleanup(); } catch (e) { console.error(e); }
      A._cleanup = null;
    }
    L.ui.hideTip();
    var main = U.$('#main');
    if (!main) return;
    var bookId = route.book || L.registry.defaultId();
    var book = L.registry.get(bookId);
    markTabs(route);
    buildBookBar(book);

    if (!L.registry.catalogList.length) {
      main.innerHTML = '<section class="card"><h2>还没有收录任何书</h2><p>在 <code>data/books/index.js</code> 里登记一本书，系统就会自动加载。具体写法见 <code>docs/SCHEMA.md</code>。</p></section>';
      document.title = '文学知识图谱';
      return;
    }
    if (!book) {
      main.innerHTML = '<section class="card"><h2>找不到这本书</h2><p>书目里没有「' + U.esc(bookId) + '」。</p><p><a class="btn" href="#/">返回首页</a></p></section>';
      return;
    }
    if (route.book && L.store.prefs().book !== bookId) L.store.setPref('book', bookId);

    main.innerHTML = dataBanner(book);
    var host = U.el('div.view-host');
    main.appendChild(host);
    var ctx = { book: book, route: route, q: route.q || {}, main: main, host: host };
    try {
      if (route.type) A._cleanup = L.views.entity(host, ctx) || null;
      else if (L.views[route.view]) A._cleanup = L.views[route.view](host, ctx) || null;
      else host.innerHTML = '<section class="card"><h2>页面不存在</h2><p><a class="btn" href="#/">返回首页</a></p></section>';
    } catch (e) {
      console.error('[LKG] 渲染页面时出错', e);
      host.innerHTML = '<section class="card"><h2>这个页面渲染时出了错</h2><pre class="crash">' + U.esc((e && e.stack) || String(e)) + '</pre><p><a class="btn" href="#/">返回首页</a></p></section>';
    }
    // 章节在索引里的键是 ch.<章号>，网址里只有章号
    var ent = route.type && route.id ? book.byId.get(route.type === 'chapter' ? 'ch.' + route.id : route.id) : null;
    document.title = (ent ? (L.registry.label(route.type, ent) + ' · ') : route.view && route.view !== 'overview' ? L.router.VIEWS[route.view].title + ' · ' : '') + book.meta.title + ' · 文学知识图谱';
    // 切换页面时直接回到顶部：页面内容已经全换了，再做平滑滚动只会让人看到新页面的中段
    if (!route.keepScroll) {
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
    }
  };
})(window.LKG = window.LKG || {});

/* 视图 · 信息流
 *
 * 《基督山伯爵》最精彩的设计之一：不同人物掌握的信息完全不同。
 * 这里用一张「秘密 × 人物」的矩阵回答：在故事的这一刻，谁知道什么、谁在隐瞒、谁误解了。
 * 拖动时间滑杆，可以看到消息是怎样一个一个人传开的。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  L.views = L.views || {};

  var DEFAULT_COLS = 18;
  var GLYPH = { knows: '知', hides: '瞒', mistaken: '误', public: '公', unaware: '' };

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }

  L.views.info = function (host, ctx) {
    var book = ctx.book, q = ctx.q;
    var chars = book.maps.character;
    var endPos = L.time.end(book);

    var state = {
      t: L.time.posOf(book, q.t),
      secret: book.maps.secret.has(q.secret) ? q.secret : null,
      who: chars.has(q.who) ? q.who : null,
      core: q.core === '1',
      more: q.more === '1',
      query: q.q || '',
    };

    host.innerHTML = UI.viewHead({
      kicker: '信息流 · 秘密与知情',
      title: '在故事的这一刻，谁知道什么',
      desc: '每一行是一个秘密，每一列是一个人物。拖动时间滑杆，看颜色怎样一格一格地变化——那就是消息传开的过程。点任意一格，可以查看这个人是什么时候、通过谁知道这件事的。',
      book: book,
    });

    var slider = UI.timeslider(book, { value: state.t, onChange: onTime });
    host.appendChild(slider.el);

    var toolbar = U.el('div.toolbar');
    var search = U.el('input.field.search', { type: 'search', placeholder: '搜索秘密或人物……', value: state.query, 'aria-label': '搜索秘密或人物' });
    toolbar.appendChild(search);
    var toggles = U.el('div.chips.filters', { role: 'group', 'aria-label': '筛选' });
    toolbar.appendChild(toggles);
    var jump = U.el('a.btn', { href: L.router.viewHref(book.id, 'characters', timeQuery()), title: '带着当前时刻切换到人物图谱' });
    jump.innerHTML = '切换到人物图谱 ' + UI.icon('next');
    toolbar.appendChild(jump);
    host.appendChild(toolbar);

    var split = U.el('div.split.info-split');
    var left = U.el('div.split-main');
    var matrixHost = U.el('div.table-wrap.matrix-wrap');
    left.appendChild(matrixHost);
    var legend = U.el('div.legend-row');
    left.appendChild(legend);
    var panel = C.sidePanel();
    split.appendChild(left);
    split.appendChild(panel.el);
    host.appendChild(split);

    var boardsHost = U.el('section.card.boards-card');
    host.appendChild(boardsHost);

    function matchSecret(s) {
      if (!state.query) return true;
      var hay = U.lc([s.title, s.name, s.question, s.fact, s.summary].join(' '));
      return U.lc(state.query).split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
    }
    function matchPerson(id) {
      if (!state.query) return true;
      var c = chars.get(id);
      var hay = U.lc([c.name, c.short, c.role, (c.aliases || []).join(' ')].join(' '));
      return U.lc(state.query).split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
    }

    function paintToggles() {
      toggles.innerHTML = '<button type="button" class="fchip' + (state.core ? ' on' : '') + '" data-toggle="core">只看核心秘密</button>' +
        '<button type="button" class="fchip' + (state.more ? ' on' : '') + '" data-toggle="more">' + (state.more ? '收回多余的人物' : '显示更多人物') + '</button>' +
        (state.who ? '<button type="button" class="fchip on" data-clear="who">' + UI.icon('close') + '只看「' + U.esc(chars.get(state.who).short || chars.get(state.who).name) + '」这一列</button>' : '');
    }

    toggles.addEventListener('click', function (e) {
      var b = e.target.closest('[data-toggle]');
      var clr = e.target.closest('[data-clear]');
      if (b) state[b.dataset.toggle] = !state[b.dataset.toggle];
      else if (clr) { state.who = null; }
      else return;
      paintToggles(); syncUrl(); rebuild();
    });
    search.addEventListener('input', U.debounce(function () { state.query = search.value.trim(); syncUrl(); rebuild(); }, 120));

    /* ---------- 矩阵 ---------- */

    function rebuild() {
      var m = Q.matrix(book, state.t);
      var people = m.people.filter(matchPerson);
      var shown = state.more ? people : people.slice(0, DEFAULT_COLS);
      var rows = book.secrets.filter(function (s) { return (!state.core || (s.importance || 1) >= 3) && matchSecret(s); });
      var phase = L.ui.phaseAt(book, state.t);

      var html = '<table class="matrix"><thead><tr><th class="corner">秘密 ＼ 人物</th>' +
        shown.map(function (id) {
          var c = chars.get(id);
          var on = state.who === id;
          return '<th class="col-head' + (on ? ' sel' : '') + '" data-who="' + U.attr(id) + '" title="' + U.attr(c.name + (c.role ? ' · ' + c.role : '')) + '"><span>' + U.esc(c.short || c.name) + '</span></th>';
        }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (s) {
        var states = m.rows.filter(function (r) { return r.secret === s; })[0].states;
        var exposed = m.rows.filter(function (r) { return r.secret === s; })[0].exposed;
        html += '<tr class="' + (state.secret === s.id ? 'sel' : '') + '"><th class="row-head" data-secret="' + U.attr(s.id) + '" title="' + U.attr(s.question || '') + '">' +
          '<span class="row-title">' + (s.importance >= 3 ? '<i class="imp" title="核心秘密">★</i>' : '') + U.esc(s.title || s.name) + '</span>' +
          '<span class="row-sub">' + (exposed ? '此时已公开' : (s.question || '')) + '</span></th>' +
          shown.map(function (id) {
            var k = Q.know(book, s.id, id, state.t);
            var rel = states.get(id);
            var title = chars.get(id).name + ' 对「' + (s.title || s.name) + '」：' + (C.KN[k.state] || C.KN.unaware).label;
            if (k.entry && book.maps.event.get(k.entry.at)) title += '（自 ' + UI.timeLabel(book, book.maps.event.get(k.entry.at)) + '）';
            if (rel === undefined) title += '（这个人与该秘密没有直接关联）';
            var on = state.secret === s.id && state.who === id;
            return '<td class="cell kn-' + k.state + (rel === undefined ? ' none' : '') + (on ? ' sel' : '') + '" data-secret="' + U.attr(s.id) + '" data-who="' + U.attr(id) + '" title="' + U.attr(title) + '">' + (GLYPH[k.state] || '') + '</td>';
          }).join('') + '</tr>';
      });
      html += '</tbody></table>';
      matrixHost.innerHTML = '<div class="matrix-meta"><span>' + rows.length + ' 个秘密 × ' + shown.length + ' 个人物' + (people.length > shown.length ? '（还有 ' + (people.length - shown.length) + ' 人未显示）' : '') + '</span>' +
        '<span class="muted">' + U.esc(phase ? phase.label : '') + '</span></div>' + html;

      legend.innerHTML = '<div class="legend-block"><b>格子的意思</b>' + C.legend([
        { label: '知：知情', color: '#8bb8ff' }, { label: '瞒：知情且在隐瞒', color: '#f0a1a8' }, { label: '误：相信了错误的版本', color: '#f0a874' },
        { label: '公：已公开', color: '#9bd9aa' }, { label: '空白：不知情', color: 'rgba(255,255,255,0.12)' },
      ]) + '</div><div class="legend-block"><b>怎样读</b><span class="muted">列按「牵涉的秘密数量」从左到右排列；鼠标悬停可看到说明；点击行头或列头可以筛选。</span></div>';

      slider.set(state.t, 'silent');
      renderPanel();
      renderBoards(rows);
      jump.href = L.router.viewHref(book.id, 'characters', timeQuery());
    }

    // 行头、列头、格子的点击
    matrixHost.addEventListener('click', function (e) {
      var cell = e.target.closest('.cell'), rh = e.target.closest('.row-head'), ch = e.target.closest('.col-head');
      if (cell) {
        // 点某一格：只看「这个人 × 这个秘密」；再点一次取消
        if (state.secret === cell.dataset.secret && state.who === cell.dataset.who) { state.secret = null; state.who = null; }
        else { state.secret = cell.dataset.secret; state.who = cell.dataset.who; }
      } else if (rh) {
        state.secret = rh.dataset.secret === state.secret ? null : rh.dataset.secret;
      } else if (ch) {
        state.who = ch.dataset.who === state.who ? null : ch.dataset.who;
        if (state.who) state.secret = null;
      } else return;
      paintToggles(); syncUrl(); rebuild();
    });
    // 悬停时高亮所在的行和列
    matrixHost.addEventListener('mouseover', function (e) {
      var cell = e.target.closest('.cell');
      if (!cell) return;
      U.$$('.cell.hl', matrixHost).forEach(function (x) { x.classList.remove('hl'); });
      U.$$('.col-head.hl', matrixHost).forEach(function (x) { x.classList.remove('hl'); });
      U.$$('.cell[data-who="' + cell.dataset.who + '"], .cell[data-secret="' + cell.dataset.secret + '"]', matrixHost).forEach(function (x) { x.classList.add('hl'); });
      var head = U.$('.col-head[data-who="' + cell.dataset.who + '"]', matrixHost);
      if (head) head.classList.add('hl');
    });
    matrixHost.addEventListener('mouseleave', function () {
      U.$$('.hl', matrixHost).forEach(function (x) { x.classList.remove('hl'); });
    });

    function onTime(v) {
      state.t = v;
      syncUrl();
      rebuild();
    }

    /* ---------- 面板 ---------- */

    function renderPanel() {
      var narrow = U.isNarrow();
      panel.inner.innerHTML = state.secret ? secretPanel(book.maps.secret.get(state.secret)) : state.who ? personPanel(chars.get(state.who)) : introPanel();
      if (narrow && (state.secret || state.who)) panel.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    panel.inner.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('[data-secret]'))) { state.secret = el.dataset.secret; state.who = el.dataset.who || null; paintToggles(); syncUrl(); rebuild(); return; }
      if ((el = e.target.closest('[data-who]'))) { state.who = el.dataset.who; state.secret = null; paintToggles(); syncUrl(); rebuild(); return; }
      if ((el = e.target.closest('[data-jump]'))) { state.t = parseInt(el.dataset.jump, 10); syncUrl(); rebuild(); return; }
      if ((el = e.target.closest('[data-clear]'))) { state.secret = null; state.who = null; paintToggles(); syncUrl(); rebuild(); }
    });

    function boardHtml(book, s, clickable) {
      var b = Q.secretBoard(book, s, state.t);
      return ['hides', 'mistaken', 'knows', 'unaware'].map(function (k) {
        return '<div class="board-row"><span class="board-label">' + C.knBadge(k) + '</span><span class="board-people">' +
          (b[k].length ? b[k].map(function (x) {
            return clickable ? '<button type="button" class="chip person' + (state.who === x.who ? ' on' : '') + '" data-secret="' + U.attr(s.id) + '" data-who="' + U.attr(x.who) + '">' + C.dot(UI.groupColor(book, chars.get(x.who).group)) + U.esc(chars.get(x.who).short || chars.get(x.who).name) + '</button>'
              : '<span class="chip person">' + C.dot(UI.groupColor(book, chars.get(x.who).group)) + U.esc(chars.get(x.who).short || chars.get(x.who).name) + '</span>';
          }).join('') : '<span class="muted">没有人</span>') + '</span></div>';
      }).join('');
    }

    function secretPanel(s) {
      var b = Q.secretBoard(book, s, state.t);
      var timeline = Q.secretTimeline(book, s.id);
      var focus = state.who ? chars.get(state.who) : null;
      var rows = timeline.filter(function (x) { return !focus || x.s.who === focus.id; });
      return C.dossier({
        kicker: '信息流 · 秘密档案',
        titleHtml: U.esc(s.title || s.name),
        meta: (s.importance >= 3 ? UI.pill('核心秘密', 'pill-solid') : '') + (b.exposed ? UI.pill('此时已公开') : UI.pill('此时仍是秘密')) + (focus ? UI.pill('只看 ' + (focus.short || focus.name)) : ''),
        actions: '<a class="btn" href="' + U.attr(L.router.entityHref(book.id, 'secret', s.id)) + '">完整秘密档案</a>' +
          '<button type="button" class="btn btn-ghost" data-clear="1">' + UI.icon('close') + '<span>关闭</span></button>',
        sections: [
          { title: '真相是什么', html: '<p><b>' + U.esc(s.question || '') + '</b></p>' + UI.rich(book, s.fact || '') },
          { titleHtml: '消息是怎样传开的' + (focus ? ' <span class="muted">· 只看 ' + U.esc(focus.short || focus.name) + '</span>' : ''), html: rows.length ? C.timeline(book, rows.map(function (x) {
            var who = chars.get(x.s.who);
            return {
              pos: x.pos,
              when: x.ev ? C.eventChip(book, x.ev, { cls: 'small' }) : '',
              head: (who ? UI.link(book, 'character', who.id, { label: who.name }) : U.esc(x.s.who)) + ' ' + C.knBadge(x.s.state) + '<span class="muted">' + U.esc(L.pages.knAction(x.s.action)) + (x.s.via ? ' · 来自 ' + UI.link(book, 'character', x.s.via) : '') + '</span>',
              body: UI.rich(book, x.s.note || '') + (x.pos <= state.t ? '<button type="button" class="linkbtn" data-jump="' + x.pos + '">回到这一刻</button>' : '<span class="future-tag">尚未发生</span>'),
            };
          }), state.t) : UI.empty('这个人没有牵涉这个秘密') },
          { title: '此刻的知情板', html: boardHtml(book, s, true) },
        ],
      });
    }

    function personPanel(c) {
      var kn = Q.knOf(book, c.id);
      var rows = [];
      kn.forEach(function (x) {
        if (!x.secret || x.pos > state.t) return;
        var row = rows.filter(function (r) { return r.secret === x.secret; })[0];
        if (row) row.s = x.s; else rows.push({ secret: x.secret, s: x.s, ev: x.ev });
      });
      var counts = { knows: 0, hides: 0, mistaken: 0 };
      rows.forEach(function (r) { if (counts[r.s.state] != null) counts[r.s.state]++; });
      return C.dossier({
        kicker: '信息流 · 人物',
        titleHtml: U.esc(c.name),
        meta: (c.role ? UI.pill(c.role) : ''),
        actions: '<a class="btn" href="' + U.attr(L.router.entityHref(book.id, 'character', c.id)) + '">完整传记</a>' +
          '<button type="button" class="btn btn-ghost" data-clear="1">' + UI.icon('close') + '<span>关闭</span></button>',
        sections: [
          { title: '此刻知道 ' + counts.knows + ' 件 · 隐瞒 ' + counts.hides + ' 件 · 误解 ' + counts.mistaken + ' 件', html: rows.length ? '<ul class="rel-list">' + rows.map(function (r) {
            return '<li><button type="button" class="rel-btn" data-secret="' + U.attr(r.secret.id) + '" data-who="' + U.attr(c.id) + '">' + C.knBadge(r.s.state) + '<b>' + U.esc(r.secret.title || r.secret.name) + '</b><span class="rel-state">' + U.esc(r.ev ? UI.timeLabel(book, r.ev) : '') + '</span></button></li>';
          }).join('') + '</ul>' : UI.empty('此刻没有牵涉任何秘密') },
          { title: 'TA 的信息变化时间线', html: C.timeline(book, kn.filter(function (x) { return x.secret; }).map(function (x) {
            return { pos: x.pos, when: x.ev ? C.eventChip(book, x.ev, { cls: 'small' }) : '', head: C.knBadge(x.s.state) + UI.link(book, 'secret', x.secret.id) + '<span class="muted">' + U.esc(L.pages.knAction(x.s.action)) + '</span>',
              body: UI.rich(book, x.s.note || '') + (x.pos <= state.t ? '<button type="button" class="linkbtn" data-jump="' + x.pos + '">回到这一刻</button>' : '<span class="future-tag">尚未发生</span>') };
          }), state.t) },
        ],
      });
    }

    function introPanel() {
      // 谁掌握的秘密最多，哪些秘密被隐瞒得最久
      var m = Q.matrix(book, state.t);
      var rank = m.people.slice(0, 8);
      var soon = book.timeline[Math.min(state.t + 1, endPos)];
      return C.dossier({
        kicker: '信息流',
        title: '点一格、一个秘密或一个人物',
        sections: [
          { title: '此刻', html: C.kv([
            { k: '仍是秘密', v: book.secrets.filter(function (s) { return !(s.exposedAt && Q.pos(book, s.exposedAt) <= state.t); }).length + ' 个' },
            { k: '已经公开', v: book.secrets.filter(function (s) { return s.exposedAt && Q.pos(book, s.exposedAt) <= state.t; }).length + ' 个' },
            { k: '有人被蒙在鼓里', v: m.rows.filter(function (r) { return Array.from(r.states.values()).some(function (v) { return v === 'unaware' || v === 'mistaken'; }); }).length + ' 个秘密' },
          ]) },
          { title: '牵涉秘密最多的人物', html: '<div class="chips">' + rank.map(function (id) {
            var c = chars.get(id);
            return '<button type="button" class="chip person" data-who="' + U.attr(id) + '">' + C.dot(UI.groupColor(book, c.group)) + U.esc(c.short || c.name) + ' <span class="n">' + (m.involvement.get(id) || 0) + '</span></button>';
          }).join('') + '</div>' },
          { title: '怎样操作', html: '<ul class="howto"><li>拖动上方的时间滑杆：看格子颜色随剧情变化</li><li>点行头的秘密名：看它的传播经过</li><li>点列头的人名：看这个人此刻知道、隐瞒、误解了什么</li><li>点某一格：只看这个人和这个秘密</li>' +
            (state.t < endPos ? '<li>下一刻之后：' + UI.link(book, 'event', soon.id) + '</li>' : '') + '</ul>' },
        ],
      });
    }

    /* ---------- 每个秘密的知情板 ---------- */

    function renderBoards(rows) {
      boardsHost.innerHTML = '<div class="card-head"><div><h3>逐个秘密看知情板</h3><p class="muted">与矩阵使用同一个时刻。点人名可以定位到那一格。</p></div></div>' +
        (rows.length ? '<div class="boards">' + rows.map(function (s) {
          return '<div class="board' + (state.secret === s.id ? ' sel' : '') + '"><h4>' + UI.link(book, 'secret', s.id) + '</h4>' + boardHtml(book, s, true) + '</div>';
        }).join('') + '</div>' : UI.empty('没有符合条件的秘密'));
    }
    boardsHost.addEventListener('click', function (e) {
      var b = e.target.closest('[data-secret]');
      if (!b) return;
      state.secret = b.dataset.secret;
      state.who = b.dataset.who || null;
      paintToggles(); syncUrl(); rebuild();
    });

    /* ---------- 网址状态 ---------- */

    function timeQuery() {
      var p = {};
      if (state.t < endPos) p.t = book.timeline[state.t].id;
      if (state.who) p.who = state.who;
      return p;
    }

    function syncUrl() {
      var p = timeQuery();
      if (state.secret) p.secret = state.secret;
      if (state.core) p.core = '1';
      if (state.more) p.more = '1';
      if (state.query) p.q = state.query;
      try { history.replaceState(null, '', L.router.viewHref(book.id, 'info', p)); } catch (e) { /* 忽略 */ }
    }

    paintToggles();
    rebuild();

    return function cleanup() {};
  };
})(window.LKG = window.LKG || {});

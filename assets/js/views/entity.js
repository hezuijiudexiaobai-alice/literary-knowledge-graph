/* 实体页面：人物传记、事件、主题、秘密、家族、决策、章节 */
(function (L) {
  'use strict';

  var U = L.util;
  var UI = L.ui;
  var C = L.common;
  var Q = L.q;
  var N = L.notesUI;
  L.views = L.views || {};
  var P = L.pages = {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  function esc(s) { return U.esc(s); }

  function head(o) {
    return '<header class="entity-head"><div>' +
      (o.kicker ? '<div class="kicker">' + esc(o.kicker) + '</div>' : '') +
      '<h1>' + o.title + '</h1>' +
      (o.subtitle ? '<div class="subtitle">' + (o.subtitleRaw ? o.subtitle : esc(o.subtitle)) + '</div>' : '') +
      (o.meta ? '<div class="dossier-meta">' + o.meta + '</div>' : '') +
      '</div>' +
      (o.actions ? '<div class="entity-actions">' + o.actions + '</div>' : '') +
      '</header>';
  }

  function actions(book, type, ref, extra) {
    return N.bookmarkButton(book, type, ref) +
      '<button type="button" class="btn btn-ghost" data-print title="打印这一页，或在打印窗口里另存为 PDF">' + UI.icon('download') + '<span>打印 / PDF</span></button>' +
      (extra || '');
  }

  function notFound(host, what) {
    host.innerHTML = '<section class="card"><h2>找不到这个条目</h2><p>数据里没有「' + esc(what) + '」。</p><p><a class="btn" href="#/">返回首页</a></p></section>';
  }

  L.views.entity = function (host, ctx) {
    var book = ctx.book, route = ctx.route;
    var type = route.type, id = route.id;
    if (type === '@') {
      var any = book.byId.get(id);
      if (any) {
        L.router.go(L.router.entityHref(book.id, any._type, any._type === 'chapter' ? any.n : any.id));
        return;
      }
      return notFound(host, id);
    }
    var entity = type === 'chapter' ? book.maps.chapter.get(parseInt(id, 10)) : book.byId.get(id);
    if (!entity || entity._type !== type || !P[type]) return notFound(host, (type || '') + '/' + id);
    var q = Object.assign({}, ctx.q);
    q.t = q.t != null ? L.time.posOf(book, q.t) : L.time.end(book);
    P[type](host, book, entity, q);
    N.bindBookmarkButtons(host, book);
    U.$$('[data-print]', host).forEach(function (b) { b.addEventListener('click', UI.printPage); });
  };

  /* ====================================================================
     共用片段
     ==================================================================== */

  function relHead(book, rel, h, withDir) {
    var type = C.relType(book, h.entry.kind || rel.type);
    var tone = C.tone(book, h.entry.tone == null ? 0 : h.entry.tone);
    var dir = withDir && h.entry.dir && h.entry.dir !== 'both' ? '<span class="muted">' + esc(Q.dirLabel(book, rel, h.entry.dir)) + '</span>' : '';
    return '<b>' + esc(h.entry.state) + '</b> ' + type + ' ' + tone + ' ' + dir;
  }

  function relHistoryHtml(book, rel, t) {
    var hist = Q.relHistory(book, rel);
    return C.timeline(book, hist.map(function (h) {
      return {
        pos: h.pos,
        when: h.ev ? C.eventChip(book, h.ev, { cls: 'small' }) : '',
        head: relHead(book, rel, h, true),
        body: UI.rich(book, h.entry.note || '') + (h.entry.until ? '<div class="muted">持续到 ' + UI.entityLink(book, h.entry.until) + '</div>' : ''),
      };
    }), t);
  }

  function knHistoryHtml(book, secret, who, t) {
    var items = Q.secretTimeline(book, secret.id).filter(function (x) { return x.s.who === who; });
    return C.timeline(book, items.map(function (x) {
      return {
        pos: x.pos,
        when: x.ev ? C.eventChip(book, x.ev, { cls: 'small' }) : '',
        head: C.knBadge(x.s.state) + (x.s.action ? '<span class="muted">' + esc(ACTIONS[x.s.action] || x.s.action) + '</span>' : '') + (x.s.via ? '<span class="muted">消息来自 ' + UI.link(book, 'character', x.s.via) + '</span>' : ''),
        body: UI.rich(book, x.s.note || ''),
      };
    }), t);
  }

  // 信息条目里 action 字段的中文说法
  var ACTIONS = {
    learns: '得知', discovers: '发现', told: '被告知', deduces: '推断出', conceals: '开始隐瞒', mistakes: '产生了误解',
    realizes: '意识到', forgets: '不再记得', reveals: '说了出去', denies: '矢口否认', suspects: '开始怀疑', loses: '失去了消息',
  };
  P.knAction = function (a) { return ACTIONS[a] || a || ''; };

  function arcHtml(book, arc) {
    var html = '<ol class="arc">';
    arc.forEach(function (s, i) {
      if (i) html += '<li class="down" aria-hidden="true">↓</li>';
      html += '<li><span class="num">' + (i + 1) + '</span><div><div class="stage">' + (s.at ? UI.link(book, 'event', s.at, { label: s.stage }) : esc(s.stage)) + '</div>' +
        (s.note ? '<div class="note">' + UI.rich(book, s.note) + '</div>' : '') + '</div></li>';
    });
    return html + '</ol>';
  }
  P.arcHtml = arcHtml;

  function decisionBrief(book, dc) {
    var actual = arr(dc.options).filter(function (o) { return o.actual; })[0];
    var ev = dc.at ? book.maps.event.get(dc.at) : null;
    return C.linkBox(L.router.entityHref(book.id, 'decision', dc.id), 'card entity-card',
      '<div class="kicker">关键决策</div><h3>' + esc(dc.title) + '</h3>' +
      (actual ? '<p>实际选择：<b>' + esc(actual.label) + '</b></p>' : '') +
      (ev ? '<p>' + esc(UI.timeLabel(book, ev)) + ' · ' + esc(ev.name) + '</p>' : '') +
      '<div class="foot">' + C.chaptersOf(book, dc) + '</div>', '打开决策：' + dc.title);
  }
  P.decisionBrief = decisionBrief;

  /* ====================================================================
     人物传记
     ==================================================================== */

  P.character = function (host, book, c, q) {
    var t = q.t;
    var g = UI.groupMeta(book, c.group);
    var chars = book.maps.character;
    var life = Q.eventsOf(book, c.id);
    var keyLife = life.filter(function (x) { return (x.ev.importance || 1) >= 2; });
    var rels = Q.relationsOf(book, c.id).map(function (r) { return { rel: r, st: Q.relState(book, r, t) }; });
    rels.sort(function (x, y) { return (x.st.started - y.st.started) || (y.st.tone - x.st.tone) || (y.st.active - x.st.active); });
    var fam = Q.familyOf(book, c.id);
    var themes = Q.themesOf(book, c.id);
    var decs = (c.decisions || []).map(function (id) { return book.maps.decision.get(id); }).filter(Boolean).concat(Q.decisionsOf(book, c.id).filter(function (d) { return (c.decisions || []).indexOf(d.id) < 0; }));
    var kn = Q.knOf(book, c.id);
    var knRows = [];
    kn.forEach(function (x) {
      if (!x.secret || x.pos > t) return;
      var row = knRows.filter(function (r) { return r.secret === x.secret; })[0];
      if (row) { row.s = x.s; } else knRows.push({ secret: x.secret, s: x.s });
    });
    var chapters = Q.chaptersOf(book, c.id);

    var left = '';
    var right = '';

    /* 传记 */
    left += '<section class="card"><h3>人物传记</h3>' +
      (c.summary ? '<div class="thesis" style="font-size:15px">' + UI.rich(book, c.summary) + '</div>' : '') +
      (c.intro ? '<div class="txt">' + UI.rich(book, c.intro) + '</div>' : '') +
      arr(c.bio).map(function (b) { return '<h4 style="margin-top:14px">' + esc(b.title) + '</h4>' + UI.block(book, b.text || b, b.kind) + (b.chapters ? '<div class="evline">' + b.chapters.map(function (n) { return UI.link(book, 'chapter', n); }).join(' ') + '</div>' : ''); }).join('') +
      '</section>';

    /* 基础身份与家庭 */
    var famRows = rels.filter(function (x) { return x.st.started && UI.relTypeMeta(book, x.st.type).family; });
    left += '<section class="card"><h3>基础身份与家庭背景</h3>' +
      (arr(c.identity).length ? C.kv(arr(c.identity).map(function (r) { return { k: r.k, v: r.v }; })) : UI.empty('数据里还没有整理这项')) +
      (c.family ? '<div class="dsec"><b>家庭背景</b>' + UI.block(book, c.family) + '</div>' : '') +
      (fam ? '<div class="evline"><span class="evlabel">所属家族</span>' + UI.link(book, 'family', fam.id) + '</div>' : '') +
      (famRows.length ? '<div class="dsec"><b>家人</b><ul class="rel-list">' + famRows.map(function (x) {
        var other = chars.get(Q.otherOf(x.rel, c.id));
        return '<li class="rel-item"><a class="rel-btn" href="' + U.attr(L.router.viewHref(book.id, 'characters', { rel: x.rel.id })) + '">' + C.dot(UI.groupColor(book, other.group)) + '<b>' + esc(other.name) + '</b><span class="rel-state">' + esc(x.st.state) + '</span></a></li>';
      }).join('') + '</ul></div>' : '') +
      '</section>';

    /* 性格特征（解读性质） */
    var ps = c.personality || {};
    if (ps.traits || ps.desire || ps.fear || ps.weakness || ps.values) {
      left += '<section class="card"><div class="card-head"><div><h3>性格特征</h3></div>' + UI.kindTag(ps.kind || 'reading') + '</div>' +
        (ps.traits ? '<div class="traits">' + arr(ps.traits).map(function (x) { return '<span class="trait">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
        C.kv([
          ps.values ? { k: '价值观', v: ps.values } : null,
          ps.desire ? { k: '核心欲望', v: ps.desire } : null,
          ps.fear ? { k: '最大恐惧', v: ps.fear } : null,
          ps.weakness ? { k: '性格弱点', v: ps.weakness } : null,
        ]) +
        (ps.basis ? '<div class="evline"><span class="evlabel">判断依据</span>' + ps.basis.map(function (n) { return UI.link(book, 'chapter', n); }).join(' ') + '</div>' : '') +
        '<p class="muted small">性格与欲望是根据人物在原著中的言行归纳的，不是作者直接写下的结论。</p></section>';
    }

    /* 人物弧光 */
    if (arr(c.arc).length) {
      left += '<section class="card"><h3>人物弧光 <span class="muted" style="font-weight:400;font-size:13px">从故事开始到结束的变化</span></h3>' + arcHtml(book, c.arc) + '</section>';
    }

    /* 人生经历 */
    if (life.length) {
      left += '<section class="card"><div class="card-head"><div><h3>人生经历</h3><p class="muted">按剧情顺序列出 TA 参与的事件，点击可查看详情</p></div></div>' +
        C.timeline(book, keyLife.map(function (x) {
          return {
            pos: x.ev._pos,
            when: C.eventChip(book, x.ev, { cls: 'small' }),
            head: (x.role ? UI.pill(x.role) + ' ' : '') + UI.link(book, 'event', x.ev.id, { label: x.ev.name, cls: 'strong' }),
            body: (x.note ? UI.rich(book, x.note) + ' ' : '') + UI.rich(book, x.ev.summary || ''),
          };
        }), t);
      if (life.length > keyLife.length) {
        left += '<details class="more"><summary>还有 ' + (life.length - keyLife.length) + ' 个次要事件</summary>' +
          '<div class="evchips" style="margin-top:10px">' + life.filter(function (x) { return (x.ev.importance || 1) < 2; }).map(function (x) { return C.eventChip(book, x.ev); }).join('') + '</div></details>';
      }
      left += '</section>';
    }

    /* 关键决策 */
    if (decs.length) {
      left += '<section class="card"><h3>关键决策</h3><div class="card-grid">' + decs.map(function (dc) { return decisionBrief(book, dc); }).join('') + '</div></section>';
    }

    /* 结局 */
    if (c.fate) {
      left += '<section class="card"><h3>人物结局</h3>' + UI.block(book, c.fate) + '</section>';
    }

    /* 原著依据 */
    left += '<section class="card"><h3>原著依据</h3>' +
      arr(c.evidence).map(function (e) {
        return '<div class="evline"><span class="evlabel">' + esc(e.note || '对应情节') + '</span>' + arr(e.chapters).map(function (n) { return UI.link(book, 'chapter', n); }).join(' ') + '</div>';
      }).join('') +
      (chapters.length ? '<div class="dsec"><b>出现过的章节（由事件自动汇总）</b><div class="chips">' + chapters.map(function (x) {
        return UI.link(book, 'chapter', x.n, { label: '第' + x.n + '章' + (x.count > 1 ? ' ×' + x.count : ''), cls: 'chip' });
      }).join('') + '</div></div>' : '') +
      '<p class="muted small">章节号沿用法文原著的 117 章编号；不同中译本的分章和章名可能略有差异。</p></section>';

    /* ---- 右栏 ---- */
    if (c.motive) right += '<section class="card"><h3>人物动机 <span class="muted" style="font-weight:400;font-size:13px">为什么做出这些选择</span></h3>' + UI.block(book, c.motive, 'reading') + '</section>';

    if (rels.length) {
      right += '<section class="card"><div class="card-head"><div><h3>人际关系</h3><p class="muted">每段关系都可以展开看完整变化</p></div><a class="btn btn-sm btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'characters', { sel: c.id })) + '">在图谱中查看</a></div>' +
        rels.map(function (x) {
          var other = chars.get(Q.otherOf(x.rel, c.id));
          var hist = Q.relHistory(book, x.rel);
          return '<details class="relbox' + (x.st.started ? '' : ' notyet') + '"><summary>' +
            C.dot(UI.groupColor(book, other.group)) + '<b>' + esc(other.name) + '</b>' +
            '<span class="rel-state">' + (x.st.started ? esc(x.st.state) : '<span class="muted">尚未开始</span>') + '</span>' +
            (x.st.started ? C.tone(book, x.st.tone) : '') + '</summary>' +
            '<div class="relbox-body">' + (x.st.started && x.st.entry && x.st.entry.note ? UI.rich(book, x.st.entry.note) : '') +
            relHistoryHtml(book, x.rel, t) +
            '<div class="evline"><a class="linkbtn" href="' + U.attr(L.router.viewHref(book.id, 'characters', { rel: x.rel.id })) + '">在图谱中查看这段关系</a></div></div></details>';
        }).join('') + '</section>';
    }

    if (knRows.length) {
      right += '<section class="card"><div class="card-head"><div><h3>知道 · 隐瞒 · 误解</h3><p class="muted">TA 牵涉的秘密，以及此刻的状态</p></div><a class="btn btn-sm btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'info', { who: c.id, t: t >= L.time.end(book) ? '' : book.timeline[t].id })) + '">在信息流中查看</a></div>' +
        knRows.map(function (r) {
          return '<details class="relbox"><summary>' + C.knBadge(r.s.state) + '<b>' + esc(r.secret.title || r.secret.name) + '</b></summary>' +
            '<div class="relbox-body"><div class="muted">' + UI.rich(book, r.secret.fact || '') + '</div>' + knHistoryHtml(book, r.secret, c.id, t) + '</div></details>';
        }).join('') + '</section>';
    }

    if (themes.length) {
      right += '<section class="card"><h3>主题关联</h3><ul class="rel-list">' + themes.map(function (x) {
        return '<li><a class="rel-btn" href="' + U.attr(L.router.entityHref(book.id, 'theme', x.theme.id)) + '"><b>' + esc(x.theme.name) + '</b>' + (x.angle ? '<span class="rel-state">' + esc(x.angle) + '</span>' : '') + '</a></li>';
      }).join('') + '</ul></section>';
    }

    host.innerHTML = head({
      kicker: g.label + ' · 人物传记',
      title: esc(c.name),
      subtitle: c.role,
      meta: (c.aliases || []).map(function (a) { return UI.pill(a, 'pill-alias', '别名 / 化名 / 其它译名'); }).join(''),
      actions: actions(book, 'character', c.id,
        '<a class="btn" href="' + U.attr(L.router.viewHref(book.id, 'characters', { sel: c.id })) + '">在关系图中定位</a>' +
        '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'events', { who: c.id })) + '">TA 的事件</a>' +
        '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'info', { who: c.id })) + '">TA 知道什么</a>'),
    }) + '<div class="entity-grid"><div class="col">' + left + '</div><div class="col">' + right + '</div></div>';
    host.appendChild(N.section(book, 'character', c.id));
  };

  /* ====================================================================
     事件
     ==================================================================== */

  function evLink(book, ev, o) {
    o = o || {};
    return C.linkBox(L.router.entityHref(book.id, 'event', ev.id), 'evrow',
      '<span class="ev-when">' + esc(UI.timeLabel(book, ev)) + '</span><span class="ev-name">' + esc(ev.name) + '</span>' +
      (o.note ? '<div class="ev-note">' + UI.rich(book, o.note) + '</div>' : ''), '打开事件：' + ev.name);
  }

  P.event = function (host, book, ev, q) {
    var t = q.t;
    var chars = book.maps.character;
    var phase = L.time.phaseOf(book, ev);
    var branch = (book.meta.branches || []).filter(function (b) { return b.id === ev.branch; })[0];
    var causes = Q.causesOf(book, ev.id), effects = Q.effectsOf(book, ev.id);
    var up = Q.trace(book, ev.id, 'up'), down = Q.trace(book, ev.id, 'down');
    var relChanges = Q.relationChangesAt(book, ev.id);
    var knChanges = Q.knChangesAt(book, ev.id);
    var idx = ev._pos;
    var prev = book.timeline[idx - 1], next = book.timeline[idx + 1];
    var themes = Q.themesOf(book, ev.id);

    var left = '<section class="card"><h3>发生了什么</h3><div class="thesis">' + UI.rich(book, ev.summary || '') + '</div>' +
      (ev.detail ? UI.block(book, ev.detail) : '') + '</section>';

    if (arr(ev.effects).length) {
      var direct = arr(ev.effects).filter(function (e) { return e.kind !== 'long'; });
      var long = arr(ev.effects).filter(function (e) { return e.kind === 'long'; });
      left += '<section class="card"><h3>影响</h3>' +
        (direct.length ? '<div class="dsec"><b>直接影响</b>' + direct.map(function (e) { return UI.rich(book, e.text); }).join('') + '</div>' : '') +
        (long.length ? '<div class="dsec"><b>长期影响</b>' + long.map(function (e) { return UI.rich(book, e.text); }).join('') + '</div>' : '') + '</section>';
    }

    if (ev._parts.length) {
      left += '<section class="card"><h3>参与人物</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>人物</th><th>在事件中的位置</th><th>说明</th></tr></thead><tbody>' +
        ev._parts.map(function (p) {
          var c = chars.get(p.id);
          if (!c) return '';
          return '<tr><td>' + C.dot(UI.groupColor(book, c.group)) + ' ' + UI.link(book, 'character', c.id, { label: c.name }) + '</td><td>' + (p.role ? UI.pill(p.role) : '') + '</td><td>' + (p.note ? UI.rich(book, p.note) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
    }

    if (relChanges.length) {
      left += '<section class="card"><h3>这件事改变了哪些关系</h3>' + relChanges.map(function (x) {
        var a = chars.get(x.rel.a), b = chars.get(x.rel.b);
        return '<div class="changerow">' + UI.link(book, 'character', a.id) + '<span class="sep">与</span>' + UI.link(book, 'character', b.id) +
          '<span class="arrow">→</span><b>' + esc(x.entry.state) + '</b>' + C.tone(book, x.entry.tone == null ? 0 : x.entry.tone) +
          (x.entry.note ? '<div class="muted">' + UI.rich(book, x.entry.note) + '</div>' : '') +
          '<div><a class="linkbtn" href="' + U.attr(L.router.viewHref(book.id, 'characters', { rel: x.rel.id, t: ev.id })) + '">在图谱中查看此刻的关系</a></div></div>';
      }).join('') + '</section>';
    }

    if (knChanges.length) {
      left += '<section class="card"><h3>谁在这一刻知道 / 隐瞒了什么</h3>' + knChanges.map(function (s) {
        var who = chars.get(s.who), sec = book.maps.secret.get(s.secret);
        return '<div class="changerow">' + UI.link(book, 'character', who.id) + C.knBadge(s.state) +
          '<b>' + UI.link(book, 'secret', sec.id) + '</b>' +
          (s.via ? '<span class="sep">（来自 ' + UI.link(book, 'character', s.via) + '）</span>' : '') +
          (s.note ? '<div class="muted">' + UI.rich(book, s.note) + '</div>' : '') + '</div>';
      }).join('') + '</section>';
    }

    var right = '<section class="card"><h3>在因果链上的位置</h3>' +
      '<div class="dsec"><b>上游 · 是什么导致了它</b>' + (causes.length ? '<div class="evrows">' + causes.map(function (x) { return evLink(book, x.ev, { note: x.note }); }).join('') + '</div>' : UI.empty('没有标注上游事件')) + '</div>' +
      '<div class="dsec"><b>下游 · 它又导致了什么</b>' + (effects.length ? '<div class="evrows">' + effects.map(function (x) { return evLink(book, x.ev, { note: x.note }); }).join('') + '</div>' : UI.empty('没有标注下游事件')) + '</div>' +
      (up.length ? '<details class="more"><summary>一路追溯全部远因（' + up.length + ' 个事件）</summary><div class="evchips" style="margin-top:10px">' + up.map(function (e) { return C.eventChip(book, e); }).join('') + '</div></details>' : '') +
      (down.length ? '<details class="more"><summary>一路追踪全部后果（' + down.length + ' 个事件）</summary><div class="evchips" style="margin-top:10px">' + down.map(function (e) { return C.eventChip(book, e); }).join('') + '</div></details>' : '') +
      '<div class="evline"><a class="linkbtn" href="' + U.attr(L.router.viewHref(book.id, 'events', { sel: ev.id })) + '">在事件图谱中查看</a></div></section>';

    if (arr(ev.secrets).length) {
      right += '<section class="card"><h3>涉及的秘密</h3><ul class="rel-list">' + ev.secrets.map(function (id) {
        var s = book.maps.secret.get(id);
        return s ? '<li><a class="rel-btn" href="' + U.attr(L.router.viewHref(book.id, 'info', { secret: id, t: ev.id })) + '">' + C.dot('#f0a1a8') + '<b>' + esc(s.title || s.name) + '</b></a></li>' : '';
      }).join('') + '</ul></section>';
    }

    if (themes.length) {
      right += '<section class="card"><h3>相关主题</h3><div class="chips">' + themes.map(function (x) {
        return UI.link(book, 'theme', x.theme.id, { label: x.theme.name, cls: 'chip' });
      }).join('') + '</div></section>';
    }

    if (arr(ev.chapters).length) {
      right += '<section class="card"><h3>原著依据</h3><div class="chips">' + ev.chapters.map(function (n) {
        var ch = book.maps.chapter.get(n);
        return UI.link(book, 'chapter', n, { label: '第' + n + '章' + (ch && ch.zh ? ' ' + ch.zh : ''), cls: 'chip' });
      }).join('') + '</div></section>';
    }

    host.innerHTML = head({
      kicker: (phase ? phase.label : '') + ' · 事件档案',
      title: esc(ev.name),
      subtitle: UI.timeLabel(book, ev) + (ev.place ? ' · ' + ev.place : ''),
      meta: (branch ? UI.pill(branch.label, 'pill', '故事线') : '') + (ev.importance >= 3 ? UI.pill('关键转折', 'pill-solid') : '') + arr(ev.chapters).map(function (n) { return UI.link(book, 'chapter', n, { label: '第' + n + '章', cls: 'chip' }); }).join(''),
      actions: actions(book, 'event', ev.id,
        '<a class="btn" href="' + U.attr(L.router.viewHref(book.id, 'events', { sel: ev.id })) + '">在事件图谱中查看</a>' +
        '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'characters', { t: ev.id })) + '">此刻的人物关系</a>'),
    }) + '<div class="entity-grid"><div class="col">' + left + '</div><div class="col">' + right + '</div></div>' +
      '<nav class="pager" aria-label="前后事件">' + (prev ? '<a class="pager-link prev" href="' + U.attr(L.router.entityHref(book.id, 'event', prev.id)) + '"><span>' + UI.icon('prev') + ' 之前</span><b>' + esc(prev.name) + '</b></a>' : '<span></span>') +
      (next ? '<a class="pager-link next" href="' + U.attr(L.router.entityHref(book.id, 'event', next.id)) + '"><span>之后 ' + UI.icon('next') + '</span><b>' + esc(next.name) + '</b></a>' : '<span></span>') + '</nav>';
    host.appendChild(N.section(book, 'event', ev.id));
  };

  /* ====================================================================
     主题
     ==================================================================== */

  P.theme = function (host, book, th, q) {
    var body = '<section class="card"><div class="kicker">核心问题</div><p class="thesis question">' + esc(th.question || '') + '</p>' +
      arr(th.takes).map(function (tk) { return UI.block(book, tk, 'reading'); }).join('') + '</section>';

    body += '<section class="card"><h3>与人物</h3>' + (th._chars.length ? '<div class="card-grid">' + th._chars.map(function (x) {
      var c = book.maps.character.get(x.id);
      return c ? C.linkBox(L.router.entityHref(book.id, 'character', c.id), 'card entity-card',
        '<h3>' + C.dot(UI.groupColor(book, c.group)) + esc(c.name) + '</h3>' + (x.angle ? '<p>' + esc(x.angle) + '</p>' : (c.summary ? '<p>' + esc(c.summary) + '</p>' : '')), '打开人物传记：' + c.name) : '';
    }).join('') + '</div>' : UI.empty('还没有关联人物')) + '</section>';

    // 右栏：事件、秘密、章节——左边是「怎么想」，右边是「落在哪里」
    var side = '<section class="card"><h3>与事件</h3>' + (th._events.length ? '<div class="evrows">' + th._events.map(function (x) {
      var e = book.maps.event.get(x.id);
      return e ? evLink(book, e, { note: x.angle }) : '';
    }).join('') + '</div>' : UI.empty('还没有关联事件')) + '</section>';

    if (th._secrets.length) {
      side += '<section class="card"><h3>与秘密</h3><div class="chips">' + th._secrets.map(function (x) {
        var s = book.maps.secret.get(x.id);
        return s ? UI.link(book, 'secret', s.id, { label: s.title || s.name, cls: 'chip' }) : '';
      }).join('') + '</div></section>';
    }

    if (arr(th.chapters).length) {
      side += '<section class="card"><h3>相关章节 <span class="muted" style="font-weight:400;font-size:13px">可以从这些章节重新进入这本书</span></h3><div class="chapters-mini">' + th.chapters.map(function (n) {
        var ch = book.maps.chapter.get(n);
        return UI.link(book, 'chapter', n, { label: '第' + n + '章 ' + (ch ? ch.zh : ''), cls: 'chip' });
      }).join(' ') + '</div></section>';
    }

    host.innerHTML = head({
      kicker: '主题 · ' + (th.group || '思想结构'),
      title: esc(th.name),
      subtitle: th.question,
      meta: (th.aliases || []).map(function (a) { return UI.pill(a, 'pill-alias', '相关说法'); }).join(''),
      actions: actions(book, 'theme', th.id, '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'themes')) + '">全部主题</a>'),
    }) + '<div class="entity-grid"><div class="col">' + body + '</div><div class="col">' + side + '<section class="card"><h3>怎样读这一页</h3><ul class="howto"><li>「核心问题」是这张图谱提出的阅读角度，不是作者的原话</li><li>每一条「解读」都可以回到相关章节去核对</li><li>你可以在下面写下自己的判断，与图谱的解读分开保存</li></ul></section></div></div>';
    host.appendChild(N.section(book, 'theme', th.id));
  };

  /* ====================================================================
     秘密
     ==================================================================== */

  P.secret = function (host, book, s, q) {
    var t = q.t;
    var chars = book.maps.character;
    var timeline = Q.secretTimeline(book, s.id);
    var board = Q.secretBoard(book, s, t);
    var related = book.events.filter(function (e) { return arr(e.secrets).indexOf(s.id) >= 0 || Q.knChangesAt(book, e.id).some(function (x) { return x.secret === s.id; }); });
    var exposedEv = s.exposedAt ? book.maps.event.get(s.exposedAt) : null;

    var flow = '<ol class="flow">' + timeline.map(function (x) {
      var who = chars.get(x.s.who);
      return '<li class="' + (x.pos <= t ? 'past' : 'future') + '"><span class="flow-badge">' + C.knBadge(x.s.state) + '</span><span class="flow-who">' + (who ? UI.link(book, 'character', who.id, { label: who.name }) : x.s.who) + '</span>' +
        '<span class="flow-act">' + esc(ACTIONS[x.s.action] || '') + (x.s.via && chars.get(x.s.via) ? '（来自 ' + UI.link(book, 'character', x.s.via) + '）' : '') + '</span>' +
        (x.ev ? C.eventChip(book, x.ev, { cls: 'small' }) : '') +
        (x.s.note ? '<div class="flow-note">' + UI.rich(book, x.s.note) + '</div>' : '') + '</li>';
    }).join('') + '</ol>';

    var boardHtml = ['hides', 'mistaken', 'knows', 'unaware'].map(function (k) {
      var label = C.KN[k].label;
      return '<div class="board-row"><span class="board-label">' + C.knBadge(k) + '</span><span class="board-people">' +
        (board[k].length ? board[k].map(function (x) { return UI.link(book, 'character', x.who, { label: chars.get(x.who).name, cls: 'chip' }); }).join('') : '<span class="muted">没有人</span>') + '</span></div>';
    }).join('');

    host.innerHTML = head({
      kicker: '信息流 · 秘密档案',
      title: esc(s.title || s.name),
      subtitle: s.question,
      meta: (s.importance >= 3 ? UI.pill('核心秘密', 'pill-solid') : '') + (board.exposed ? UI.pill('此时已公开') : UI.pill('此时仍是秘密')) + (exposedEv ? UI.pill('公开于 ' + UI.timeLabel(book, exposedEv)) : ''),
      actions: actions(book, 'secret', s.id, '<a class="btn" href="' + U.attr(L.router.viewHref(book.id, 'info', { secret: s.id, t: t >= L.time.end(book) ? '' : book.timeline[t].id })) + '">在信息流矩阵中查看</a>'),
    }) + '<div class="entity-grid"><div class="col">' +
      '<section class="card"><h3>真相是什么</h3><div class="thesis">' + UI.rich(book, s.fact || '') + '</div>' + (s.summary ? UI.block(book, s.summary) : '') + '</section>' +
      '<section class="card"><h3>消息是怎样流传的 <span class="muted" style="font-weight:400;font-size:13px">谁在什么时候、通过谁知道了它</span></h3>' + flow + '</section>' +
      '</div><div class="col">' +
      '<section class="card"><h3>此刻的知情板 <span class="muted" style="font-weight:400;font-size:13px">' + esc(L.ui.phaseAt(book, t) ? L.ui.phaseAt(book, t).label : '') + '</span></h3>' + boardHtml +
      '<p class="muted small">想看别的时刻？<a class="linkbtn" href="' + U.attr(L.router.viewHref(book.id, 'info', { secret: s.id })) + '">去信息流视图拖动时间滑杆</a></p></section>' +
      (related.length ? '<section class="card"><h3>相关事件</h3><div class="evchips">' + related.map(function (e) { return C.eventChip(book, e); }).join('') + '</div></section>' : '') +
      '</div></div>';
    host.appendChild(N.section(book, 'secret', s.id));
  };

  /* ====================================================================
     家族
     ==================================================================== */

  P.family = function (host, book, f, q) {
    var chars = book.maps.character;
    var ids = f._members.map(function (m) { return m.id; });
    var ties = book.relations.filter(function (r) { return ids.indexOf(r.a) >= 0 && ids.indexOf(r.b) >= 0; });
    var cross = book.relations.filter(function (r) { return (ids.indexOf(r.a) >= 0) !== (ids.indexOf(r.b) >= 0) && UI.relTypeMeta(book, r.type).family; });
    function tieRow(r, other) {
      var a = chars.get(r.a), b = chars.get(r.b);
      var st = Q.relState(book, r, L.time.end(book));
      return '<tr class="clickable" data-rel="' + U.attr(r.id) + '"><td>' + esc(a.name) + '</td><td>' + esc(b.name) + '</td><td>' + C.relType(book, st.type) + '</td><td>' + esc(st.state) + '</td><td>' + C.tone(book, st.tone) + '</td></tr>';
    }
    host.innerHTML = head({
      kicker: '家族图谱 · 家族档案',
      title: esc(f.name),
      subtitle: f.thesis,
      actions: actions(book, 'family', f.id, '<a class="btn" href="' + U.attr(L.router.viewHref(book.id, 'families', { fam: f.id })) + '">在家族图谱中查看</a>'),
    }) + '<div class="entity-grid"><div class="col">' +
      '<section class="card"><h3>家族概况</h3>' + UI.rich(book, f.summary || '') + '</section>' +
      '<section class="card"><h3>成员</h3><div class="card-grid">' + f._members.map(function (m) {
        var c = chars.get(m.id);
        return c ? C.linkBox(L.router.entityHref(book.id, 'character', c.id), 'card entity-card',
          '<h3>' + C.dot(UI.groupColor(book, c.group)) + esc(c.name) + '</h3>' +
          (m.note ? '<p>' + esc(m.note) + '</p>' : c.role ? '<p>' + esc(c.role) + '</p>' : ''), '打开人物传记：' + c.name) : '';
      }).join('') + '</div></section>' +
      (ties.length ? '<section class="card"><h3>家族内部的关系</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>人物</th><th>人物</th><th>类型</th><th>故事结束时的状态</th><th>强度</th></tr></thead><tbody>' + ties.map(function (r) { return tieRow(r); }).join('') + '</tbody></table></div><p class="muted small">点击任意一行查看这段关系的完整历史。</p></section>' : '') +
      '</div><div class="col">' +
      (cross.length ? '<section class="card"><h3>与家族之外的联系</h3><div class="evrows">' + cross.map(function (r) {
        var outside = ids.indexOf(r.a) >= 0 ? r.b : r.a;
        var a = chars.get(r.a), b = chars.get(r.b);
        return '<a class="evrow end" href="' + U.attr(L.router.viewHref(book.id, 'characters', { rel: r.id })) + '"><span class="ev-name">' + esc(a.name) + ' ↔ ' + esc(b.name) + '</span><span class="ev-when">' + esc(UI.relTypeMeta(book, r.type).label) + '</span></a>';
      }).join('') + '</div></section>' : '') +
      (arr(f.secrets).length ? '<section class="card"><h3>家族的秘密</h3><div class="chips">' + f.secrets.map(function (id) {
        var s = book.maps.secret.get(id);
        return s ? UI.link(book, 'secret', id, { label: s.title || s.name, cls: 'chip' }) : '';
      }).join('') + '</div></section>' : '') +
      '</div></div>';
    host.appendChild(N.section(book, 'family', f.id));
    U.$$('tr[data-rel]', host).forEach(function (tr) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var rel = book.relations.filter(function (r) { return r.id === tr.dataset.rel; })[0];
        if (rel) L.router.go(L.router.viewHref(book.id, 'characters', { rel: rel.id }));
      });
    });
  };

  /* ====================================================================
     决策
     ==================================================================== */

  P.decision = function (host, book, dc, q) {
    var who = arr(dc.who);
    var ev = dc.at ? book.maps.event.get(dc.at) : null;
    var body = '<section class="card"><h3>当时的处境</h3>' + UI.rich(book, dc.situation || '') +
      (ev ? '<div class="evline"><span class="evlabel">决策时刻</span>' + C.eventChip(book, ev, { cls: 'small' }) + '</div>' : '') + '</section>' +
      '<section class="card"><h3>摆在面前的选择</h3><div class="options">' + arr(dc.options).map(function (o) {
        return '<div class="option' + (o.actual ? ' actual' : '') + '"><b>' + esc(o.label) + '</b><div class="opt-text">' + UI.rich(book, o.text || '') + '</div></div>';
      }).join('') + '</div>' +
      (dc.reasoning ? '<div class="dsec"><b>为什么这样选</b>' + UI.block(book, dc.reasoning, 'reading') + '</div>' : '') + '</section>';

    // 右栏放后果和「假如」：左边是当时怎么想，右边是后来怎样，两栏对照着看
    var right = dc.consequence ? '<section class="card"><h3>带来了什么</h3>' + UI.block(book, dc.consequence) + '</section>' : '';
    if (dc.whatIf) {
      right += '<section class="card"><div class="card-head"><div><h3>假如当时做了另一个选择</h3></div>' + UI.kindTag('thought') + '</div><div class="whatif">' +
        '<q>' + esc(dc.whatIf.question || '') + '</q>' + UI.rich(book, dc.whatIf.reasoning || '') +
        (dc.whatIf.hinges ? '<p><b>推演所依赖的既定事实：</b>' + esc(dc.whatIf.hinges) + '</p>' : '') + '</div>' +
        '<p class="muted small">这是延伸思考：原著并没有写这条路，推演只是帮助我们看清「这个选择为什么重要」。</p></section>';
    }

    host.innerHTML = head({
      kicker: '人性与心理 · 关键决策',
      title: esc(dc.title),
      subtitle: who.map(function (id) { var c = book.maps.character.get(id); return c ? c.name : id; }).join('、') + ' 的选择',
      meta: (ev ? UI.pill(UI.timeLabel(book, ev)) : '') + arr(dc.chapters).map(function (n) { return UI.link(book, 'chapter', n, { label: '第' + n + '章', cls: 'chip' }); }).join(''),
      actions: actions(book, 'decision', dc.id,
        who.map(function (id) { var c = book.maps.character.get(id); return '<a class="btn btn-ghost" href="' + U.attr(L.router.entityHref(book.id, 'character', id)) + '">' + esc(c ? (c.short || c.name) + '的传记' : '人物传记') + '</a>'; }).join('') +
        '<a class="btn btn-ghost" href="' + U.attr(L.router.viewHref(book.id, 'mind')) + '">全部决策</a>'),
    }) + '<div class="entity-grid"><div class="col">' + body + '</div><div class="col">' + right + '</div></div>';
    host.appendChild(N.section(book, 'decision', dc.id));
  };

  /* ====================================================================
     章节
     ==================================================================== */

  P.chapter = function (host, book, ch, q) {
    var evs = Q.eventsInChapter(book, ch.n);
    var who = Array.from(book.d.chapterChars.get(ch.n) || []).filter(function (id) { return book.maps.character.has(id); });
    var st = L.store.book(book.id);
    var phase = L.time.phaseById(book, ch.phase);
    var prev = book.maps.chapter.get(ch.n - 1), next = book.maps.chapter.get(ch.n + 1);

    host.innerHTML = head({
      kicker: '章节索引 · ' + (phase ? phase.label : '') + (ch.date ? ' · ' + (ch.dateLabel || U.fmtDate(ch.date)) : ''),
      title: '第' + ch.n + '章 ' + esc(ch.zh || ''),
      subtitle: ch.fr,
      meta: (st.progress.chapter === ch.n ? UI.pill('你读到这里', 'pill-solid') : '') + '<span class="muted small">章名为据法文原题译出，各中译本译法不同；可凭章号与情节对照。</span>',
      actions: '<button type="button" class="btn" data-mark="' + ch.n + '">' + UI.icon('book') + '<span>我读到了这一章</span></button>' +
        N.bookmarkButton(book, 'chapter', ch.n, '收藏'),
    }) + '<div class="entity-grid"><div class="col">' +
      '<section class="card"><h3>这一章发生了什么</h3><div class="thesis">' + UI.rich(book, ch.summary || '') + '</div></section>' +
      (evs.length ? '<section class="card"><h3>收录的事件</h3><div class="evrows">' + evs.map(function (e) { return evLink(book, e, { note: e.summary }); }).join('') + '</div></section>' : '') +
      '</div><div class="col">' +
      (who.length ? '<section class="card"><h3>出场与被提及的人物</h3><div class="chips">' + who.map(function (id) {
        var c = book.maps.character.get(id);
        return '<a class="chip person" href="' + U.attr(L.router.entityHref(book.id, 'character', id)) + '">' + C.dot(UI.groupColor(book, c.group)) + esc(c.short || c.name) + '</a>';
      }).join('') + '</div></section>' : '') +
      '<section class="card"><h3>阅读进度</h3><p class="muted">点击上方「我读到了这一章」，系统会记住你的位置。</p>' +
      '<div class="progress-line"><span style="width:' + Math.round(ch.n / book.chapterCount * 100) + '%"></span></div><p class="muted small">第 ' + ch.n + ' / ' + book.chapterCount + ' 章</p></section>' +
      '</div></div>' +
      '<nav class="pager" aria-label="前后章节">' + (prev ? '<a class="pager-link prev" href="' + U.attr(L.router.entityHref(book.id, 'chapter', prev.n)) + '"><span>' + UI.icon('prev') + ' 上一章</span><b>第' + prev.n + '章 ' + esc(prev.zh || '') + '</b></a>' : '<span></span>') +
      (next ? '<a class="pager-link next" href="' + U.attr(L.router.entityHref(book.id, 'chapter', next.n)) + '"><span>下一章 ' + UI.icon('next') + '</span><b>第' + next.n + '章 ' + esc(next.zh || '') + '</b></a>' : '<span></span>') + '</nav>';
    host.appendChild(N.section(book, 'chapter', ch.n));
    var mark = U.$('[data-mark]', host);
    mark.addEventListener('click', function () {
      L.store.update(book.id, function (s) { s.progress = { chapter: ch.n, updatedAt: Date.now() }; });
      UI.toast('已记录：读到第 ' + ch.n + ' 章', 'ok');
      mark.classList.add('btn-ghost');
    });
    N.bindBookmarkButtons(host, book);
  };
})(window.LKG = window.LKG || {});

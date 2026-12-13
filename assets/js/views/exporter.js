/* 文学知识图谱 · 导出
 *
 * Markdown（给人读、可以放进任何笔记软件）、JSON（备份与恢复）、PDF（通过浏览器打印）。
 * 页面里的双链在 Markdown 里会还原成普通的名字和章节号。
 */
(function (L) {
  'use strict';

  var U = L.util;
  var E = L.exporter = {};

  function arr(v) { return Array.isArray(v) ? v : v == null ? [] : [v]; }
  // 「字符串」或「{kind, text}」形式的文字块 → 纯文本
  function textOf(v) { return (v && typeof v === 'object') ? (v.text || '') : (v == null ? '' : String(v)); }

  // 把数据里的富文本转成 Markdown 友好的纯文本
  E.md = function (book, text) {
    return String(text == null ? '' : text)
      .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function (m, id, label) {
        var e = book.byId.get(id.trim());
        if (!e) return label || id;
        return label || (e._type === 'chapter' ? '第' + e.n + '章' : L.registry.label(e._type, e));
      })
      .replace(/§\s*(\d{1,3})(?:\s*[-–~到]\s*(\d{1,3}))?/g, function (m, a, b) { return b ? '第' + a + '–' + b + '章' : '第' + a + '章'; });
  };

  function indent(text, pad) {
    return String(text || '').split('\n').map(function (l, i) { return i ? pad + l : l; }).join('\n');
  }
  function chaptersOf(list) { return arr(list).length ? '（第' + list.join('、') + '章）' : ''; }

  E.safeName = function (s) { return String(s).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, ''); };

  /* ---------- 阅读研究 → Markdown ---------- */

  E.readerMarkdown = function (book, opts) {
    opts = opts || {};
    var st = L.store.book(book.id);
    var out = [];
    out.push('# 《' + book.meta.title + '》阅读研究');
    out.push('');
    out.push('> 导出时间：' + U.fmtWhen(Date.now()) + ' · 由「文学知识图谱」导出');
    out.push('');

    if (!opts.skipProgress) {
      var cur = st.progress.chapter || 0;
      var ch = cur ? book.maps.chapter.get(cur) : null;
      out.push('## 阅读进度');
      out.push('');
      out.push('- 读到第 ' + cur + ' 章' + (ch ? '（' + (ch.zh || '') + '）' : '') + '，共 ' + book.chapterCount + ' 章');
      out.push('');
    }

    var notes = opts.notes || L.notesUI.allNotes(book.id);
    if (notes.length) {
      out.push('## 笔记（' + notes.length + ' 条）');
      out.push('');
      Object.keys(L.NOTE_KINDS).forEach(function (k) {
        var group = notes.filter(function (n) { return n.kind === k; });
        if (!group.length) return;
        out.push('### ' + L.NOTE_KINDS[k].label + '（' + group.length + '）');
        out.push('');
        group.forEach(function (n) {
          var e = book.byId.get(n.ref);
          var where = e ? '〔' + L.registry.TYPE_LABEL[e._type] + '·' + L.registry.label(e._type, e) + '〕' : '';
          var chap = n.chapter ? '第' + n.chapter + '章 · ' : '';
          out.push('- **' + where + '** ' + chap + U.fmtWhen(n.updatedAt || n.createdAt));
          out.push(indent(E.md(book, n.text), '  '));
          out.push('');
        });
      });
    }

    if (!opts.skipBookmarks && st.bookmarks.length) {
      out.push('## 收藏（' + st.bookmarks.length + '）');
      out.push('');
      st.bookmarks.slice().sort(function (a, b) { return a.type.localeCompare(b.type) || String(a.ref).localeCompare(String(b.ref), 'zh', { numeric: true }); }).forEach(function (b) {
        var e = book.byId.get(b.ref);
        if (e) out.push('- ' + L.registry.TYPE_LABEL[e._type] + '：' + L.registry.label(e._type, e));
      });
      out.push('');
    }

    if (!opts.skipQuestions && st.questions.length) {
      out.push('## 问题清单（' + st.questions.length + '）');
      out.push('');
      st.questions.forEach(function (qu) {
        var e = qu.ref ? book.byId.get(qu.ref) : null;
        out.push('- ' + (qu.status === 'resolved' ? '[x]' : '[ ]') + ' ' + E.md(book, qu.text) + (e ? ' 〔' + L.registry.TYPE_LABEL[e._type] + '·' + L.registry.label(e._type, e) + '〕' : ''));
        if (qu.answer) out.push(indent('  我的回答：' + E.md(book, qu.answer), '  '));
      });
      out.push('');
    }
    return out.join('\n');
  };

  /* ---------- 单个实体 → Markdown ---------- */

  E.entityMarkdown = function (book, type, id) {
    var e = type === 'chapter' ? book.maps.chapter.get(id) : book.byId.get(id);
    if (!e) return '';
    var out = [];
    var title = L.registry.label(type, e);
    out.push('# ' + title);
    out.push('');
    out.push('> 《' + book.meta.title + '》· ' + L.registry.TYPE_LABEL[type] + ' · 由「文学知识图谱」导出');
    out.push('');
    function block(label, v) {
      var t = textOf(v);
      if (!t) return;
      out.push('## ' + label);
      out.push('');
      out.push(E.md(book, t));
      out.push('');
    }
    function list(label, items) {
      items = items.filter(Boolean);
      if (!items.length) return;
      out.push('## ' + label);
      out.push('');
      items.forEach(function (x) { out.push('- ' + x); });
      out.push('');
    }

    if (type === 'character') {
      var c = e;
      out.push('身份：' + (c.role || '') + (arr(c.aliases).length ? ' ｜ 别名：' + c.aliases.join('、') : ''));
      out.push('');
      block('人物传记', arr(c.bio).map(function (b) { return (b.title ? '**' + b.title + '**\n' : '') + textOf(b.text || b); }).join('\n\n') || c.intro || c.summary);
      list('基础身份', arr(c.identity).map(function (r) { return r.k + '：' + r.v; }));
      block('家庭背景', c.family);
      if (arr(c.arc).length) {
        out.push('## 人物弧光');
        out.push('');
        c.arc.forEach(function (s, i) { out.push((i + 1) + '. ' + s.stage + (s.note ? ' — ' + E.md(book, s.note) : '')); });
        out.push('');
      }
      var life = L.q.eventsOf(book, c.id);
      if (life.length) {
        out.push('## 人生经历');
        out.push('');
        life.forEach(function (x) { out.push('- ' + L.ui.timeLabel(book, x.ev) + '　' + x.ev.name + (x.role ? '（' + x.role + '）' : '') + chaptersOf(arr(x.ev.chapters)) + '：' + E.md(book, x.ev.summary)); });
        out.push('');
      }
      block('人物动机', c.motive);
      var rels = L.q.relationsOf(book, c.id);
      if (rels.length) {
        out.push('## 人际关系');
        out.push('');
        rels.forEach(function (r) {
          var other = book.maps.character.get(L.q.otherOf(r, c.id));
          var st = L.q.relState(book, r, L.time.end(book));
          out.push('- ' + other.name + '：' + (st.started ? st.state + '（' + L.ui.relTypeMeta(book, st.type).label + ' · ' + L.ui.toneMeta(book, st.tone).label + '）' : '尚未开始'));
          L.q.relHistory(book, r).forEach(function (h) {
            out.push('  - ' + (h.ev ? L.ui.timeLabel(book, h.ev) : '') + '　' + h.entry.state + (h.entry.note ? ' — ' + E.md(book, h.entry.note) : ''));
          });
        });
        out.push('');
      }
      var kn = L.q.knOf(book, c.id).filter(function (x) { return x.secret; });
      if (kn.length) {
        out.push('## 知道 · 隐瞒 · 误解');
        out.push('');
        kn.forEach(function (x) { out.push('- ' + (x.ev ? L.ui.timeLabel(book, x.ev) + '　' : '') + L.common.KN[x.s.state].label + '：' + (x.secret.title || x.secret.name) + (x.s.note ? ' — ' + E.md(book, x.s.note) : '')); });
        out.push('');
      }
      block('人物结局', c.fate);
      list('原著依据', arr(c.evidence).map(function (x) { return (x.note || '对应情节') + '：第' + arr(x.chapters).join('、') + '章'; }));
    } else if (type === 'event') {
      out.push(L.ui.timeLabel(book, e) + (e.place ? ' · ' + e.place : '') + ' ' + chaptersOf(arr(e.chapters)));
      out.push('');
      block('发生了什么', e.summary);
      block('详情', e.detail);
      list('参与人物', e._parts.map(function (p) { var c = book.maps.character.get(p.id); return c ? c.name + (p.role ? '（' + p.role + '）' : '') + (p.note ? '：' + E.md(book, p.note) : '') : ''; }));
      list('影响', arr(e.effects).map(function (x) { return (x.kind === 'long' ? '长期：' : '直接：') + E.md(book, x.text); }));
      list('上游', L.q.causesOf(book, e.id).map(function (x) { return x.ev.name + (x.note ? '（' + E.md(book, x.note) + '）' : ''); }));
      list('下游', L.q.effectsOf(book, e.id).map(function (x) { return x.ev.name + (x.note ? '（' + E.md(book, x.note) + '）' : ''); }));
    } else if (type === 'theme') {
      out.push('**核心问题：**' + (e.question || ''));
      out.push('');
      arr(e.takes).forEach(function (t) { out.push('[' + (L.KINDS[(t && t.kind) || 'reading'] || {}).label + '] ' + E.md(book, textOf(t))); out.push(''); });
      list('相关人物', e._chars.map(function (x) { var c = book.maps.character.get(x.id); return c ? c.name + (x.angle ? '：' + x.angle : '') : ''; }));
      list('相关事件', e._events.map(function (x) { var ev = book.maps.event.get(x.id); return ev ? ev.name : ''; }));
      list('相关章节', arr(e.chapters).map(function (n) { return '第' + n + '章'; }));
    } else if (type === 'secret') {
      out.push('**问题：**' + (e.question || ''));
      out.push('');
      block('真相', e.fact);
      out.push('## 消息是怎样流传的');
      out.push('');
      L.q.secretTimeline(book, e.id).forEach(function (x) {
        var who = book.maps.character.get(x.s.who);
        out.push('- ' + (x.ev ? L.ui.timeLabel(book, x.ev) + '　' : '') + (who ? who.name : '') + '　' + L.common.KN[x.s.state].label + (x.s.note ? ' — ' + E.md(book, x.s.note) : ''));
      });
      out.push('');
    } else if (type === 'family') {
      block('概况', e.summary);
      list('成员', e._members.map(function (m) { var c = book.maps.character.get(m.id); return c ? c.name + (m.note ? '（' + m.note + '）' : '') : ''; }));
    } else if (type === 'decision') {
      out.push('决策者：' + arr(e.who).map(function (id) { var c = book.maps.character.get(id); return c ? c.name : id; }).join('、') + ' ' + chaptersOf(arr(e.chapters)));
      out.push('');
      block('当时的处境', e.situation);
      out.push('## 选择');
      out.push('');
      arr(e.options).forEach(function (o) { out.push('- ' + (o.actual ? '**[实际选择]** ' : '') + o.label + '：' + E.md(book, o.text)); });
      out.push('');
      block('为什么这样选', e.reasoning);
      block('带来了什么', e.consequence);
      if (e.whatIf) block('假如（延伸思考）：' + (e.whatIf.question || ''), e.whatIf.reasoning);
    } else if (type === 'chapter') {
      out.push('法文原题：' + (e.fr || '') + (e.dateLabel || e.date ? ' · ' + (e.dateLabel || U.fmtDate(e.date)) : ''));
      out.push('');
      block('情节梗概', e.summary);
      list('收录的事件', L.q.eventsInChapter(book, e.n).map(function (ev) { return ev.name + '：' + E.md(book, ev.summary); }));
    }

    var notes = L.notesUI.notesFor(book.id, type, type === 'chapter' ? e.n : e.id);
    if (notes.length) {
      out.push('## 我的笔记');
      out.push('');
      notes.forEach(function (n) {
        out.push('[' + (L.NOTE_KINDS[n.kind] || {}).label + '] ' + E.md(book, n.text));
        out.push('');
      });
    }
    return out.join('\n');
  };

  /* ---------- 阅读研究 → 可打印的 HTML（用于另存为 PDF） ---------- */

  E.readerPrintHtml = function (book) {
    var st = L.store.book(book.id);
    var esc = U.esc;
    var html = '<h1>《' + esc(book.meta.title) + '》阅读研究</h1><p class="pr-meta">导出时间 ' + esc(U.fmtWhen(Date.now())) + ' · 由「文学知识图谱」导出</p>';
    var cur = st.progress.chapter || 0;
    var ch = cur ? book.maps.chapter.get(cur) : null;
    html += '<h2>阅读进度</h2><p>读到第 ' + cur + ' 章' + (ch ? '（' + esc(ch.zh || '') + '）' : '') + '，共 ' + book.chapterCount + ' 章。</p>';
    var notes = L.notesUI.allNotes(book.id);
    html += '<h2>笔记（' + notes.length + '）</h2>';
    if (!notes.length) html += '<p class="pr-empty">还没有笔记。</p>';
    Object.keys(L.NOTE_KINDS).forEach(function (k) {
      var group = notes.filter(function (n) { return n.kind === k; });
      if (!group.length) return;
      html += '<h3>' + esc(L.NOTE_KINDS[k].label) + '</h3>';
      group.forEach(function (n) {
        var e = book.byId.get(n.ref);
        html += '<div class="pr-note"><div class="pr-note-head">' + (e ? '<b>' + esc(L.registry.label(e._type, e)) + '</b> · ' : '') + (n.chapter ? '第' + n.chapter + '章 · ' : '') + esc(U.fmtWhen(n.updatedAt || n.createdAt)) + '</div><div>' + L.ui.rich(book, n.text) + '</div></div>';
      });
    });
    if (st.bookmarks.length) {
      html += '<h2>收藏（' + st.bookmarks.length + '）</h2><ul>';
      st.bookmarks.forEach(function (b) { var e = book.byId.get(b.ref); if (e) html += '<li>' + esc(L.registry.TYPE_LABEL[e._type]) + '：' + esc(L.registry.label(e._type, e)) + '</li>'; });
      html += '</ul>';
    }
    if (st.questions.length) {
      html += '<h2>问题清单（' + st.questions.length + '）</h2>';
      st.questions.forEach(function (qu) {
        var e = qu.ref ? book.byId.get(qu.ref) : null;
        html += '<div class="pr-note"><div class="pr-note-head">' + (qu.status === 'resolved' ? '已解决' : '待解答') + (e ? ' · 关于「' + esc(L.registry.label(e._type, e)) + '」' : '') + '</div><div>' + L.ui.rich(book, qu.text) + '</div>' +
          (qu.answer ? '<div class="pr-answer">我的回答：' + L.ui.rich(book, qu.answer) + '</div>' : '') + '</div>';
      });
    }
    return html;
  };
})(window.LKG = window.LKG || {});

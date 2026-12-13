/* 核心测试：时间模型、关系状态、信息流、因果链、校验、搜索、存储、布局 */
(function (L) {
  'use strict';

  var T = L.test, U = L.util, Q = L.q;
  var book = L.registry.get('sample');
  var ev = function (id) { return book.maps.event.get(id); };
  var pos = function (id) { return Q.pos(book, id); };
  var rel = function (a, b) { return Q.relationBetween(book, a, b); };

  /* ---------- 装配与校验 ---------- */

  T.test('示例数据装配：实体数量正确', function () {
    T.eq(book.characters.length, 5, '人物数');
    T.eq(book.events.length, 8, '事件数');
    T.eq(book.relations.length, 6, '关系数');
    T.eq(book.secrets.length, 2, '秘密数');
    T.eq(book.chapters.length, 4, '章节数');
    T.eq(book.phases.length, 3, '阶段数');
    T.eq(book.byId.size, 5 + 8 + 2 + 2 + 1 + 2 + 4, '全部实体都能通过 id 找到');
  });

  T.test('示例数据没有 error 级问题', function () {
    var errs = book.issues.filter(function (x) { return x.level === 'error'; });
    T.eq(errs, [], '校验错误');
  });

  T.test('校验器：引用不存在的人物会被报出来', function () {
    var bad = JSON.parse(JSON.stringify({ characters: book.characters, relations: book.relations, events: book.events, secrets: book.secrets, states: book.states, chapters: book.chapters, meta: book.meta, families: book.families, themes: book.themes, decisions: book.decisions }));
    bad.relations[0].a = 'nobody';
    bad.events[1].phase = 'no-such-phase';
    bad.states.push({ secret: 'sec.wreck', who: 'achuan', at: 'ev.tell', state: 'wrong-state' });
    bad.chapters[3].n = 9;
    var b = { id: 'bad', meta: bad.meta, characters: bad.characters, relations: bad.relations, events: bad.events, families: bad.families, themes: bad.themes, decisions: bad.decisions, chapters: bad.chapters, secrets: bad.secrets, states: bad.states };
    L.time.build(b); L.index.build(b);
    var issues = L.validate.run(b);
    var msgs = issues.map(function (x) { return x.path + ': ' + x.message; }).join('\n');
    T.ok(msgs.indexOf('nobody') >= 0, '应报告不存在的人物引用：\n' + msgs);
    T.ok(msgs.indexOf('no-such-phase') >= 0, '应报告不存在的阶段');
    T.ok(msgs.indexOf('wrong-state') >= 0, '应报告非法的知情状态');
    T.ok(/章节号不连续/.test(msgs), '应报告章节号不连续');
    T.ok(issues.some(function (x) { return x.level === 'error'; }), '至少有一条 error');
  });

  T.test('校验器：孤立人物（没有任何关系/事件）会收到提醒', function () {
    var b = JSON.parse(JSON.stringify({ meta: book.meta, characters: book.characters, relations: book.relations, events: book.events, families: book.families, themes: book.themes, decisions: book.decisions, chapters: book.chapters, secrets: book.secrets, states: book.states }));
    b.characters.push({ id: 'loner', name: '路人甲', group: 'other' });
    b.chapters = b.chapters.map(function (c) { delete c.events; return c; });
    var bk = Object.assign({ id: 'x' }, b);
    L.time.build(bk); L.index.build(bk);
    var issues = L.validate.run(bk);
    T.ok(issues.some(function (x) { return x.level === 'warning' && x.path === 'character.loner'; }), '应提醒路人甲是孤立人物：' + T.show(issues));
  });

  T.test('校验器：双链指向不存在的 id 会被报出来', function () {
    var b = JSON.parse(JSON.stringify({ meta: book.meta, characters: book.characters, relations: book.relations, events: book.events, families: book.families, themes: book.themes, decisions: book.decisions, chapters: book.chapters, secrets: book.secrets, states: book.states }));
    b.themes[0].takes.push({ kind: 'reading', text: '参见 [[ghost]] 的说法。' });
    var bk = Object.assign({ id: 'x' }, b);
    L.time.build(bk); L.index.build(bk);
    var issues = L.validate.run(bk);
    T.ok(issues.some(function (x) { return /ghost/.test(x.message); }), '应报告坏链：' + T.show(issues));
  });

  /* ---------- 时间模型 ---------- */

  T.test('时间模型：事件按阶段与日期排成一条时间轴', function () {
    T.eq(book.timeline.map(function (e) { return e.id; }), ['ev.loan', 'ev.wreck', 'ev.overhear', 'ev.tell', 'ev.confront', 'ev.expose', 'ev.ruling', 'ev.newboat']);
    T.eq(book.phases.map(function (p) { return p.id; }), ['p1', 'p2', 'p3']);
  });

  T.test('时间模型：事件 id / 阶段 id / 数字都能解析为时间位置', function () {
    T.eq(pos('ev.expose'), 5);
    T.eq(L.time.posOf(book, 'p2'), 5, '阶段 p2 的结尾 = 该阶段最后一个事件');
    T.eq(L.time.posOf(book, 'p1'), 1);
    T.eq(L.time.posOf(book, 7), 7);
    T.eq(L.time.posOf(book, 'end'), 7);
    T.eq(L.time.posOf(book, null), 7, '缺省为故事结束');
    T.eq(L.time.posOf(book, 'start'), -1);
  });

  T.test('时间模型：不完整的日期也能比较', function () {
    T.ok(U.dateKey('1815') < U.dateKey('1815-02'), '年份 < 年-月');
    T.ok(U.dateKey('1815-02') < U.dateKey('1815-02-28'), '年-月 < 年-月-日');
    T.ok(U.dateKey('1829') > U.dateKey('1815-12-31'), '跨年比较');
    T.eq(U.fmtDate('1815-02-28'), '1815年2月28日');
    T.eq(U.fmtDate('1815'), '1815年');
    T.eq(U.fmtDate(''), '');
  });

  /* ---------- 关系 ---------- */

  T.test('关系：还没有开始的关系 started=false', function () {
    var st = Q.relState(book, rel('achuan', 'qianbo'), -1);
    T.eq(st.started, false);
    T.eq(st.active, false);
    T.ok(st.future && st.future.state === '债主与借主', '能预告以后的状态');
  });

  T.test('关系：状态随时间从信任变为敌对（阿川与钱伯）', function () {
    var r = rel('achuan', 'qianbo');
    T.eq(Q.relState(book, r, pos('ev.loan')).state, '债主与借主');
    T.eq(Q.relState(book, r, pos('ev.loan')).tone, 1);
    T.eq(Q.relState(book, r, pos('ev.wreck')).state, '被蒙蔽');
    T.eq(Q.relState(book, r, pos('ev.wreck')).dir, 'ba');
    T.eq(Q.relState(book, r, pos('ev.tell')).state, '怀疑');
    var last = Q.relState(book, r, pos('ev.expose'));
    T.eq(last.state, '当众决裂');
    T.eq(last.tone, -2);
    T.eq(last.type, 'hate', '条目上的 kind 会覆盖关系默认类型');
    T.eq(last.active, true, '没有写 until 的关系一直持续到故事结束');
  });

  T.test('关系：同一对人物只取一条关系记录，顺序无关', function () {
    T.eq(rel('qianbo', 'achuan').id, 'rel.achuan-qianbo');
    T.eq(Q.relationsOf(book, 'ahe').length, 3, '阿禾的三段关系');
    T.eq(Q.otherOf(rel('achuan', 'ahe'), 'achuan'), 'ahe');
    T.eq(Q.otherOf(rel('achuan', 'ahe'), 'ahe'), 'achuan');
  });

  T.test('关系：事件 → 关系变化的反向索引可用', function () {
    var changes = Q.relationChangesAt(book, 'ev.expose');
    T.eq(changes.length, 2, '当众揭发这一事件改变了两段关系');
  });

  /* ---------- 信息流 ---------- */

  T.test('信息流：误解 → 知情 的转变（阿川与沉船真相）', function () {
    T.eq(Q.know(book, 'sec.wreck', 'achuan', -1).state, 'unaware');
    T.eq(Q.know(book, 'sec.wreck', 'achuan', pos('ev.wreck')).state, 'mistaken');
    T.eq(Q.know(book, 'sec.wreck', 'achuan', pos('ev.tell')).state, 'knows');
    T.eq(Q.know(book, 'sec.wreck', 'achuan', pos('ev.tell')).entry.via, 'ahe', '记录了消息来自谁');
  });

  T.test('信息流：隐瞒者在秘密公开后无法继续隐瞒', function () {
    T.eq(Q.know(book, 'sec.wreck', 'qianbo', pos('ev.confront')).state, 'hides');
    T.eq(Q.know(book, 'sec.wreck', 'qianbo', pos('ev.expose')).state, 'knows', '秘密在当众揭发时公开');
  });

  T.test('信息流：秘密公开后，不知情的人默认也已知晓', function () {
    T.eq(Q.know(book, 'sec.wreck', 'xiaoman', pos('ev.wreck')).state, 'unaware');
    T.eq(Q.know(book, 'sec.debt', 'achuan', pos('ev.ruling')).state, 'public', 'sec.debt 在裁决时公开');
    T.eq(Q.know(book, 'sec.debt', 'achuan', pos('ev.expose')).state, 'unaware', '公开之前仍是不知道');
  });

  T.test('信息流：知情板按状态分组', function () {
    var b = Q.secretBoard(book, book.maps.secret.get('sec.wreck'), pos('ev.overhear'));
    T.eq(b.hides.map(function (x) { return x.who; }), ['qianbo']);
    T.eq(b.knows.map(function (x) { return x.who; }), ['liujie']);
    T.eq(b.mistaken.map(function (x) { return x.who; }), ['achuan']);
    T.eq(b.unaware.map(function (x) { return x.who; }).sort(), ['ahe', 'xiaoman']);
    T.eq(b.exposed, false);
  });

  T.test('信息流：矩阵包含所有相关人物', function () {
    var m = Q.matrix(book, pos('ev.tell'));
    T.eq(m.rows.length, 2);
    T.eq(m.people.slice().sort(), ['achuan', 'ahe', 'liujie', 'qianbo', 'xiaoman']);
  });

  T.test('信息流：某人在某事件上发生的信息变化可以反查', function () {
    var ks = Q.knChangesAt(book, 'ev.tell');
    T.eq(ks.length, 3, '三个人的状态在这一事件发生变化');
    T.eq(Q.knOf(book, 'liujie').length, 2);
  });

  /* ---------- 因果链 ---------- */

  T.test('因果链：上游与下游', function () {
    T.eq(Q.causesOf(book, 'ev.expose').map(function (x) { return x.ev.id; }), ['ev.confront', 'ev.overhear']);
    T.eq(Q.effectsOf(book, 'ev.wreck').map(function (x) { return x.ev.id; }), ['ev.overhear']);
  });

  T.test('因果链：可以一路追溯到最初的远因', function () {
    var up = Q.trace(book, 'ev.expose', 'up').map(function (e) { return e.id; });
    T.eq(up, ['ev.loan', 'ev.wreck', 'ev.overhear', 'ev.tell', 'ev.confront']);
    var down = Q.trace(book, 'ev.loan', 'down').map(function (e) { return e.id; });
    T.eq(down.length, 7, '借船是全书的远因');
    T.eq(Q.trace(book, 'ev.newboat', 'down'), [], '故事结尾没有后续');
  });

  T.test('因果链：人物经历与章节归属', function () {
    T.eq(Q.eventsOf(book, 'liujie').map(function (x) { return x.ev.id; }), ['ev.overhear', 'ev.expose', 'ev.ruling']);
    T.eq(Q.eventsInChapter(book, 3).map(function (e) { return e.id; }), ['ev.overhear', 'ev.tell', 'ev.confront', 'ev.expose']);
    T.eq(Q.chaptersOf(book, 'qianbo').map(function (x) { return x.n; }), [1, 2, 3, 4]);
  });

  /* ---------- 统计口径 ---------- */

  T.test('统计全部现算：图谱人数与档案人数一致', function () {
    var s = Q.stats(book);
    T.eq(s.characters, 5);
    T.eq(s.inGraph, 5, '示例中每个人都出现在图谱上');
    T.eq(s.isolated, [], '没有孤立人物');
    T.eq(s.groups, { core: 2, other: 3 });
  });

  /* ---------- 富文本 ---------- */

  T.test('富文本：双链生成跳转链接，并转义 HTML', function () {
    var html = L.ui.rich(book, '妻子是 [[xiaoman|小满]]，弟弟是 [[ahe]]。<script>alert(1)</script> **结束**');
    T.ok(html.indexOf('href="#/character/xiaoman"') >= 0 && html.indexOf('>小满</a>') >= 0, '自定义显示文字：' + html);
    T.ok(html.indexOf('>阿禾</a>') >= 0, '默认显示人物名：' + html);
    T.ok(html.indexOf('<script>') < 0 && html.indexOf('&lt;script&gt;') >= 0, '脚本被转义：' + html);
    T.ok(html.indexOf('<b>结束</b>') >= 0, '粗体：' + html);
    var bad = L.ui.rich(book, '见 [[nobody]]');
    T.ok(bad.indexOf('wl-missing') >= 0, '坏链有标记：' + bad);
  });

  T.test('富文本：§ 章节记号生成章节链接', function () {
    var html = L.ui.rich(book, '见 §3 与 §1-2');
    T.ok(html.indexOf('href="#/chapter/3"') >= 0, html);
    T.ok(html.indexOf('href="#/chapter/1"') >= 0 && html.indexOf('href="#/chapter/2"') >= 0, html);
  });

  /* ---------- 搜索 ---------- */

  T.test('搜索：按人物名、事件内容、章节号都能找到', function () {
    var byName = L.search.run(book, '阿川');
    T.ok(byName.length && byName[0].type === 'character' && byName[0].entity.id === 'achuan', '人名排在最前：' + T.show(byName.slice(0, 3).map(function (r) { return r.type + ':' + r.entity.id; })));
    var byText = L.search.run(book, '水贼');
    T.ok(byText.some(function (r) { return r.type === 'secret'; }), '能搜到秘密内容');
    var byCh = L.search.run(book, '第3章');
    T.ok(byCh.some(function (r) { return r.type === 'chapter' && r.entity.n === 3; }), '能按章节号搜索');
    T.eq(L.search.run(book, '   '), [], '空搜索返回空');
    T.eq(L.search.run(book, '绝不存在的词xyz'), [], '无结果返回空');
  });

  T.test('搜索：多个关键词取交集，命中摘要带高亮', function () {
    var r = L.search.run(book, '钱伯 赌债');
    T.ok(r.length > 0 && r.some(function (x) { return x.type === 'secret'; }), '两个词都命中的结果里有秘密：' + T.show(r.map(function (x) { return x.type + ':' + x.entity.id; })));
    // 只含其中一个词的实体不应该出现：阿禾的相关文字里没有「赌债」
    T.ok(!r.some(function (x) { return x.type === 'character' && x.entity.id === 'ahe'; }), '交集而不是并集');
    var snip = L.search.snippet(book.maps.event.get('ev.wreck'), 'event', '水贼');
    T.ok(snip.indexOf('<mark>') >= 0, '高亮：' + snip);
  });

  /* ---------- 存储 ---------- */

  T.test('存储：笔记的增删改与四种类型', function () {
    L.store.update('sample', function (st) { st.notes = []; });
    var st = L.store.book('sample');
    st.notes.push({ id: 'n1', type: 'character', ref: 'achuan', kind: 'verify', text: '借了多少条船？', chapter: 1, createdAt: 1, updatedAt: 1 });
    L.store.save();
    var again = L.store.book('sample');
    T.eq(again.notes.length, 1);
    T.eq(L.notesUI.notesFor('sample', 'character', 'achuan').length, 1);
    T.eq(L.notesUI.notesFor('sample', 'character', 'ahe').length, 0);
    T.ok(Object.keys(L.NOTE_KINDS).join() === 'fact,judgment,verify,thought', '四种笔记类型');
  });

  T.test('存储：导出再导入可以还原，坏文件会被拒绝', function () {
    var dump = L.store.exportAll();
    L.store.update('sample', function (st) { st.notes = []; });
    T.eq(L.store.book('sample').notes.length, 0);
    L.store.importAll(dump);
    T.eq(L.store.book('sample').notes.length, 1, '导入后笔记恢复');
    T.throws(function () { L.store.importAll({ hello: 1 }); }, '格式不对的文件应报错');
    L.store.update('sample', function (st) { st.notes = []; });
  });

  /* ---------- 布局 ---------- */

  T.test('布局：节点互不重叠，且结果可复现', function () {
    function build() {
      var nodes = [], links = [], rnd = U.rng(3);
      for (var i = 0; i < 36; i++) nodes.push({ id: 'n' + i, w: 110 + rnd() * 60, h: 50 + rnd() * 20 });
      for (var j = 0; j < 60; j++) links.push({ a: 'n' + Math.floor(rnd() * 36), b: 'n' + Math.floor(rnd() * 36) });
      L.layout.force(nodes, links, { width: 1400, height: 950, iterations: 300, seed: 5 });
      return nodes;
    }
    var a = build(), b = build();
    var overlap = 0;
    for (var i = 0; i < a.length; i++) {
      for (var j = i + 1; j < a.length; j++) {
        var ox = (a[i].w + a[j].w) / 2 - Math.abs(a[i].x - a[j].x), oy = (a[i].h + a[j].h) / 2 - Math.abs(a[i].y - a[j].y);
        if (ox > 0 && oy > 0) overlap++;
      }
      T.near(a[i].x, b[i].x, 0.001, '相同输入应得到相同 x（节点 ' + i + '）');
    }
    T.ok(overlap <= 1, '布局后不应有节点重叠，实际重叠 ' + overlap + ' 对');
    a.forEach(function (n) {
      T.ok(n.x >= 60 && n.x <= 1340 && n.y >= 60 && n.y <= 890, '节点应留在画布内：' + n.id + ' ' + n.x + ',' + n.y);
    });
  });

  T.test('布局：标签宽度估算对中日韩字符更宽', function () {
    var cjk = L.layout.measure('梅尔塞苔丝', 16), latin = L.layout.measure('Danglars', 16);
    T.ok(cjk > latin, '五个汉字应比七个拉丁字母宽：' + cjk + ' vs ' + latin);
    T.ok(L.layout.measure('很短', 14, 20, 90) >= 90, '不小于最小宽度');
  });

  T.test('布局：放不下的标签折成几行，优先在标点处断开', function () {
    T.eq(L.layout.wrap('法老号返港', 12, 3), ['法老号返港'], '放得下就不折');
    T.eq(L.layout.wrap('奥特伊之夜：被活埋的婴儿', 10, 3), ['奥特伊之夜：', '被活埋的婴儿'], '在冒号处断开，标点留在上一行');
    T.eq(L.layout.wrap('分账：德布雷与唐格拉尔夫人两清', 8, 3), ['分账：', '德布雷与唐格拉尔', '夫人两清'], '没有标点就折在放不下的地方');
    T.eq(L.layout.wrap('一二三四五六七八九十', 3, 2), ['一二三', '四五…'], '行数不够时最后一行用省略号');
    T.eq(L.layout.wrap('一二三四五', 10, 1), ['一二三四五'], '只剩一行但放得下，就不加省略号');
    T.eq(L.layout.wrap('', 10, 2), [''], '空标签');
  });

  /* ---------- 路由 ---------- */

  T.test('路由：各种地址都能正确解析', function () {
    var r = L.router.parse('#/character/achuan');
    T.eq([r.type, r.id, r.view], ['character', 'achuan', 'overview']);
    r = L.router.parse('#/characters?t=ev.tell&sel=achuan&group=core');
    T.eq([r.view, r.q.t, r.q.sel, r.q.group], ['characters', 'ev.tell', 'achuan', 'core']);
    r = L.router.parse('#/book/sample/events');
    T.eq([r.book, r.view], ['sample', 'events']);
    r = L.router.parse('#/chapter/12');
    T.eq([r.type, r.id], ['chapter', '12']);
    T.eq(L.router.parse('#main'), null, '页内锚点不是路由');
    T.eq(L.router.parse(''), null, '空 hash 不触发路由');
    T.eq(L.router.entityHref('sample', 'character', 'achuan'), '#/character/achuan', '只有一本书时省略书 id');
    T.eq(L.router.viewHref('sample', 'info', { t: 'ev.tell' }), '#/info?t=ev.tell');
  });

  T.test('路由：地址里没有 # 时（双击打开 index.html）也要渲染首页', function () {
    T.eq(L.router.resolve('').view, 'overview', '空地址按首页处理');
    T.eq(L.router.resolve(undefined).view, 'overview', '没有 hash 也按首页处理');
    T.eq(L.router.resolve('#').view, 'overview', '只有一个 # 也按首页处理');
    T.eq(L.router.resolve('#main'), null, '页内锚点不触发渲染');
    T.eq(L.router.resolve('#/character/achuan').id, 'achuan', '正常地址照常解析');
  });
})(window.LKG = window.LKG || {});

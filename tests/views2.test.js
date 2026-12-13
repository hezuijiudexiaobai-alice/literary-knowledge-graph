/* 视图测试（二）：实体页面、事件图谱、家族、信息流、心理、阅读研究、导出（用示例数据） */
(function (L) {
  'use strict';

  var T = L.test;
  var U = L.util;

  function render(hash) {
    L.app.render(L.router.parse(hash));
    return document.getElementById('main');
  }
  function text(main) { return main.textContent.replace(/\s+/g, ' '); }
  function vis(main, sel) { return Array.prototype.filter.call(main.querySelectorAll(sel), function (el) { return !el.classList.contains('hidden'); }).length; }
  function click(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }
  function type(el, value, evt) { el.value = value; el.dispatchEvent(new Event(evt || 'input', { bubbles: true })); }
  function settle() { return new Promise(function () {}); }
  function cleanStore() { L.store.update('sample', function (st) { st.notes = []; st.bookmarks = []; st.questions = []; st.progress = { chapter: 0, updatedAt: null }; }); }

  /* ---------- 首页与列表页 ---------- */

  T.test('总览：标题、统计数字与八个入口', function () {
    cleanStore();
    var main = render('#/');
    T.ok(main.querySelector('h1').textContent.indexOf('渡口') >= 0, '书名');
    T.ok(text(main).indexOf('人物档案（全部在图谱上）') >= 0, '说明统计口径');
    T.eq(main.querySelectorAll('.stat').length, 8, '八项统计');
    T.eq(main.querySelectorAll('.module').length, 8, '八个模块入口');
    T.eq(main.querySelectorAll('.phase-item').length, 3, '三个阶段');
    T.eq(main.querySelectorAll('.legend-kinds .kind').length, 5, '五种文字性质说明');
  });

  T.test('总览：统计数字全部来自数据', function () {
    var main = render('#/');
    var nums = Array.prototype.map.call(main.querySelectorAll('.stat strong'), function (x) { return x.textContent; });
    T.eq(nums, ['5', '6', '8', '2', '2', '1', '2', '4'], '人物/关系/事件/秘密/主题/家族/决策/章节');
  });

  T.test('主题库与主题页', function () {
    var main = render('#/themes');
    T.eq(main.querySelectorAll('.theme-card').length, 2, '两个主题');
    main = render('#/theme/th.truth');
    T.ok(text(main).indexOf('当真相会毁掉一个人的体面时') >= 0, '核心问题');
    T.ok(main.querySelectorAll('.entity-card').length === 3, '关联三个人物');
    T.ok(text(main).indexOf('与事件') >= 0 && text(main).indexOf('相关章节') >= 0, '关联事件与章节');
  });

  T.test('章节索引与章节页', function () {
    var main = render('#/chapters');
    T.eq(main.querySelectorAll('.chapter-row').length, 4, '四章');
    main = render('#/chapter/3');
    T.ok(main.querySelector('h1').textContent.indexOf('第3章') >= 0, '章号');
    T.ok(text(main).indexOf('这一章发生了什么') >= 0, '情节梗概');
    T.eq(main.querySelectorAll('.evrow').length, 4, '这一章收录四个事件');
    var mark = main.querySelector('[data-mark]');
    T.ok(mark, '有「我读到了这一章」按钮');
    click(mark);
    T.eq(L.store.book('sample').progress.chapter, 3, '点击后记录阅读进度');
    main = render('#/chapters');
    T.eq(main.querySelectorAll('.chapter-row.read').length, 3, '已读的三章有标记');
    T.eq(main.querySelectorAll('.chapter-row.current').length, 1, '当前章节高亮');
  });

  T.test('搜索页与数据校验页', function () {
    var main = render('#/search?q=水贼');
    T.ok(main.querySelectorAll('.result').length >= 2, '多条结果：' + main.querySelectorAll('.result').length);
    T.ok(main.querySelectorAll('.result mark').length >= 1, '命中处高亮');
    main = render('#/search?q=');
    T.ok(text(main).indexOf('输入关键词开始搜索') >= 0, '空搜索提示');
    main = render('#/diagnose');
    T.ok(text(main).indexOf('数据校验通过') >= 0, '示例数据没有错误');
  });

  T.test('找不到的条目给出友好提示', function () {
    var main = render('#/character/nobody');
    T.ok(text(main).indexOf('找不到这个条目') >= 0, '提示');
    T.ok(text(main).indexOf('nobody') >= 0, '说明缺的是什么');
    T.eq(L.router.parse('#/nobody').type, '@', '省略类型的短链接可被识别');
  });

  /* ---------- 实体页 ---------- */

  T.test('人物传记页：十个板块齐全', function () {
    var main = render('#/character/achuan');
    var t = text(main);
    ['人物传记', '基础身份与家庭背景', '性格特征', '人物弧光', '人生经历', '关键决策', '人物结局', '人物动机', '人际关系', '知道 · 隐瞒 · 误解', '原著依据', '我的笔记'].forEach(function (h) {
      T.ok(t.indexOf(h) >= 0, '缺少板块：' + h);
    });
    T.eq(main.querySelectorAll('.arc > li:not(.down)').length, 4, '弧光四步');
    T.ok(main.querySelectorAll('.dossier-meta .pill-alias').length === 1, '别名标签');
    T.ok(main.querySelector('[data-print]'), '有打印按钮');
    T.ok(main.querySelector('.bm'), '有收藏按钮');
  });

  T.test('人物传记页：人生经历按剧情顺序列出，带角色和章节', function () {
    var main = render('#/character/liujie');
    var names = Array.prototype.map.call(main.querySelectorAll('.tline .tl-name, .tline a.wl-event'), function (a) { return a.textContent; });
    T.ok(names.indexOf('柳姐听到争执') >= 0 && names.indexOf('镇公所裁决') >= 0, '关键经历：' + T.show(names));
    var t = text(main);
    T.ok(t.indexOf('得知') >= 0 && t.indexOf('作证') >= 0, '显示在事件中的角色');
  });

  T.test('人物传记页：人际关系可展开看完整历史', function () {
    var main = render('#/character/achuan');
    var relCard = Array.prototype.filter.call(main.querySelectorAll('.card'), function (c) { return c.querySelector('h3') && c.querySelector('h3').textContent.indexOf('人际关系') === 0; })[0];
    T.eq(relCard.querySelectorAll('.relbox').length, 3, '阿川有三段关系');
    var qian = Array.prototype.filter.call(relCard.querySelectorAll('.relbox'), function (d) { return d.querySelector('summary b').textContent === '钱伯'; })[0];
    T.ok(qian, '找到与钱伯的关系（按标题里的人物名匹配，而不是正文里提到过就算）');
    T.eq(qian.querySelectorAll('.titem').length, 4, '与钱伯的关系有四个阶段');
    T.ok(qian.querySelector('summary').textContent.indexOf('当众决裂') >= 0, '折叠标题显示此刻状态');
  });

  T.test('人物传记页：整块可点的卡片里，链接各自独立', function () {
    // <a> 里不能再放 <a>，否则浏览器会把外层卡片拆开；卡片用一层透明链接铺满，内部链接各自可点
    var main = render('#/character/achuan');
    var cards = main.querySelectorAll('.entity-card');
    var want = L.registry.get('sample').decisions.filter(function (d) { return d.who.indexOf('achuan') >= 0; }).length;
    T.eq(cards.length, want, '阿川的每个关键决策各一张卡片');
    T.ok(want >= 1, '示例数据里阿川有决策');
    Array.prototype.forEach.call(cards, function (card) {
      T.eq(card.querySelectorAll(':scope > .stretch').length, 1, '每张卡片一个铺满的透明链接');
      T.ok(card.querySelector('.foot a.wl-chapter'), '卡片里的章节链接是独立的链接');
    });
    main = render('#/mind');
    Array.prototype.forEach.call(main.querySelectorAll('.dec-card'), function (card) {
      T.eq(card.parentNode.className, 'card-grid', '卡片没有被拆出多余的副本：' + card.parentNode.className);
    });
    main = render('#/events?sel=ev.expose');
    var row = main.querySelector('.side .evrow');
    T.ok(row.querySelector(':scope > .stretch[data-ev]'), '事件行用透明链接承接点击');
  });

  T.test('事件页：因果、参与人物、关系与信息变化', function () {
    var main = render('#/event/ev.expose');
    var t = text(main);
    ['发生了什么', '影响', '直接影响', '参与人物', '这件事改变了哪些关系', '在因果链上的位置', '上游', '下游', '原著依据'].forEach(function (h) {
      T.ok(t.indexOf(h) >= 0, '缺少板块：' + h);
    });
    main = render('#/event/ev.tell');
    t = text(main);
    T.ok(t.indexOf('谁在这一刻知道 / 隐瞒了什么') >= 0, '信息变化板块');
    T.ok(t.indexOf('一路追溯全部远因') >= 0, '可以一路追溯远因');
    var knCard = Array.prototype.filter.call(main.querySelectorAll('.card'), function (c) { return c.querySelector('h3') && c.querySelector('h3').textContent.indexOf('谁在这一刻知道') === 0; })[0];
    T.eq(knCard.querySelectorAll('.changerow').length, 3, '三个人的信息在这一刻发生变化（关系变化另算）');
    T.eq(main.querySelectorAll('.pager-link').length, 2, '前后事件导航');
  });

  T.test('事件页：秘密页、家族页、决策页', function () {
    var main = render('#/secret/sec.wreck');
    T.ok(text(main).indexOf('消息是怎样流传的') >= 0 && text(main).indexOf('此刻的知情板') >= 0, '秘密页');
    T.eq(main.querySelectorAll('.flow li').length, 6, '六条传播记录');
    main = render('#/family/fam.chuan');
    T.ok(text(main).indexOf('家族内部的关系') >= 0, '家族页');
    T.eq(main.querySelectorAll('tr[data-rel]').length, 3, '三条家庭关系');
    main = render('#/decision/dc.confront');
    var t = text(main);
    T.ok(t.indexOf('摆在面前的选择') >= 0 && t.indexOf('假如当时做了另一个选择') >= 0, '决策页');
    T.eq(main.querySelectorAll('.option').length, 3, '三个选项');
    T.eq(main.querySelectorAll('.option.actual').length, 1, '实际选择被标出');
    T.ok(main.querySelector('.whatif') && main.querySelector('.card-head .k-thought'), '「假如」标注为延伸思考');
  });

  /* ---------- 事件图谱 ---------- */

  T.test('事件图谱：画出全部事件与因果连线', function () {
    var main = render('#/events');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 8, '事件节点');
    T.eq(main.querySelectorAll('.lkg-graph .edge').length, 8, '因果连线');
    T.eq(main.querySelectorAll('.tlrow').length, 8, '时间线列表');
    T.eq(main.querySelectorAll('.tl-phase').length, 3, '按三个阶段分组');
    T.eq(main.querySelectorAll('.lane-head').length, 2, '两条故事线泳道');
    T.eq(main.querySelectorAll('.band-label').length, 3, '三段阶段色带');
  });

  T.test('事件图谱：节点按时间从上到下排列', function () {
    var main = render('#/events');
    var ys = Array.prototype.map.call(main.querySelectorAll('.lkg-graph .node'), function (g) { return g.getAttribute('transform'); });
    T.eq(ys.length, 8, '节点数');
    var first = main.querySelector('.lkg-graph .node[data-id="ev.loan"]').getAttribute('transform');
    var last = main.querySelector('.lkg-graph .node[data-id="ev.newboat"]').getAttribute('transform');
    var y1 = parseFloat(/,\s*([\d.]+)/.exec(first)[1]), y2 = parseFloat(/,\s*([\d.]+)/.exec(last)[1]);
    T.ok(y1 < y2, '借船在新船之前（' + y1 + ' < ' + y2 + '）');
  });

  T.test('事件图谱：筛选与选中', function () {
    var main = render('#/events?who=ahe');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 3, '只看阿禾有关的三个事件');
    main = render('#/events?key=1');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 7, '只看关键事件：去掉「新船下水」');
    main = render('#/events?branch=side');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 2, '支线有两个事件');
    main = render('#/events?sel=ev.expose');
    var side = main.querySelector('.side');
    T.ok(side.querySelector('.dossier-title').textContent === '阿川当众揭发', '选中事件');
    T.ok(text(side).indexOf('私下对质') >= 0 && text(side).indexOf('柳姐听到争执') >= 0, '列出上游');
    T.ok(text(side).indexOf('镇公所裁决') >= 0, '列出下游');
    T.ok(text(side).indexOf('一路追溯共 5 个远因') >= 0, '提示可继续追溯');
  });

  T.test('事件图谱：拨回时间后，之后的事件标为尚未发生', function () {
    var main = render('#/events?t=ev.wreck');
    T.eq(main.querySelectorAll('.lkg-graph .node.future').length, 6, '沉船之后还有六个事件');
    T.eq(main.querySelectorAll('.tlrow.future').length, 6, '列表同步');
  });

  /* ---------- 家族图谱 ---------- */

  T.test('家族图谱：成员、家庭关系与辈分', function () {
    var main = render('#/families');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 3, '阿川家三个成员');
    T.eq(main.querySelectorAll('.lkg-graph .edge').length, 3, '三条家庭关系');
    T.eq(main.querySelectorAll('.lane-head').length, 1, '家族标题');
    T.ok(main.querySelector('.lane-head').textContent.indexOf('阿川家') >= 0, '家族名');
    main = render('#/families?sel=ahe');
    T.ok(text(main.querySelector('.side')).indexOf('阿禾') >= 0, '选中成员');
    T.ok(text(main).indexOf('在家族中的位置') >= 0, '家族位置');
  });

  /* ---------- 信息流 ---------- */

  T.test('信息流：矩阵的行与列', function () {
    var main = render('#/info');
    T.eq(main.querySelectorAll('.matrix tbody tr').length, 2, '两个秘密');
    T.eq(main.querySelectorAll('.matrix .col-head').length, 5, '五个人物列');
    T.eq(main.querySelectorAll('.matrix .cell').length, 10, '十个格子');
    T.eq(main.querySelectorAll('.matrix .cell.kn-knows').length, 7, '故事结束时七格知情（曾经知道或隐瞒过的人）');
    T.eq(main.querySelectorAll('.matrix .cell.kn-public').length, 3, '三格因为秘密公开而知晓');
    T.eq(main.querySelectorAll('.matrix .cell.kn-unaware').length, 0, '没有不知情的格子');
    T.eq(main.querySelectorAll('.board').length, 2, '两个知情板');
  });

  T.test('信息流：拨回时间，颜色随之变化', function () {
    var main = render('#/info?t=ev.overhear');
    T.eq(main.querySelectorAll('.matrix .cell.kn-hides').length, 2, '此时钱伯在隐瞒两件事');
    T.eq(main.querySelectorAll('.matrix .cell.kn-mistaken').length, 1, '阿川仍被蒙蔽');
    T.eq(main.querySelectorAll('.matrix .cell.kn-knows').length, 2, '柳姐知道两件事');
    T.eq(main.querySelectorAll('.matrix .cell.kn-unaware').length, 5, '其余五格不知情（十个格子 = 隐瞒 2 + 误解 1 + 知情 2 + 不知 5）');
    T.eq(main.querySelectorAll('.matrix .cell').length, 10, '每个格子都落在一种状态里');
  });

  T.test('信息流：只看核心秘密、点格子定位', function () {
    var main = render('#/info?core=1');
    T.eq(main.querySelectorAll('.matrix tbody tr').length, 1, '只剩核心秘密');
    main = render('#/info?t=ev.tell');
    var cell = main.querySelector('.cell[data-secret="sec.wreck"][data-who="achuan"]');
    click(cell);
    var side = main.querySelector('.side');
    T.ok(text(side).indexOf('沉船真相') >= 0 || text(side).indexOf('运粮船倾覆的真相') >= 0, '显示该秘密');
    T.ok(text(side).indexOf('只看 阿川') >= 0, '只看这个人');
    T.ok(/secret=sec\.wreck/.test(location.hash) && /who=achuan/.test(location.hash), '网址同步：' + location.hash);
  });

  T.test('信息流：选中人物看 TA 知道什么', function () {
    var main = render('#/info?t=ev.overhear&who=liujie');
    var t = text(main.querySelector('.side'));
    T.ok(t.indexOf('柳姐') >= 0 && t.indexOf('此刻知道 2 件') >= 0, '统计：' + t.slice(0, 80));
  });

  /* ---------- 人性与心理 ---------- */

  T.test('人性与心理：对照表、弧光与决策', function () {
    var main = render('#/mind');
    T.eq(main.querySelectorAll('.mind-table tbody tr').length, 5, '五个人物都有心理数据');
    var heads = Array.prototype.map.call(main.querySelectorAll('.mind-table th'), function (x) { return x.textContent; });
    T.eq(heads, ['人物', '核心欲望', '最大恐惧', '性格弱点', '最终代价'], '五列');
    T.ok(main.querySelector('.mind-table').textContent.indexOf('失去了粮行和体面') >= 0, '代价');
    T.ok(main.querySelectorAll('.arc-row').length >= 1, '人物弧光');
    T.eq(main.querySelectorAll('.dec-card').length, 2, '两个决策');
    T.ok(main.querySelector('.dec-card .foot a.wl-chapter'), '卡片上的章节链接可以单独点击');
    main = render('#/mind?who=qianbo');
    T.eq(main.querySelectorAll('.dec-card').length, 1, '按人物筛选决策');
  });

  /* ---------- 阅读研究 ---------- */

  T.test('阅读研究：进度滑块保存', function () {
    cleanStore();
    var main = render('#/reader');
    T.ok(main.querySelector('#pg-range'), '进度滑块');
    var range = main.querySelector('#pg-range');
    range.value = '2';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    range.dispatchEvent(new Event('change', { bubbles: true }));
    T.eq(L.store.book('sample').progress.chapter, 2, '保存到第 2 章');
    T.ok(text(main).indexOf('读到：') >= 0 && text(main).indexOf('第2章') >= 0, '说明文字');
    click(main.querySelector('#pg-done'));
    T.eq(L.store.book('sample').progress.chapter, 4, '标记为读完');
  });

  T.test('阅读研究：添加、编辑、删除笔记', function () {
    cleanStore();
    var main = render('#/character/ahe');
    click(main.querySelector('.note-add'));
    var form = main.querySelector('.note-form');
    form.querySelector('.note-text-input').value = '他为什么先告诉哥哥？';
    form.querySelector('.note-kind').value = 'verify';
    form.querySelector('.note-chapter').value = '3';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    var notes = L.notesUI.notesFor('sample', 'character', 'ahe');
    T.eq(notes.length, 1, '笔记已保存');
    T.eq([notes[0].kind, notes[0].chapter, notes[0].text], ['verify', 3, '他为什么先告诉哥哥？'], '内容正确');
    T.eq(main.querySelectorAll('.note').length, 1, '页面显示');
    T.ok(main.querySelector('.note .k-verify'), '类型标签');
    // 编辑
    click(main.querySelector('.note-edit'));
    var f2 = main.querySelector('.note-form');
    f2.querySelector('.note-text-input').value = '改：他为什么先告诉哥哥，而不是直接说出去？';
    f2.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    T.eq(L.notesUI.notesFor('sample', 'character', 'ahe')[0].text, '改：他为什么先告诉哥哥，而不是直接说出去？', '修改生效');
    T.eq(L.notesUI.notesFor('sample', 'character', 'ahe').length, 1, '没有多出一条');
    // 空内容不能保存
    click(main.querySelector('.note-edit'));
    var f3 = main.querySelector('.note-form');
    f3.querySelector('.note-text-input').value = '   ';
    f3.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    T.eq(L.notesUI.notesFor('sample', 'character', 'ahe').length, 1, '空笔记被拒绝');
  });

  T.test('阅读研究：笔记页的筛选、搜索与类型区分', function () {
    cleanStore();
    L.store.update('sample', function (st) {
      st.notes.push({ id: 'n1', type: 'character', ref: 'achuan', kind: 'fact', text: '原著写明押金是十条船', chapter: 1, createdAt: 3, updatedAt: 3 });
      st.notes.push({ id: 'n2', type: 'event', ref: 'ev.expose', kind: 'judgment', text: '我认为阿川太爱面子', createdAt: 2, updatedAt: 2 });
      st.notes.push({ id: 'n3', type: 'theme', ref: 'th.truth', kind: 'thought', text: '如果柳姐不说会怎样', createdAt: 1, updatedAt: 1 });
    });
    var main = render('#/reader?tab=notes');
    T.eq(main.querySelectorAll('.note').length, 3, '三条笔记');
    click(main.querySelector('[data-kind="fact"]'));
    T.eq(main.querySelectorAll('.note').length, 1, '按「原著事实」筛选');
    click(main.querySelector('[data-kind="all"]'));
    type(main.querySelector('.toolbar input[type=search]'), '面子');
    return new Promise(function (resolve) {
      setTimeout(function () {
        try {
          T.eq(main.querySelectorAll('.note').length, 1, '搜索笔记内容');
          resolve();
        } catch (e) { cleanStore(); throw e; }
      }, 260);
    }).finally(cleanStore);
  });

  T.test('阅读研究：收藏的添加与移除', function () {
    cleanStore();
    var main = render('#/character/achuan');
    click(main.querySelector('.bm'));
    T.ok(L.notesUI.isBookmarked('sample', 'character', 'achuan'), '已收藏');
    T.ok(main.querySelector('.bm').classList.contains('on'), '按钮状态');
    main = render('#/reader?tab=bookmarks');
    T.eq(main.querySelectorAll('.bm-row').length, 1, '收藏列表');
    click(main.querySelector('.bm-remove'));
    T.ok(!L.notesUI.isBookmarked('sample', 'character', 'achuan'), '已移除');
    T.eq(main.querySelectorAll('.bm-row').length, 0, '列表为空');
  });

  T.test('阅读研究：问题清单', function () {
    cleanStore();
    var main = render('#/reader?tab=questions');
    type(main.querySelector('#q-text'), '钱伯为什么不认账？');
    click(main.querySelector('#q-add'));
    var qs = L.store.book('sample').questions;
    T.eq(qs.length, 1, '问题已保存');
    T.eq(qs[0].status, 'open', '默认未解决');
    type(main.querySelector('#q-text'), '   ');
    click(main.querySelector('#q-add'));
    T.eq(L.store.book('sample').questions.length, 1, '空问题被拒绝');
    click(main.querySelector('.q-toggle'));
    T.eq(L.store.book('sample').questions[0].status, 'resolved', '标记为已解决');
    type(main.querySelector('.q-answer'), '因为赌债一旦曝光，粮行信用就完了。', 'change');
    T.eq(L.store.book('sample').questions[0].answer, '因为赌债一旦曝光，粮行信用就完了。', '回答已保存');
    cleanStore();
  });

  /* ---------- 导出 ---------- */

  T.test('导出：阅读研究 Markdown 包含进度、笔记、收藏、问题', function () {
    cleanStore();
    L.store.update('sample', function (st) {
      st.progress = { chapter: 2, updatedAt: 1 };
      st.notes.push({ id: 'n1', type: 'character', ref: 'achuan', kind: 'fact', text: '参见 [[ev.loan]] 与 §1-2', chapter: 1, createdAt: 3, updatedAt: 3 });
      st.notes.push({ id: 'n2', type: 'event', ref: 'ev.expose', kind: 'judgment', text: '我的判断', createdAt: 2, updatedAt: 2 });
      st.bookmarks.push({ type: 'theme', ref: 'th.truth', addedAt: 1 });
      st.questions.push({ id: 'q1', text: '为什么？', status: 'open', createdAt: 1 });
    });
    var book = L.registry.get('sample');
    var md = L.exporter.readerMarkdown(book);
    T.ok(md.indexOf('# 《渡口（示例数据）》阅读研究') >= 0, '标题');
    T.ok(md.indexOf('读到第 2 章') >= 0, '进度');
    T.ok(md.indexOf('### 原著事实（1）') >= 0 && md.indexOf('### 我的判断（1）') >= 0, '按类型分组');
    T.ok(md.indexOf('参见 钱伯借走押金 与 第1–2章') >= 0, '双链还原成名字：' + md.slice(md.indexOf('参见'), md.indexOf('参见') + 40));
    T.ok(md.indexOf('## 收藏（1）') >= 0 && md.indexOf('主题：真相与体面') >= 0, '收藏');
    T.ok(md.indexOf('- [ ] 为什么？') >= 0, '未解决的问题用方框');
    cleanStore();
  });

  T.test('导出：人物传记 Markdown', function () {
    var book = L.registry.get('sample');
    var md = L.exporter.entityMarkdown(book, 'character', 'achuan');
    ['# 阿川', '## 人生经历', '## 人际关系', '## 人物弧光', '## 原著依据', '- 钱伯：当众决裂（仇恨 · 敌对）', '  - ', '## 人物结局'].forEach(function (s) {
      T.ok(md.indexOf(s) >= 0, '缺少：' + s + '\n' + md.slice(0, 600));
    });
    var ev = L.exporter.entityMarkdown(book, 'event', 'ev.expose');
    T.ok(ev.indexOf('## 上游') >= 0 && ev.indexOf('## 下游') >= 0 && ev.indexOf('## 参与人物') >= 0, '事件导出');
    var ch = L.exporter.entityMarkdown(book, 'chapter', 3);
    T.ok(ch.indexOf('# 第3章 真相') >= 0, '章节导出：' + ch.slice(0, 30));
  });

  T.test('导出：打印用的阅读研究 HTML', function () {
    cleanStore();
    L.store.update('sample', function (st) { st.notes.push({ id: 'n1', type: 'character', ref: 'achuan', kind: 'thought', text: '**安全的**文本 <script>x</script>', createdAt: 3, updatedAt: 3 }); });
    var html = L.exporter.readerPrintHtml(L.registry.get('sample'));
    T.ok(html.indexOf('阅读研究') >= 0 && html.indexOf('延伸思考') >= 0, '包含分区');
    T.ok(html.indexOf('<b>安全的</b>文本 &lt;script&gt;') >= 0, '双星号粗体被渲染，原始 HTML 被转义');
    T.ok(html.indexOf('<script') < 0, '不会混入脚本');
    cleanStore();
  });
})(window.LKG = window.LKG || {});

/* 视图测试：每个页面都能渲染出关键内容（用示例数据） */
(function (L) {
  'use strict';

  var T = L.test;

  function render(hash) {
    L.app.render(L.router.parse(hash));
    return document.getElementById('main');
  }
  function text(main) { return main.textContent.replace(/\s+/g, ' '); }
  function visible(main, sel) { return Array.prototype.filter.call(main.querySelectorAll(sel), function (el) { return !el.classList.contains('hidden'); }).length; }

  /* ---------- 人物图谱 ---------- */

  T.test('人物图谱：画出全部人物与全部关系', function () {
    var main = render('#/characters');
    T.eq(main.querySelectorAll('.lkg-graph .node').length, 5, '节点数 = 档案人数');
    T.eq(main.querySelectorAll('.lkg-graph .edge').length, 6, '连线数');
    T.eq(main.querySelectorAll('.rel-table tbody tr').length, 6, '故事结束时关系表有 6 行');
    T.ok(text(main).indexOf('故事结束') >= 0, '默认停在故事结束');
    T.ok(text(main).indexOf('与档案完全一致') >= 0, '说明统计口径');
  });

  T.test('人物图谱：把时间拨回去，关系随之减少', function () {
    var main = render('#/characters?t=ev.wreck');
    // 沉船之后已经开始的只有借船时就存在的四段关系
    T.eq(visible(main, '.lkg-graph .edge'), 4, '沉船之后有四段关系已经开始');
    T.eq(main.querySelectorAll('.rel-table tbody tr').length, 4, '关系表同步减少');
    T.ok(text(main).indexOf('秋汛之夜') >= 0, '显示当前时刻');
  });

  T.test('人物图谱：可以显示尚未开始的关系', function () {
    var main = render('#/characters?t=ev.wreck&latent=1');
    T.eq(visible(main, '.lkg-graph .edge'), 6, '打开开关后全部连线都显示');
    T.eq(main.querySelectorAll('.lkg-graph .edge.latent').length, 2, '其中 2 条标记为尚未开始（阿禾—柳姐、阿禾—小满）');
  });

  T.test('人物图谱：按阵营和关系类型筛选', function () {
    var main = render('#/characters?group=core');
    T.eq(visible(main, '.lkg-graph .node'), 2, '只显示核心人物');
    T.eq(visible(main, '.lkg-graph .edge'), 1, '两人之间的关系（阿川—阿禾）');
    main = render('#/characters?type=hate');
    T.eq(visible(main, '.lkg-graph .edge'), 2, '仇恨类关系有两条');
  });

  T.test('人物图谱：点击人物后的档案卡', function () {
    var main = render('#/characters?sel=achuan');
    var side = main.querySelector('.side');
    T.ok(side, '存在档案面板');
    T.ok(side.querySelector('.dossier-title').textContent === '阿川', '标题是人物名');
    T.ok(side.textContent.indexOf('完整传记') >= 0, '有通往传记页的按钮');
    T.ok(side.querySelectorAll('.rel-item').length === 3, '阿川此刻有三段关系：钱伯、阿禾、小满');
    T.ok(side.querySelectorAll('.kn-row').length === 1, '阿川牵涉一个秘密');
    T.ok(side.querySelectorAll('.arc-mini li').length === 4, '人物弧光四个阶段');
    T.ok(main.querySelector('.lkg-graph .node.sel'), '图中对应节点被选中');
  });

  T.test('人物图谱：点击连线后的完整关系历史', function () {
    var main = render('#/characters?rel=rel.achuan-qianbo');
    var side = main.querySelector('.side');
    T.ok(side.textContent.indexOf('阿川') >= 0 && side.textContent.indexOf('钱伯') >= 0, '显示两个人');
    T.eq(side.querySelectorAll('.rel-tline .titem').length, 4, '关系历史有四个阶段');
    T.ok(side.querySelector('.big-state').textContent === '当众决裂', '此刻的状态：' + side.querySelector('.big-state').textContent);
    T.ok(side.textContent.indexOf('共同经历的事件') >= 0, '列出共同经历');
  });

  T.test('人物图谱：在较早时刻看关系历史，未来阶段被标出', function () {
    var main = render('#/characters?t=ev.wreck&rel=rel.achuan-qianbo');
    var side = main.querySelector('.side');
    T.ok(side.querySelector('.big-state').textContent === '被蒙蔽', '此刻的状态是被蒙蔽');
    T.eq(side.querySelectorAll('.titem.future').length, 2, '之后还有两个阶段尚未发生');
    T.eq(side.querySelectorAll('.titem.now').length, 1, '当前阶段高亮');
  });

  T.test('人物图谱：关系还没开始时给出预告', function () {
    var main = render('#/characters?t=ev.loan&rel=rel.ahe-liujie');
    T.ok(text(main).indexOf('还没有开始') >= 0, '说明关系尚未开始');
    T.ok(text(main).indexOf('消息往来') >= 0, '预告以后的状态');
  });

  T.test('人物图谱：操作之后网址状态同步，可以收藏和分享', function () {
    render('#/characters');
    var row = document.querySelector('#main .rel-table tbody tr');
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    T.ok(/rel=rel\./.test(location.hash), '点击关系行后地址栏记录了选中的关系：' + location.hash);
    var seg = document.querySelector('#main .ts-seg[data-phase="p2"]');
    seg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    T.ok(/t=ev\.expose/.test(location.hash), '点击阶段后地址栏记录了时刻：' + location.hash);
    T.ok(/rel=rel\./.test(location.hash), '切换时刻后仍保留选中的关系');
  });
})(window.LKG = window.LKG || {});

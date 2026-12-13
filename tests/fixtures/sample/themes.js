/* 示例数据 · 主题 */
LKG.part('sample', 'themes', [
  { id: 'th.truth', name: '真相与体面', question: '当真相会毁掉一个人的体面时，说出来还算公道吗？',
    takes: [{ kind: 'reading', text: '故事没有让真相自己说话：它需要有人愿意开口，也需要有人愿意作证。' }],
    characters: [{ id: 'achuan', angle: '选择先私下对质，再当众揭发' }, { id: 'qianbo', angle: '用体面掩盖谎言' }, { id: 'liujie', angle: '传递并证实真相' }],
    events: ['ev.wreck', 'ev.expose'], secrets: ['sec.wreck'], chapters: [2, 3] },
  { id: 'th.trust', name: '信任的代价', question: '信任被人利用之后，还能不能重建？',
    takes: [{ kind: 'reading', text: '故事把信任交给制度（镇公所裁决）来修复，而不是交给宽恕。' }],
    characters: [{ id: 'achuan', angle: '付出押金的人' }, { id: 'xiaoman', angle: '一开始就不信任' }],
    events: ['ev.loan', 'ev.ruling', 'ev.newboat'], chapters: [1, 4] },
]);

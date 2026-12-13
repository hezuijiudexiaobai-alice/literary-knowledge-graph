/* 示例数据 · 关键决策与「假如」
 *
 * situation / options / reasoning / consequence 是原著（这里指故事）范围内的内容；
 * whatIf 是延伸思考，页面上会明确标注为推演。
 */
LKG.part('sample', 'decisions', [
  { id: 'dc.confront', who: ['achuan'], at: 'ev.confront', title: '私下对质，还是当众揭发', chapters: [3], themes: ['th.truth'],
    situation: '阿川刚从弟弟那里得知真相，钱伯仍是镇上有头有脸的粮商。',
    options: [
      { label: '私下对质', text: '给钱伯一个自己认账的机会，也给自己留余地。', actual: true },
      { label: '直接当众揭发', text: '立刻在渡口说破，让全镇评理。' },
      { label: '忍下不说', text: '押金认亏，维持表面的和气。' },
    ],
    reasoning: '阿川爱面子，也不愿把事做绝：他要的是「承认」，而不是「毁灭」。',
    consequence: '钱伯拒不承认，还在第二天反指阿川敲诈，阿川被迫当众揭发。',
    whatIf: { question: '如果阿川一开始就当众揭发，故事会怎样？', reasoning: '少了「私下对质被拒」这一步，阿川的揭发会更像单方面翻脸，柳姐作证的分量也会更重；故事关于「给对方留余地」的那一层讨论就消失了。' } },
  { id: 'dc.deny', who: ['qianbo'], at: 'ev.expose', title: '承认，还是否认', chapters: [3],
    situation: '阿川单独找上门，证据还没有摆到全镇面前。',
    options: [
      { label: '认账并约定赔法', text: '保住一部分体面，粮行或许还能撑过去。' },
      { label: '矢口否认并反咬', text: '把阿川说成敲诈，赌一把对方拿不出证据。', actual: true },
    ],
    reasoning: '钱伯的赌债一旦曝光，粮行信用就完了，所以他宁可再赌一次。',
    consequence: '柳姐当众作证，「水贼」说法破产，钱伯最终变卖粮行。',
    whatIf: { question: '如果钱伯在后院就认了账，故事会怎样？', reasoning: '赌债未必曝光，粮行未必倒闭；但这是推演，故事本身没有走这条路。' } },
]);

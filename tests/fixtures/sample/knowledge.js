/* 示例数据 · 信息流：谁在什么时候知道/隐瞒/误解了什么 */
LKG.part('sample', 'knowledge', {
  secrets: [
    { id: 'sec.wreck', title: '运粮船倾覆的真相', question: '那晚到底有没有水贼？', fact: '船是超载倾覆的，没有水贼。', importance: 3, exposedAt: 'ev.expose', concerned: ['xiaoman'] },
    { id: 'sec.debt', title: '押金的真实用途', question: '钱伯借钱到底为了什么？', fact: '钱伯借钱是为了填赌债。', importance: 2, exposedAt: 'ev.ruling' },
  ],
  states: [
    { secret: 'sec.debt', who: 'qianbo', at: 'ev.loan', state: 'hides', action: 'conceals', note: '只说是周转粮行。' },
    { secret: 'sec.wreck', who: 'qianbo', at: 'ev.wreck', state: 'hides', action: 'conceals', note: '编出「水贼劫船」。' },
    { secret: 'sec.wreck', who: 'achuan', at: 'ev.wreck', state: 'mistaken', action: 'mistakes', via: 'qianbo', note: '相信了水贼的说法。' },
    { secret: 'sec.wreck', who: 'liujie', at: 'ev.overhear', state: 'knows', action: 'learns', note: '听到钱伯与船工争执。' },
    { secret: 'sec.debt', who: 'liujie', at: 'ev.overhear', state: 'knows', action: 'learns' },
    { secret: 'sec.wreck', who: 'ahe', at: 'ev.tell', state: 'knows', action: 'told', via: 'liujie' },
    { secret: 'sec.wreck', who: 'achuan', at: 'ev.tell', state: 'knows', action: 'told', via: 'ahe', note: '从误解转为知情。' },
    { secret: 'sec.wreck', who: 'xiaoman', at: 'ev.tell', state: 'knows', action: 'told', via: 'ahe' },
  ],
});

/* 示例数据 · 人物关系（带历史）
 *
 * 一对人物只写一条关系，关系的「变化」全部写进 history：
 * 每个条目锚定在一个事件上（at），写明当时的状态、强度（tone）、方向（dir）和说明。
 */
LKG.part('sample', 'relations', [
  { id: 'rel.achuan-qianbo', a: 'achuan', b: 'qianbo', type: 'interest', weight: 3,
    history: [
      { at: 'ev.loan', state: '债主与借主', kind: 'interest', tone: 1, dir: 'ab', note: '阿川爽快借出押金。' },
      { at: 'ev.wreck', state: '被蒙蔽', tone: -1, dir: 'ba', note: '钱伯用「水贼」的说法搪塞阿川。' },
      { at: 'ev.tell', state: '怀疑', tone: -1, dir: 'ab', note: '阿川知道了真相，尚未点破。' },
      { at: 'ev.expose', state: '当众决裂', kind: 'hate', tone: -2, dir: 'ab', note: '阿川当众揭发，钱伯反指他敲诈。' },
    ] },
  { id: 'rel.achuan-ahe', a: 'achuan', b: 'ahe', type: 'kin', dir: 'both', tone: 2,
    history: [
      { at: 'ev.loan', state: '兄弟', tone: 2, dir: 'both', note: '同住在渡口。' },
      { at: 'ev.newboat', state: '兄弟 · 托付', tone: 2, dir: 'ab', note: '阿川把新船交给阿禾掌舵。' },
    ] },
  { id: 'rel.achuan-xiaoman', a: 'achuan', b: 'xiaoman', type: 'marriage', dir: 'both',
    history: [{ at: 'ev.loan', state: '夫妻', tone: 2, dir: 'both', note: '小满反对借出押金。' }] },
  { id: 'rel.ahe-xiaoman', a: 'ahe', b: 'xiaoman', type: 'kin', dir: 'both',
    history: [{ at: 'ev.tell', state: '叔嫂', tone: 1, dir: 'both' }] },
  { id: 'rel.ahe-liujie', a: 'ahe', b: 'liujie', type: 'alliance',
    history: [{ at: 'ev.overhear', state: '消息往来', tone: 1, dir: 'ba', note: '柳姐把听到的争执告诉阿禾。' }] },
  { id: 'rel.liujie-qianbo', a: 'liujie', b: 'qianbo', type: 'interest',
    history: [
      { at: 'ev.loan', state: '茶客与老板', tone: 0, dir: 'both' },
      { at: 'ev.expose', state: '对质', kind: 'hate', tone: -2, dir: 'ab', note: '柳姐当众作证。' },
    ] },
]);

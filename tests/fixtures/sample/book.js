/* 示例数据 · 书籍信息
 * 这是一个虚构的小故事，只用来演示数据格式和驱动测试，不对应任何真实作品。 */
LKG.part('sample', 'book', {
  title: '渡口（示例数据）',
  author: '文学知识图谱示例',
  blurb: '一个虚构的小故事，用来演示怎样导入一本书。',
  thesis: '一句概括全书核心问题的话。',
  groups: [
    { id: 'core', label: '核心人物', color: '#6e9fe9' },
    { id: 'other', label: '其他人物', color: '#d58a62' },
  ],
  relationTypes: [
    { id: 'interest', label: '利益', color: '#f4c77d' },
    { id: 'kin', label: '亲情', color: '#c4a7ff', family: true, parentChild: true },
    { id: 'marriage', label: '婚姻', color: '#f0a1a8', family: true, marriage: true },
    { id: 'affair', label: '私情', color: '#f0a1a8', family: true, secret: true },
    { id: 'hate', label: '仇恨', color: '#d58a62' },
    { id: 'alliance', label: '联盟', color: '#7fe0cf' },
  ],
  tones: [
    { v: -2, label: '敌对' }, { v: -1, label: '疏远' }, { v: 0, label: '中立' }, { v: 1, label: '信任' }, { v: 2, label: '亲密' },
  ],
  // 阶段：故事时间的分段。start/end 写成日期时，校验器会检查各事件的日期是否落在区间内；
  // when 是给人看的时间说明。short 是时间滑杆上的短标签。
  phases: [
    { id: 'p1', label: '第一阶段 · 借船', short: '借船', start: '1021-08', end: '1021-09-12', when: '秋前至秋汛', summary: '信任建立，又在一夜之间被谎言覆盖。' },
    { id: 'p2', label: '第二阶段 · 真相流传', short: '真相流传', start: '1021-09-13', end: '1021-10-03', when: '秋后至霜降前', summary: '真相在几个人之间传递，每个人都要决定怎么用它。' },
    { id: 'p3', label: '第三阶段 · 裁决', short: '裁决', start: '1021-10-04', end: '1021-11-02', when: '霜降至入冬', summary: '真相公开，各方承担后果。' },
  ],
  branches: [
    { id: 'main', label: '主线', color: '#6e9fe9' },
    { id: 'side', label: '支线', color: '#59b9a7' },
  ],
});

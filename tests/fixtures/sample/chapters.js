/* 示例数据 · 章节
 * events 可以省略（系统会根据事件的 chapters 自动归类）；写了的话两边必须一致。
 */
LKG.part('sample', 'chapters', [
  { n: 1, fr: 'Le prêt', zh: '借船', date: '1021-08', summary: '钱伯登门借押金，小满反对，阿川还是答应了。', events: ['ev.loan'] },
  { n: 2, fr: 'Le naufrage', zh: '沉船', date: '1021-09-12', summary: '运粮船在秋汛之夜倾覆，钱伯带回来一个「水贼」的说法。', events: ['ev.wreck'] },
  { n: 3, fr: 'La vérité', zh: '真相', date: '1021-09-28', summary: '柳姐听到争执，阿禾把真相带回家，阿川私下对质，最终当众揭发。', events: ['ev.overhear', 'ev.tell', 'ev.confront', 'ev.expose'] },
  { n: 4, fr: 'Le jugement', zh: '裁决', date: '1021-10-20', summary: '镇公所裁决赔船，钱伯离开渡口，阿川家的新船下水。', events: ['ev.ruling', 'ev.newboat'] },
]);

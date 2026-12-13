/* 《基督山伯爵》· 家族图谱（7 个家族）
 *
 * 每个人物只归入一个家族（members 里写明代数 gen：1 是长辈一辈）。
 * 家族之间靠跨家族的婚姻、血缘和私情连在一起，这些关系画在人物关系数据里，
 * 家族图谱会自动把两家都画出来时把线连上。
 */
LKG.part('monte-cristo', 'families', [
  { id: 'fam.dantes', name: '唐泰斯家', thesis: '一个父亲能给儿子留下的东西',
    summary: '马赛梅朗大道上的一户穷人。父亲靠儿子养老，儿子被捕五个月后父亲绝食而死。二十多年后，这个家的姓氏只剩下一个人在用，而且他改了名字。',
    members: [{ id: 'louis_dantes', gen: 1, note: '父亲，老唐泰斯' }, { id: 'dantes', gen: 2, note: '独子，后来的基督山伯爵' }],
    secrets: ['sec.dantes'] },

  { id: 'fam.morcerf', name: '莫尔塞夫家', thesis: '一个靠背叛得来的姓氏能撑多久',
    summary: '费尔南以告密信起家，靠出卖恩主发财，用「莫尔塞夫」这个姓把出身盖住。妻子心里始终有另一个人，儿子最终亲手放弃了这个姓。',
    members: [{ id: 'fernand', gen: 1, note: '父亲，莫尔塞夫伯爵' }, { id: 'mercedes', gen: 1, note: '母亲，唐泰斯的旧日恋人' }, { id: 'albert', gen: 2, note: '独子' }],
    secrets: ['sec.denounce', 'sec.yanina'] },

  { id: 'fam.danglars', name: '唐格拉尔家', thesis: '一家人怎样把彼此换算成钱',
    summary: '银行家的家。丈夫知道妻子有情人，妻子知道丈夫娶的是她的财产，女儿是父亲手里最后一笔可以动用的信用。三个人各有各的账。',
    members: [{ id: 'danglars', gen: 1, note: '父亲，银行家' }, { id: 'hermine', gen: 1, note: '母亲，前夫姓德·纳尔贡' }, { id: 'eugenie', gen: 2, note: '独女' }],
    secrets: ['sec.infant', 'sec.telegraph'] },

  { id: 'fam.villefort', name: '维尔福家', thesis: '体面之下的秘密怎样把一家人拖垮',
    summary: '三代人住在同一座房子里：瘫痪的祖父、检察官父亲、年轻的继母、前妻的女儿和幼子。1838 年，这座房子里接连死了五个人。墙里还埋着一个谁也不提的婴儿。',
    members: [
      { id: 'noirtier', gen: 1, note: '祖父，老波拿巴派' },
      { id: 'villefort', gen: 2, note: '父亲，检察官' }, { id: 'heloise', gen: 2, note: '继母，爱德华的母亲' },
      { id: 'valentine', gen: 3, note: '前妻之女' }, { id: 'edouard', gen: 3, note: '幼子' }, { id: 'benedetto', gen: 3, note: '从未进过这个家的儿子' },
    ],
    secrets: ['sec.infant', 'sec.poison', 'sec.lovev'] },

  { id: 'fam.saintmeran', name: '圣梅朗家', thesis: '旧贵族的体面与执念',
    summary: '宫廷里的老贵族。他们把女儿嫁给了前途无量的年轻检察官，一心要外孙女再嫁一个门第相当的人。两位老人在 1838 年 7 月的几天之内相继死去。',
    members: [{ id: 'saintmeran', gen: 1, note: '侯爵' }, { id: 'mme_saintmeran', gen: 1, note: '侯爵夫人' }, { id: 'rene', gen: 2, note: '他们的女儿，维尔福的前妻' }],
    secrets: ['sec.poison'] },

  { id: 'fam.morrel', name: '莫雷尔家', thesis: '善意能不能传给下一代',
    summary: '马赛的船东一家。父亲靠信用活着，差点为信用去死；一双儿女都继承了这份厚道。1829 年的救命钱袋被这一家当作圣物保存了十年。',
    members: [
      { id: 'morel', gen: 1, note: '父亲，船东' }, { id: 'mme_morrel', gen: 1, note: '母亲' },
      { id: 'julie', gen: 2, note: '女儿' }, { id: 'emmanuel', gen: 2, note: '女婿' }, { id: 'max', gen: 2, note: '儿子，军官' },
    ],
    secrets: ['sec.morrel'] },

  { id: 'fam.yanina', name: '阿里帕夏家', thesis: '被出卖的信任',
    summary: '希腊亚尼纳的统治家族。阿里帕夏信任一个法国军官，把妻女托付给他；一夜之间家破人亡，只剩下一个四岁的女儿活着，替父亲作证。',
    members: [{ id: 'ali_pasha', gen: 1, note: '父亲，亚尼纳帕夏' }, { id: 'vasiliki', gen: 1, note: '母亲' }, { id: 'haydee', gen: 2, note: '女儿' }],
    secrets: ['sec.yanina', 'sec.haydee'] },
]);

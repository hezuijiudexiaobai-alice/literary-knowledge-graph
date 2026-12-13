/* 《基督山伯爵》· 主题库（12 个主题）
 *
 * 每个主题提出一个「核心问题」，下面是几条解读（takes）、相关的人物与事件。
 * 解读全部是阅读分析，每条都给出可以回去核对的章节；标 fact 的是原著明写的情节或原话。
 * characters / events 里的 angle 是「这个人或这件事和主题的关系」，一句话。
 */
LKG.part('monte-cristo', 'themes', [
  /* ═══════════ 中心问题 ═══════════ */
  { id: 'th.revenge', name: '复仇与正义', group: '中心问题', aliases: ['复仇', '报应', '以牙还牙'],
    question: '一个人有权亲手惩罚仇人吗？复仇到哪一步就不再是正义？',
    takes: [
      { kind: 'reading', text: '小说先让读者站到复仇者一边。三个仇人各有一桩见不得人的旧罪，伯爵不用刀，只用真相当武器：让[[danglars|唐格拉尔]]的信用自己塌掉，让[[villefort|维尔福]]亲手去办儿子的案子，让[[fernand|费尔南]]被他出卖过的孤女当面认出（第 61、86、110 章）。读到这里，复仇像是正义的另一种写法。' },
      { kind: 'reading', text: '然后它让读者看见代价。[[valentine|瓦朗蒂娜]]是刑具的一部分：他要维尔福亲手「埋葬」自己的女儿（第 100—103 章）。[[edouard|爱德华]]是一个和任何旧罪都不相干的孩子，他的死让唐泰斯第一次问自己「是否有权这样做」（第 111 章）。' },
      { kind: 'fact', text: '他在罗马早就说过会怎样报仇。弗朗兹替决斗辩护，他答：用决斗来报仇？把一粒子弹送进脑袋，或者一剑穿胸，就算报了「把一个人的一生变成耻辱」的仇？「要是我报仇，我不会这样报。」他要的是以眼还眼、以牙还牙。弗朗兹当场告诫：这套理论让你同时成了自己案子的法官和行刑者，「泄愤的人有尝到苦酒的危险」。伯爵答：那是对又穷又没经验的人说的（第 35 章）。' },
    ],
    characters: [
      { id: 'dantes', angle: '把复仇当成天职的人' }, { id: 'caderousse', angle: '不在名单上，却是第一个结账的人' }, { id: 'danglars', angle: '被饿了十二天之后得到饶恕' },
      { id: 'villefort', angle: '代价落在他无辜的儿女身上' }, { id: 'fernand', angle: '只听到一个名字就倒了下去' }, { id: 'mercedes', angle: '让复仇者第一次让步的人' }, { id: 'edouard', angle: '不在任何账上的孩子' },
      { id: 'louis_dantes', angle: '唐泰斯向唐格拉尔讨的第一笔账' },
      { id: 'haydee', angle: '替父亲出庭作证的人' },
      { id: 'bertuccio', angle: '替哥哥复仇的人' },
      { id: 'vampa', angle: '听命于伯爵的强盗头子' },
      { id: 'peppino', angle: '被赦免的死囚' },
      { id: 'albert', angle: '道歉之后，复仇转向他的父亲' },
      { id: 'barrois', angle: '下毒案里被误杀的仆人' },
      { id: 'assunta', angle: '收养了仇人维尔福的儿子' },
    ],
    events: [
      { id: 'ev.conspire', angle: '账是从这里记下的' }, { id: 'ev.deduces', angle: '仇恨有了名字' }, { id: 'ev.execution', angle: '关于复仇方式的一场谈话' },
      'ev.caderousse_death', 'ev.chamber', { id: 'ev.mercy_night', angle: '复仇者答应去死' }, 'ev.morcerf_end',
      { id: 'ev.valentine_fake', angle: '无辜者被当成刑具' }, { id: 'ev.heloise_end', angle: '爱德华之死' }, { id: 'ev.count_confess', angle: '「第一次怀疑自己是否有权这样做」' }, { id: 'ev.forgive', angle: '最后一次复仇以饶恕收场' },
    ],
    secrets: ['sec.denounce', 'sec.dantes'], chapters: [4, 17, 35, 83, 89, 111, 116, 117] },

  { id: 'th.providence', name: '天意与僭越', group: '中心问题', aliases: ['天意', '上帝的使者', '替天行道'],
    question: '唐泰斯凭什么认定自己是「上帝的使者」？他越界了吗？',
    takes: [
      { kind: 'fact', text: '他对维尔福讲过一个寓言：他也被撒旦带上过高山，撒旦问他要什么才肯俯首。他想了很久，答：我常听人说起天意，却从没见过它；我要自己成为天意，因为世上最美、最崇高的事就是奖赏和惩罚。撒旦低头呻吟：「你错了，天意是存在的，只是你没见过他。我能为你做的，只是让你成为天意的代理人之一。」交易就此达成。「我也许会牺牲灵魂，但那有什么关系？再来一次，我还会这样做。」（第 48 章）' },
      { kind: 'reading', text: '他替天行道的凭据其实是：我有钱、有知识、没有被抓住。当天意开始伤及无辜，他才发现自己握着的并不是天意。' },
      { kind: 'reading', text: '「天意」在这本书里常常是一个借口，让复仇者不必为手段负责。卡德鲁斯死时他说，拦阻天意是亵渎；可窗外的刀是贝内代托捅的，举着烛火送到窗口的也是他（第 82—83 章）。' },
      { kind: 'fact', text: '最后一封信是一份自我审判：他「像撒旦一样，一度以为自己可与上帝匹敌，如今以基督徒的谦卑承认，唯有上帝拥有至高无上的权力与智慧」（第 117 章）。' },
    ],
    characters: [
      { id: 'dantes', angle: '自称天意的代理人' }, { id: 'villefort', angle: '信的是「无论谁当政我都在台上」' }, { id: 'caderousse', angle: '临死前先是喊「没有上帝」，后又求饶恕' },
      { id: 'edouard', angle: '让「天意」破产的孩子' }, { id: 'valentine', angle: '被「天意」救下，也被它当作刑具' }, { id: 'heloise', angle: '把毒药当成为儿子扫路的工具' },
    ],
    events: [
      { id: 'ev.poison_talk', angle: '「一块肥沃的土地」' }, { id: 'ev.villefort_visit', angle: '「被标记的人」与天意的寓言' }, { id: 'ev.caderousse_death', angle: '「拦阻天意是亵渎」' },
      'ev.valentine_fake', 'ev.heloise_end', { id: 'ev.count_confess', angle: '「够了，够了」' }, { id: 'ev.forgive', angle: '「那我饶恕你」' }, { id: 'ev.october', angle: '「像撒旦一样」的自省' },
    ],
    secrets: ['sec.poison', 'sec.valentine'], chapters: [35, 48, 52, 83, 111, 117] },

  /* ═══════════ 社会的三种通行证 ═══════════ */
  { id: 'th.money', name: '金钱与信用', group: '社会的三种通行证', aliases: ['钱', '信用', '银行'],
    question: '钱在这本书里能买到什么，买不到什么？',
    takes: [
      { kind: 'fact', text: '钱几乎什么都买得到：它在巴黎买下一座奥特伊的宅子（第 42—43 章），替维尔福家买下一份「救命之恩」（第 47 章），也买到一封假电讯（第 61 章）——他自己的说法是，这是一个花两万五千法郎得来的发现，花十万他也愿意。' },
      { kind: 'reading', text: '可小说并没有说「有钱就有一切」。钱在几种人手里呈现不同的样子：[[morel|莫雷尔]]的钱是信用，还不上就只有死；[[danglars|唐格拉尔]]的钱是数字，他把一切都换算成数字，包括女儿；莫雷尔家的两万五千法郎年息，让他们觉得自己和罗思柴尔德一样富（第 50 章）。' },
      { kind: 'fact', text: '对唐格拉尔的惩罚正是把这一点推到极处：一只鸡十万法郎，一片面包也是十万，一瓶酒两万五千。他把五百万花光之后，为了保住最后五万法郎，宁肯重新挨饿（第 115—116 章）。' },
      { kind: 'reading', text: '莫雷尔的公司只凭一位「最大债主」的口头承诺就得到了三个月的宽限（第 29 章）；唐格拉尔靠信用活着，最后也败在信用上。钱的两种用法，对应两种人。' },
    ],
    characters: [
      { id: 'dantes', angle: '用钱给自己造了一个身份' }, { id: 'danglars', angle: '一切都换算成钱' }, { id: 'morel', angle: '破产等于死亡' }, { id: 'debray', angle: '靠内幕消息分成' },
      { id: 'hermine', angle: '出本金，拿消息' }, { id: 'julie', angle: '两万五千法郎年息的富有' }, { id: 'caderousse', angle: '为了钻石杀人' }, { id: 'eugenie', angle: '被当作信用担保的女儿' },
      { id: 'carconte', angle: '客栈的女主人，卡德鲁斯的同谋' },
      { id: 'cavalcanti_senior', angle: '为钱扮成一个父亲' },
    ],
    events: [
      { id: 'ev.boville', angle: '匿名买下债权' }, { id: 'ev.morrel_grace', angle: '三个月的宽限' }, { id: 'ev.morrel_saved', angle: '「得救了，您得救了！」' }, { id: 'ev.credit', angle: '无限透支' },
      { id: 'ev.telegraph', angle: '两万五千法郎买通一个报务员' }, 'ev.cavalcanti', { id: 'ev.danglars_ruin', angle: '五张收据' }, 'ev.partage', { id: 'ev.danglars_rome', angle: '五百万的提款单' }, { id: 'ev.forgive', angle: '五十只鸡，每只十万法郎' },
    ],
    secrets: ['sec.telegraph', 'sec.treasure', 'sec.morrel'], chapters: [28, 29, 30, 46, 50, 61, 104, 106, 115, 116] },

  { id: 'th.honor', name: '荣誉与出身', group: '社会的三种通行证', aliases: ['荣誉', '体面', '出身', '姓氏'],
    question: '「荣誉」到底是德行，还是一张用来遮丑的皮？',
    takes: [
      { kind: 'fact', text: '书里有两个场景可以并排看。1829 年，莫雷尔说「血能洗刷耻辱」，马克西米连拿起两支手枪：「一支给您，一支给我。」最后父亲要他为了母亲和姐姐活下去（第 30 章）。1838 年，莫尔塞夫说，手里握着剑、看见仇敌却不斗的人是懦夫——他骂的是自己的儿子——自己却带上两把剑去找伯爵拼命（第 92 章）。同一种「荣誉」，一个用来体面地承担，一个用来拒绝认错。' },
      { kind: 'fact', text: '[[albert|阿尔贝]]的荣誉感经历了一次转向。博尚带回亚尼纳的证词，他一把撕碎，在雪茄烛火上烧得干干净净，叫了一声「亲爱的、最好的朋友」（第 84 章）；但他仍去找唐格拉尔算账，在歌剧院当众侮辱伯爵——父亲有罪是一回事，由外人来罚他是另一回事。母亲求情的那一夜之后，他当众道歉：我原以为您无权惩罚我的父亲，现在我明白您有这个权利（第 90 章）。' },
      { kind: 'reading', text: '出身是另一半。[[fernand|费尔南]]是渔民出身，却爬到了贵族院；[[benedetto|贝内代托]]顶着别人的姓，四五个月花掉十万法郎（第 107 章）；[[danglars|唐格拉尔]]被封了男爵，可博尚说：国王能让他当男爵、当贵族，却不能让他变成绅士（第 40 章）。' },
      { kind: 'fact', text: '母亲劝阿尔贝改用外祖父的姓「埃雷拉」（第 91 章）。他没有用，而是替人顶名当了兵，换得两千法郎（第 106 章）。' },
    ],
    characters: [
      { id: 'albert', angle: '从维护父名到承认父罪' }, { id: 'fernand', angle: '靠背叛换来的姓氏' }, { id: 'morel', angle: '破产等于死亡' }, { id: 'max', angle: '「一支给您，一支给我」' },
      { id: 'beauchamp', angle: '宁可跑三个星期，也不肯随便下结论' }, { id: 'benedetto', angle: '偷来的姓氏' }, { id: 'danglars', angle: '国王封的男爵' },
      { id: 'mercedes', angle: '把「荣誉」换成了儿子的命' },
      { id: 'villefort', angle: '「无可指摘」的名声' },
      { id: 'haydee', angle: '出庭指证一个贵族的孤女' },
      { id: 'franz', angle: '放下了杀父之仇' },
      { id: 'ali_pasha', angle: '被费尔南出卖的主人' },
      { id: 'vasiliki', angle: '被卖为奴的帕夏夫人' },
      { id: 'cavalcanti_senior', angle: '冒牌的贵族' },
    ],
    events: [
      { id: 'ev.morrel_saved', angle: '手枪与「血能洗刷耻辱」' }, { id: 'ev.attestation', angle: '烧掉证词' }, 'ev.chamber', 'ev.danglars_confront', 'ev.insult', { id: 'ev.duel', angle: '当众道歉' }, { id: 'ev.morcerf_end', angle: '父亲选择了另一种荣誉' }, 'ev.cavalcanti',
    ],
    secrets: ['sec.yanina', 'sec.benedetto'], chapters: [30, 40, 84, 86, 87, 90, 91, 92, 106] },

  { id: 'th.law', name: '法律与权力', group: '社会的三种通行证', aliases: ['法律', '司法', '政治'],
    question: '当执法者自己有罪时，法律保护的是谁？',
    takes: [
      { kind: 'fact', text: '唐泰斯是以法律的名义被带走的（第 5 章）。审讯他的人明知他无辜，却因为信是写给自己的父亲而烧掉证据（第 7、9 章）。叙述者写道：他判过许多人死刑，从不内疚，「因为他们有罪」；而这一次，「他不是法官，而是刽子手」。' },
      { kind: 'fact', text: '维尔福一家的政治逻辑由[[noirtier|诺瓦蒂埃]]说出：「在政治上没有人的存在，只有思想的存在；没有情感，只有利益。在政治上我们不杀人，我们只是除掉一个障碍。」（第 12 章）' },
      { kind: 'fact', text: '尼姆的[[bertuccio|贝尔图乔]]为哥哥申冤，维尔福答：「动剑者死于剑下。」他回敬：您弄错了，他是死于匕首（第 44 章）。于是有了科西嘉的族间仇杀。' },
      { kind: 'reading', text: '小说让法律在几个地方缺席：贵族院的调查委员会倒是查清了事实，可那是被伯爵安排好的；贝内代托受审时，检察官是被告的父亲。最后纠正这一切的，是一个被法律冤枉过的人。' },
    ],
    characters: [
      { id: 'villefort', angle: '法律的化身，也是它最大的破坏者' }, { id: 'noirtier', angle: '「政治上我们只除掉障碍」' }, { id: 'bertuccio', angle: '求告无门之后的族间仇杀' }, { id: 'dantes', angle: '以法律之名被捕' },
      { id: 'hermine', angle: '被告的母亲坐在旁听席上' }, { id: 'benedetto', angle: '检察官的儿子坐在被告席上' }, { id: 'avrigny', angle: '「再有人病倒，我就去找检察官」' }, { id: 'franz', angle: '两岁丧父的人' },
      { id: 'rene', angle: '检察官的第一任妻子' },
      { id: 'saintmeran', angle: '订婚宴上的东道主' },
      { id: 'vampa', angle: '给伯爵帮忙的强盗' },
      { id: 'quesnel', angle: '死于一场政治决斗的将军' },
      { id: 'beauchamp', angle: '用三个星期核实一则报道' },
      { id: 'leclere', angle: '临终托付的那封信，招来了法律' },
    ],
    events: [
      { id: 'ev.betrothal', angle: '「以法律的名义」' }, 'ev.interrogation', { id: 'ev.tuileries', angle: '父子密约' }, { id: 'ev.hundred_days', angle: '被压下的请愿书' }, { id: 'ev.inspect', angle: '登记簿上的批注' },
      'ev.nimes', 'ev.chamber', { id: 'ev.caderousse_death', angle: '一份告发信' }, { id: 'ev.trial', angle: '检察官宣读对亲生儿子的起诉书' }, 'ev.heloise_end',
    ],
    secrets: ['sec.villefort', 'sec.epinay', 'sec.poison'], chapters: [5, 7, 9, 12, 44, 73, 80, 86, 110] },

  /* ═══════════ 成为自己 ═══════════ */
  { id: 'th.identity', name: '身份与化名', group: '成为自己', aliases: ['身份', '化名', '姓名'],
    question: '一个人的名字被夺走之后，他还是原来那个人吗？',
    takes: [
      { kind: 'fact', text: '唐泰斯在里窝那刮了胡子，脸变成另一个人（第 22 章）。此后他有了一串名字：威尔莫勋爵、布索尼神父、水手辛巴德、扎科内。费尔南要他的真名，他说：「我一百个名字里，只要告诉你一个就够了。」（第 92 章）' },
      { kind: 'reading', text: '化名不只是伪装，它让唐泰斯可以同时做几种人：辛巴德慷慨，布索尼听取忏悔，威尔莫冷冰冰地买卖房产和债权。每多一个名字，离爱德蒙就远一步。他把真名说出口的三次——对费尔南、对维尔福、对马克西米连——恰好是复仇开始收尾的时刻。' },
      { kind: 'fact', text: '[[benedetto|贝内代托]]从反面写着同一个问题：他被活埋过一次，从此一生都在偷别人的身份——「安德烈亚·卡瓦尔康蒂子爵」，还有一位雇来的「父亲」。在法庭上他说：我说不出自己的姓名，因为我不知道；但我可以说出我父亲的姓名（第 110 章）。' },
      { kind: 'fact', text: '[[eugenie|欧也妮]]和[[louise|路易丝]]的女扮男装是另一种改名：护照上写着「二十岁的艺术家莱昂·达米利，携其妹同行」，那是欧也妮托伯爵弄来的（第 97 章）。' },
    ],
    characters: [
      { id: 'dantes', angle: '一百个名字' }, { id: 'benedetto', angle: '偷来的姓氏' }, { id: 'caderousse', angle: '「你到底是谁？你既然认识我，为什么让我死？」' }, { id: 'cavalcanti_senior', angle: '雇来的父亲' },
      { id: 'julie', angle: '十年后认出恩人' }, { id: 'albert', angle: '放弃父姓' }, { id: 'eugenie', angle: '护照上「莱昂」的妹妹' }, { id: 'louise', angle: '护照上的「莱昂·达米利」' }, { id: 'mercedes', angle: '凭声音认出了他' },
      { id: 'haydee', angle: '阿里帕夏的女儿' },
      { id: 'jacopo', angle: '被赠予一条新船的水手' },
      { id: 'ali', angle: '哑奴：只用手势说话' },
    ],
    events: [
      'ev.escape', { id: 'ev.smugglers', angle: '一张新脸' }, 'ev.busoni', 'ev.boville', 'ev.sinbad', { id: 'ev.villefort_inquiry', angle: '扎科内与威尔莫勋爵' }, 'ev.cavalcanti', { id: 'ev.presentation', angle: '她认出了他' },
      'ev.caderousse_death', 'ev.morcerf_end', { id: 'ev.eugenie_flee', angle: '女扮男装' }, { id: 'ev.count_confess', angle: '「我是爱德蒙·唐泰斯」' }, 'ev.promise', { id: 'ev.forgive', angle: '对唐格拉尔说出真名' },
    ],
    secrets: ['sec.dantes', 'sec.benedetto'], chapters: [21, 22, 25, 41, 69, 92, 97, 111, 116] },

  { id: 'th.knowledge', name: '知识与重生', group: '成为自己', aliases: ['知识', '学习', '真相'],
    question: '是什么把一个水手变成了基督山伯爵——宝藏，还是法利亚的十年？',
    takes: [
      { kind: 'fact', text: '[[faria|法利亚]]替唐泰斯做的第一件事不是给宝藏，而是把案情想清楚：不是命运，是四个人。唐泰斯想立刻挖出去报仇，法利亚让他先把本事学到手。唐泰斯求他教自己一点：「只要你答应，我保证再也不提逃走的事。」法利亚答应教他数学、物理、历史和三四门语言，说用不了两年（第 17 章）。' },
      { kind: 'reading', text: '没有那十年，越狱的只是一个水手；有了它，才有了基督山伯爵。知识在这本书里既是自由，也是权力：它让他听得懂金融、电讯、法律、毒药和上流社会的规矩，复仇的每一种工具都是学来的。' },
      { kind: 'reading', text: '知识的另一面是「知道真相」。[[caderousse|卡德鲁斯]]用一个真相换来一颗钻石；[[beauchamp|博尚]]花三个星期去亚尼纳核实一则报道；[[franz|弗朗兹]]读完一份会议记录，就放下了婚约。知道得越多，越难装作没事。' },
      { kind: 'fact', text: '法利亚 1811 年入狱，唐泰斯的到来让他的学问有了去处。他把宝藏的秘密告诉了唐泰斯，把唐泰斯称作「我的儿子」（第 18 章）。二十年后唐泰斯回到那间牢房，取走他写在布条上的遗言，说：「谢谢你，神父。」（第 113 章）' },
    ],
    characters: [
      { id: 'faria', angle: '把一生所学交出去的人' }, { id: 'dantes', angle: '学生' }, { id: 'caderousse', angle: '讲出真相换钻石' }, { id: 'beauchamp', angle: '用三个星期换一则真相' },
      { id: 'haydee', angle: '亲口讲出亚尼纳' }, { id: 'avrigny', angle: '第一个说出「是犯罪」的人' }, { id: 'danglars', angle: '写信去打听' },
    ],
    events: [
      { id: 'ev.faria', angle: '「我保证再也不提逃走的事」' }, { id: 'ev.deduces', angle: '把案情想清楚' }, 'ev.treasure_told', { id: 'ev.busoni', angle: '用钻石换来的讲述' }, { id: 'ev.boville', angle: '登记簿与告密信' },
      { id: 'ev.opera', angle: '海黛在歌剧院认出莫尔塞夫' }, 'ev.telegraph', 'ev.attestation', { id: 'ev.poison_talk', angle: '一堂毒理学课' }, { id: 'ev.chateau_revisit', angle: '「谢谢你，神父。」' },
    ],
    secrets: ['sec.treasure', 'sec.denounce', 'sec.yanina'], chapters: [16, 17, 18, 27, 28, 53, 61, 84, 113] },

  { id: 'th.time', name: '等待与希望', group: '成为自己', aliases: ['等待', '希望', '时间'],
    question: '「等待和希望」是智慧，还是无奈？',
    takes: [
      { kind: 'fact', text: '最后一封信的结尾写道：直到上帝肯把未来透露给人的那一天，人类全部的智慧都包含在「等待和希望」里（第 117 章）。' },
      { kind: 'reading', text: '可这本书里的等待多半没有回报：[[mercedes|梅尔塞苔丝]]等了十八个月，嫁给了别人；[[louis_dantes|老唐泰斯]]靠希望活着，等到拿破仑垮台，绝食而死（第 13 章）；唐泰斯在牢里等了十四年。叙述者还说过一句冷话：费尔南这样的人从不自杀，「因为他始终抱着希望」。唯一等到了的，是知道该等多久的人。' },
      { kind: 'fact', text: '「希望」也是一把双刃剑。[[franz|弗朗兹]]说，支撑他把会议记录读完的唯一希望，是「至少知道是谁杀了我父亲」（第 75 章）。知道了之后，他反而放下了。' },
      { kind: 'fact', text: '唐泰斯在岛上要[[max|马克西米连]]等一个月，并以名誉起誓：一个月后治不好他，就把手枪和毒药摆在他面前（第 105 章）。等待在这里不是被动的，而是一个人对另一个人的承诺。' },
    ],
    characters: [
      { id: 'max', angle: '起誓等待一个月的人' }, { id: 'mercedes', angle: '等了十八个月' }, { id: 'louis_dantes', angle: '等到绝食' }, { id: 'faria', angle: '被关了十八年' },
      { id: 'julie', angle: '把 9 月 5 日当作纪念日' }, { id: 'franz', angle: '为了知道真相才读下去' }, { id: 'dantes', angle: '十四年' }, { id: 'valentine', angle: '被藏在岛上一个月' },
    ],
    events: [
      'ev.betrothal', 'ev.father_death', { id: 'ev.despair', angle: '希望一次次落空之后' }, 'ev.escape', { id: 'ev.morrel_saved', angle: '9 月 5 日' }, { id: 'ev.franz_learns', angle: '读完那份记录' },
      { id: 'ev.promise', angle: '一个月之约' }, { id: 'ev.chateau_revisit', angle: '「一个比你不幸得多的人」' }, { id: 'ev.october', angle: '等到最后一刻' },
    ],
    secrets: ['sec.valentine'], chapters: [13, 15, 21, 27, 75, 90, 105, 113, 117] },

  /* ═══════════ 人与人之间 ═══════════ */
  { id: 'th.family', name: '家族与继承', group: '人与人之间', aliases: ['家庭', '继承', '遗产'],
    question: '家是庇护所，还是秘密的埋藏处？',
    takes: [
      { kind: 'fact', text: '奥特伊的房子里埋着一个婴儿，那是[[villefort|维尔福]]家的秘密（第 44、63 章）。维尔福家的客厅里三代人同住：瘫痪的祖父、检察官父亲、年轻的继母、前妻的女儿和幼子。1838 年夏天，这座房子里接连死了四个人，还「下葬」了一个并没有死的。' },
      { kind: 'reading', text: '继承是这本书里家庭关系的隐形脚本。[[heloise|希洛伊丝]]下毒，是因为瓦朗蒂娜一死，财产就会经过维尔福落到爱德华手里（第 101 章）；[[noirtier|诺瓦蒂埃]]用遗嘱对抗婚事；[[danglars|唐格拉尔]]拿两百万嫁妆的女儿去换信用；[[albert|阿尔贝]]放弃全部家产。钱和姓氏，常常才是「亲情」的真实内容。' },
      { kind: 'reading', text: '也有相反的例子：老唐泰斯为儿子绝食而死；莫雷尔父子在破产那天约定同死，最后父亲要儿子为了母亲和姐姐活下去。马克西米连对父亲说：「你是我认识过的最正直的人。」（第 30 章）莫雷尔家的 9 月 5 日成了一个节日。' },
    ],
    characters: [
      { id: 'villefort', angle: '把儿子埋进土里的人' }, { id: 'noirtier', angle: '用遗嘱护着孙女' }, { id: 'heloise', angle: '为了儿子的继承权' }, { id: 'valentine', angle: '被继承权推向下毒的目标' },
      { id: 'edouard', angle: '母亲的全部' }, { id: 'benedetto', angle: '从未进过这个家的儿子' }, { id: 'hermine', angle: '被告的母亲' }, { id: 'louis_dantes', angle: '为儿子而活的父亲' }, { id: 'morel', angle: '手枪与儿子' },
      { id: 'rene', angle: '瓦朗蒂娜的生母' },
      { id: 'saintmeran', angle: '中毒身亡的外祖父' },
      { id: 'mme_saintmeran', angle: '中毒身亡的外祖母' },
      { id: 'mme_morrel', angle: '莫雷尔的妻子' },
      { id: 'avrigny', angle: '给这一家人看病的医生' },
      { id: 'max', angle: '莫雷尔家的儿子' },
      { id: 'julie', angle: '把一家人聚在一起的女儿' },
      { id: 'emmanuel', angle: '娶了朱莉，进了这个家' },
      { id: 'franz', angle: '因父辈的旧事退出了婚约' },
      { id: 'quesnel', angle: '弗朗兹的父亲' },
      { id: 'barrois', angle: '喝了主人的柠檬水而死的老仆' },
      { id: 'assunta', angle: '把捡来的孩子当亲生儿子养大' },
    ],
    events: [
      'ev.father_death', { id: 'ev.auteuil_night', angle: '花园里的铁盒' }, 'ev.remarry', { id: 'ev.will_notary', angle: '一份用来拦婚事的遗嘱' }, 'ev.saintmeran_death', 'ev.barrois_death', 'ev.valentine_fake',
      { id: 'ev.heloise_end', angle: '母子同归于尽' }, { id: 'ev.trial', angle: '「我的父亲是检察官」' }, 'ev.morcerf_end', { id: 'ev.promise', angle: '「我把你抱在膝上」' },
    ],
    secrets: ['sec.infant', 'sec.poison', 'sec.lovev'], chapters: [13, 27, 30, 44, 58, 59, 101, 108, 111] },

  { id: 'th.gratitude', name: '报恩与善意', group: '人与人之间', aliases: ['报恩', '恩情', '善意'],
    question: '恩情能不能算清？',
    takes: [
      { kind: 'fact', text: '[[morel|莫雷尔]]对唐泰斯的好没有任何算计；唐泰斯报恩时也没有留名：他买下债权、延期三个月、留下钱袋和一艘新的法老号。莫雷尔父子在码头上拥抱时，他躲在哨亭后面看着，低声说：让你的感激像你的善行一样，留在无人知晓的地方（第 28—30 章）。莫雷尔始终以为那是天意。' },
      { kind: 'reading', text: '唐泰斯把报恩放在复仇之前，这并不是随意的安排：他要先证明自己还记得欠债要还，再去向别人讨债。可恩情和仇恨不一样，它会传下去。十年后让他想救的人，是莫雷尔的儿子；他把[[valentine|瓦朗蒂娜]]交还给[[max|马克西米连]]，等于把当年那只钱袋又还了一次。' },
      { kind: 'fact', text: '莫雷尔家的红丝绸钱袋被罩在水晶玻璃罩里供了十年，马克西米连说那是「家里最珍贵的东西」。十年后的 9 月 5 日，[[emmanuel|埃马纽埃尔]]埋怨伯爵：听我们这样念着恩人，怎么忍心这么久不认我们（第 50、105 章）。' },
      { kind: 'fact', text: '另一笔恩情属于[[bertuccio|贝尔图乔]]：布索尼神父到狱中听他忏悔、为他奔走，出狱后他带着神父的信投到伯爵门下，从此做了管家（第 45 章）。' },
    ],
    characters: [
      { id: 'dantes', angle: '先还债，后讨债' }, { id: 'morel', angle: '没有算计的好意' }, { id: 'julie', angle: '保存钱袋的人' }, { id: 'emmanuel', angle: '「怎么忍心这么久不认我们」' }, { id: 'max', angle: '十年后救了恩人的人' },
      { id: 'bertuccio', angle: '神父救他出狱' }, { id: 'jacopo', angle: '一条新船' }, { id: 'peppino', angle: '一纸赦免令' }, { id: 'albert', angle: '在罗马欠下一条命' },
      { id: 'ali', angle: '替主人救人、传话的哑奴' },
    ],
    events: [
      'ev.return', { id: 'ev.father_death', angle: '留下的钱袋' }, 'ev.boville', 'ev.morrel_grace', { id: 'ev.morrel_saved', angle: '「得救了，您得救了！」' }, 'ev.smugglers', { id: 'ev.treasure_found', angle: '送给雅各布的新船' },
      'ev.bertuccio_free', { id: 'ev.morrel_visit', angle: '水晶罩下的钱袋' }, { id: 'ev.promise', angle: '认出恩人' }, { id: 'ev.october', angle: '把一切留给莫雷尔家' },
    ],
    secrets: ['sec.morrel'], chapters: [27, 29, 30, 45, 50, 105, 117] },

  { id: 'th.silence', name: '沉默与怯懦', group: '人与人之间', aliases: ['沉默', '旁观', '知情不报'],
    question: '看见了却没有阻止，算不算有罪？',
    takes: [
      { kind: 'fact', text: '告密信写成那天，[[caderousse|卡德鲁斯]]就坐在桌边。他喊了一句「这是无耻的卑鄙」，伸手去够那张纸，被唐格拉尔挡开。唐格拉尔把信揉成一团扔在角落，带着他走了。第二天唐泰斯被捕，他什么也没有说（第 4 章）。' },
      { kind: 'reading', text: '他是这本书里旁观者的原型。他最后死在窗外，刀是贝内代托捅的；神父没有拦，还举着烛火送到窗口（第 82—83 章）。' },
      { kind: 'fact', text: '沉默还有别的形状：[[villefort|维尔福]]在巴鲁瓦死后知道了家里有人下毒，却以家丑为由不许声张；[[avrigny|阿夫里尼]]在「再有人病倒，我就去找检察官」之后，最终被逼起誓；[[valentine|瓦朗蒂娜]]宁可死，也不肯告发继母（第 80、101、103 章）。' },
      { kind: 'reading', text: '与之相对的是几位开口的人：[[beauchamp|博尚]]宁可跑三个星期也要核实一则报道；[[haydee|海黛]]当庭作证，那是全书里最干净的一次开口；[[benedetto|贝内代托]]也在法庭上说出父亲的名字，但他要的不是真相，是报复。' },
    ],
    characters: [
      { id: 'caderousse', angle: '在场而没有阻止' }, { id: 'danglars', angle: '写信的人自称「开玩笑」' }, { id: 'villefort', angle: '家丑不可外扬' }, { id: 'avrigny', angle: '被迫起誓沉默的医生' },
      { id: 'max', angle: '没有起誓的那一个' }, { id: 'valentine', angle: '「我宁愿死一百次」' }, { id: 'beauchamp', angle: '宁可核实' }, { id: 'haydee', angle: '当庭作证' },
      { id: 'carconte', angle: '客栈的女主人，卡德鲁斯的同谋' },
    ],
    events: [
      { id: 'ev.conspire', angle: '伸手去够那张纸' }, 'ev.betrothal', { id: 'ev.busoni', angle: '十四年后才讲出来' }, { id: 'ev.barrois_death', angle: '「是犯罪」' }, { id: 'ev.valentine_fake', angle: '被逼着起誓的几个人' },
      { id: 'ev.caderousse_death', angle: '举到窗口的烛火' }, 'ev.attestation', { id: 'ev.chamber', angle: '当庭作证' }, { id: 'ev.trial', angle: '被告开口了' },
    ],
    secrets: ['sec.denounce', 'sec.poison', 'sec.valentine', 'sec.infant'], chapters: [4, 27, 80, 83, 101, 103, 110] },

  { id: 'th.women', name: '女性的选择', group: '人与人之间', aliases: ['女性', '母亲', '婚姻'],
    question: '这本书里的女人有多少路可走？',
    takes: [
      { kind: 'fact', text: '[[mercedes|梅尔塞苔丝]]等了十八个月才再嫁，婚礼就在她原要嫁给唐泰斯的那座教堂；二十多年后她跪在旧日恋人面前，只求一件事：儿子的幸福（第 27、89、112 章）。' },
      { kind: 'fact', text: '[[eugenie|欧也妮]]是全书唯一真正逃出父权的女人：父亲说「你不签，我就破产」，她冷冷地答应；护照、邮车、旅费在签字之前就已备妥。她对父亲说：我从小就没人爱，所以我也谁都不爱（第 95 章）。她想要的是艺术家的生活：自由、独立，只靠自己，只对自己负责（第 97 章）。' },
      { kind: 'reading', text: '[[heloise|希洛伊丝]]和梅尔塞苔丝是两种母亲的两极：一个为了儿子的继承权接连下毒，最后把儿子一起带走；一个为了儿子的性命向旧日恋人下跪，然后一无所有地离开。两个人都把儿子的未来看得比自己的命重，一个走向了毁灭，一个走向了舍弃。' },
      { kind: 'reading', text: '[[valentine|瓦朗蒂娜]]和[[haydee|海黛]]则代表沉默的女人和开口的女人：瓦朗蒂娜被安排、被下毒、被假死，几乎没有为自己说过一句话；海黛是全书唯一在公共场合作证、让一个男人身败名裂的女人。' },
    ],
    characters: [
      { id: 'mercedes', angle: '为儿子下跪' }, { id: 'eugenie', angle: '自己准备好出走的路' }, { id: 'louise', angle: '跟着走的人' }, { id: 'heloise', angle: '把母爱推到杀人地步' }, { id: 'valentine', angle: '沉默的受害者' },
      { id: 'haydee', angle: '当庭开口' }, { id: 'hermine', angle: '活在男人的安排里' }, { id: 'vasiliki', angle: '和女儿一起被卖为奴的母亲' }, { id: 'julie', angle: '一家人的守护者' }, { id: 'mme_morrel', angle: '和女儿守了一整夜的母亲' },
      { id: 'fernand', angle: '娶了不爱他的表妹' },
      { id: 'noirtier', angle: '用遗嘱拦住孙女的婚事' },
      { id: 'mme_saintmeran', angle: '催着把外孙女嫁出去的老夫人' },
      { id: 'debray', angle: '丈夫名义上的朋友，妻子的合伙人' },
    ],
    events: [
      { id: 'ev.catalans', angle: '她对费尔南说过只把他当哥哥' }, { id: 'ev.marriage_mercedes', angle: '同一座教堂' }, 'ev.father_death', { id: 'ev.haydee_talk', angle: '「你要是死了，我也会死」' }, { id: 'ev.lovers_wall', angle: '被安排的婚事' },
      { id: 'ev.will_notary', angle: '遗嘱与婚事' }, { id: 'ev.contract', angle: '签或不签' }, { id: 'ev.eugenie_flee', angle: '出走' }, { id: 'ev.mercy_night', angle: '一夜的求情' }, 'ev.morcerf_end', 'ev.valentine_fake',
      { id: 'ev.heloise_end', angle: '「我是为了儿子才犯罪的」' }, { id: 'ev.partage', angle: '收到丈夫留下的信' }, { id: 'ev.marseille_farewell', angle: '最后的道别' }, { id: 'ev.october', angle: '海黛留下，瓦朗蒂娜醒来' },
    ],
    secrets: ['sec.lovev', 'sec.poison', 'sec.valentine'], chapters: [3, 27, 49, 73, 89, 95, 97, 101, 108, 111, 112, 117] },
]);

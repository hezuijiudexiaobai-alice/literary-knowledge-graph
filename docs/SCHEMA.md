# 数据格式：怎样导入一本书

这篇文章说明一本书的数据怎样写。照着写完，在书目里登记一行，系统就会自动加载、建索引、做校验，所有页面（人物、事件、家族、信息流、心理、主题、章节、搜索）都由同一份数据现算出来。

- 完整的最小示例（虚构小故事，5 个人物、7 个事件）：[`tests/fixtures/sample/`](../tests/fixtures/sample/)
- 真实数据的完整写法：[`data/books/monte-cristo/`](../data/books/monte-cristo/)

## 1. 目录与登记

```
data/books/
  index.js                 书目：登记了哪些书
  my-book/
    book.js                书籍信息、分组、关系类型、阶段、故事线
    characters.js          人物
    relations.js           人物关系（带历史）
    events.js              事件（带因果）
    knowledge.js           秘密与信息流
    families.js            家族
    themes.js              主题
    decisions.js           关键决策与「假如」
    chapters.js            章节
```

每个文件做一件事：调用 `LKG.part(书的id, '部件名', 数据)` 把数据登记进去。

```js
// data/books/index.js
LKG.catalog([
  { id: 'my-book', title: '书名', author: '作者', dir: 'data/books/my-book/',
    files: ['book', 'characters', 'relations', 'events', 'knowledge', 'families', 'themes', 'decisions', 'chapters'] },
]);
```

| 字段 | 说明 |
| --- | --- |
| `id` | 书的唯一标识，用在网址里。只用小写字母、数字和连字符 |
| `title` / `author` | 显示用 |
| `dir` | 数据目录，相对于 `index.html` |
| `files` | 要加载的文件名（不含 `.js`），按顺序加载。可以只写其中几项，没写的部件按「空」处理 |

`id` 一旦定下就不要改：读者的阅读进度和笔记是按它保存的。

## 2. 通用约定

### id

每样东西都有一个 id，在**全书范围内唯一**（人物、事件、主题、秘密、家族、决策共用一个命名空间）。约定用前缀区分种类，一眼能认出来：

| 种类 | 前缀 | 例子 |
| --- | --- | --- |
| 人物 | 无前缀 | `dantes` |
| 事件 | `ev.` | `ev.escape` |
| 关系 | `rel.` | `rel.dantes-fernand` |
| 秘密 | `sec.` | `sec.treasure` |
| 家族 | `fam.` | `fam.morcerf` |
| 主题 | `th.` | `th.revenge` |
| 决策 | `dc.` | `dc.dantes_letter` |
| 阶段 | `p` | `p3` |

章节不用另取 id，直接用章号 `n`。

### 文本块：给每段话标明性质

凡是成段的说明文字，都可以（也建议）写成文本块，而不是裸字符串：

```js
{ kind: 'reading', text: '他真正想要的不是钱，而是「没有被骗」这件事得到承认。', chapters: [3, 4] }
```

| 字段 | 说明 |
| --- | --- |
| `kind` | 性质，见下表。省略时按「原著事实」处理（有些位置另有默认值，见各字段说明） |
| `text` | 内容，支持富文本 |
| `chapters` | 章节依据，页面上显示成一排可点击的章号 |

| `kind` | 标签 | 含义 |
| --- | --- | --- |
| `fact` | 原著事实 | 原著明确写到 |
| `inference` | 情节推断 | 由情节可以确定，但原著没有直接写明 |
| `reading` | 解读 | 整理者的理解，不是作者原话 |
| `verify` | 待核实 | 尚未核实，或原著自身含糊、前后矛盾 |
| `thought` | 延伸思考 | 假设与推演，超出原著范围 |

「原著事实」不显示标签（避免满屏都是「事实」），其余四种会在段落开头显示。整份系统最要紧的一条原则就是：**不确定的内容不要标成 `fact`**。

### 富文本

所有文本块的 `text` 都支持下面几种写法：

| 写法 | 效果 |
| --- | --- |
| `[[dantes]]` | 链接到人物唐泰斯，显示其简称 |
| `[[dantes|爱德蒙]]` | 链接，自定义显示文字 |
| `[[ev.escape]]`、`[[th.revenge]]` | 同样可以链接到事件、主题、秘密、家族、决策 |
| `§15`、`§15-18` | 链接到章节。超过 6 章的范围合并成一个链接 |
| `**粗体**` | 强调 |
| 空行 | 分段 |

`[[…]]` 指向不存在的 id 时，校验器会报错。HTML 会自动转义，不能直接写标签。

### 日期

写成 `YYYY`、`YYYY-MM` 或 `YYYY-MM-DD`，精度不够就只写到年或月：`1815`、`1815-02`、`1815-02-28`。

- `date`：用于排序的日期。原著没有明说、靠上下文推出来的日期照样填进来，但在 `dateLabel` 里写上「约」。
- `dateLabel`：给人看的时间，例如 `'约 1838 年 5 月 23 日'`、`'秋汛之夜'`。省略时显示 `date`。
- 实在无法确定日期的事件可以不写 `date`，用 `order` 控制它在同一阶段里的先后（校验器会提醒你补日期）。

时间轴的排序规则是：**阶段 → 日期 → `order` → 文件里的书写顺序**。所以阶段划分决定了大结构，日期只负责阶段内部的排序。

### 「此刻」怎样表示

人物关系、信息流都是随时间变化的，数据里统一用**事件 id** 表示「从哪个事件开始」。页面上的时间滑杆、网址里的 `?t=ev.xxx` 也用同样的写法，另外还接受阶段 id（表示该阶段结束时）。

## 3. 各文件的字段

加粗的是不能省的项（其中一部分校验器会检查，另一部分省掉之后页面上会缺一块内容），其余都可以省略。

### book.js — 书籍信息

```js
LKG.part('my-book', 'book', { … });
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`title`** | 字符串 | 书名 |
| `author` / `origin` | 字符串 | 作者；版本或连载信息 |
| `blurb` | 字符串 | 一两句话的内容介绍，显示在首页标题下 |
| `thesis` | 字符串或文本块 | 全书的核心问题，显示在首页最上方 |
| `spoiler` | 布尔 | 默认 `true`，首页会提示「包含完整剧透」 |
| **`groups`** | `[{ id, label, color }]` | 人物分组（节点颜色与图例） |
| **`relationTypes`** | `[{ id, label, color, family?, parentChild?, marriage?, secret? }]` | 关系类型，见下 |
| `tones` | `[{ v, label }]` | 关系强度的说法，`v` 取 −2 到 2 |
| **`phases`** | `[{ id, label, short?, start?, end?, when?, summary? }]` | 故事阶段 |
| `branches` | `[{ id, label, color }]` | 事件图谱的泳道（故事线） |
| `hubDegree` | 数字 | 关系数达到多少的人物画成大节点，默认 8 |
| `reading` | `[{ title, kind, text }]` | 阅读提示，显示在首页 |
| `namesNote` | 文本块 | 译名说明 |
| `sources` | 文本块 | 数据来源，显示在首页 |
| `mind` | `[{ title, kind, text }]` | 「人性观察」，显示在人性与心理页底部 |

**关系类型**的四个开关决定了它在图谱里的画法：

- `family: true`：属于家庭类关系，会画进家族图谱。
- `parentChild: true`：长辈指向晚辈的箭头。哪一端是长辈写在关系上的 `parent: 'a' | 'b'`。
- `marriage: true`：画成较粗的实线。
- `secret: true`：不被承认的联系（私情、私生子），画成虚线。

**阶段**把全书时间切成几段，是整个时间模型的骨架：

- `start` / `end` 写成日期时，校验器会检查各事件的日期是否落在区间内；写成「秋后」这类文字则跳过检查。
- `short` 是时间滑杆上的短标签（2–4 个字），`when` 是给人看的时间说明。
- 没有任何事件落在里面的阶段也可以列出来（例如原著略写的年份）：它不占阅读进度，时间滑杆上仍然可见。

### characters.js — 人物

```js
LKG.part('my-book', 'characters', [ { id: 'achuan', … }, … ]);
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`name`** | 字符串 | 全名 |
| `short` | 字符串 | 图谱上显示的简称 |
| `aliases` | `[字符串]` | 化名、头衔、其它译名。搜索时任一名字都能找到 |
| **`group`** | 字符串 | 所属分组（`groups` 里的 id） |
| `role` | 字符串 | 一句话的身份，用「｜」分隔先后身份 |
| `summary` | 字符串 | 人物定位（一两句） |
| `intro` | 字符串 | 稍长的介绍 |
| `identity` | `[{ k, v }]` | 基础身份：职业、年代、社会地位…… |
| `family` | 文本块 | 家庭背景 |
| `bio` | `[{ title, kind, text, chapters }]` | 人物传记的各个小节 |
| `personality` | `{ kind, traits, values, desire, fear, weakness, cost, basis }` | 心理侧写，见下 |
| `motive` | 文本块 | 人物动机：为什么做出这些选择 |
| `arc` | `[{ stage, at, note? }]` | 人物弧光：几个阶段，`at` 锚定到事件（页面上变成可点击的时间点） |
| `fate` | 文本块 | 人物结局 |
| `themes` | `[主题 id]` | 相关主题。**要与主题的 `characters` 互相登记** |
| `decisions` | `[决策 id]` | 相关决策。**要与决策的 `who` 互相登记** |
| `evidence` | `[{ chapters, note }]` | 原著依据 |
| `hero` | 布尔 | 主人公：在人物图谱里画成最大的节点 |
| `layout` | `{ x, y }` | 给出 0 到 1 的相对坐标，作为图谱布局的初始位置提示（一般不需要） |

`personality` 的字段：`traits`（性格特点数组）、`values`（价值观）、`desire`（核心欲望）、`fear`（最大恐惧）、`weakness`（性格弱点）、`cost`（最终付出的代价）、`basis`（判断依据的章号数组）。`kind` 默认按「解读」显示，因为这些是从言行里归纳出来的，不是作者直接写下的结论。

**要出现在图谱上，一个人物至少要参与一段关系、一个事件或一条信息流**；三样都没有的人物会收到校验提醒，也不会被画出来。

### relations.js — 人物关系（带历史）

**一对人物只写一条关系**，它的全部变化都写进 `history`。

```js
{ id: 'rel.achuan-qianbo', a: 'achuan', b: 'qianbo', type: 'interest', weight: 3,
  history: [
    { at: 'ev.loan', state: '债主与借主', tone: 1, dir: 'ab', note: '阿川爽快借出押金。' },
    { at: 'ev.tell', state: '怀疑', tone: -1, dir: 'ab', note: '阿川知道了真相，尚未点破。', until: 'ev.expose' },
  ] }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`a`** / **`b`** | 字符串 | 两端的人物 id（顺序不影响结果） |
| `type` | 字符串 | 关系的初始类型（`relationTypes` 里的 id） |
| `parent` | `'a'` 或 `'b'` | 亲子关系里哪一端是长辈 |
| `weight` | 1–3 | 连线的粗细；3 的连线更短更粗，用来强调最重要的关系 |
| **`history`** | 数组 | 至少一条，按时间排列 |

`history` 的每个条目表示「从 `at` 这个事件起，两人变成这样」：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`at`** | 事件 id | 从哪件事开始 |
| **`state`** | 字符串 | 此刻的关系，尽量写成一句话：「仇人」「父子·政治上的对头」「夫妻」 |
| `kind` | 关系类型 id | 关系类型在这一刻发生了变化时填写（例如由「利益」变成「仇恨」） |
| `tone` | −2 到 2 | 强度与倾向，负数对立、正数亲近 |
| `dir` | `ab` / `ba` / `both` / `none` | 箭头方向：`ab` 指向 `b`，`ba` 指向 `a`，`both` 双向，`none` 无箭头 |
| `note` | 字符串 | 说明，尽量引用原著里的言行 |
| `until` | 事件 id | 这段关系到哪个事件为止（之后关系结束，连线上会标记「已结束」） |

### events.js — 事件（带因果）

```js
{ id: 'ev.wreck', name: '运粮船倾覆', phase: 'p1', date: '1021-09-12', dateLabel: '秋汛之夜', place: '下游江面',
  importance: 3, branch: 'main',
  summary: '……',
  detail: { kind: 'verify', text: '……', chapters: [2] },
  participants: [{ id: 'qianbo', role: '隐瞒者' }, { id: 'achuan', role: '被蒙蔽' }],
  causes: ['ev.loan', { id: 'ev.other', note: '这一处为什么是原因' }],
  effects: [{ kind: 'direct', text: '……' }, { kind: 'long', text: '……' }],
  chapters: [2], secrets: ['sec.wreck'], themes: ['th.truth'] }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`name`** | 字符串 | 事件名尽量短（十来个字以内），图谱节点里放不下会自动折行 |
| **`phase`** | 阶段 id | 属于哪个阶段 |
| `date` / `dateLabel` / `order` | 见「日期」 | |
| `place` | 字符串 | 地点 |
| `importance` | 1–3 | 1 一般、2 重要、3 关键转折（节点更大更亮；「只看关键事件」显示 2 和 3） |
| `branch` | 故事线 id | 事件图谱里所在的泳道 |
| **`summary`** | 字符串 | 发生了什么（一段话） |
| `detail` | 文本块 | 补充细节或需要说明的问题 |
| `participants` | `[{ id, role, note? }]` | 参与者与在事件中的位置。**列出的人物应真的出现在 `chapters` 对应的章节里** |
| `causes` | `[事件 id 或 { id, note }]` | 是什么导致了它 |
| `effects` | `[{ kind, text }]` | 它的影响。`kind` 为 `direct`（直接影响）或 `long`（长期影响） |
| `chapters` | `[章号]` | 原著依据。章节索引里「这一章发生了什么」以它为准 |
| `secrets` / `themes` | `[id]` | 涉及的秘密、相关主题 |

因果链用 `causes` 表达，事件图谱的箭头、「一路追溯全部远因」都由它算出来。成环会被校验器指出。

### knowledge.js — 秘密与信息流

```js
LKG.part('my-book', 'knowledge', {
  secrets: [
    { id: 'sec.wreck', title: '运粮船倾覆的真相', question: '那晚到底有没有水贼？', fact: '船是超载倾覆的，没有水贼。',
      importance: 3, exposedAt: 'ev.expose', concerned: ['xiaoman'] },
  ],
  states: [
    { secret: 'sec.wreck', who: 'qianbo', at: 'ev.wreck', state: 'hides', action: 'conceals', note: '编出「水贼劫船」。' },
    { secret: 'sec.wreck', who: 'achuan', at: 'ev.wreck', state: 'mistaken', action: 'mistakes', via: 'qianbo', note: '相信了水贼的说法。' },
    { secret: 'sec.wreck', who: 'ahe', at: 'ev.tell', state: 'knows', action: 'told', via: 'liujie' },
  ],
});
```

**秘密**（`secrets`）是一个「有人知道、有人不知道」的事实：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`title`** | 字符串 | 标题用一句话点出问题 |
| `question` | 字符串 | 这个秘密对应的疑问 |
| `fact` | 字符串 | 真相是什么（秘密页的主体，不写会缺一块） |
| `summary` | 文本块 | 补充说明 |
| `importance` | 1–3 | 3 为核心秘密 |
| `exposedAt` | 事件 id | 在哪个事件上公开。公开之后，不知情的人默认也已知晓，隐瞒者也无法继续隐瞒 |
| `concerned` | `[人物 id]` | 与这件事利害相关的人物 |

**信息条目**（`states`）记录「谁、从哪个事件起、对这个秘密是什么状态」：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`secret`** / **`who`** / **`at`** | id | 哪个秘密、哪个人、从哪个事件起 |
| **`state`** | 字符串 | `unaware` 不知情 / `knows` 知情 / `hides` 知情且隐瞒 / `mistaken` 相信了错误的版本 |
| `action` | 字符串 | 怎样变成这样的：`learns` 得知、`discovers` 发现、`told` 被告知、`deduces` 推断出、`conceals` 开始隐瞒、`mistakes` 产生误解、`realizes` 意识到、`suspects` 开始怀疑、`denies` 否认、`reveals` 说出去、`forgets` 不再记得、`loses` 失去消息 |
| `via` | 人物 id | 消息来自谁 |
| `note` | 字符串 | 说明 |

同一个人对同一个秘密可以有多条条目，状态随剧情变化（例如从「误解」变为「知情」）。只需要写出**发生变化**的那些时刻。

### families.js — 家族

```js
{ id: 'fam.chuan', name: '阿川家', thesis: '一条船撑起来的家', summary: '……',
  members: [{ id: 'achuan', gen: 1, note: '兄长' }, { id: 'ahe', gen: 2, note: '弟弟' }],
  secrets: ['sec.debt'] }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`name`** | 字符串 | |
| `thesis` | 字符串 | 这一家人的核心问题（一句话） |
| `summary` | 字符串 | 家族概况 |
| **`members`** | `[{ id, gen, note? }]` | 成员。`gen` 是辈分（1 是最年长的一辈，数字越大辈分越低）；不写的话会顺着亲子关系自动推。`note` 是在家族里的身份，显示在名字下面 |
| `secrets` | `[秘密 id]` | 家族的秘密 |

每个人物只归入一个家族。家族内部的连线和跨家族的家庭类连线都取自 `relations.js`。

### themes.js — 主题

```js
{ id: 'th.truth', name: '真相与体面', group: '中心问题', aliases: ['真相'],
  question: '当真相会毁掉一个人的体面时，说出来还算公道吗？',
  takes: [{ kind: 'reading', text: '……' }],
  characters: [{ id: 'achuan', angle: '选择先私下对质，再当众揭发' }],
  events: [{ id: 'ev.expose', angle: '……' }, 'ev.wreck'],
  secrets: ['sec.wreck'], chapters: [2, 3] }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`name`** | 字符串 | |
| `group` | 字符串 | 主题分组（例如「中心问题」「社会的三种通行证」），主题库按它分区 |
| `aliases` | `[字符串]` | 相关说法，用于搜索 |
| `question` | 字符串 | 核心问题 |
| `takes` | `[文本块]` | 几条解读 |
| `characters` | `[{ id, angle }]` | 相关人物与切入角度。**要与人物的 `themes` 互相登记** |
| `events` | `[事件 id 或 { id, angle }]` | 相关事件 |
| `secrets` / `chapters` | `[id]` / `[章号]` | |

### decisions.js — 关键决策与「假如」

```js
{ id: 'dc.confront', who: ['achuan'], at: 'ev.confront', title: '私下对质，还是当众揭发', chapters: [3], themes: ['th.truth'],
  situation: '……',
  options: [
    { label: '私下对质', text: '……', actual: true },
    { label: '直接当众揭发', text: '……' },
  ],
  reasoning: { kind: 'reading', text: '……', chapters: [3] },
  consequence: { kind: 'fact', text: '……', chapters: [3] },
  whatIf: { question: '如果……？', reasoning: '……', hinges: '推演所依赖的既定事实' } }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`id`** / **`title`** | 字符串 | 标题写成「A，还是 B」 |
| **`who`** | `[人物 id]` | 做决定的人。**要与人物的 `decisions` 互相登记** |
| `at` | 事件 id | 决策时刻 |
| `chapters` / `themes` | `[章号]` / `[主题 id]` | |
| `situation` | 字符串 | 当时的处境 |
| **`options`** | `[{ label, text, actual? }]` | 摆在面前的选择。**恰好一个**标 `actual: true` |
| `reasoning` | 文本块 | 为什么这样选 |
| `consequence` | 文本块 | 带来了什么 |
| `whatIf` | `{ question, reasoning, hinges? }` | 「假如做了另一个选择」。页面上固定标为「延伸思考」 |

`whatIf` 是推演，不是原著内容；`hinges` 写清楚推演建立在哪些既定事实上，读者才能判断它靠不靠谱。

### chapters.js — 章节

```js
{ n: 1, fr: 'Le prêt', zh: '借船', date: '1021-08', dateLabel: '秋前', phase: 'p1',
  summary: '……', events: ['ev.loan'], characters: ['achuan'] }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| **`n`** | 整数 | 章号，从 1 起连续 |
| `fr` / `zh` | 字符串 | 原文标题、译文标题 |
| `date` / `dateLabel` | 见「日期」 | 这一章对应的剧情时间 |
| `phase` | 阶段 id | 用于章节索引按阶段筛选、阅读进度按阶段统计 |
| **`summary`** | 字符串 | 这一章发生了什么 |
| `events` | `[事件 id]` | 可以省略（系统按事件的 `chapters` 自动归类）；写了的话必须与事件的 `chapters` 一致 |
| `characters` | `[人物 id]` | 可以省略（系统按事件参与者自动汇总） |

## 4. 哪些东西不用手写

以下划线 `_` 开头的字段都是装配时自动生成的（`_pos`、`_parts`、`_causes`、`_from`、`_to`、`_chars` 等），不要写进数据。各类「出现过的章节」「相关事件」「上下游」统计也都是现算的，只需要维护上面的原始字段。

## 5. 校验器会检查什么

每次加载都会自动运行，结果在首页底部「查看数据校验结果」，或运行 `python tools/run_tests.py --page tests/diag.html`。

**错误（必须修）**

- 引用了不存在的 id，或类型不对（例如关系的两端不是人物）
- 富文本里的 `[[双链]]` 指向不存在的实体
- 章节号不是整数，或超出全书章数；章号不连续
- id 重复；同一对人物写了两条关系；关系两端是同一个人
- 关系没有任何历史条目；`tone`、`dir`、信息 `state` 的取值不合法
- `until` 早于 `at`；事件是自己的原因
- 事件不属于任何已定义的阶段；人物属于未定义的分组；关系类型未定义
- 缺少必需字段（书名、阶段、人物、事件、人物姓名、事件名……）
- 决策没有、或有多于一个 `actual: true` 的选项

**提醒（建议看）**

- 人物没有出现在任何关系、事件或信息流里（不会出现在图谱上）
- 事件没有日期、没有参与者；章节没有摘要；秘密没有任何知情状态
- 事件日期落在所属阶段的区间之外
- 关系历史的时间顺序颠倒（运行时已自动排序）
- 因果链成环
- 同一人物对同一秘密在同一事件上有重复条目
- 人物 ↔ 主题、人物 ↔ 决策只登记了一边

## 6. 建议的整理顺序

1. **`book.js` 的阶段和 `chapters.js`**：先通读，写出每章梗概，再按剧情切阶段。阶段是整个时间模型的骨架，后面所有内容都挂在它上面。
2. **`events.js`**：把关键事件按时间排出来，标上阶段、日期、章号、参与者，再把「导致了什么」连起来。事件是关系和信息流的锚点，所以要先写。
3. **`characters.js` 的人物名单 + `relations.js`**：先定人物名单（每个人至少要有一种分组、一句定位），再写关系。关系写不下去，通常说明前面的事件还不够细。
4. **`knowledge.js`**：挑出「有人知道、有人不知道」的事作为秘密，逐个写出每个人的状态变化。
5. **`themes.js`、`decisions.js`、`families.js`**：这三样是解读性的，放在事实核对完之后写；注意和人物档案互相登记。
6. 回头补全 `characters.js` 的传记、弧光、心理侧写。

每写完一个文件就跑一次校验，比全部写完再排错省事得多。

## 7. 实用提示

- **章号要和一种固定的版本绑定**，并在 `book.js` 里说明是哪种分章，不同译本的分章和章名可能有出入。
- **推算出来的日期照样填 `date`，但在 `dateLabel` 里写「约」**。这样时间轴能排序，读者也知道它不是原著明写的。
- **关系状态写成读者一眼能懂的话**（「他以为女儿死了」比「亲情·紧张」更有用），类型和强度另外有字段。
- **参与者要真的出现在所标注的章节里**。可以写个脚本，把原著文本按章切开，检查每个人物的名字是否真的出现在对应章节——很多「想当然」的错误是这样查出来的。
- 数据文件是普通 JavaScript，不是 JSON：可以写注释、尾随逗号，字符串里直接用中文引号「」不会出问题。

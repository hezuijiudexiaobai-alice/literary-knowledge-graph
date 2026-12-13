# 文学知识图谱 · Literary Knowledge Graph

把一部小说整理成一张**可以查、可以追问的知识图谱**：人物为什么做出某个选择、一段关系怎样随剧情变化、谁在什么时候知道或隐瞒了什么、作者在探讨什么。

它不是一个只供观赏的关系图，而是一套通用系统：引擎与数据分开，换一份数据文件就能做出另一本书的图谱。目前收录《基督山伯爵》全本。

- **不用安装、不用联网、不用构建**：双击 `index.html` 就能用。
- **全部在浏览器本地运行**：没有后端，阅读进度和笔记只存在你自己的浏览器里。
- **事实与解读分开标注**：每一段文字都写明是「原著事实」「情节推断」「解读」「待核实」还是「延伸思考」。

![总览](docs/images/overview.png)

## 它能回答什么

| 模块 | 回答的问题 | 《基督山伯爵》的数据规模 |
| --- | --- | --- |
| 人物图谱 | 在故事的每一刻，谁和谁是什么关系？这段关系是从哪件事开始变的？ | 43 份人物档案、102 段关系、274 条关系变化 |
| 事件图谱 | 每件事是被什么推着发生的？它又导致了什么？ | 91 个事件、121 条因果连线、9 个阶段 |
| 家族图谱 | 血缘、婚姻，以及藏在体面之下的秘密联系 | 7 个家族 |
| 信息流 | 谁知情、谁隐瞒、谁误解？消息是怎样传开的？ | 14 个秘密、134 条信息变化 |
| 人性与心理 | 这个人真正想要什么、最怕什么？假如当时做了另一个选择会怎样？ | 36 份心理侧写、21 个关键决策 |
| 主题库 | 从复仇、金钱、身份这些角度重新进入这本书 | 12 个主题 |
| 章节索引 | 第 N 章发生了什么、有哪些人物和事件 | 117 章 |
| 阅读研究 | 我读到哪里、记了什么、还有什么没想通 | 进度、笔记、收藏、问题清单，可导出 |

| 人物图谱 | 事件图谱 |
| --- | --- |
| ![人物图谱](docs/images/characters.png) | ![事件图谱](docs/images/events.png) |

| 家族图谱 | 信息流 |
| --- | --- |
| ![家族图谱](docs/images/families.png) | ![信息流](docs/images/info.png) |

![人性与心理](docs/images/mind.png)

## 怎样使用

**直接打开**：双击 `index.html`。需要浏览器允许 JavaScript。在 Edge 和 Chrome 里验证过；用的是普通的 HTML、CSS 和 JavaScript，没有依赖，但还没有在 Firefox、Safari 里实际测试。请保持 `index.html`、`assets/`、`data/` 在同一个文件夹里。

**打成单个文件**（方便发给别人）：

```bash
python tools/build_single_file.py
```

会在 `dist/` 下生成一个独立的 HTML 文件，样式、程序和数据全部内联，单独拷走就能用。

**手机上看**：把整个文件夹或单文件放到手机上用浏览器打开即可；页面会自动换成窄屏版式。也可以在电脑上运行 `python tools/serve.py`，再用同一局域网内的手机访问屏幕上显示的地址。

**几个基本操作**：

- 图谱可以拖动、滚轮缩放；点人物看档案卡，点连线看两个人的完整关系史。
- 图谱上方的时间滑杆可以回到故事的任意一个阶段，人物关系、信息流会变成「那一刻」的样子。
- 顶栏搜索框可以搜人名、化名、事件、主题、章节号和你自己写的笔记（按 `/` 直接聚焦）。
- 每个人物、事件、主题、章节页面底部都能写笔记、点收藏；笔记分「原著事实 / 我的判断 / 待核实信息 / 延伸思考」四类。
- 阅读进度、笔记、收藏、问题清单保存在当前浏览器里，换设备前请在「阅读研究 → 导出与备份」里导出 JSON，到新设备上导入。

## 页面上的标注是什么意思

为了不把解读当成作者写明的东西，数据里的每一段文字都带一个性质标签，页面上照原样显示：

| 标签 | 含义 |
| --- | --- |
| 原著事实 | 原著明确写到的内容，后面附有章节依据 |
| 情节推断 | 由原著情节可以确定，但原著没有直接写明（例如按「三天后」推出来的日期） |
| 解读 | 图谱编制者对人物与主题的理解，不是作者原话 |
| 待核实 | 尚未对照原著核实，或原著自身含糊、前后矛盾 |
| 延伸思考 | 「假如当时……」这类假设与推演，已经超出原著范围 |

数据来源、核对方法和原著自身的时间线问题见 [docs/SOURCES.md](docs/SOURCES.md)。

## 换一本书

数据和引擎是分开的。一本书就是 `data/books/<书名>/` 下的 9 个数据文件，在 `data/books/index.js` 里登记一行，系统就会自动加载、建立索引并做数据校验。

```js
LKG.catalog([
  { id: 'monte-cristo', title: '基督山伯爵', author: '大仲马', dir: 'data/books/monte-cristo/', files: ['book', 'characters', 'relations', 'events', 'knowledge', 'families', 'themes', 'decisions', 'chapters'] },
  { id: 'my-book', title: '另一本书', dir: 'data/books/my-book/', files: ['book', 'characters', 'relations', 'events', 'knowledge', 'families', 'themes', 'decisions', 'chapters'] },
]);
```

- 数据格式、每个字段的含义、最小可用的一本书：见 [docs/SCHEMA.md](docs/SCHEMA.md)。
- 一个只有 5 个人物、7 个事件的完整示例：[`tests/fixtures/sample/`](tests/fixtures/sample/)。
- 写完数据后先看页面上的「数据校验」（首页底部「查看数据校验结果」），或运行 `python tools/run_tests.py --page tests/diag.html`，引用不存在、章号越界、时间顺序矛盾都会被指出来。
- 想知道真实数据里每种对象实际用到了哪些字段：`python tools/run_tests.py --page tests/shape.html`。

## 目录结构

```
index.html                 页面外壳
assets/
  css/                     样式（base 基础 / components 组件 / views 各视图 / pages 列表页）
  js/
    core/                  引擎：注册与装配、时间模型、索引、查询、校验、存储、路由、搜索、加载
    ui/                    画布、布局、时间滑杆、富文本等界面基础设施
    views/                 各页面：人物、事件、家族、信息流、心理、主题、章节、阅读研究、导出
    app.js                 导航、搜索框、路由调度
data/
  books/index.js           书目
  books/monte-cristo/      《基督山伯爵》的 9 个数据文件
docs/                      数据格式、数据来源说明、截图
tests/                     浏览器内运行的测试、示例数据、诊断页
tools/                     测试、截图、本地服务器、单文件打包（Python，仅开发时需要）
```

## 开发与测试

本机不需要 Node。只要装有 Edge 或 Chrome，就能用 Python 跑测试：

```bash
python tools/run_tests.py                              # 引擎与全部视图的测试
python tools/run_tests.py --page tests/diag.html       # 用真实数据体检：数量 + 数据校验
python tools/run_tests.py --page tests/shape.html      # 列出真实数据用到的字段
python tools/check_file_open.py                        # 检查双击打开时各页面是否正常渲染
python tools/screenshot.py out.png --url "file:///…/index.html#/characters"   # 截图
```

当前状态：测试 72 项全部通过；《基督山伯爵》数据校验 0 错误、0 警告。

代码是普通的 HTML + CSS + JavaScript，没有依赖、没有构建步骤，改完刷新页面即可。

## 后续可以做的

- 数据导入工具：从表格（CSV / Excel）生成数据文件，降低手工整理的成本。
- 时间轴「播放」：让关系和信息流按剧情自动演进。
- 人物传记、主题页的 PDF 导出模板。
- 更多书目。引擎不依赖任何一本书的设定。

## 更多文档

- [docs/SCHEMA.md](docs/SCHEMA.md)：数据格式，怎样导入另一本书
- [docs/SOURCES.md](docs/SOURCES.md)：《基督山伯爵》的数据来源、核对方法，以及原著自身的纪年问题

## 许可

本项目还没有声明开源许可证，在添加 `LICENSE` 文件之前默认保留所有权利。《基督山伯爵》原著已进入公有领域；本项目中整理的数据与代码的使用条件，请先联系仓库所有者。

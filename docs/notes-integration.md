# 笔记接入

本页说明 Markdown 文件如何进入书架、侧栏、全文搜索与阅读页。起稿时复制[书稿模板](note-templates.md)，内容取舍见[通用写作规范](notes-authoring.md)。书架和阅读页的外观与交互由[设计指南](DESIGN.md#笔记阅读与导航)维护。

## 公开边界与目录接入

[清单生成器](../scripts/notes-manifest-plugin.ts)扫描 `src/notes/` 下的 `.md` 文件。目录、按篇加载的正文与按需获取的全文搜索数据共用一份公开清单。

| 位置 | 站点行为 |
| --- | --- |
| 书目录的 `_index.md` | 全书总纲，参与搜索 |
| 下级目录的 `_index.md` | 目录概览，参与搜索 |
| 公开目录的其他 `.md` 文件 | 作为正文收录，包括文件名以下划线开头的文件 |
| 点号开头的文件或目录、下划线开头的目录、`node_modules/` | 排除在公开清单之外。试稿另有[开发预览](#开发预览)入口 |

内部规范放在 `_guidelines/`，草稿放在 `_drafts/`。站点收录规则只控制站点输出，仓库中提交的文件仍可由有仓库访问权限的人读取。

### 文件字段

公开文件以元数据区（frontmatter）开头，首尾各用一行 `---`，中间每行写一对 `字段: 值`。解析器按第一个冒号分隔键值，会保留引号。填写 `title` 和 `date`，日期用 `YYYY-MM-DD`。正文可用数字 `order` 指定顺序。[实例](../src/notes/deep-learning/01-preliminaries/01-data-manipulation.md)

目录与搜索使用 `title`。正文另写一个可见的一级标题。两处按[标题与编号](notes-authoring.md#标题与编号)填写，`order` 和文件名前缀不会自动补入标题。只有全书总纲会在首块缺少一级标题时自动补书名。

元数据在[生成正文](../scripts/notes-highlighting.ts)时移除。搜索索引包含源文件文字，内部备注不要写入公开文件。

译稿按本书要求在元数据区填写原文版本链接 `source`、译文版本链接 `translation-source`、许可 `license` 和改动说明 `changes`，参见 [Agents 译稿](../src/notes/agents/unit1/quiz2.md)。读者需要看到的署名另在正文或[公开来源说明](asset-sources.md#课程与教材)中提供。

### 阅读顺序

[笔记索引](../src/notes/index.ts)根据文件与目录生成侧栏树。只调整总纲里的普通列表，不会改变侧栏顺序。

- **普通目录**先列子目录，再列直属正文。子目录按目录名自然排序。每篇正文先取 `order`，缺省时取文件名的数字前缀，两者都没有时排到最后。排序值相同时，双方都有日期则较新的在前，否则按标题排序。
- **指定子目录位置**时，在该子目录的 `_index.md` 写 `sidebarAfter: ../02-topic.md`。路径从当前索引出发，必须指向父目录的直属正文。该子目录会紧接在这篇正文之后。
- **分组目录**按分组清单排列子目录，不改变文件路径。目录展开和搜索归类使用分组后的侧栏树。

### 侧栏分组

在分组目录的 `_index.md` 选择一种 `sidebarGroups` 写法。该目录只放索引和子目录。每个直属公开子目录都须有索引、恰好归入一组，且不能同时指定 `sidebarAfter`。

| 字段 | 分组依据 |
| --- | --- |
| `sidebarGroups: headings` | 二级标题列组。每组直接用列表链接章索引，或先用三级标题分出子组，再分别用列表链接章索引 |
| `sidebarGroups: outline` | 二级标题列篇。带章索引链接的三级章标题进入该篇侧栏。待写章可在总纲保留无链接标题 |

两种分组的章链接都写成 `章目录/_index.md`，目标必须是直属子目录的索引。普通总纲允许的 `章目录/` 简写不适用于分组清单。[分组解析](../scripts/notes-manifest-plugin.ts)

### 书架信息

书架的主主题、相关主题、英文书名和题图按书目录名在 `bookDetails` 中维护。未登记主题的书归入「其他笔记」。题图命名为 `<书目录>.webp`，书架的 `plate` 填写文件名，总纲按书目录名自动匹配同一资源。登记题图时记录素材来源。[书架配置](../src/pages/notes-home.tsx) · [笔记题图](asset-sources.md#笔记题图)

## 全书总纲

在 `src/notes/<书目录>/_index.md` 维护总纲。只预留书架入口时，保留 `title` 和 `date` 即可。开始编排时，一级标题填写书名，可接一段导语。各书共用[总纲渲染组件](../src/book-outline.ts)，根据标题、列表和索引链接呈现目录。下表列出现有书稿的几种写法。

### 书稿结构

| 场景 | 现有书稿的写法 |
| --- | --- |
| 分篇，并在总纲里列章和节 | 二级标题列篇，三级标题列章，章下用列表列节。已刊章链接章索引，已刊节链接正文。待写章、节保留标题和编号，刊载后补上链接。[《深度学习》总纲](../src/notes/deep-learning/_index.md) |
| 直接列章 | 未启用侧栏分组时，总纲用列表链接直属章目录，可用 `章目录/` 或 `章目录/_index.md`。章索引列正文入口。[《计算机视觉》总纲](../src/notes/computer-vision/_index.md) · [「结构光」章索引](../src/notes/computer-vision/structured-light/_index.md) |
| 独立篇目 | 《随笔》的总纲写书名和导语，篇目沿用公开目录顺序。在总纲中列出正文链接可以指定展示次序，侧栏另按[阅读顺序](#阅读顺序)核对。[《随笔》总纲](../src/notes/essays/_index.md) |
| 导读单独成篇 | 在章索引中把独立导读列在正文第一节前，例如先列 `1.0 导读`，再列 `1.1 数据操作`。 |

总纲的呈现与交互见设计指南。[书籍总纲](DESIGN.md#书籍总纲)

### 刊载与迁移

1. **确定位置。** 选定书、章与正文路径，核对公开边界。首次创建书目时核对[书架信息](#书架信息)。尚未刊载的内容按[开发预览](#开发预览)处理。
2. **发布正文。** 试稿移入公开目录后移除 `previewAt`，核对字段、相对链接和资源。补上章索引和总纲中相应的阅读链接。使用自动篇目列表的书无需手写相同清单。
3. **调整顺序。** 按[阅读顺序](#阅读顺序)更新实际决定排序的字段、目录名或分组。核对总纲展开前后、章索引和侧栏的相邻篇目。资料表和专题推荐列表可按用途独立编排。
4. **维护引用。** 移动、拆合、撤下或改标题时，反查原路径、标题与锚点，修复受影响的入口和正文回指。来源、改编和示例验证按[本书要求](notes.md#书稿专题规范)更新。最后完成[站点检查](#验证)。

### 开发预览

用 `pnpm dev` 从全书总纲进入试稿。将普通 Markdown 文件直接放在该书的 `_drafts/` 下，文件名避开点号和下划线开头。填写 `previewAt: 1.2.1` 和 `title: 1.2.1 小节标题`，在全书 `_index.md` 中用顶格的 `- <span id="1.2.1">1.2.1</span> 小节标题` 匹配。总纲条目的编号与标题文字须与试稿一致。预览链接只在开发时生成，试稿仍排除在公开侧栏、全文搜索和生产正文之外。[试稿匹配](../scripts/notes-manifest-plugin.ts)

## Markdown 扩展

可直接复制的片段见[常用正文写法](note-templates.md#常用正文写法)。

### 标题与锚点

本节提纲读取[正文顶层的二、三级标题](../src/pages/notes-section-tools.tsx)。正文小节链接使用渲染标题生成的锚点，总纲编号可用 `<span id="1.2.1">1.2.1</span>` 显式指定。标题内的显式锚点定位该节，图、公式等非标题锚点定位相应内容块。

跨篇引用公式时，把 `id` 放在包住 `math` 代码块的容器上，让[速览](DESIGN.md#笔记引用速览)能摘出公式。[公式与编号示例](note-templates.md#公式与编号)

### 标签页

在 `<div data-note-tabs="组名">` 内直接放置各个 `<div data-note-tab="标签名">`。标签名在组内唯一，顺序随正文。普通标签组至少有两项才显示切换栏。HTML 标签与其中的 Markdown 内容之间留空行。[标签渲染](../src/markdown-tabs.tsx)

`data-note-tabs-default` 选默认标签，省略或值无匹配时采用首项。需要联动的组填写相同的 `data-note-tabs-sync` 和默认标签，按标签名称匹配。缺少目标标签的组显示自己的默认项或首项。

### 重点提示与图组

提示块的选型、标题和 Markdown 写法遵循[笔记提示块规范](note-callouts.md)。

图组用 `figure.markdown-illustration` 包住 `.markdown-illustration-scroll` 图面。图片注明固有宽高。用 `<img src="/assets/notes/…/figure.svg">` 引用 SVG 文件时，图内可用 `prefers-color-scheme` 跟随图组配色。[图组结构示例](../scripts/check-markdown-renderer.mjs)

需要横向滚动时，在图面容器加 `role="region"`、说明图面内容的 `aria-label` 和 `tabindex="0"`。在图面后用 `.markdown-illustration-hint` 提示可以横向滚动。

### 参考解答

引用块首行写 `> [!ANSWER]`，解答和理由放在同一个引用块中。题目是列表项时，把解答缩进该项。题目独占一节时，在选项列表后留一空行，顶格写解答，避免它落在最后一个选项里。[练习示例](note-templates.md#练习与参考解答)

## 验证

按[开发与验证](maintenance.md#开发与验证)选择验证范围。公开笔记、目录、搜索、加载或渲染改动运行 `pnpm build`。以下专项检查可以单独运行，完整编排见[项目脚本](../package.json)。

| 检查 | 覆盖范围 |
| --- | --- |
| `pnpm check:notes-manifest` | [公开清单与开发预览](../scripts/check-notes-manifest.mjs)。按[完整书稿示例](note-templates.md#完整书稿示例)代码围栏上的 `note` 和 `file` 标记在隔离目录中还原四份文件，核对分级编号、目录与正文标题、搜索和试稿入口 |
| `pnpm check:sidebar` | [侧栏结构、顺序与归属](../scripts/check-notes-sidebar.mjs)，以及[公开总纲和章索引的相对链接目标](../scripts/check-book-outline.mjs)。以 `/` 结尾的相对目录链接须能解析到 `_index.md` |
| `pnpm check:cpp-links`、`pnpm check:python-links`、`pnpm check:deep-learning-links` | 分别核对对应书稿的[站内链接与渲染后锚点](../scripts/check-note-links.mjs) |
| `pnpm check:agents-links` | 核对 Agents 的站内链接与渲染后锚点，以及[题名、课内自测选项和折叠解答](../scripts/check-agents-links.mjs) |
| `pnpm check:markdown` | [Markdown 渲染样例](../scripts/check-markdown-renderer.mjs)。提示框实页配色另按[设计指南](DESIGN.md#提示框与行内代码)复测 |

其他书稿改动正文链接或标题时，逐项打开受影响的链接，核对落点。侧栏检查中的链接验证只覆盖索引目标，不能替代正文锚点检查。涉及目录调整时，还要对照总纲和侧栏顺序。

仅修改内部规范时，按维护文档检查，并确认文件在[公开清单排除的目录](#公开边界与目录接入)。内容、示例和实验另按[各书要求](notes.md#书稿专题规范)验证。

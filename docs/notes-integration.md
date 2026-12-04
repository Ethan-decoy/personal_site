# 笔记接入

本页约定笔记文件、目录数据和 Markdown 扩展的接入方式。书稿写作、审阅与笔记页设计按任务查阅对应规范。[笔记维护入口](notes.md)

## 公开边界与目录接入

公开笔记位于 `src/notes/`。目录中的 `_index.md` 提供概览并参与全文搜索。点号开头的隐藏路径、下划线开头的目录和 `node_modules/` 排除在公开清单之外。公开目录、公开正文加载和全文搜索使用同一份清单。开发预览通过总纲提供单独入口。[清单生成](../scripts/notes-manifest-plugin.ts) · [开发预览](#开发预览)

公开文件的 frontmatter 填写 `title` 和 `date`，可用 `order` 调整排序。目录与搜索取 `title`，正文小节锚点来自 Markdown 标题，总纲编号条目可用 `<span id="1.2.1">1.2.1</span>` 指定锚点。分组保留原文件路径，搜索归类和目录展开以实际侧栏树为准。[笔记索引](../src/notes/index.ts)

| `_index.md` 字段 | 写法 |
| --- | --- |
| `sidebarAfter` | 用于普通目录下的子目录。写相对当前索引的 Markdown 路径，让该子目录排在同级正文之后 |
| `sidebarGroups: headings` | 用二级标题列组。每组选择一种写法，直接列表链接直属子目录的 `_index.md`，或用三级标题分出子组并分别列链接 |
| `sidebarGroups: outline` | 用二级标题列篇，链接到直属子目录 `_index.md` 的三级章标题进入该篇侧栏。待写条目可留在总纲中 |

分组目录只放索引和子目录。每个直属公开子目录有 `_index.md`，恰好归属一组，顺序由分组清单决定。

### 书架信息

书架的主主题、相关主题、英文书名和题图按书目录名在 `bookDetails` 中维护。未登记主题的书归入「其他笔记」。题图命名为 `<书目录>.webp`，书架的 `plate` 填写文件名，总纲按书目录名自动匹配同一资源。登记题图时记录素材来源。[书架配置](../src/pages/notes-home.tsx) · [笔记题图](asset-sources.md#笔记题图)

## 全书总纲

在 `src/notes/<书目录>/_index.md` 维护总纲。一级标题填写书名，可接一段导语。各书共用一套总纲模板，根据书稿中的标题、列表和索引链接呈现目录。书稿扩充时，按实际需要补充分篇或下级目录。[总纲渲染](../src/book-outline.ts)

### 书稿结构

| 场景 | 现有书稿的写法 |
| --- | --- |
| 分篇，并在总纲里列章和节 | 二级标题列篇，三级标题列章，章下用列表列节。已刊章链接章索引，已刊节链接正文。待写章、节保留标题和编号，刊载后补上链接。[《现代 C++》总纲](../src/notes/cpp/_index.md) |
| 分篇，由章索引维护节 | 各篇下按顺序链接直属章索引。正文入口和延伸阅读链接列在章的 `_index.md` 中，例如「序列、映射与集合」把附章列在对应的正文条目下。[《Python》总纲](../src/notes/python/_index.md) · [章索引](../src/notes/python/04-sequences-mappings-and-sets/_index.md) |
| 直接列章 | 按原书次序链接直属章索引，适用范围可写在链接文字里。各项仅为章索引链接时按章分组。列表含待写章或章链接后的说明时，按原列表单列呈现。章索引可继续列节和章首说明。[《高等数学》总纲](../src/notes/higher-mathematics/_index.md) · [章索引](../src/notes/higher-mathematics/01-functions-limits-and-continuity/_index.md) |
| 独立篇目 | 《随笔》的总纲写书名和导语，篇目沿用公开目录顺序。需要指定次序时，可在总纲按顺序列正文链接。[《随笔》总纲](../src/notes/essays/_index.md) |
| 导读单独成篇 | 《深度学习》的「预备知识」把独立导读列在章内阅读顺序中，`1.0 导读` 在 `1.1 数据操作` 前。[《深度学习》预备知识](../src/notes/deep-learning/01-preliminaries/_index.md) |

总纲的呈现与交互见设计指南。[书籍总纲](DESIGN.md#书籍总纲)

### 开发预览

用 `pnpm dev` 从全书总纲进入试稿。将普通 Markdown 文件直接放在该书的 `_drafts/` 下，文件名避开点号和下划线开头。填写 `previewAt: 1.2.1` 和 `title: 1.2.1 小节标题`，在全书 `_index.md` 中用顶格的 `- <span id="1.2.1">1.2.1</span> 小节标题` 匹配。总纲条目的编号与标题文字须与试稿一致。预览链接只在开发时生成，试稿仍排除在公开侧栏、全文搜索和生产正文之外。[试稿匹配](../scripts/notes-manifest-plugin.ts)

## Markdown 扩展

### 标签页

在 `<div data-note-tabs="组名">` 内直接放置各个 `<div data-note-tab="标签名">`。标签名在组内唯一，顺序随正文。HTML 标签与其中的 Markdown 内容之间留空行。

`data-note-tabs-default` 选默认标签，省略或值无匹配时采用首项。需要联动的组填写相同的 `data-note-tabs-sync` 和默认标签，按标签名称匹配。缺少目标标签的组显示自己的默认项或首项。

### 重点提示与图组

提示块的选型、标题和 Markdown 写法遵循[笔记提示块规范](note-callouts.md)。

图组用 `figure.markdown-illustration` 包住 `.markdown-illustration-scroll` 图面。图片注明固有宽高。嵌入 SVG 可通过 `prefers-color-scheme` 跟随图组配色。

需要横向滚动时，在图面容器加 `role="region"`、说明图面内容的 `aria-label` 和 `tabindex="0"`。在图面后用 `.markdown-illustration-hint` 提示可以横向滚动。[图组实例](../src/notes/deep-learning/01-preliminaries/01-data-manipulation.md#fig-ndarray-shapes)

### 参考解答

在题目所属的列表项内缩进引用块，首行写 `> [!ANSWER]`，解答写在同一个引用块中。

## 验证

新章接入、公开正文迁移、目录调整，以及目录生成、搜索、正文加载或渲染逻辑的改动，按仓库约定运行 `pnpm build`。构建包含侧栏及按书链接检查，开发中可单独运行 `pnpm check:sidebar` 核对分组、顺序和归属。[开发与验证](maintenance.md#开发与验证) · [构建脚本](../package.json)

按书链接检查覆盖 C++、Python 和深度学习的公开笔记。内容、示例和实验按改动与各书约定选择验证方式。[书稿专题规范](notes.md#书稿专题规范)

修改书稿内部规范时，核对相对链接和锚点，并确认文件位于 `_guidelines/` 等公开清单排除的目录。[公开边界与目录接入](#公开边界与目录接入)

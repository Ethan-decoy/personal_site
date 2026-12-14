# 笔记维护入口

按[当前任务](#按任务查阅)查找维护依据。涉及具体书稿时，同时查阅[本书的补充要求](#书稿专题规范)。调整规范前，先看[规范分工](#规范分工)。

## 按任务查阅

| 当前任务 | 维护依据 |
| --- | --- |
| 创建全书总纲、章索引、正文或试稿文件 | [书稿模板](note-templates.md#按任务选择) |
| 组织正文、讲解示例或设计练习 | [通用写作规范](notes-authoring.md) · [书稿专题规范](#书稿专题规范) |
| 拟定书名、章节标题与正文小标题 | [标题与编号](notes-authoring.md#标题与编号) · [正文小标题](notes-authoring.md#正文小标题) · [完整书稿示例](note-templates.md#完整书稿示例) |
| 引入术语、标出段内重点或选择行内写法 | [行内强调规范](note-emphasis.md) · [行内强调示例](note-templates.md#行内强调) |
| 选择提示块类型并拟定标题 | [提示块规范](note-callouts.md) |
| 插入图组、公式、代码、标签页或练习 | [可复制的正文片段](note-templates.md#常用正文片段) |
| 添加篇内或跨篇引用，设置锚点 | [引用与锚点示例](note-templates.md#引用与锚点) · [锚点定位规则](notes-integration.md#标题与锚点) |
| 设置标签页联动、图组滚动或折叠式参考解答 | [Markdown 扩展](notes-integration.md#markdown-扩展) |
| 核对课程与教材的取材版本、署名和许可 | [书稿专题规范](#书稿专题规范) · [公开来源说明](asset-sources.md#课程与教材) |
| 判断公开范围、填写元数据或设置侧栏分组 | [公开边界](notes-integration.md#公开边界) · [文件字段](notes-integration.md#文件字段) · [侧栏分组](notes-integration.md#侧栏分组) |
| 编排章目，核对侧栏与页尾翻页顺序 | [全书总纲](notes-integration.md#全书总纲) · [自动篇目列表](notes-integration.md#自动篇目列表) · [阅读顺序](notes-integration.md#阅读顺序) |
| 试读未刊稿，刊载、迁移或撤下篇目 | [开发预览](notes-integration.md#开发预览) · [刊载与迁移](notes-integration.md#刊载与迁移) · [配套资源](asset-sources.md#公开范围与撤下) |
| 配置书架主题、英文书名与题图 | [书架信息](notes-integration.md#书架信息) · [题图来源](asset-sources.md#笔记题图) |
| 调整书架、总纲或阅读页的排版与交互 | [笔记阅读与导航](DESIGN.md#笔记阅读与导航) · [Markdown 文档排版](DESIGN.md#markdown-文档排版) · [阅读页验证](notes-integration.md#阅读页验证) |
| 说明示例的运行条件与预期结果 | [操作与代码](notes-authoring.md#操作与代码) |
| 核对本书特有的算例、编译或实验要求 | 设有专项要求时查[书稿专题规范](#书稿专题规范) |
| 确定站点构建、链接与页面检查范围 | [站点检查](notes-integration.md#验证) · [开发与验证](maintenance.md#开发与验证) |
| 建立或调整本书的维护与写作规范 | [书稿规范模板](note-guidelines-template.md) |

## 书稿专题规范

各书的总纲、章索引和正文见[书稿目录](../src/notes/)。专题规范统一从本书的 `_guidelines/authoring.md` 进入。未设专题规范的书稿沿用站点规范和通用书稿规范。

| 维护入口 | 专题范围 |
| --- | --- |
| [Agents](../src/notes/agents/_guidelines/authoring.md) | 课程版本、译文适配、实作与评测 |
| [C++](../src/notes/cpp/_guidelines/authoring.md) | 分级编号、延伸阅读、语言标准与示例验证 |
| [深度学习](../src/notes/deep-learning/_guidelines/authoring.md) | 教材迁移、来源记录、图表与实验 |
| [算法](../src/notes/algorithms/_guidelines/authoring.md) | 例题选择、解法推导与示例验证 |

## 规范分工

| 规范 | 适用范围 |
| --- | --- |
| 站点规范 | 全站共用的视觉、交互、资源管理与工程交付要求 |
| 通用书稿规范 | 正文写作、书稿模板、文件接入与 Markdown 扩展写法 |
| 单书专题规范 | 在通用要求之上，补充本书的读者定位、知识顺序、编号、来源适配与专项验证要求 |

每条规则只在一处维护，其他文档可链接原文并附最小示例。已有书稿和模板中的示例写法不自动成为通用要求。

每份文档围绕一项主要任务组织，让读者在同一页完成常用操作。只有使用场景或维护周期相对独立时，才考虑拆分。

仅在规范分工、任务入口、各书的维护入口或专题范围发生变化时更新本页。

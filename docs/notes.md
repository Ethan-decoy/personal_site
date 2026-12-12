# 笔记维护入口

本页是笔记系统的统一维护入口。按[当前任务](#按任务查阅)查找维护依据，涉及具体书稿时再查[本书的补充要求](#书稿专题规范)。

## 规范分工

| 规范 | 适用范围 |
| --- | --- |
| 站点规范 | 全站共用的视觉、交互、资源管理与工程交付要求 |
| 通用书稿规范 | 正文写作、书稿模板、文件接入与 Markdown 扩展写法 |
| 单书专题规范 | 在通用要求之上，补充本书的读者定位、知识顺序、编号、来源适配与专项验证要求 |

在[书稿目录](../src/notes/)中查阅总纲、章索引、正文与取材记录。已有书稿和模板中的示例写法不自动成为通用要求。

每份文档围绕一项主要任务组织，让读者能在同一页完成常用操作。每条规则只在一处维护，使用处可就近保留最小示例并链接原规则。只有使用场景或维护周期相对独立时，才考虑拆分文档。

仅在规范分工、任务入口或各书的维护入口发生变化时更新本页。

## 按任务查阅

| 当前任务 | 维护依据 |
| --- | --- |
| 编写正文、示例与练习 | [通用写作规范](notes-authoring.md) · [书稿专题规范](#书稿专题规范) |
| 创建全书总纲、章索引、正文或试稿 | [书稿模板](note-templates.md) · [目录组织](note-templates.md#目录组织) |
| 拟定书名、章节标题与正文小标题 | [标题与编号](notes-authoring.md#标题与编号) · [正文小标题](notes-authoring.md#正文小标题) · [完整书稿示例](note-templates.md#完整书稿示例) |
| 建立或调整本书的维护与写作规范 | [书稿规范模板](note-guidelines-template.md) |
| 判断公开范围、填写元数据或设置目录分组 | [公开边界与目录接入](notes-integration.md#公开边界与目录接入) |
| 编排篇章，核对侧栏顺序 | [全书总纲](notes-integration.md#全书总纲) · [阅读顺序](notes-integration.md#阅读顺序) |
| 试读未刊稿，刊载或迁移篇目 | [开发预览](notes-integration.md#开发预览) · [刊载与迁移](notes-integration.md#刊载与迁移) |
| 配置书架主题、英文书名与题图 | [书架信息](notes-integration.md#书架信息) · [题图来源](asset-sources.md#笔记题图) |
| 核对课程与教材的来源、署名和许可 | [课程与教材](asset-sources.md#课程与教材) · [书稿专题规范](#书稿专题规范) |
| 选择提示块类型、拟定标题 | [提示块规范](note-callouts.md) |
| 插入图组、公式、代码、引用或练习 | [常用正文写法](note-templates.md#常用正文写法) |
| 核对标签联动、图组滚动或参考解答的接入要求 | [Markdown 扩展](notes-integration.md#markdown-扩展) |
| 调整书架、总纲或阅读页的排版与交互 | [笔记阅读与导航](DESIGN.md#笔记阅读与导航) |
| 确定构建、链接与页面检查范围 | [站点检查](notes-integration.md#验证) · [开发与验证](maintenance.md#开发与验证) |

## 书稿专题规范

各书的专题规范统一以 `_guidelines/authoring.md` 为入口。未设专题规范的书稿沿用站点规范和通用书稿规范。

| 维护入口 | 专题范围 |
| --- | --- |
| [Agents](../src/notes/agents/_guidelines/authoring.md) | 课程版本、译文适配、实作与评测 |
| [C++](../src/notes/cpp/_guidelines/authoring.md) | 分级编号、延伸阅读、语言标准与示例验证 |
| [深度学习](../src/notes/deep-learning/_guidelines/authoring.md) | 教材迁移、来源记录、图表与实验 |
| [算法](../src/notes/algorithms/_guidelines/authoring.md) | 例题选择、解法推导与多语言示例验证 |

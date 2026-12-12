# 笔记维护入口

[书稿目录](../src/notes/)同时收录公开笔记、试稿、来源材料与归档。先按任务查站点约定，再查本书的专题规范。`_shelved/` 下的规范只用于回顾相应版本，`_sources/` 中的固定快照用于核对来源。

## 按任务查阅

| 当前任务 | 维护依据 |
| --- | --- |
| 判断文件是否公开，设置标题、日期与目录分组 | [公开边界与目录接入](notes-integration.md#公开边界与目录接入) |
| 编排篇章，核对侧栏顺序 | [全书总纲](notes-integration.md#全书总纲) · [阅读顺序](notes-integration.md#阅读顺序) |
| 配置书架主题、英文书名与题图 | [书架信息](notes-integration.md#书架信息) · [题图来源](asset-sources.md#笔记题图) |
| 从总纲试读未刊稿 | [开发预览](notes-integration.md#开发预览) |
| 选用提示块，编排标签页、图组或参考解答 | [提示块规范](note-callouts.md) · [Markdown 扩展](notes-integration.md#markdown-扩展) |
| 编写或审阅正文、代码与实验 | [书稿专题规范](#书稿专题规范) · [课程与教材来源](asset-sources.md#课程与教材) |
| 建立或整理本书规范 | [书稿规范模板](note-guidelines-template.md) |
| 调整书架、总纲或阅读页的排版与交互 | [笔记阅读与导航](DESIGN.md#笔记阅读与导航) |

## 书稿专题规范

各书用 `_guidelines/authoring.md` 维护本书特有的规则。未设专题规范的书稿沿用站点约定。

| 维护入口 | 适用内容 |
| --- | --- |
| [C++](../src/notes/cpp/_guidelines/authoring.md) | 分级编号、延伸阅读、语言标准与示例验证 |
| [深度学习](../src/notes/deep-learning/_guidelines/authoring.md) | 教材迁移、来源记录、图表与实验 |
| [算法](../src/notes/algorithms/_guidelines/authoring.md) | 例题选择、解法推导与算例验证 |

## 验证

按[站点检查](notes-integration.md#验证)确定构建和链接检查范围。涉及知识结论、示例或实验时，另按[本书要求](#书稿专题规范)核对依据和结果。

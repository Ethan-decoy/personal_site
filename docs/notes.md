# 笔记维护入口

笔记文件位于 `src/notes/`。草稿与内部规范放在 `_drafts/`、`_guidelines/` 等以下划线开头的目录，这些目录排除在公开清单、搜索和生产正文之外。[公开边界与目录规则](notes-integration.md#公开边界与目录接入)

## 按任务查阅

| 当前任务 | 规范入口 |
| --- | --- |
| 刊载或迁移笔记，设置文件字段与目录分组 | [目录接入](notes-integration.md#公开边界与目录接入) |
| 配置书架主题、英文书名或题图 | [书架信息](notes-integration.md#书架信息) |
| 编排全书总纲或预览试稿 | [全书总纲](notes-integration.md#全书总纲) · [开发预览](notes-integration.md#开发预览) |
| 选用和撰写提示块 | [提示块规范](note-callouts.md) |
| 使用标签页、图组或参考解答 | [Markdown 扩展](notes-integration.md#markdown-扩展) |
| 新建或整理书稿规范 | [书稿规范模板](note-guidelines-template.md) |
| 写作或审阅某本书的内容和示例 | [各书专题规范](#书稿专题规范) |
| 调整书架、总纲或阅读页的排版与交互 | [笔记阅读与导航](DESIGN.md#笔记阅读与导航) |
| 确定本次改动的验证范围 | [验证](#验证) |

## 书稿专题规范

设有专题规范的书稿从各自的 `_guidelines/authoring.md` 进入，按任务查阅本书的约定。已刊目录和阅读顺序以各书总纲和下级索引为准。

- [C++](../src/notes/cpp/_guidelines/authoring.md)
- [Python](../src/notes/python/_guidelines/authoring.md)
- [深度学习](../src/notes/deep-learning/_guidelines/authoring.md)
- [高等数学](../src/notes/higher-mathematics/_guidelines/authoring.md)

## 验证

公开笔记、站点逻辑与内部规范的改动，按接入说明选择适用的构建、侧栏与链接检查。[站点检查](notes-integration.md#验证)

正文、示例和实验按各书约定核对。[书稿专题规范](#书稿专题规范)

# 笔记接入

本页约定书稿文件、目录数据和 Markdown 扩展的接入方式。排版与交互见[设计指南](DESIGN.md#笔记阅读与导航)，写作与内容审阅见[各书规范](#书稿专题规范)。

## 公开边界与目录接入

公开笔记位于 `src/notes/`。目录中的 `_index.md` 提供概览并参与全文搜索。点号开头的隐藏路径、下划线开头的目录和 `node_modules/` 排除在公开清单之外。目录、按篇正文加载和全文索引使用同一份公开清单。[清单生成](../scripts/notes-manifest-plugin.ts)

公开文件的 frontmatter 填写 `title` 和 `date`，可用 `order` 调整排序。目录与搜索取 `title`，正文标题和锚点来自 Markdown 标题。侧栏分组沿用正文路径。

| `_index.md` 字段 | 写法 |
| --- | --- |
| `sidebarAfter` | 写相对当前索引的 Markdown 路径，让目录排在与它同级的正文之后 |
| `sidebarGroups: headings` | 用二级标题列分组，可用三级标题再分组。每组列子分组或直属子目录的 `_index.md` 链接 |

分组目录只放索引和子目录。每个直属公开子目录有 `_index.md`，按索引里的顺序恰好归属一组。

## 全书总纲

在 `src/notes/<书目录>/_index.md` 维护总纲。一级标题填写书名，可接一段导语。待写条目直接列入原有目录层级，正文刊载后在对应条目补链接。

统一模板使用目录组数据。每组提供名称、目录树或章索引路径，并用已有路径或锚点作为稳定键。保留书稿的标题、编号、顺序和适用范围。单独维护的章目录从章条目链接到其 `_index.md`。

| 书稿结构 | 目录组的来源 |
| --- | --- |
| 已分篇，如《现代 C++》《Python》 | 用二级标题列篇，每篇成为一组。篇内用三级标题或列表列章，并在章下列节 |
| 直接列章，如《高等数学》 | 每条章链接形成一组，组内条目读取该章的 `_index.md` |
| 独立篇目，如《随笔》 | 合为「篇目」一组，沿用总纲中的篇目次序，未列篇目时使用公开目录顺序 |

总纲的呈现、交互和接入进度见[书籍总纲](DESIGN.md#书籍总纲)。题图通过 `public/assets/notes/bookplates/<书目录>.webp` 接入。

## Markdown 扩展

### 标签页

在 `<div data-note-tabs="组名">` 内直接放置各个 `<div data-note-tab="标签名">`。标签名在组内唯一，顺序随正文。HTML 标签与其中的 Markdown 内容之间留空行。

`data-note-tabs-default` 选默认标签，省略或值无匹配时采用首项。需要联动的组填写相同的 `data-note-tabs-sync` 和默认标签，按标签名称匹配。缺少目标标签的组显示自己的默认项或首项。

### 重点提示与图组

提示块首行写 `> [!TYPE] 可选标题`，块内各行用 `>`。类型与标题要求按各书规范。

图组用 `figure.markdown-illustration` 包住 `.markdown-illustration-scroll` 图面。图片注明固有宽高。嵌入 SVG 可通过 `prefers-color-scheme` 跟随图组配色。

### 参考解答

在题目所属的列表项内缩进引用块，首行写 `> [!ANSWER]`，解答写在同一个引用块中。

## 书稿专题规范

- [C++](../src/notes/cpp/_guidelines/authoring.md)
- [Python](../src/notes/python/_guidelines/authoring.md)
- [深度学习](../src/notes/deep-learning/_guidelines/authoring.md)
- [高等数学](../src/notes/higher-mathematics/_guidelines/writing-style.md)

## 验证

站点的[开发与验证](../CONTRIBUTING.md#开发与验证)规定何时运行检查，具体命令见[构建脚本](../package.json)。公开笔记的链接检查按公开清单取文件。内部规范的相对链接和锚点随文档单独核对，示例与实验按各书规范验证。

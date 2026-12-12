# 书稿模板

- **续写一节**，复制[正文](#正文)，再更新[章索引](#章索引)和总纲中手写的篇目列表。只在本地试读时，使用[开发试稿](#开发试稿)。
- **新建一本书**，先选[目录组织方式](#目录组织)，再复制[基础文件](#基础文件)。[完整书稿示例](#完整书稿示例)展示四个文件如何配合。
- **补充正文**，直接取用[提示块、图组、公式、代码等片段](#常用正文写法)。

下文以 `src/notes/〈书目录〉/` 为起点。复制代码块内的内容，把 `〈…〉` 连同括号换成实际值。相对链接从所在文件出发。

## 基础文件

### 正文

在书目录或章目录创建 `〈正文文件名〉.md`。`〈正文标题〉` 与目录链接文字一致。独立文章填题名，系统性教材填[编号与题名](notes-authoring.md#标题与编号)，如 `1.1.1 计算平均数`。

```markdown
---
title: 〈正文标题〉
date: 〈YYYY-MM-DD〉
---

# 〈正文标题〉

〈正文〉
```

可用文件名前缀 `01-`、`02-` 或元数据 `order: 2` 指定[阅读顺序](notes-integration.md#阅读顺序)。译稿另填[来源字段](notes-integration.md#文件字段)。

### 章索引

在 `〈章目录〉/_index.md` 中按[阅读顺序](notes-integration.md#阅读顺序)列出正文，每篇一行。

```markdown
---
title: 〈章标题〉
date: 〈YYYY-MM-DD〉
---

# 〈章标题〉

- [〈正文标题〉](〈正文文件名〉.md)
```

### 全书总纲

在书目录的 `_index.md` 写书名和可选的导语。只预留书架入口时，保留两行 `---` 及其间的字段即可。

```markdown
---
title: 〈书名〉
date: 〈YYYY-MM-DD〉
---

# 〈书名〉
```

### 开发试稿

在总纲中尚未链接章索引的章标题下，顶格写一行待写条目。节号填 `2.1.1` 这样的完整编号，节名只填主题。

```markdown
- <span id="〈节号〉">〈节号〉</span> 〈节名〉
```

在 `_drafts/〈正文文件名〉.md` 中使用相同的节号与节名。

```markdown
---
title: 〈节号〉 〈节名〉
date: 〈YYYY-MM-DD〉
previewAt: 〈节号〉
---

# 〈节号〉 〈节名〉

〈正文〉
```

运行 `pnpm dev`，从总纲[试读](notes-integration.md#开发预览)。[正式刊载](notes-integration.md#刊载与迁移)时移入公开目录并删除 `previewAt`。

## 目录组织

### 独立篇目

把正文放在[全书总纲](#全书总纲)同级。总纲只写书名和导语，站点自动列出篇目。

### 普通章节

每章建一个子目录，放入章索引和正文。在总纲的书名或导语后逐行列章。直接从章开始编号时，可用 `1 算术平均数` 和 `1.1 计算平均数`。

```markdown
- [〈章标题〉](〈章目录〉/_index.md)
```

### 分篇教材

各章目录直接放在书目录下。用下面的总纲按篇或卷分组。篇号、章号、节号分别填 `1`、`1.1`、`1.1.1` 这样的完整编号，名称只填主题。

```markdown
---
title: 〈书名〉
date: 〈YYYY-MM-DD〉
sidebarGroups: outline
---

# 〈书名〉

## <span id="〈篇号〉">〈篇号〉</span> 〈篇名〉

### [<span id="〈章号〉">〈章号〉</span> 〈章名〉](〈章目录〉/_index.md)

- [<span id="〈节号〉">〈节号〉</span> 〈节名〉](〈章目录〉/〈正文文件名〉.md)
```

总纲也列节时，已刊篇目和顺序与章索引一致。只需给章列表分组时，可用[侧栏分组](notes-integration.md#侧栏分组)中的 `headings` 写法。

### 课程资料

资料表放在章索引中。总纲只列章时，可用表格替代篇目列表。总纲也列节时，表格接在篇目列表后。配套文件放在 `public/assets/notes/〈书目录〉/`，按[课程与教材](asset-sources.md#课程与教材)标注来源。

```markdown
| 课次 | 讲义 | 练习 |
| --- | --- | --- |
| 〈课次〉 | [〈正文标题〉](〈正文文件名〉.md) | [〈练习名〉（PDF）](/assets/notes/〈书目录〉/〈文件名〉.pdf) |
```

## 常用正文写法

[提示块](#提示块) · [插图与图组](#插图与图组) · [公式与编号](#公式与编号) · [代码与标签页](#代码与标签页) · [引用与锚点](#引用与锚点) · [练习与参考解答](#练习与参考解答)

### 提示块

按[提示块用途](note-callouts.md#类型与职责)替换 `IMPORTANT`，保留简短标题。

```markdown
> [!IMPORTANT] 〈标题〉
> 〈关键结论与适用条件〉
```

### 插图与图组

单张插图只复制 `<img>` 一行，填写图片的实际宽高。宽图需要横向滚动时，复制整个[图组](notes-integration.md#重点提示与图组)。

```markdown
<figure class="markdown-illustration" id="〈图锚点〉">
<div class="markdown-illustration-scroll" role="region" aria-label="〈图面内容〉" tabindex="0">
<img src="/assets/notes/〈书目录〉/〈图片文件名〉" width="〈宽〉" height="〈高〉" alt="〈图片说明〉">
</div>
<p class="markdown-illustration-hint">横向滚动可查看完整图示。</p>
<figcaption>图 1　〈图注〉</figcaption>
</figure>
```

### 公式与编号

行内公式写作 `$x_i$`。独立公式只复制 `math` 代码块。需要回指时，复制整段，成对替换锚点 `eq-mean` 和式号 `1`。

````markdown
<div id="eq-mean">

```math
\bar{x} = \frac{x_1 + \cdots + x_n}{n} \tag{1}
```

</div>

[式 1](#eq-mean) 中，$n$ 是数据的个数，且 $n > 0$。
````

### 代码与标签页

````markdown
```〈语言〉
〈代码〉
```
````

需要切换语言时，把各自的代码块放入对应的[标签页](notes-integration.md#标签页)。保留标签与内容之间的空行。

```markdown
<div data-note-tabs="〈组名〉">

<div data-note-tab="〈标签一〉">

〈内容一〉

</div>

<div data-note-tab="〈标签二〉">

〈内容二〉

</div>

</div>
```

### 引用与锚点

[正文小标题](notes-authoring.md#正文小标题)末尾可加固定锚点。按需选用篇内、跨篇或[外部引用](notes-authoring.md#引用与依据)。

```markdown
## 〈小标题〉<span id="〈锚点〉"></span>

[〈本篇小节〉](#〈锚点〉)
[〈另一篇的小节〉](〈相对路径〉.md#〈锚点〉)
[〈资料名称与章节〉](〈来源网址〉)
```

### 练习与参考解答

题目并列时，将[参考解答](notes-integration.md#参考解答)缩进题目下。

```markdown
1. 〈题目〉

   > [!ANSWER]
   > 〈推理与答案〉
```

单题独占一节时，用考点作标题，把完整问题放在正文里。

```markdown
## 〈考点〉

〈题干〉

1. 〈选项〉
2. 〈选项〉

> [!ANSWER]
> 〈选择与理由〉
```

## 完整书稿示例

在 `src/notes/data-basics/` 下按小标题中的路径创建文件。总纲、章索引和正文组成已刊内容，试稿可选。

### 总纲 `_index.md`

````markdown note=outline file=src/notes/data-basics/_index.md
---
title: 数据入门
date: 2026-12-12
sidebarGroups: outline
---

# 数据入门

## <span id="1">1</span> 数据基础

### [<span id="1.1">1.1</span> 算术平均数](01-mean/_index.md)

- [<span id="1.1.1">1.1.1</span> 计算平均数](01-mean/01-mean.md)

## <span id="2">2</span> 数据应用

### <span id="2.1">2.1</span> 合并两批数据

- <span id="2.1.1">2.1.1</span> 加权平均数
````

### 章索引 `01-mean/_index.md`

````markdown note=chapter file=src/notes/data-basics/01-mean/_index.md
---
title: 1.1 算术平均数
date: 2026-12-12
---

# 1.1 算术平均数

- [1.1.1 计算平均数](01-mean.md)
````

### 正文 `01-mean/01-mean.md`

````markdown note=article file=src/notes/data-basics/01-mean/01-mean.md
---
title: 1.1.1 计算平均数
date: 2026-12-12
---

# 1.1.1 计算平均数

三盒玻璃珠分别有 4、6、8 颗。从第三盒取出 2 颗放进第一盒，三盒就各有 6 颗了。

## 用平分理解平均数<span id="box-count"></span>

平分只改变每盒装了多少颗，三盒的总数仍是 $4 + 6 + 8 = 18$ 颗。平分后，三盒装得一样多，每盒的颗数乘以 3 就是 18。反过来，用总数除以盒数，就得到平均每盒 $18 / 3 = 6$ 颗。

对一组非空的数据，用总和除以数据的个数，得到的就是**算术平均数**。
````

### 试稿 `_drafts/01-weighted-mean.md`

````markdown note=draft file=src/notes/data-basics/_drafts/01-weighted-mean.md
---
title: 2.1.1 加权平均数
date: 2026-12-12
previewAt: 2.1.1
---

# 2.1.1 加权平均数

第一批有 3 盒玻璃珠，平均每盒 6 颗。第二批只有 1 盒，装着 10 颗。合起来平均每盒有多少颗？

第一批的 6 代表三盒，第二批的 10 只代表一盒。把第一批平分后，四盒里分别有 6、6、6、10 颗。总数是 $3 \times 6 + 1 \times 10 = 28$ 颗。

沿用[按盒数求平均的方法](../01-mean/01-mean.md#box-count)，平均每盒 $28 / 4 = 7$ 颗。这里两批的盒数 3 和 1 就是各自的权重，算出的 7 是两批平均数的**加权平均数**。
````

[开发预览](notes-integration.md#开发预览)时，依次打开「2 数据应用」「2.1 合并两批数据」「2.1.1 加权平均数」。正式站点的总纲保留同名条目，不提供试读链接。

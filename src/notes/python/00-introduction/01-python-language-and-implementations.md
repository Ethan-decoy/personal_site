---
title: 认识 Python（Getting to Know Python）
date: 2026-09-23
order: 1
---

# 认识 Python（Getting to Know Python）

Python 是一门**通用编程语言（general-purpose programming language）**，可以用来整理文件、分析数据，也可以用来开发网站。要找出相册里所有宽度不足 640 像素的照片，人会逐张查看尺寸，记下符合条件的文件名。把这些步骤用 Python 写成计算机能执行的指令，就得到了一个**程序（program）**。换一批照片，运行同一个程序，就能按原来的条件筛选。

## Python 是为了解决什么问题

1989 年，Guido van Rossum 在荷兰 CWI 研究所参与开发 Amoeba 操作系统。团队常要为系统写一些小工具。用 C 语言写这些工具颇费工夫，用当时的命令脚本又很难调用 Amoeba 提供的功能。Guido 想要一门写小程序方便、也容易接入现有系统的语言。

那年圣诞假期，他在家开始动手。当时他正在读英国喜剧节目 *Monty Python’s Flying Circus* 的剧本，便从节目名里选了 Python 这个简短的名字。此后，同事们把这门语言用到 Amoeba 项目中，Guido 根据反馈不断改进。1991 年 2 月，他把 Python 公开发布到了网上。

Guido 早先参与过教学语言 ABC 的开发。Python 从 ABC 沿用了一项能直接看见的设计——**缩进（indentation）**。例如，条件成立时才执行的几行代码，在条件下方向右缩进一层，从排版就能看出哪些操作受这个条件控制。Tim Peters 后来在《Python 之禅》（The Zen of Python）中也强调了可读性。至于扩展能力，Python 允许把用 C 等语言写好的功能接进来，供 Python 程序调用。[缩进怎样决定语句归属](../01-source-code-and-execution/03-tokens-indentation-and-comments.md#缩进决定语句归属)

## 语言规则与具体实现

照片宽 320 像素时，筛选条件可以写成 `320 < 640`。把 `<` 放在两个整数之间，是 Python 允许的写法，这属于**语法（syntax）**。这段代码判断左边的数是否小于右边的数，是这项写法的**语义（semantics）**。

把语言规则做成能运行程序的软件，称为这门语言的一种**实现（implementation）**。**CPython 是 Python 的参考实现**，主要用 C 编写。日常说“安装 Python”，通常就是安装 CPython，使用它提供的**解释器（interpreter）**读取并执行自己写的 Python 代码。本书的基础示例使用 CPython 3.14，讲解依据 Python 3.14 的语言规则。

在 CPython 3.14 的交互会话里，输入一个比较式，就能立即看到结果。下面每个 `>>>` 都是解释器显示的提示符，右边是输入，下一行是结果。

```pycon
>>> 320 < 640
True
>>> 640 < 640
False
```

`True` 表示条件成立，宽 320 像素的照片应当列入名单。`False` 表示条件不成立，宽度恰好是 640 像素的照片就不在名单里。换一种支持这些语言规则的实现，这两次比较也会得到相同的结果。官方文档中标为 `CPython implementation detail` 的段落描述 CPython 的具体做法，使用其他实现时要查相应实现的说明。

读旧资料时还要留意语言版本。2008 年发布的 Python 3.0 改变了部分写法，例如旧教程用 `print "Hello"` 输出文字，Python 3 的对应写法是 `print("Hello")`。Python 2 的官方支持已于 2020 年结束。

## 标准库与第三方包

比较宽度之前，程序得先找到文件，再读出照片的尺寸。程序可以调用**库（library）**来复用已经写好的功能。

- **标准库（standard library）**随常规 Python 安装提供。例如，`pathlib` 可以列出一个文件夹里的条目，程序借此找到照片文件。部分标准库功能还取决于操作系统或安装配置。
- **第三方包（third-party package）**由独立项目发布，可以另外安装。例如，图像库 Pillow 能打开照片并读出宽和高。如果筛选程序用 Pillow 取得宽度，Pillow 就是它的一项**依赖（dependency）**，即运行这份程序需要的软件。

因此，要确认 `320 < 640` 怎样比较，看 Python 的语言规则。要确认读出的图像尺寸里哪个数是宽度，看 Pillow 对尺寸的约定——它按宽、高的顺序给出两个像素数。

## 运行环境决定哪些能力实际可用

**运行环境（runtime environment）**包括程序实际使用的解释器、它能找到的库，以及操作系统和相关配置。同一台电脑上的两个项目都可以使用 CPython 3.14，同时各自拥有独立的第三方包目录。

假设相册项目的环境里装有 Pillow，程序就能用它读取照片的宽度。把同一个程序交给另一个没有 Pillow 的独立环境，它会在加载图像库时报告找不到模块（`ModuleNotFoundError`）。此时连第一张照片的宽度都还没读到。应先核对程序实际使用哪个解释器，以及它能否找到所需的包。[为工作区选择解释器](02-setting-up-python.md#为工作区选择解释器)

> [!IMPORTANT] Python、CPython 与运行环境
> **Python 规定代码的写法和含义，CPython 提供执行代码的解释器。即使语言版本相同，两个运行环境里可用的第三方包也可能不同。**

## 参考资料

- [Guido van Rossum 回忆 Python 的诞生](https://docs.python.org/3.14/faq/general.html#why-was-python-created-in-the-first-place)与[名字的来历](https://docs.python.org/3.14/faq/general.html#why-is-it-called-python)
- [Guido 写给《Programming Python》的序言](https://www.python.org/doc/essays/foreword/)与[《Python 之禅》](https://peps.python.org/pep-0020/)
- [Python 3.14 语言参考中的实现说明](https://docs.python.org/3.14/reference/introduction.html#alternate-implementations)与[比较运算](https://docs.python.org/3.14/reference/expressions.html#comparisons)
- [Python 3.0 对输出写法的调整](https://docs.python.org/3.14/whatsnew/3.0.html#print-is-a-function)与[Python 2 的支持期限](https://www.python.org/doc/sunset-python-2/)
- [Python 3.14 标准库的可用条件](https://docs.python.org/3.14/library/intro.html)与[列出目录条目的 pathlib 接口](https://docs.python.org/3.14/library/pathlib.html#pathlib.Path.iterdir)
- [Pillow 13.0 图像尺寸说明](https://pillow.readthedocs.io/en/stable/handbook/tutorial.html#using-the-image-class)与[Python 3.14 教程中的独立运行环境](https://docs.python.org/3.14/tutorial/venv.html#introduction)

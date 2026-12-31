---
title: 6.2 文件读写与上下文管理
date: 2026-12-31
order: 2
---

# 6.2 文件读写与上下文管理

把列表 `[640, 800, 1024]` 里的宽度逐行写入文本文件，下次运行程序时就能从文件里读回这些数。写入时要确定文件放在哪里、已有内容如何处理。读取时还要分清，文件里的文字和程序里的整数各是什么类型。

## 路径与工作目录

新建一个空的练习目录，在里面建一个空的 `data` 子目录。以练习目录为工作目录，在同一个解释器中按顺序运行本节示例。

```python
from pathlib import Path

path = Path("data") / "widths.txt"
print(path.name)
print(path.is_file())
```

输出为

```text
widths.txt
False
```

[路径对象](../01-variables/04-imports-attributes-and-methods.md#对象与属性)之间可以用 `/` 拼接路径，也可以像这里一样在右边写文件名。`path.name` 取出路径末尾的名字。到这一步，程序只确定了文件的位置，还没有创建文件。

`data/widths.txt` 是一条「相对路径」（relative path）。打开它时，Python 从进程的「当前工作目录」（current working directory）出发，先找 `data`，再找其中的 `widths.txt`。

> [!TIP] 找不到明明存在的文件
> 在打开文件前，用 `print(Path.cwd())` 查看当前工作目录，用 `print(path.resolve())` 查看这条路径实际指向哪里。从终端或编辑器启动程序时，工作目录可能与脚本所在的目录不同。

## 写入文本与关闭文件

第一次保存数据，用 `"x"` 创建新文件。若文件已经存在，打开时会引发 `FileExistsError`，原内容得以保留。要重新运行创建步骤，可以换一个空的练习目录。

```python
widths = [640, 800, 1024]

with path.open("x", encoding="utf-8") as file:
    print(file.closed)
    for width in widths:
        file.write(f"{width}\n")

print(file.closed)
```

屏幕输出为

```text
False
True
```

`data/widths.txt` 的内容为

```text
640
800
1024
```

`path.open` 按指定模式打开文件，`encoding="utf-8"` 指定文本编码。`as file` 让我们在下面的代码里用 `file` 这个名字操作打开的文件。

`write` 写入字符串。第一轮的 `f"{width}\n"` 由字符 `640` 和一个换行符组成，所以下一轮写入的 `800` 从新的一行开始。文件里的三个数字来自 `write`，屏幕上的两个布尔值来自 `print`。

`file.closed` 表示文件是否已经关闭。第一条 `print` 在 `with` 的缩进范围内，文件开着。最后一条 `print` 已经离开这段范围，文件自动关闭。此时名字 `file` 还在，仍能查看 `file.closed`，继续用这个文件对象读写则会引发 `ValueError`。

> [!CAUTION] 写入模式会清空已有文件
> 对已有的普通文件，`"w"` 在成功打开时就会清空原内容，即使还没执行 `write`。保留原数据时，请另选输出路径并用 `"x"` 创建文件。要在原文件末尾接着写，用 `"a"`。

## 读取位置

用 `"r"` 重新打开刚才的文件。先读一行，再读两次剩余内容。

```python
with path.open("r", encoding="utf-8") as file:
    first = file.readline()
    rest = file.read()
    tail = file.read()

print(repr(first))
print(repr(rest))
print(repr(tail))
```

输出为

```text
'640\n'
'800\n1024\n'
''
```

`repr` 把字符串表示成带引号的形式，便于看清换行符和空字符串。输出中的 `\n` 表示一个换行符。

刚打开文件时，读取位置在开头。`readline()` 读完第一行，连同行末的换行符一起返回。第一次 `read()` 从第二行开始，一直读到文件末尾。第二次 `read()` 已经没有内容可读，返回空字符串 `''`。

文件里的三行文字仍然都在。**移动的是当前文件对象的读取位置。** 和[迭代器取值](../03-control-flow-and-iteration/04-iterables-and-iterators.md#用列表收集剩余元素)一样，后一次读取会接着前一次的位置继续。

## 逐行读取

重新打开文件，就可以从头逐行遍历。每轮的 `line` 都是一个字符串。

```python
widths = []
with path.open("r", encoding="utf-8") as file:
    for line in file:
        widths.append(int(line))

print(widths)
print(sum(widths))
```

输出为

```text
[640, 800, 1024]
2464
```

第一轮的 `line` 是 `"640\n"`。`int` 允许整数文本前后有空白字符，所以 `int(line)` 得到整数 `640`。三轮结束后，`sum` 把列表中的三个整数相加。

如果省去 `int`，直接写 `widths.append(line)`，得到的就是 `['640\n', '800\n', '1024\n']`。文件扩展名和每行的外观都不会让 Python 自动把文本转换为整数。

## 上下文管理

`with` 还可以管理文件以外的操作。比如临时切换到 `data` 目录，操作结束后回到原来的工作目录。

```python
from contextlib import chdir

before = Path.cwd()
with chdir("data"):
    print(Path("widths.txt").is_file())

print(Path.cwd() == before)
print(Path("widths.txt").is_file())
```

输出为

```text
True
True
False
```

进入 `with` 时，`chdir` 把工作目录切换到 `data`，这时只用文件名就能找到文件。离开时，工作目录恢复为原来的练习目录。文件一直留在 `data` 里，所以最后一次检查得到 `False`。

能规定进入和退出一段代码时各做什么的对象，称为「上下文管理器」（context manager）。需要使用进入时交给我们的值，可以加上 `as`，如前面的 `as file`。只需要临时改变工作目录，就可以省略 `as`。

成功进入后，即使中途因异常离开这段代码，`with` 也会调用管理器的退出操作。对打开的文件，这意味着关闭文件。对 `chdir`，这意味着恢复工作目录。

## 小结

<div class="markdown-quick-reference">

### 文件位置与打开模式

[路径与工作目录](#路径与工作目录) · [写入文本与关闭文件](#写入文本与关闭文件)

`Path.cwd()` 查看当前工作目录。`path = Path("data") / "widths.txt"` 只构造相对路径。用 `path.open(mode, encoding="utf-8")` 打开文本文件，以下假定父目录存在且有相应权限。

| 模式 | 文件已存在 | 文件不存在 |
| --- | --- | --- |
| `"r"` 读取 | 从开头读 | 引发 `FileNotFoundError` |
| `"x"` 新建 | 引发 `FileExistsError` | 创建文件 |
| `"a"` 追加 | 写到末尾 | 创建文件 |
| `"w"` 覆写 | 打开时清空 | 创建文件 |

### 文本读写与退出操作

[读取位置](#读取位置) · [逐行读取](#逐行读取) · [上下文管理](#上下文管理)

| 操作 | 写法 | 行为 |
| --- | --- | --- |
| 写字符串 | `file.write("640\n")` | 写入三个数字字符和一个换行符 |
| 读一行 | `file.readline()` | 保留读到的换行符，已到末尾时返回 `''` |
| 读到末尾 | `file.read()` | 返回当前位置以后的全部文本 |
| 逐行读取 | `for line in file:` | 从当前位置开始，每轮取得一行字符串 |

**自动关闭**　用 `with path.open("r", encoding="utf-8") as file:` 打开文件。离开代码块时文件关闭，已经读入的值仍可使用。

</div>

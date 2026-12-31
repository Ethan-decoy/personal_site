---
title: 6.3 异常与错误处理
date: 2026-12-31
order: 3
---

# 6.3 异常与错误处理

[上一节](02-files-and-context-managers.md#逐行读取)逐行读取宽度时，`int(line)` 能把 `"640\n"` 转成整数。如果某一行写着 `wide`，这次转换会怎样结束？程序还能继续读下一行吗？

## 从报错定位到代码

把下面的程序保存为 `read.py`。

```python
def parse_width(text):
    return int(text)


print(parse_width("wide"))
```

在该文件所在的目录运行 `python read.py`。下面是 CPython 3.13 给出的报错，文件路径只保留文件名。

```text
Traceback (most recent call last):
  File "read.py", line 5, in <module>
    print(parse_width("wide"))
          ~~~~~~~~~~~^^^^^^^^
  File "read.py", line 2, in parse_width
    return int(text)
ValueError: invalid literal for int() with base 10: 'wide'
```

程序执行到 `int(text)` 时，无法把 `"wide"` 解释为十进制整数。Python 用一个对象报告这次失败，这种对象称为「异常」（exception）。这里引发的异常类型是 `ValueError`。

异常在 `parse_width` 里没有得到处理，就传回调用它的地方。第 5 行也没有处理，程序随之终止。由于实参还没有算出来，外层的 `print` 根本没有执行。

报错中以 `Traceback` 开头的部分记录了通往出错位置的调用过程，称为「回溯」（traceback）。可以从下往上读。

| 位置 | 这次报错提供的线索 |
| --- | --- |
| 最后一行 | `ValueError` 说明值不合要求，消息末尾给出 `'wide'` |
| 第 2 行 | `parse_width` 在执行 `int(text)` 时出错 |
| 第 5 行 | 调用者把 `"wide"` 传给了 `parse_width` |

## 捕获异常与继续执行

如果允许跳过无效的宽度，可以在每次转换时处理 `ValueError`。沿用上面的函数定义，去掉会中止程序的最后一行，换成下面的代码。

```python
widths = []
for text in ["640", "wide", "800"]:
    try:
        width = parse_width(text)
    except ValueError:
        print("跳过", text)
    else:
        widths.append(width)

print(widths)
```

输出为

```text
跳过 wide
[640, 800]
```

`try` 下面放可能引发异常的操作。第一轮转换成功，`width` 得到 `640`，接着执行 `else` 里的 `append`。

第二轮，异常从 `parse_width` 传回 `try` 里的调用处。`except ValueError` 与这次异常匹配，程序转去执行它下面的语句。这就叫作「捕获」（catch）异常。输出 `跳过 wide` 后，这一轮不执行 `else`，循环继续处理 `"800"`。

> [!WARNING] 转换失败后沿用上一次的值
> 在 `width = parse_width(text)` 中，右边的调用失败，左边的赋值就没有发生。第二轮的 `width` 仍是 `640`。如果把 `widths.append(width)` 移到整个 `try` 语句之后，仍放在循环内，就会多添一个 `640`。把它放在 `else` 里，只有转换成功才追加。

`try` 还可以带一个 `finally` 子句，写在最后。离开这条语句前，无论转换成功、异常已被捕获，还是异常将继续向外传递，都会执行 `finally` 里的代码。关闭文件这类操作可以直接交给 [`with`](02-files-and-context-managers.md#上下文管理)。

## 主动引发异常

`int("0")` 能正常得到整数 `0`。但如果约定宽度必须是正整数，转换成功后还要检查一次取值。用 `raise` 可以主动引发异常。

```python
def parse_width(text):
    width = int(text)
    if width <= 0:
        raise ValueError("宽度必须大于 0")
    return width


try:
    print(parse_width("0"))
except ValueError as error:
    print(error)
```

输出为

```text
宽度必须大于 0
```

`ValueError("宽度必须大于 0")` 创建一个带有说明的异常对象。执行 `raise` 时，Python 引发这个异常，函数在这里中断，后面的 `return width` 不会执行。

`except ValueError as error` 捕获异常后，在这一段处理代码中可以用 `error` 取得异常对象。这里真正执行的是 `print(error)`，打印的是异常携带的说明。

## 记录出错的行

现在把转换和检查用在文件上。新建一个空的练习目录，在其中用 UTF-8 编码保存 `widths.txt`，内容如下。

```text
640
wide
0
800
```

把上一段代码中的 `parse_width` 函数定义单独保存为同一目录下的 `read.py`。另建 `report.py`，[导入这个函数](01-modules-and-program-entry.md#导入时执行的代码)，逐行处理文件。

```python
from pathlib import Path

from read import parse_width

path = Path("widths.txt")
widths = []

with path.open("r", encoding="utf-8") as file:
    for number, line in enumerate(file, start=1):
        try:
            width = parse_width(line.strip())
        except ValueError as error:
            print(f"{path.name} 第 {number} 行", error)
        else:
            widths.append(width)

print(widths)
```

在练习目录里运行 `python report.py`，输出为

```text
widths.txt 第 2 行 invalid literal for int() with base 10: 'wide'
widths.txt 第 3 行 宽度必须大于 0
[640, 800]
```

[`enumerate(file, start=1)`](../03-control-flow-and-iteration/05-unpacking-and-pairing.md#同时取得序号和元素) 从 1 开始给原文件的每一行编号。`line.strip()` 去掉行首和行尾的空白。第 2 行的异常来自 `int`，第 3 行的异常来自我们写的 `raise`，两次都由同一个 `except ValueError` 处理。

第 4 行仍能读到，原因在于 **`try` 放在循环里面**。如果用一个 `try` 包住整个 `for`，第 2 行出错时程序就会离开循环。即使随后捕获了异常，也不会自动回到第 3 行。

> [!PRACTICE] 只处理能够继续的错误
> 允许跳过某条记录时，把 `try` 限在解析这条记录的代码上，捕获预期的异常并记下原文件和行号。打不开输入文件时，整批数据都无从读取。让这类异常继续向外传递，可以保留出错位置和原因。

## 小结

<div class="markdown-quick-reference">

### 定位与处理

[从报错定位到代码](#从报错定位到代码) · [捕获异常与继续执行](#捕获异常与继续执行) · [主动引发异常](#主动引发异常)

**读回溯**　先看末行的异常类型和消息，再看上方最近的出错语句，沿调用记录向上找实参的来源。

| 用途 | 写法 | 何时执行 |
| --- | --- | --- |
| 尝试操作 | `try:` | 执行其中的语句，遇到异常就中断这一段 |
| 捕获异常 | `except ValueError as error:` | 异常匹配时处理，用 `error` 取得异常对象 |
| 使用结果 | `else:` | `try` 中的语句正常执行完毕时 |
| 清理工作 | `finally:` | 离开前执行，包括仍有异常要向外传递时 |
| 报告无效值 | `raise ValueError(message)` | 立即引发异常，`message` 是说明原因的字符串 |

### 逐行处理

[记录出错的行](#记录出错的行)

用 `enumerate(file, start=1)` 保留原行号。允许跳过无效行时，在循环内捕获异常，在 `except` 中记录文件名、行号和原因，在 `else` 中保存转换结果。

</div>

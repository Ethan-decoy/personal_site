---
title: 4.3 作用域与对象修改
date: 2026-12-31
order: 3
---

# 4.3 作用域与对象修改

一个名字可以在哪一段代码里使用，取决于它的「作用域」（scope）。函数内外各有一个名为 `count` 的变量时，读到 `count += 1`，先要判断这行代码修改的是哪一个。

## 局部变量

在[上一节](02-arguments-and-unpacking.md#参数与默认值)的 `count_wide` 中，形参 `widths`、`minimum` 和函数体内赋值的 `count`、`width` 都是「局部变量」（local variable）。**每次调用都有自己的一组局部变量。** 第二次调用一进入函数体，就执行 `count = 0`，从零开始计数。

如果函数内外的变量同名，给函数内的变量赋值会怎样？

```python
def increment(count):
    count += 1
    return count


count = 2
updated = increment(count)
print(count, updated)
```

输出为

```text
2 3
```

调用时，函数外的 `count` 提供整数 2。函数内的形参 `count` 得到 2，执行 `count += 1` 后指向整数 3。`return count` 把 3 交回调用处，等号左边的 `updated` 得到 3。

要更新函数外的计数，可以把赋值语句改成 `count = increment(count)`。等号右边用原值 2 调用函数，返回后再把 3 赋给左边的 `count`。

### 读取函数外的名字

函数中用到的名字如果没有在函数内定义，Python 还会到外层查找。下面的 `minimum` 直接定义在程序的最外层，在这个文件中称为「全局变量」（global variable）。

```python
minimum = 800


def is_wide(width):
    return width >= minimum


print(is_wide(800))
minimum = 1024
print(is_wide(800))
```

输出为

```text
True
False
```

`width` 是形参，每次调用都得到 `800`。函数没有给 `minimum` 赋值，执行比较时会读取函数外的 `minimum`。两次调用之间，它从 `800` 变成了 `1024`。

> [!WARNING] 先读取局部变量再赋值
> 在上例的函数体开头加上 `minimum += 1`，Python 会把 `minimum` 当作局部变量。加法需要先读取它的值，但这个局部变量还没有初值，因此会引发 `UnboundLocalError`。要让调用处指定下限，可以把 `minimum` 写成形参。

## 传入列表后的修改

在本节开头的 `increment` 中，给形参 `count` 重新赋值，函数外的计数保持不变。如果传入一个列表，在函数内给它追加一个数，函数外还能看到这个数吗？

### 给形参赋值与修改列表

已有两条宽度记录 `[640, 800]`，现在要加上一条 1024。先用列表拼接得到三条记录。

```python
def record(width, history):
    history = history + [width]
    return history


saved = [640, 800]
result = record(1024, saved)
print(saved)
print(result)
```

输出为

```text
[640, 800]
[640, 800, 1024]
```

进入函数时，`history` 和 `saved` 指向同一个列表。`history + [width]` 把 `[640, 800]` 和 `[1024]` 拼成一个新列表。接下来的赋值让 `history` 指向新列表，`saved` 仍指向原列表。函数返回新列表，调用处用 `result` 保存它。

把函数体的第一行换成 `history.append(width)`，其余代码不变。

```python
def record(width, history):
    history.append(width)
    return history


saved = [640, 800]
result = record(1024, saved)
print(saved)
print(result)
```

输出为

```text
[640, 800, 1024]
[640, 800, 1024]
```

[第 2.5 节](../02-sequences-and-containers/05-sharing-and-copying.md#两个名字与一个列表)讲过，两个名字可以指向同一个列表。这里 `history.append(width)` 把 `width` 的值 1024 追加到 `history` 所指的列表中。此时还没执行 `return history`，通过 `saved` 就已经能看到第三条记录了。

即使删掉第二段程序中的 `return history`，第一行仍会输出 `[640, 800, 1024]`。第二行会改为输出 `None`，因为 `result` 得到的是函数的返回值。

### 用列表作默认值

如果形参的默认值是一个空列表，每次省略这个参数时，得到的都是空列表吗？

```python
def record(width, history=[]):
    history.append(width)
    return history


print(record(640))
print(record(800))
```

输出为

```text
[640]
[640, 800]
```

**默认值在执行函数定义时求值一次。** 执行 `def` 时，`[]` 创建了一个空列表。第一次调用没有传入 `history`，于是往这个列表里追加 640。第二次调用也省略了 `history`，取到的就是已经含有 640 的那个列表。

两次调用各有自己的局部变量 `history`，它们指向同一个列表。

要让每次省略 `history` 的调用都从空列表开始，可以把创建列表的语句移到函数体内。

```python
def record(width, history=None):
    if history is None:
        history = []
    history.append(width)
    return history


print(record(640))
print(record(800))

saved = []
record(1024, saved)
print(saved)
```

输出为

```text
[640]
[800]
[1024]
```

前两次调用中，`history is None` 都成立，每次执行 `history = []` 都会创建一个新列表。第三次调用传入了 `saved`。空列表和 `None` 是两个不同的对象，条件不成立，`history.append(1024)` 就把 1024 追加到 `saved` 所指的列表里。

> [!PRACTICE] 保留调用者传入的空列表
> 用 `None` 表示未提供列表时，用 `if history is None:` 判断。若改用 `if not history:`，空列表也会满足条件。函数会另建一个列表，最后的 `print(saved)` 将输出 `[]`。

## 小结

<div class="markdown-quick-reference">

### 确定变量的作用范围

[局部变量](#局部变量) · [读取函数外的名字](#读取函数外的名字)

形参和普通函数体内直接赋值的变量通常是局部变量。每次调用都有自己的一组局部变量。函数体只读取全局变量时，用的是执行到该行时的值。

### 函数内外的数据变化

[局部变量](#局部变量) · [给形参赋值与修改列表](#给形参赋值与修改列表) · [用列表作默认值](#用列表作默认值)

每行都从 `saved = [640, 800]` 开始。调用 `record(1024, saved)` 时，形参 `width` 得到 1024，`history` 和 `saved` 指向同一个列表。

| 操作 | 函数内的语句 | 调用后的结果 |
| --- | --- | --- |
| 给形参赋值 | `history = history + [width]` | `saved` 仍为 `[640, 800]`。 |
| 修改原列表 | `history.append(width)` | `saved` 变为 `[640, 800, 1024]`。 |

**独立的列表**　默认值 `history=[]` 会让省略该参数的调用共用一个列表。若省略参数时需要新列表，用 `history=None`，在函数体内用 `if history is None:` 判断，条件成立时执行 `history = []`。

</div>

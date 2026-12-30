---
title: 2.3 函数定义、参数与返回值
date: 2026-12-30
order: 3
---

# 2.3 函数定义、参数与返回值

[第 1.1 节](../01-variables/01-variables-expressions-and-output.md#表达式与求值)用 `width * height` 计算一张图像的像素总数。把这个计算写成函数，每次调用时就可以传入不同的宽度和高度。

## 函数的定义与调用

```python
def pixel_count(width, height):
    return width * height


size = (640, 480)
pixels = pixel_count(size[0], size[1])
print(pixels)
print(pixel_count(800, 600))
```

输出为

```text
307200
480000
```

`def` 用来定义函数。它后面是函数名 `pixel_count`，圆括号里的 `width` 和 `height` 是用来接收数据的「形参」（parameter）。不需要传入数据的函数也要保留空括号。

定义的第一行以冒号结尾，下面缩进的语句组成「函数体」（function body）。从 `size = (640, 480)` 开始，代码已经回到函数外。

执行 `def` 语句时，Python 创建函数，用名字 `pixel_count` 指代它。此时还没有计算乘积。**调用时才执行函数体。**

调用时实际传给函数的值称为「实参」（argument）。第一次调用时，Python 先算出 `size[0]` 和 `size[1]` 的值。如[图 2.3.1](#fig-function-call)上方的两条箭头所示，第一个实参 640 传给形参 `width`，第二个实参 480 传给形参 `height`。

<figure class="markdown-illustration" id="fig-function-call">
<div class="markdown-illustration-scroll" data-compact="square" role="region" aria-label="图 2.3.1　调用时的参数与返回值" tabindex="0">
<img src="/assets/notes/python/function-call.svg" width="810" height="210" alt="调用 pixel_count 时，width 和 height 分别得到 640 和 480。函数返回乘积 307200，调用处将它赋给 pixels。">
</div>
<figcaption>图 2.3.1　实参的值传入函数，计算结果沿下方的箭头回到调用处。</figcaption>
</figure>

`return width * height` 先算出乘积 307200，再结束这次调用，把乘积交回调用处。此时等号右边的 `pixel_count(size[0], size[1])` 已经有了值，接下来执行的赋值就相当于 `pixels = 307200`。

第二次调用时，`width` 和 `height` 分别得到 800 和 600。这次的返回值直接传给外层的 `print`，相当于执行 `print(480000)`。变量 `pixels` 仍然是 307200。

## 参数与默认值

[第 2.1 节](01-conditionals-and-loops.md#在循环中计数)统计了宽度至少为 800 像素的图像有几张。如果有时以 800 为下限，有时又想改成 1000，可以把比较式中的下限写成形参 `minimum`。

```python
def count_wide(widths, minimum=800):
    count = 0
    for width in widths:
        if width >= minimum:
            count += 1
    return count


data = [640, 800, 1024]
print(count_wide(data))
print(count_wide(data, 1000))
print(count_wide(data, minimum=640))
```

输出为

```text
2
1
3
```

`return count` 和 `for` 对齐，遍历完列表才返回计数。三次调用使用同一组宽度，得到的计数不同，区别在于 `minimum` 的取值。

定义中的 `minimum=800` 指定了默认值。调用时省略 `minimum`，就用 800。`widths` 没有默认值，每次调用都要提供。

| 下限的传法 | `minimum` 的值 | 计入的宽度 |
| --- | --- | --- |
| 省略参数 | 800 | 800、1024 |
| 位置参数 | 1000 | 1024 |
| 关键字参数 | 640 | 640、800、1024 |

三次调用中，`data` 都是第一个位置参数，传给形参 `widths`。调用处的变量名可以和形参名不同。若[按名称传参](../01-variables/03-module-imports-and-function-calls.md#用参数名指定用途)，就要用定义中的形参名。例如，`count_wide(minimum=640, widths=data)` 也返回 3。

> [!TIP] 检查参数缺失和重复
> 遇到 `TypeError`，可以先按位置把实参与形参配对，再看关键字参数。`count_wide(minimum=640)` 缺少 `widths`。`count_wide(data, 1000, minimum=640)` 给 `minimum` 传了两次值。这两次调用都在进入函数体之前报错。

## 局部变量

在 `count_wide` 中，形参 `widths`、`minimum` 和函数体内赋值的 `count`、`width` 都是「局部变量」（local variable）。**每次调用都有自己的一组局部变量。** 第二次调用一进入函数体，就执行 `count = 0`，从零开始计数。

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

## 函数的返回值

### 返回值与屏幕输出

把本节开头的 `return width * height` 换成 `print(width * height)`，再把调用的结果赋给 `pixels`。

```python
def show_pixels(width, height):
    print(width * height)


pixels = show_pixels(640, 480)
print(pixels)
```

输出为

```text
307200
None
```

第一行由函数内的 `print` 输出。输出之后，`show_pixels` 已经执行到函数体末尾，途中没有执行 `return`，因此返回 `None`。函数外的 `print(pixels)` 输出的正是这个返回值。

> [!IMPORTANT] 判断一次调用的返回值
> - 执行到 `return 表达式` 时，先求出表达式的值，再结束本次调用并返回这个值。
> - 单独写 `return` 会立即结束本次调用，返回 `None`。正常走到函数体末尾也返回 `None`。
> - `print` 负责输出。要判断赋值语句保存了什么，应看等号右边的调用返回了什么。

### 循环中的返回位置

如果只想找出第一个达到下限的宽度，找到时就可以返回。只有检查完所有宽度，才能确定一个也没找到。

```python
def first_wide(widths, minimum=800):
    for width in widths:
        if width >= minimum:
            return width
    return None


print(first_wide([640, 800, 1024]))
print(first_wide([320, 640]))
```

输出为

```text
800
None
```

第一次调用先检查 640，条件不成立，继续下一轮。检查到 800 时执行 `return width`，整个函数调用就结束了。程序不会再检查 1024，也不会执行循环后的 `return None`。

第二次调用中，320 和 640 都小于 800。循环正常结束，接着执行与 `for` 对齐的 `return None`。传入空列表时，循环体一次也不执行，同样返回 `None`。

[`break`](01-conditionals-and-loops.md#跳过本轮与提前结束) 只退出当前这一层循环。如果把 `return width` 换成 `break`，找到 800 后会接着执行循环外的 `return None`。

> [!WARNING] 过早判定没有找到
> 把 `return None` 向右多缩进四个空格，使它与 `if` 对齐，第一次调用就会返回 `None`。第一轮的 640 没有达到下限，程序随即执行这一行，连第二个宽度 800 都没有检查。

### 用元组返回多个结果

要同时取得符合条件的宽度和它在列表中的下标，可以把这两个值一起返回。

```python
def first_wide(widths, minimum=800):
    for i, width in enumerate(widths):
        if width >= minimum:
            return i, width
    return None, None


widths = [640, 800, 1024]
position, value = first_wide(widths)
print(position, value)
print(first_wide([320, 640]))
```

输出为

```text
1 800
(None, None)
```

[`enumerate`](01-conditionals-and-loops.md#同时取得序号和元素) 依次给出下标和宽度。找到 800 时，下标 `i` 为 1。`return i, width` 中的逗号把两个值组成一个元组，相当于 `return (1, 800)`。

调用处用[解包赋值](01-conditionals-and-loops.md#每轮给两个变量赋值)，把第一个元素 1 赋给 `position`，第二个元素 800 赋给 `value`。第二次调用把整个返回值交给 `print`，所以看到了元组的括号。

这个版本在没找到时也返回两个元素。若保留上一版的 `return None`，执行 `position, value = first_wide([320, 640])` 时，函数会正常返回。接下来 Python 尝试把 `None` 拆给两个变量，才会引发 `TypeError`。

## 传入列表后的修改

在 `increment` 中，给形参 `count` 重新赋值，函数外的计数保持不变。如果传入一个列表，在函数内给它追加一个数，函数外还能看到这个数吗？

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

[上一节](02-reassignment-and-in-place-modification.md#两个名字与一个列表)讲过，两个名字可以指向同一个列表。这里 `history.append(width)` 把 `width` 的值 1024 追加到 `history` 所指的列表中。此时还没执行 `return history`，通过 `saved` 就已经能看到第三条记录了。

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

## 把函数作为参数

前面的 `count_wide` 把判断条件写在了循环里。要沿用同一段计数程序，换用不同的判断条件，可以把判断也写成函数，交给计数函数调用。

```python
def is_wide(width):
    return width >= 800


def count_if(values, test):
    count = 0
    for value in values:
        if test(value):
            count += 1
    return count


widths = [640, 800, 1024]
print(count_if(widths, is_wide))
```

输出为

```text
2
```

在 `count_if(widths, is_wide)` 中，第二个实参是[函数本身](../01-variables/03-module-imports-and-function-calls.md#函数与返回值)。调用时，`values` 指向宽度列表，`test` 指向函数 `is_wide`。到这一步，还没有比较过任何宽度。

每轮循环执行到 `if test(value):` 时，才用当前的 `value` 调用 `is_wide`。例如，第一轮的 `test(640)` 就是 `is_wide(640)`。`return width >= 800` 把比较结果 `False` 交回 `if` 所在的位置，计数仍为 0。

| 本轮的 `value` | 判断结果 | 本轮结束时的计数 |
| --- | --- | --- |
| 640 | `False` | 0 |
| 800 | `True` | 1 |
| 1024 | `True` | 2 |

**`return` 只结束当前这一次函数调用。** `is_wide` 返回 `False` 或 `True` 后，`count_if` 还在运行。等三轮判断都结束，`count_if` 才执行 `return count`，把总数 2 交给最外层的 `print`。

## 小结

<div class="markdown-quick-reference">

### 调用与传参

[函数的定义与调用](#函数的定义与调用) · [参数与默认值](#参数与默认值) · [把函数作为参数](#把函数作为参数)

**定义与调用**　执行 `def` 时创建函数，调用时执行函数体。位置参数按顺序传给形参，关键字参数按形参名传入。省略的参数须有默认值。

设 `data = [640, 800, 1024]`，函数 `count_wide(widths, minimum=800)` 统计大于或等于下限的宽度个数。

| 下限 | 调用 | 结果 |
| --- | --- | --- |
| 默认 800 | `count_wide(data)` | 返回 `2`。 |
| 指定 1000 | `count_wide(data, 1000)` | 返回 `1`。 |
| 指定 640 | `count_wide(data, minimum=640)` | 返回 `3`。 |

**传入函数**　`count_if(data, is_wide)` 把函数 `is_wide` 传给形参 `test`。循环中执行 `test(value)` 时才调用它。

### 返回与输出

[返回值与屏幕输出](#返回值与屏幕输出) · [循环中的返回位置](#循环中的返回位置) · [用元组返回多个结果](#用元组返回多个结果)

设函数体只有下表中的一条语句，`width` 为 640，`height` 为 480。调用处把结果赋给变量。

| 用途 | 函数体 | 输出与返回值 |
| --- | --- | --- |
| 返回乘积 | `return width * height` | 无输出，返回 `307200`。 |
| 输出乘积 | `print(width * height)` | 输出 `307200`，返回 `None`。 |
| 返回一对数 | `return width, height` | 无输出，返回元组 `(640, 480)`，可用两个变量接收。 |

**提前退出**　`break` 退出当前一层循环。`return` 结束当前函数调用。单独写 `return` 或正常执行到函数体末尾，都会返回 `None`。

### 函数内外的数据变化

[局部变量](#局部变量) · [给形参赋值与修改列表](#给形参赋值与修改列表) · [用列表作默认值](#用列表作默认值)

每行都从 `saved = [640, 800]` 开始。调用 `record(1024, saved)` 时，形参 `width` 得到 1024，`history` 和 `saved` 指向同一个列表。

| 操作 | 函数内的语句 | 调用后的结果 |
| --- | --- | --- |
| 给形参赋值 | `history = history + [width]` | `saved` 仍为 `[640, 800]`。 |
| 修改原列表 | `history.append(width)` | `saved` 变为 `[640, 800, 1024]`。 |

**独立的列表**　默认值 `history=[]` 会让省略该参数的调用共用一个列表。若省略参数时需要新列表，用 `history=None`，在函数体内用 `if history is None:` 判断，条件成立时执行 `history = []`。

</div>

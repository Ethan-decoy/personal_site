---
title: 4.1 函数定义与返回值
date: 2026-12-31
order: 1
---

# 4.1 函数定义与返回值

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

[调用时传入的值](../01-variables/03-function-calls-and-type-conversion.md#函数与返回值)称为实参。第一次调用时，Python 先算出 `size[0]` 和 `size[1]` 的值。如[图 4.1.1](#fig-function-call)上方的两条箭头所示，第一个实参 640 传给形参 `width`，第二个实参 480 传给形参 `height`。

<figure class="markdown-illustration" id="fig-function-call">
<div class="markdown-illustration-scroll" data-compact="square" role="region" aria-label="图 4.1.1　调用时的参数与返回值" tabindex="0">
<img src="/assets/notes/python/function-call.svg" width="810" height="210" alt="调用 pixel_count 时，width 和 height 分别得到 640 和 480。函数返回乘积 307200，调用处将它赋给 pixels。">
</div>
<figcaption>图 4.1.1　实参的值传入函数，计算结果沿下方的箭头回到调用处。</figcaption>
</figure>

`return width * height` 先算出乘积 307200，再结束这次调用，把乘积交回调用处。此时等号右边的 `pixel_count(size[0], size[1])` 已经有了值，接下来执行的赋值就相当于 `pixels = 307200`。

第二次调用时，`width` 和 `height` 分别得到 800 和 600。这次的返回值直接传给外层的 `print`，相当于执行 `print(480000)`。变量 `pixels` 仍然是 307200。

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

如果只想找出第一个不小于 800 的宽度，找到时就可以返回。只有检查完所有宽度，才能确定一个也没找到。

```python
def first_wide(widths):
    for width in widths:
        if width >= 800:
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

[`break`](../03-control-flow-and-iteration/03-while-and-loop-control.md#跳过本轮与提前结束) 只退出当前这一层循环。如果把 `return width` 换成 `break`，找到 800 后会接着执行循环外的 `return None`。

> [!WARNING] 过早判定没有找到
> 把 `return None` 向右多缩进四个空格，使它与 `if` 对齐，第一次调用就会返回 `None`。第一轮的 640 没有达到下限，程序随即执行这一行，连第二个宽度 800 都没有检查。

### 用元组返回多个结果

要同时取得符合条件的宽度和它在列表中的下标，可以把这两个值一起返回。

```python
def first_wide(widths):
    for i, width in enumerate(widths):
        if width >= 800:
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

[`enumerate`](../03-control-flow-and-iteration/05-unpacking-and-pairing.md#同时取得序号和元素) 依次给出下标和宽度。找到 800 时，下标 `i` 为 1。`return i, width` 中的逗号把两个值组成一个元组，相当于 `return (1, 800)`。

调用处用[解包赋值](../03-control-flow-and-iteration/05-unpacking-and-pairing.md#解包赋值)，把第一个元素 1 赋给 `position`，第二个元素 800 赋给 `value`。第二次调用把整个返回值交给 `print`，所以看到了元组的括号。

这个版本在没找到时也返回两个元素。若保留上一版的 `return None`，执行 `position, value = first_wide([320, 640])` 时，函数会正常返回。接下来 Python 尝试把 `None` 拆给两个变量，才会引发 `TypeError`。

## 小结

<div class="markdown-quick-reference">

### 定义与调用

[函数的定义与调用](#函数的定义与调用)

`def pixel_count(width, height):` 定义函数，下面缩进的语句组成函数体。调用 `pixel_count(640, 480)` 时，形参 `width` 得到 `640`，`height` 得到 `480`。函数体中的 `return width * height` 返回 `307200`。

### 返回与输出

[返回值与屏幕输出](#返回值与屏幕输出) · [循环中的返回位置](#循环中的返回位置) · [用元组返回多个结果](#用元组返回多个结果)

设函数体只有下表中的一条语句，`width` 为 640，`height` 为 480。调用处把结果赋给变量。

| 用途 | 函数体 | 输出与返回值 |
| --- | --- | --- |
| 返回乘积 | `return width * height` | 无输出，返回 `307200`。 |
| 输出乘积 | `print(width * height)` | 输出 `307200`，返回 `None`。 |
| 返回一对数 | `return width, height` | 无输出，返回元组 `(640, 480)`，可用两个变量接收。 |

**提前退出**　`break` 退出当前一层循环。`return` 结束当前函数调用。单独写 `return` 或正常执行到函数体末尾，都会返回 `None`。

</div>

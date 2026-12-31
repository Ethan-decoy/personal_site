---
title: 4.5 生成器函数
date: 2026-12-31
order: 5
---

# 4.5 生成器函数

[第 4.1 节](01-defining-functions-and-return-values.md#循环中的返回位置)的 `first_wide` 在 `[640, 800, 1024]` 中找到第一个不小于 800 的宽度，就返回了 `800`。如果还想接着找下一个，程序得记住已经读到了哪里。

## 用 yield 逐个给出结果

用函数逐个给出结果时，可以把每次要交出的值写在 `yield` 后面。

```python
def wide_widths(widths):
    for width in widths:
        if width >= 800:
            yield width


widths = [640, 800, 1024]
values = wide_widths(widths)
print(next(values))
print(next(values))
print(next(values, None))
```

输出为

```text
800
1024
None
```

函数体里有 `yield`，`wide_widths` 就是一个「生成器函数」（generator function）。调用 `wide_widths` 时先得到生成器，函数体要等到第一次取值时才开始执行。

第一次取值，函数运行到 `yield width`，给出 `800`，暂停在这里。第二次取值，函数从暂停处继续，`for` 进入下一轮，给出 `1024`。第三次取值，循环结束，生成器耗尽，`next` 返回指定的默认值 `None`。

回到开头的 `first_wide`。执行 `return width` 时，这次函数调用就结束了。执行 `yield width` 时，函数保留了当前的执行位置和局部变量，所以下次还能接着找。

## 调用与取值的时机

在函数体里加上两条输出语句，分别观察何时开始检查一个宽度，以及何时越过 `yield` 继续执行。

```python
def wide_widths(widths):
    for width in widths:
        print("检查", width)
        if width >= 800:
            yield width
            print("继续", width)


values = wide_widths([640, 800, 1024])
print("已创建")
print("取出", next(values))
print("剩余", list(values))
```

输出为

```text
已创建
检查 640
检查 800
取出 800
继续 800
检查 1024
继续 1024
剩余 [1024]
```

最先输出的是 `已创建`。调用 `wide_widths` 得到生成器后，函数体还没有执行。

第一次 `next(values)` 检查了两个宽度，在 `yield width` 处交出 `800` 并暂停，所以先看到 `取出 800`。此时 `width` 仍然是 `800`，下面的 `print("继续", width)` 还没有运行。

执行 [`list(values)`](../03-control-flow-and-iteration/04-iterables-and-iterators.md#用列表收集剩余元素) 时，函数从刚才暂停的位置往下走。先输出 `继续 800`，随后检查 `1024`，交出这个值。`list` 还会再取一次，函数输出 `继续 1024` 后结束。外层的 `print` 这才输出 `剩余 [1024]`。

> [!TIP] 重新遍历
> 同一个生成器耗尽后，`list(values)` 只能得到 `[]`。要用同一个宽度列表重新计算，可以再调用一次 `wide_widths(widths)`。如果需要反复查看同一批结果，第一次就用 `list` 保存下来。

## 小结

<div class="markdown-quick-reference">

### 返回一个值与逐个给出结果

[用 yield 逐个给出结果](#用-yield-逐个给出结果) · [调用与取值的时机](#调用与取值的时机)

| 操作 | 执行结果 |
| --- | --- |
| 普通函数执行 `return width` | 交回这个值，结束本次调用 |
| `values = wide_widths([640, 800, 1024])` | 创建生成器，尚未检查宽度 |
| `next(values)` | 执行到第一个 `yield`，交出 `800` 并暂停 |
| 随后执行 `list(values)` | 从暂停处继续直到结束，得到 `[1024]` |
| 再执行 `next(values, None)` | 生成器已耗尽，返回默认值 `None` |

**两种写法**　简单的筛选可以写成[生成器表达式](../03-control-flow-and-iteration/06-comprehensions-and-generator-expressions.md#生成器表达式) `(w for w in widths if w >= 800)`。需要在取值前后执行多条语句时，用含有 `yield` 的生成器函数。

</div>

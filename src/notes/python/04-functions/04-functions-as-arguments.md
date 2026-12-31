---
title: 4.4 函数作为参数
date: 2026-12-31
order: 4
---

# 4.4 函数作为参数

[第 4.2 节](02-arguments-and-unpacking.md#参数与默认值)的 `count_wide` 把判断条件写在了循环里。要沿用同一段计数程序，换用不同的判断条件，可以把判断也写成函数，交给计数函数调用。

## 传入函数与调用函数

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

在 `count_if(widths, is_wide)` 中，第二个实参是[函数本身](../01-variables/04-imports-attributes-and-methods.md#取得函数与调用函数)。调用时，`values` 指向宽度列表，`test` 指向函数 `is_wide`。到这一步，还没有比较过任何宽度。

每轮循环执行到 `if test(value):` 时，才用当前的 `value` 调用 `is_wide`。例如，第一轮的 `test(640)` 就是 `is_wide(640)`。`return width >= 800` 把比较结果 `False` 交回 `if` 所在的位置，计数仍为 0。

| 本轮的 `value` | 判断结果 | 本轮结束时的计数 |
| --- | --- | --- |
| 640 | `False` | 0 |
| 800 | `True` | 1 |
| 1024 | `True` | 2 |

**`return` 只结束当前这一次函数调用。** `is_wide` 返回 `False` 或 `True` 后，`count_if` 还在运行。等三轮判断都结束，`count_if` 才执行 `return count`，把总数 2 交给最外层的 `print`。

> [!WARNING] 多写一对括号
> `count_if(widths, is_wide)` 传入函数。若写成 `count_if(widths, is_wide(800))`，Python 会先算出 `True`，再把它传给 `test`。循环第一次执行 `test(value)` 时就会尝试调用布尔值，引发 `TypeError`。

## 指定排序依据

[`sorted`](../03-control-flow-and-iteration/04-iterables-and-iterators.md#用迭代结果计算和排序) 可以用关键字参数 `key` 接收函数。要按照高度给一组尺寸排序，可以写一个专门取高度的函数。

```python
def height_of(size):
    return size[1]


sizes = [(640, 480), (800, 400), (320, 600)]
print(sorted(sizes, key=height_of))
```

输出为

```text
[(800, 400), (640, 480), (320, 600)]
```

`sorted` 把每个元组分别传给 `height_of`，得到用于比较的三个高度 `480`、`400` 和 `600`。高度 `400` 最小，排在第一位的是对应的整个元组 `(800, 400)`。

### lambda 表达式

如果这个函数只用一次，函数体也只需返回一个表达式，可以直接在参数位置写一个 `lambda` 表达式。

```python
sizes = [(640, 480), (800, 400), (320, 600)]
print(sorted(sizes, key=lambda size: size[1]))
```

输出为

```text
[(800, 400), (640, 480), (320, 600)]
```

`lambda size: size[1]` 创建一个函数。冒号左边的 `size` 是形参，右边的 `size[1]` 是调用时求值并返回的表达式。和 `key=height_of` 一样，这里传给 `key` 的也是函数。

## 函数定义前的装饰器

有些程序会在 `def` 上方写一行以 `@` 开头的代码。例如，要把几个判断函数保存在同一个列表里，可以在定义时就把它们加进去。

```python
checks = []


def register(check):
    checks.append(check)
    return check


@register
def is_wide(width):
    return width >= 800


print(len(checks))
print(checks[0](1024))
```

输出为

```text
1
True
```

这里的 `register` 称为「装饰器」（decorator）。读到 `@register` 时，可以先去掉这一行，想象在 `is_wide` 定义之后立即执行 `is_wide = register(is_wide)`。

1. `register` 接收到新建的函数，把它添加到列表，再原样返回。因此还没有检查任何宽度时，`len(checks)` 已经是 `1`。
2. `checks[0]` 取出这个函数，后面的 `(1024)` 才调用它，结果为 `True`。

其他装饰器也可能返回一个新函数。判断以后调用的是哪个函数，要看装饰器交回了什么。

## 小结

<div class="markdown-quick-reference">

### 传递与调用

[传入函数与调用函数](#传入函数与调用函数) · [指定排序依据](#指定排序依据) · [lambda 表达式](#lambda-表达式)

| 操作 | 写法 | 求值结果 |
| --- | --- | --- |
| 取得函数 | `is_wide` | 函数本身 |
| 调用函数 | `is_wide(800)` | 布尔值 `True` |
| 创建函数 | `lambda size: size[1]` | 一个接收尺寸元组、返回高度的函数 |

**指定排序依据**　`sorted(sizes, key=height_of)` 按函数返回的高度排序，返回由原来那些尺寸元组组成的新列表。

### 定义时处理函数

[函数定义前的装饰器](#函数定义前的装饰器)

单个 `@register` 写在 `def f(...):` 前面，定义完成后，名字 `f` 指向 `register` 接收该函数后返回的对象。

</div>

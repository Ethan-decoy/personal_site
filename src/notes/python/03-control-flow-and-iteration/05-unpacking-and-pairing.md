---
title: 3.5 解包与配对遍历
date: 2026-12-31
order: 5
---

# 3.5 解包与配对遍历

## 解包赋值

一个元组保存了一张图像的宽度和高度。要分别使用这两个数，可以一次给两个变量赋值。

```python
size = (640, 480)
width, height = size

print(width)
print(height)
```

输出为

```text
640
480
```

等号右边的 `size` 依次提供两个值，左边的 `width` 接收第一个，`height` 接收第二个。这种把一组值分别赋给多个变量的操作称为「解包」（unpacking）。这里的赋值与依次执行 `width = size[0]`、`height = size[1]` 得到的结果相同。列表等其他可迭代对象也可以解包。

## 每轮给两个变量赋值

如果列表中的每个元素都包含宽度和高度，就可以在 `for` 后面写两个变量名。

```python
sizes = [(640, 480), (800, 600)]

for width, height in sizes:
    print(width * height)
```

输出为

```text
307200
480000
```

第一轮取出的元素是元组 `(640, 480)`，相当于执行 `width, height = (640, 480)`。第二轮取出 `(800, 600)`，两个变量同时得到新的值。

两轮分别计算 `640 * 480` 和 `800 * 600`。按这里的写法，每个元素都要恰好能拆出两个值。如果第二个元组只有 `(800,)`，第一轮仍会输出 `307200`，第二轮在给两个变量赋值时引发 `ValueError`。

## 同时取得序号和元素

`enumerate(widths)` 返回一个迭代器，每次给出一对值，依次为序号和当前元素。序号默认从 0 开始。

```python
widths = [640, 800, 1024]

for i, width in enumerate(widths):
    print(i, width)
```

输出为

```text
0 640
1 800
2 1024
```

输出与[按下标遍历](02-for-and-range.md#循环范围与步长)的示例相同。这里 `enumerate` 同时给出序号和宽度，省去了用 `widths[i]` 读取元素的步骤。

改用 `enumerate(widths, start=1)`，第一轮就会输出 `1 640`。起始序号变了，仍从列表的第一个元素开始取值。

## 按位置配对

如果宽度和高度分别保存在两个列表中，可以用 `zip` 把相同位置的值配成一对。`zip` 返回一个迭代器，循环每取一次，就得到一个元组。

```python
widths = [640, 800, 1024]
heights = [480, 600]

for width, height in zip(widths, heights):
    print(width, height)
```

输出为

```text
640 480
800 600
```

**默认情况下，最短的序列用完时，`zip` 就停止配对。** 第二轮结束时，`heights` 中的两个高度已经用完。第三个宽度 1024 没有对应的高度，程序也不会因此报错。

> [!PRACTICE] 核对成对数据
> 宽度和高度需要一一对应时，先用 `len(widths) == len(heights)` 检查数量，再核对排列顺序。即使长度相同，只把其中一个列表重新排序，也可能把一张图像的宽度和另一张图像的高度配在一起。

### 配对结果的取值进度

给第三个宽度也配上高度，先手动取出一对，再用 `list` 收集余下的配对。

```python
widths = [640, 800, 1024]
heights = [480, 600, 768]
pairs = zip(widths, heights)

print(next(pairs))
print(list(pairs))
print(list(pairs))
```

输出为

```text
(640, 480)
[(800, 600), (1024, 768)]
[]
```

`next(pairs)` 只取出第一对。第一次 `list(pairs)` [接着取值](04-iterables-and-iterators.md#用列表收集剩余元素)，先得到 `(800, 600)`，再得到 `(1024, 768)`，把它们放进同一个列表。第二次 `list(pairs)` 用的是已经耗尽的迭代器，所以得到 `[]`。

> [!WARNING] 打印配对结果后循环没有输出
> 如果先用 `print(list(pairs))` 查看所有配对，再执行 `for width, height in pairs:`，循环体一次也不会执行。要反复查看和使用这批配对，可以一开始就写 `pairs = list(zip(widths, heights))`，把结果保存在列表里。

## 循环中修改列表元素

要给列表中的每个数加 1，可以先在循环中打印每次相加的结果。

```python
row = [10, 20]

for value in row:
    value = value + 1
    print(value)

print(row)
```

输出为

```text
11
21
[10, 20]
```

两次加法都算对了，为什么列表没有变化？

第一轮中，`for` 把 `row[0]` 取出来赋给 `value`。执行 `value = value + 1` 后，`value` 指向整数 11，`row[0]` 仍然是 10。第二轮开始时，`for` 又把 `row[1]` 赋给 `value`。

要把结果写回原来的位置，可以用[`enumerate`](#同时取得序号和元素)同时取得下标和元素。

```python
row = [10, 20]

for i, value in enumerate(row):
    row[i] = value + 1

print(row)
```

输出为

```text
[11, 21]
```

| 轮次 | 本轮的赋值 | 赋值后的 `row` |
| :--- | :--- | :--- |
| 第一轮 | `row[0] = 10 + 1` | `[11, 20]` |
| 第二轮 | `row[1] = 20 + 1` | `[11, 21]` |

两段程序的加法相同。要判断结果留在哪里，关键是看等号左侧写的是 `value` 还是 `row[i]`。

## 小结

<div class="markdown-quick-reference">

### 取序号与配对

[解包赋值](#解包赋值) · [每轮解包](#每轮给两个变量赋值) · [序号](#同时取得序号和元素) · [配对](#按位置配对)

设 `widths = [640, 800, 1024]`，`heights = [480, 600]`。下表列出循环中写在 `in` 右侧的表达式。

| 用途 | 写法 | 依次取到的值 |
| --- | --- | --- |
| 序号和宽度 | `enumerate(widths)` | `(0, 640)`、`(1, 800)`、`(2, 1024)` |
| 宽度和高度 | `zip(widths, heights)` | `(640, 480)`、`(800, 600)` |

**序号与下标**　`enumerate(widths, start=1)` 依次给出序号 1、2、3。第一个宽度仍是 `widths[0]`。

**按位置配对**　`zip` 默认在较短的序列用完时停止。要保留各对数据，可以用 `list(zip(widths, heights))`。

### 再次使用数据

[配对结果的取值进度](#配对结果的取值进度) · [循环中修改列表元素](#循环中修改列表元素)

**继续读取**　`pairs = zip(widths, heights)` 后，`next(pairs)` 取走第一对，`list(pairs)` 只收集余下的配对。

**循环变量**　对整数列表执行 `for i, value in enumerate(row):` 时，`value = value + 1` 只改变变量 `value` 的值。用 `row[i] = value + 1` 可以把结果写回下标 `i` 对应的位置。

</div>

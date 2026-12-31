---
title: 3.4 可迭代对象与迭代器
date: 2026-12-31
order: 4
---

# 3.4 可迭代对象与迭代器

## 用 iter 和 next 逐项取值

列表 `widths` 中有三个宽度。手动取出第一个，再把同一个迭代器交给 `for`，循环会从哪里开始？

```python
widths = [640, 800, 1024]
it = iter(widths)

print("先取", next(it))
for width in it:
    print("循环", width)

print(widths)
```

输出为

```text
先取 640
循环 800
循环 1024
[640, 800, 1024]
```

逐个取出元素的过程称为「迭代」（iteration）。可以放在 `for` 语句的 `in` 后面，供循环逐个取值的对象称为「可迭代对象」（iterable）。前面学过的列表、元组、字符串、字典和集合都可以迭代。

`iter(widths)` 为这次遍历创建了一个「迭代器」（iterator），这里用变量 `it` 保存它。迭代器记着下一次该从哪里取值。`next` 每次向迭代器要一个元素。

1. 刚创建 `it` 时，还没有取出任何元素。
2. `next(it)` 取出 `640`。下一次再从 `it` 取值，就会得到 `800`。
3. `for width in it:` 接着从这个迭代器中取值，所以循环只执行两轮，`width` 依次得到 `800` 和 `1024`。

**取值改变了迭代器的进度，列表里的三个元素都还在。** 列表本身没有记录这次读到了哪里，直接调用 `next(widths)` 会引发 `TypeError`。

### 重新开始与接着取值

把 `iter` 和 `next` 写在一起时，先看传给 `iter` 的是什么。

```python
widths = [640, 800, 1024]

print(next(iter(widths)))
print(next(iter(widths)))

it = iter(widths)
print(next(it))
print(next(it))
```

输出为

```text
640
640
640
800
```

前两次打印时，Python 都先执行 `iter(widths)`。列表每次都会给出一个新的迭代器，两个迭代器各取一次，取到的都是第一个元素 `640`。

后两次打印共用同一个迭代器 `it`，连续取两次，依次得到 `640` 和 `800`。

[遍历列表](02-for-and-range.md#遍历列表)时，`for width in widths:` 会先调用 `iter(widths)`。如果写成 `for width in it:`，循环同样会先调用 `iter(it)`。**对迭代器本身调用 `iter`，得到的还是它自己。** 因此，开头的循环从 `800` 接着读。

## 用列表收集剩余元素

[创建列表](../02-sequences-and-containers/01-lists-and-tuples.md#用已有数据创建列表和元组)时，`list` 会逐个取出传给它的对象所提供的元素。把开头的 `for` 循环换成 `list(it)`，观察同一个迭代器的取值进度。

```python
widths = [640, 800, 1024]
it = iter(widths)

print(next(it))
print(list(it))
print(list(it))
print(list(widths))
```

输出为

```text
640
[800, 1024]
[]
[640, 800, 1024]
```

| 本次调用 | 从哪里开始 | 取出了什么 |
| --- | --- | --- |
| `next(it)` | `it` 的第一项 | `640` |
| 第一次 `list(it)` | `it` 的第二项 | `800` 和 `1024` |
| 第二次 `list(it)` | `it` 已经用完 | 没有元素可取 |
| `list(widths)` | 列表提供的新迭代器的第一项 | 全部三个宽度 |

**`next(it)` 只取一项。它返回后，迭代器会停在当前位置，等下一次取值。** 第二行输出了两个宽度，是因为 `list(it)` 会反复取值，直到没有元素可取。外层的 `print` 接到的是已经建好的列表。

在这个例子里，单独看第一次 `list(it)` 的取值过程，可以把它展开成下面的循环。

```python
widths = [640, 800, 1024]
it = iter(widths)
first = next(it)

rest = []
for width in it:
    rest.append(width)

print(first, rest)
```

输出为

```text
640 [800, 1024]
```

`for` 每轮向 `it` 要一个元素，`append` 把取出的元素追加到 `rest`。两个写法都从 `800` 开始，读完 `1024` 后结束。

### 迭代器用完以后

迭代器已经没有元素可取时，称为「耗尽」。再执行 `next(it)` 会引发 `StopIteration`。`for` 和 `list` 遇到这个信号就正常结束。手动取值时可以给 `next` 指定默认值，例如 `next(it, None)` 会在耗尽后返回 `None`。

## 用迭代结果计算和排序

取出的数也可以直接用于计算。`sum` 求和，`min` 和 `max` 分别找出最小值和最大值，`sorted` 把元素排好序后返回一个新列表。

```python
widths = [800, 640, 1024]
it = iter(widths)

print(next(it))
print(sum(it))
print(list(it))
print(sorted(widths))
print(widths)
```

输出为

```text
800
1664
[]
[640, 800, 1024]
[800, 640, 1024]
```

`sum(it)` 接着取出 `640` 和 `1024`，把它们相加，得到 `1664`。再调用 `list(it)` 已经取不到元素。`sorted(widths)` 从原列表的第一项开始读取，返回从小到大排列的新列表，原列表的顺序保持不变。

> [!PRACTICE] 对同一批结果做多次计算
> 如果手里只有一个迭代器，又需要对同一批数分别求和、求最大值，可以先用 `values = list(it)` 保存结果，再分别调用 `sum(values)` 和 `max(values)`。直接依次调用 `sum(it)` 和 `max(it)`，后一次会因为没有元素可取而引发 `ValueError`。

## 小结

<div class="markdown-quick-reference">

### 从头读取与继续读取

[逐项取值](#用-iter-和-next-逐项取值) · [重新开始与接着取值](#重新开始与接着取值) · [收集余下的元素](#用列表收集剩余元素) · [迭代器用完以后](#迭代器用完以后)

设 `widths = [640, 800, 1024]`，`it = iter(widths)`。下表各行从上到下连续执行。

| 用途 | 写法 | 结果 |
| --- | --- | --- |
| 取第一个元素 | `next(it)` | `640` |
| 另起一次遍历 | `next(iter(widths))` | `640`，不影响 `it` |
| 接着取 | `next(it)` | `800` |
| 收集余下的元素 | `list(it)` | `[1024]` |
| 再次收集 | `list(it)` | `[]` |
| 耗尽后取默认值 | `next(it, None)` | `None` |
| 耗尽后直接取值 | `next(it)` | 引发 `StopIteration` |

### 计算与排序

[用迭代结果计算和排序](#用迭代结果计算和排序)

设 `a = [800, 640, 1024]`。下表每次都从列表开头读取，`a` 保持不变。

| 用途 | 写法 | 返回值 |
| --- | --- | --- |
| 求和 | `sum(a)` | `2464` |
| 最小值 | `min(a)` | `640` |
| 最大值 | `max(a)` | `1024` |
| 从小到大排序 | `sorted(a)` | `[640, 800, 1024]` |

**空输入**　`sum([])` 返回 `0`，`sorted([])` 返回 `[]`。未指定默认值时，`min([])` 和 `max([])` 会引发 `ValueError`。

</div>

---
title: 3.6 推导式与生成器表达式
date: 2026-12-31
order: 6
---

# 3.6 推导式与生成器表达式

## 列表推导式

现在要找出所有不小于 800 的宽度，按原来的顺序存进一个新列表。

```python
widths = [640, 800, 1024]
wide = []

for width in widths:
    if width >= 800:
        wide.append(width)

print(wide)
```

输出为

```text
[800, 1024]
```

用循环逐个收集结果时，可以把创建列表、筛选元素和追加结果写成一个表达式，称为「列表推导式」（list comprehension）。

```python
widths = [640, 800, 1024]
wide = [
    width
    for width in widths
    if width >= 800
]

print(wide)
```

输出为

```text
[800, 1024]
```

方括号里的三行可以连写成 `[width for width in widths if width >= 800]`。原来要写的 `wide = []` 和 `wide.append(...)` 到哪里去了？

**列表推导式会自动创建一个新列表。每轮通过筛选后，Python 计算最前面的表达式，把结果追加到这个列表里。** 对照普通循环，按执行顺序读这三行。

1. `for width in widths` 逐个取值。`for` 后面的 `width` 是循环变量，接收本轮取出的元素。
2. `if width >= 800` 筛选元素。条件不成立就跳过本轮。
3. 最前面的 `width` 是要收集的值，对应 `wide.append(width)` 括号里的内容。直接写变量名，就把它当前的值原样放进新列表。

| 本轮的 `width` | 是否达标 | 已收集的元素 |
| --- | --- | --- |
| `640` | `False` | `[]` |
| `800` | `True` | `[800]` |
| `1024` | `True` | `[800, 1024]` |

第一轮确实取到了 `640`，只是没把它放进新列表。三轮结束后，整个推导式的值是 `[800, 1024]`，这时才把新列表赋给 `wide`。

> [!IMPORTANT] 推导式中变量的作用范围
> 普通的 `for` 循环执行完上面三轮后，变量 `width` 还保留着最后一次取到的 `1024`。列表推导式中的循环变量只在推导式内部使用。外面若已有同名的 `width`，它的值保持不变。

### 每个元素生成一个结果

如果要给每个宽度加上单位，可以把最前面的 `width` 换成一个 [f 字符串](../02-sequences-and-containers/03-strings-and-formatting.md#格式化字符串)，同时去掉筛选条件。

```python
widths = [640, 800, 1024]
labels = [
    f"{width}px"
    for width in widths
]

print(labels)
print(widths)
```

输出为

```text
['640px', '800px', '1024px']
[640, 800, 1024]
```

第一轮，`for width in widths` 把整数 `640` 赋给 `width`，`f"{width}px"` 得到字符串 `"640px"`。最后得到的是一个由字符串组成的新列表，原列表中仍然是整数。

### 筛选元素与选择结果

如果要给每个宽度做一个标记，达到 800 像素记作 `1`，未达到记作 `0`，那么每个输入都要保留一个位置。这时 `if` 的位置也会发生变化。

```python
widths = [640, 800, 1024]
labels = [
    1 if width >= 800 else 0
    for width in widths
]

print(labels)
```

输出为

```text
[0, 1, 1]
```

`1 if width >= 800 else 0` 整体是一个[条件表达式](01-conditions-and-logic.md#按条件选择一个值)。展开成普通循环，循环体就是 `labels.append(1 if width >= 800 else 0)`。每轮都会追加一个数，条件成立时追加 `1`，否则追加 `0`。

**写在 `for` 后面的 `if` 决定这一轮是否加入元素。写在 `for` 前面的 `if … else …` 决定这一轮加入哪个值。** 对于 `640`，前面的筛选写法跳过了这一轮，这里的写法则在第一个位置留下了 `0`。

### 两层循环

[嵌套循环](03-while-and-loop-control.md#嵌套循环)也可以写进推导式。例如，下面把两组宽度依次放进同一个列表。

```python
groups = [[640, 800], [1024]]
widths = [
    width
    for group in groups
    for width in group
]

print(widths)
```

输出为

```text
[640, 800, 1024]
```

把两个 `for` 按原来的顺序写成外层和内层循环，再把最前面的 `width` 放进 `append` 的括号里，就能看清每次追加了什么。

```python
groups = [[640, 800], [1024]]
widths = []

for group in groups:
    for width in group:
        widths.append(width)

print(widths)
```

输出为

```text
[640, 800, 1024]
```

两个 `for` 都负责取值，这里没有筛选条件。外层先取出 `[640, 800]`，内层依次追加 `640` 和 `800`。外层再取出 `[1024]`，内层追加 `1024`。**外层循环执行了两次，内层循环共执行了三次，所以新列表有三个元素。**

如果只写 `[group for group in groups]`，每次放进去的就是一整组，得到 `[[640, 800], [1024]]`。

## 字典与集合推导式

[第 2.4 节](../02-sequences-and-containers/04-dictionaries-and-sets.md#统计不同的图像尺寸)用字典 `sizes` 按文件名记录图像尺寸。现在只关心宽度。要保留文件名和宽度的对应关系，可以生成字典。要统计有几种不同的宽度，可以生成集合。

```python
sizes = {
    "Cat.JPG": (1024, 768),
    "Dog.JPG": (640, 480),
    "Fox.JPG": (640, 360),
}

by_name = {
    name: size[0]
    for name, size in sizes.items()
}
widths = {
    size[0]
    for size in sizes.values()
}

for name, width in by_name.items():
    print(name, width)
print(len(widths))
```

输出为

```text
Cat.JPG 1024
Dog.JPG 640
Fox.JPG 640
2
```

直接遍历字典 `sizes`，每轮取到一个键。这里用 [`sizes.items()`](../02-sequences-and-containers/04-dictionaries-and-sets.md#查看键和值) 同时取出键和值。第一轮取到 `("Cat.JPG", (1024, 768))`，按位置[解包](05-unpacking-and-pairing.md#每轮给两个变量赋值)后，`name` 是 `"Cat.JPG"`，`size` 是整个元组 `(1024, 768)`。

「字典推导式」（dict comprehension）开头的 `name: size[0]` 给出一个键值对。第一轮把 `"Cat.JPG": 1024` 写入新字典。后两轮得到的宽度都是 `640`，文件名不同，所以两项都会保留。如果几轮给出的键相同，后面的值会覆盖前面的值。

「集合推导式」（set comprehension）开头只有一个表达式 `size[0]`。`sizes.values()` 依次给出三个尺寸元组，取出的宽度依次是 `1024`、`640`、`640`。集合只保留两个不同的宽度，所以最后输出 `2`。

## 生成器表达式

回到开头筛选宽度的例子。把列表推导式外层的方括号换成圆括号，就得到「生成器表达式」（generator expression）。两种写法筛选的条件相同，区别在于什么时候计算结果。

```python
widths = [640, 800, 1024]
wide_list = [width for width in widths if width >= 800]
wide = (width for width in widths if width >= 800)

print(wide_list)
print(next(wide))
print(list(wide))
print(list(wide))
```

输出为

```text
[800, 1024]
800
[1024]
[]
```

执行到第一条 `print` 之前，`wide_list` 已经保存了全部结果 `[800, 1024]`。`wide` 则是一个「生成器」（generator）。创建它时，Python 已经取得 `widths` 的迭代器，还没有检查第一个宽度。

生成器也是[迭代器](04-iterables-and-iterators.md#用-iter-和-next-逐项取值)。每次向它取值，它才继续执行。

1. `next(wide)` 先检查 `640`，它不满足条件。继续检查 `800`，条件成立，返回 `800` 后暂停。
2. 第一次 `list(wide)` 会[取完剩余的结果](04-iterables-and-iterators.md#用列表收集剩余元素)。这时只剩 `1024` 有待检查，它满足条件，所以得到 `[1024]`。
3. 第二次 `list(wide)` 已经取不到元素，得到 `[]`。

**一次 `next` 取的是一个结果。为了得到这个结果，生成器可能要检查多个元素。**

### 逐个求和

如果只关心所有达标宽度的和，可以把生成器表达式直接交给 [`sum`](04-iterables-and-iterators.md#用迭代结果计算和排序)。

```python
widths = [640, 800, 1024]
total = sum(width for width in widths if width >= 800)
print(total)
```

输出为

```text
1824
```

`sum` 依次取得 `800` 和 `1024` 并相加。生成器表达式是这次调用唯一的参数，所以可以省去它外面额外的一对圆括号。整个过程无须先保存列表 `[800, 1024]`。

> [!PRACTICE] 选择保存结果的方式
> 需要反复遍历、按下标取值或随时查看长度时，用列表保存结果。只打算逐个处理一遍，或找到前几个结果就可以停下时，用生成器可以省去保存完整结果列表的空间。

## 小结

<div class="markdown-quick-reference">

### 生成列表

[列表推导式](#列表推导式) · [每个元素生成一个结果](#每个元素生成一个结果) · [筛选元素与选择结果](#筛选元素与选择结果) · [两层循环](#两层循环)

设 `widths = [640, 800, 1024]`。表中的 `w` 表示当前宽度。先读 `for`，有筛选条件时再读 `if`，最后计算开头的表达式。

| 用途 | 写法 | 结果 |
| --- | --- | --- |
| 筛选 | `[w for w in widths if w >= 800]` | `[800, 1024]` |
| 逐项判断 | `[w >= 800 for w in widths]` | `[False, True, True]` |
| 逐项标记 | `[1 if w >= 800 else 0 for w in widths]` | `[0, 1, 1]` |

**展开成循环**　把 `result = [x for row in rows for x in row]` 展开时，先写 `result = []`，再按顺序写两层循环。最前面的 `x` 对应内层循环里的 `result.append(x)`，每次追加一个元素。

### 选择结果类型

[字典与集合推导式](#字典与集合推导式) · [生成器表达式](#生成器表达式) · [逐个求和](#逐个求和)

**字典与集合**　`{键: 值 for 变量 in 数据}` 建立字典，同一个键保留最后写入的值。`{表达式 for 变量 in 数据}` 建立集合，相同的元素只保留一份。

**计算时机**　`[w for w in widths]` 立即收集全部结果。`(w for w in widths)` 得到生成器，取值时才逐个给出结果。`next` 取下一个结果，`list` 收集剩余结果，`sum` 累加剩余的数。生成器耗尽后不能从头再读。

</div>

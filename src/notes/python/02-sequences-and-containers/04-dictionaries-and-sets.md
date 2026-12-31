---
title: 2.4 字典与集合
date: 2026-12-31
order: 4
---

# 2.4 字典与集合

[上一节](03-strings-and-formatting.md#从一行记录生成说明)从一行记录中读出了文件名 `"Cat.JPG"`、宽度 `1024` 和高度 `768`。把每张图像的尺寸写成一个元组，依次放进列表 `sizes`，就能用 `sizes[0]` 取出第一张图像的尺寸。

如果只知道文件名，怎样查到对应的尺寸？

## 按键取值

Python 的「字典」（dict）可以把每个文件名和它对应的尺寸存成一项。

```python
sizes = {
    "Cat.JPG": (1024, 768),
    "Dog.JPG": (640, 480),
}

name = "Cat.JPG"
print(sizes[name])
print(sizes[name][0])
```

输出为

```text
(1024, 768)
1024
```

字典写在花括号 `{}` 里。每一项用冒号把「键」（key）和「值」（value）隔开，合起来称为一个「键值对」（key-value pair）。各项之间用逗号分隔。

在 `"Cat.JPG": (1024, 768)` 这一项里，冒号左边的文件名是键，右边的元组是值。给定文件名，就能查到对应的尺寸。

`sizes[name][0]` 用了两次方括号。沿用[连续索引](02-indexing-and-slicing.md#连续索引)的读法，从左往右分两步看。

1. `sizes[name]` 中的 `name` 是变量。代入它的值，就得到 `sizes["Cat.JPG"]`，查到的值是元组 `(1024, 768)`。
2. 再对这个元组取下标 `0`，得到宽度 `1024`。

> [!IMPORTANT] 方括号里写键还是下标
> 对列表和元组，`[0]` 取第一个元素。对字典，`[0]` 查找整数键 `0`。上面的 `sizes` 只有两个字符串键，执行 `sizes[0]` 会引发 `KeyError`，表示找不到这个键。

## 字典的增删与修改

除了用文件名查尺寸，还可以用 `"width"` 和 `"height"` 分别记录一张图像的宽度和高度。

用 `{}` 创建空字典。执行 `info[key] = value` 时，如果键还不存在，就添加一项。如果键已经存在，就替换它对应的值。

```python
info = {}
info["width"] = 800
info["height"] = 768
print(info)

info["width"] = 1024
print(info)
print(len(info))
```

输出为

```text
{'width': 800, 'height': 768}
{'width': 1024, 'height': 768}
2
```

创建空字典后，先后添加了 `"width"` 和 `"height"` 两个键。再次给 `info["width"]` 赋值时，原来的 `800` 被替换成 `1024`。`len(info)` 统计键值对的个数，所以结果仍然是 2。

**同一个字典里，每个键只保留一项，值可以重复。** 写成 `{"width": 800, "width": 1024}` 时，后一个值会覆盖前一个值。两张图像的尺寸相同则没有问题，只要它们用不同的文件名作键，就能分别查到。

如果一开始就知道各项的值，还可以用 `dict(width=1024, height=768)` 创建字典。这里用[关键字参数](../01-variables/03-function-calls-and-type-conversion.md#用参数名指定用途)传入两个值，参数名 `width` 和 `height` 分别成为字符串键 `"width"` 和 `"height"`。

[列表的 `pop` 方法](01-lists-and-tuples.md#删除并返回元素)可以按下标删除元素。字典的 `pop` 方法则要指明键，删除整项并返回这个键对应的值。

```python
info = dict(width=1024, height=768)
height = info.pop("height")

print(height)
print(info)
```

输出为

```text
768
{'width': 1024}
```

此时变量 `height` 保存着整数 `768`，字典里只剩下 `"width"` 这一项。再执行一次 `info.pop("height")` 会引发 `KeyError`。

## 查看键和值

字典的 `keys()`、`values()` 和 `items()` 分别提供所有的键、所有的值和所有的键值对。下面用 [`list`](01-lists-and-tuples.md#用已有数据创建列表和元组) 逐个取出各自提供的元素，分别组成三个列表。

```python
info = dict(width=1024, height=768)

print(list(info.keys()))
print(list(info.values()))
print(list(info.items()))
```

输出为

```text
['width', 'height']
[1024, 768]
[('width', 1024), ('height', 768)]
```

字典保留键的插入顺序。`"width"` 先加入，所以第一行的第一个键是 `'width'`，第二行的第一个值是 `1024`。第三行里，`items()` 把每一对键和值放在同一个元组里，键在前，值在后。

这三个方法返回的都是字典的「视图」（view）。字典有了变化，视图也会随之更新。用 `list` 取出的键列表则保留了当时的内容。

```python
info = {"width": 1024}
keys = info.keys()
names = list(keys)

info["height"] = 768
print(names)
print(list(keys))
```

输出为

```text
['width']
['width', 'height']
```

`names` 在添加 `"height"` 之前就已经建好。最后一行才从视图 `keys` 创建列表，这时字典里已经有两个键了。

## 判断键是否存在

`x in d` 用来判断字典 `d` 中有没有键 `x`。判断成立时得到 `True`，不成立时得到 `False`。这两个值称为「布尔值」（bool）。

```python
info = {"width": 1024}

print("width" in info)
print(1024 in info)
print(1024 in info.values())
```

输出为

```text
True
False
True
```

**直接对字典用 `in`，查的是键。** `1024` 是 `"width"` 对应的值，所以第二行输出 `False`。第三行把查找范围换成 `info.values()`，就能找到 `1024`。要判断一个键是否不存在，可以写 `"unit" not in info`，这里的结果是 `True`。

### 缺少键时的默认值

有些记录会在 `"unit"` 一项中注明尺寸单位。约定未注明时按像素计算，单位写作 `"px"`。这时可以给 `get` 方法指定一个默认值。

```python
info = {"width": 1024}

print(info.get("width", 0))
print(info.get("unit"))
print(info.get("unit", "px"))
print("unit" in info)
```

输出为

```text
1024
None
px
False
```

`get` 的第一个参数是要查的键。查到 `"width"` 时，直接返回它对应的 `1024`。查不到 `"unit"` 时，省略第二个参数就返回 `None`，给出第二个参数就返回指定的 `"px"`。

最后一行仍然输出 `False`。**`get` 返回默认值时，不会把这个键值对写进字典。**

如果字典中已有 `"unit"` 这个键，值恰好是 `None`，那么 `info.get("unit", "px")` 也会返回 `None`。默认值只在缺少键时才起作用。

> [!PRACTICE] 区分必填项与可选项
> 计算像素总数需要宽度。用 `info["width"]` 取值，缺少宽度时就会引发 `KeyError`。若改用 `info.get("width", 0)`，程序会把缺失的宽度当成 0，算出 0 个像素，反而难以发现记录有误。单位有明确的默认约定，适合用 `get`。

## 集合与去重

一份清单里有三条记录，其中两条写着同一个文件名。要知道一共出现过几个不同的文件名，可以用「集合」（set）。

```python
names = ["Cat.JPG", "Dog.JPG"]
names.append("Cat.JPG")
files = set(names)

print(len(names))
print(len(files))
print("Cat.JPG" in files)
```

输出为

```text
3
2
True
```

**集合只保留互不相同的元素。** `set(names)` 用列表中的元素创建一个集合。`"Cat.JPG"` 在列表里出现两次，在集合里只占一项，所以列表长度是 3，集合大小是 2。原列表没有变化。

也可以把元素直接写在花括号里，用逗号分隔。`{"Cat.JPG", "Dog.JPG"}` 就是上面的集合。用 `in` 可以判断某个文件名是否在集合里。

**集合没有规定元素的先后顺序。** 打印集合时，两个文件名的显示顺序可能和写入顺序不同。集合也不支持按位置取值，`files[0]` 会引发 `TypeError`。

> [!WARNING] 单个文件名与一串字符
> `{"Cat.JPG"}` 把整个文件名作为一个元素。`set("Cat.JPG")` 会逐个取出字符串中的字符，得到七个不同的字符。写成 `set(["Cat.JPG"])` 时，`set` 从列表中取元素，取到的就是整个文件名。

### 添加和移除元素

`{}` 已经用来表示空字典，创建空集合要写 `set()`。下面用集合 `done` 记录已经处理过的文件名。

```python
done = set()
done.add("Cat.JPG")
done.add("Cat.JPG")
print(len(done))

done.discard("Cat.JPG")
print("Cat.JPG" in done)
```

输出为

```text
1
False
```

第一次 `add` 把文件名加入集合。第二次添加同一个文件名，集合里仍然只有一个元素。`discard` 将它移除，集合就空了。

`add` 和 `discard` 都直接修改集合，返回 `None`。元素已经不存在时，再执行一次 `discard` 也不会报错。如果改用 `remove` 删除一个不存在的元素，则会引发 `KeyError`。

## 集合运算

一份清单列出计划处理的文件，另一份记录已经处理的文件。两份清单都有两个文件名，是否就说明计划中的文件都处理完了？

```python
planned = {"Cat.JPG", "Dog.JPG"}
done = {"Dog.JPG", "Fox.JPG"}

print(planned - done)
print(done - planned)
print(planned & done)
print(len(planned | done))
```

输出为

```text
{'Cat.JPG'}
{'Fox.JPG'}
{'Dog.JPG'}
3
```

- `planned - done` 取「差集」，留下计划中有、已处理记录中没有的文件，`Cat.JPG` 还没处理。
- `done - planned` 交换了左右两边，找出已经处理、却不在计划中的 `Fox.JPG`。
- `planned & done` 取「交集」，两边都有的文件只有 `Dog.JPG`。
- `planned | done` 取「并集」，把两边出现过的文件名合在一起。`Dog.JPG` 只算一次，共有三个不同的文件名。

这三种运算都得到新的集合，`planned` 和 `done` 的内容保持不变。

## 统计不同的图像尺寸

回到开头的字典。三张图像中有两张尺寸相同，怎样分别统计有几个文件名、几种尺寸？

```python
sizes = {
    "Cat.JPG": (1024, 768),
    "Dog.JPG": (640, 480),
    "Fox.JPG": (640, 480),
}

files = set(sizes)
distinct_sizes = set(sizes.values())

print(len(files))
print(len(distinct_sizes))
print((640, 480) in distinct_sizes)
```

输出为

```text
3
2
True
```

`set(sizes)` 取出字典的三个键。键本来就互不重复，只想知道文件名的个数，直接写 `len(sizes)` 即可。

`set(sizes.values())` 取出字典里的尺寸。每个元组作为一个完整的元素加入集合，`(640, 480)` 出现两次也只保留一份。最后一行查找的同样是一整对宽度和高度。

> [!TIP] 检查尺寸的类型
> 字符串、整数和由整数构成的元组都能用作字典的键或集合的元素。列表、字典和 `set` 都不能。若 `set(sizes.values())` 提示 `TypeError: unhashable type: 'list'`，说明有列表被当作集合元素。检查尺寸是否写成了 `[640, 480]`，可以改用元组 `(640, 480)`。

## 小结

<div class="markdown-quick-reference">

### 按键读写字典

[按键取值](#按键取值) · [字典的增删与修改](#字典的增删与修改) · [缺少键时的默认值](#缺少键时的默认值)

各行独立执行，初始字典都是 `info = {"width": 1024}`。

| 用途 | 写法 | 结果 |
| --- | --- | --- |
| 取值 | `info["width"]` | `1024` |
| 读取缺失的键 | `info["unit"]` | 引发 `KeyError` |
| 允许缺失 | `info.get("unit")` | `None` |
| 指定默认值 | `info.get("unit", "px")` | 返回 `"px"`，字典不变 |
| 添加一项 | `info["height"] = 768` | 字典增至两项 |
| 替换值 | `info["width"] = 800` | 宽度变为 `800`，仍有一项 |
| 删除一项 | `info.pop("width")` | 返回 `1024`，字典变为 `{}` |

### 查键、值与键值对

[查看键和值](#查看键和值) · [判断键是否存在](#判断键是否存在)

设 `info = {"width": 1024}`。直接对字典用 `in` 查找键，用 `values()` 可以查找值。

| 用途 | 写法 | 结果 |
| --- | --- | --- |
| 查键 | `"width" in info` | `True` |
| 查整数键 | `1024 in info` | `False` |
| 查值 | `1024 in info.values()` | `True` |
| 列出键 | `list(info.keys())` | `["width"]` |
| 列出值 | `list(info.values())` | `[1024]` |
| 列出键值对 | `list(info.items())` | `[("width", 1024)]` |

### 去重与集合运算

[集合与去重](#集合与去重) · [添加和移除元素](#添加和移除元素) · [集合运算](#集合运算) · [统计不同的图像尺寸](#统计不同的图像尺寸)

**创建与修改**　`{}` 是空字典，`set()` 是空集合。`s.add(x)` 加入元素，重复添加只保留一份。`s.discard(x)` 移除元素，元素不存在时不报错。

**去重**　对文件名列表 `names`，`len(set(names))` 统计不同文件名的个数。对按文件名记录尺寸的字典 `sizes`，`set(sizes)` 收集文件名，`set(sizes.values())` 收集不同的尺寸元组。集合不支持下标和切片。

**运算**　对两个集合 `a` 和 `b`，`a - b` 取只在 `a` 中的元素，`a & b` 取两边共有的元素，`a | b` 取至少在一边出现的元素。

</div>

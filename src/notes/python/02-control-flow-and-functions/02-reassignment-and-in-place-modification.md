---
title: 2.2 重新赋值与原地修改
date: 2026-12-30
order: 2
---

# 2.2 重新赋值与原地修改

[第 1.2 节](../01-variables/02-indexing-and-slicing-lists-and-tuples.md#可变与不可变)讲过，元组一旦创建，其中的元素就不能替换。如果元组的第一个元素是列表，还能往这个列表里追加一个数吗？

## 元组中的列表

```python
a = ([10, 20], 30)
row = a[0]
row.append(40)

print(row)
print(a)
```

输出为

```text
[10, 20, 40]
([10, 20, 40], 30)
```

程序只调用了一次 [`append`](../01-variables/04-attributes-and-methods.md#在末尾追加元素)，为什么两行里都出现了 40？

执行 `row = a[0]` 时，Python 先取出元组中的第一个元素，再让变量名 `row` 指向这个[列表对象](../01-variables/04-attributes-and-methods.md#对象与属性)。我们把这种指向对象的关系称为「引用」（reference）。

**给变量赋值时，Python 不会自动复制右侧的对象。** 现在可以通过 `row` 和 `a[0]` 两种写法访问同一个列表。

`row.append(40)` 和 `a[0].append(40)` 都会把 40 追加到这个列表中。元组仍有两个元素，第一个位置仍然指向原来的列表。

如果把第三行改为 `a[0] = [10, 20, 40]`，程序就会在这一行引发 `TypeError`，后面的两行也不会执行。这次等号左侧是 `a[0]`，要求用一个新列表替换元组的第一个元素。

## 两个名字与一个列表

设 `row` 记录一行数据。我们打算把第一个数从 10 改成 99，事先写下 `saved = row`，希望保留原来的数据。

### 给变量重新赋值

```python
row = [10, 20]
saved = row
row = [99, 20]

print(row)
print(saved)
```

输出为

```text
[99, 20]
[10, 20]
```

第二行执行后，`row` 和 `saved` 都指向列表 `[10, 20]`。第三行先创建列表 `[99, 20]`，再把它赋给已有的变量 `row`。给已有变量再次赋值，称为「重新赋值」（reassignment）。

此时只有 `row` 指向新列表。`saved` 仍然指向原列表，所以第二行输出中还能看到 10。

### 修改列表中的元素

从相同的初始状态出发，只把第三行改为 `row[0] = 99`。

```python
row = [10, 20]
saved = row
row[0] = 99

print(row)
print(saved)
```

输出为

```text
[99, 20]
[99, 20]
```

这次等号左侧的 `row[0]` 指定了原列表中的一个位置。Python 把这个位置的元素换成 99，列表本身还是原来那个。直接改变已有对象的内容，称为「原地修改」（in-place modification）。

两段程序打印 `row` 的结果相同，差别在第二行输出。如[图 2.2.1](#fig-list-references)所示，`saved` 始终指向原列表。给 `row` 重新赋值后，原列表的首项仍是 10。原地修改后，原列表的首项已经变成 99。

<figure class="markdown-illustration" id="fig-list-references">
<div class="markdown-illustration-scroll" data-compact="square" role="region" aria-label="图 2.2.1　重新赋值与原地修改" tabindex="0">
<img src="/assets/notes/python/list-references.svg" width="810" height="210" alt="起初 row 和 saved 指向同一个列表。给 row 重新赋值后，saved 仍指向旧列表。原地修改后，两个名字都指向修改后的列表。">
</div>
<figcaption>图 2.2.1　每个方框表示一个列表，箭头从变量名指向列表。两种操作分别从同一个初始状态开始。</figcaption>
</figure>

> [!IMPORTANT] 判断赋值改了哪里
> `row = ...` 给名字 `row` 赋值。`row[i] = ...` 替换列表中的一个元素。通过其他名字访问同一个列表时，也能看到这次替换。

### 判断两个名字是否指向同一对象

两个列表打印出来都是 `[10, 20]`，怎样判断它们是不是同一个列表？

```python
row = [10, 20]
saved = row
other = [10, 20]

print(row == other)
print(row is other)
print(row is saved)
```

输出为

```text
True
False
True
```

比较这两个整数列表时，`==` 检查长度是否相同、对应位置的元素是否相等。`is` 检查两边是否指向**同一个对象**。

第一行和第三行各创建了一个列表，它们的内容相等。第二行的 `saved = row` 只给第一个列表多取了一个名字。

有些程序用内置函数 `id` 取得对象的「标识值」（identity）。这个整数在对象存在期间保持不变，同时存在的不同对象有不同的标识值。上例中，`id(row) == id(saved)` 和 `row is saved` 的结果都是 `True`。

> [!TIP] 检查操作前后是否为同一对象
> 在要检查的语句前写下 `before = row`，执行后用 `print(row is before)` 判断 `row` 是否仍指向原列表。结果为 `True` 时，列表里的元素仍有可能发生了变化。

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

要把结果写回原来的位置，可以用[上一节的 `enumerate`](01-conditionals-and-loops.md#同时取得序号和元素)同时取得下标和元素。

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

## 切片赋值与增强赋值

两个列表之间的 `+` 表示拼接。例如，`[10, 20] + [30]` 会创建一个新列表 `[10, 20, 30]`。下面比较三种把 30 加到末尾的写法。

### 把结果写回原列表

```python
row = [10, 20]
saved = row
row[:] = row + [30]

print(row)
print(saved)
```

输出为

```text
[10, 20, 30]
[10, 20, 30]
```

按[第 1.2 节的切片规则](../01-variables/02-indexing-and-slicing-lists-and-tuples.md#省略起点或终点)，`part = row[:]` 读取整个列表，得到一个新列表。这里的 `row[:]` 出现在等号左侧，指定要替换的范围。这种写法称为「切片赋值」（slice assignment）。

第三行分两步执行。

1. 先算右侧的 `row + [30]`，得到新列表 `[10, 20, 30]`。
2. 再把新列表里的三个元素写回左侧 `row[:]` 指定的范围，替换原来的两个元素。

原列表的长度从 2 变成了 3。`saved` 仍然指向它，所以也能读到 30。如果把第三行改成 `row = row + [30]`，`row` 就会指向拼接得到的新列表，`saved` 的内容仍是 `[10, 20]`。

### 对整数和列表使用增强赋值

[上一节](01-conditionals-and-loops.md#在循环中计数)用 `count += 1` 更新计数。像 `+=` 这样把运算和赋值写在一起的语句，称为「增强赋值」（augmented assignment）。

```python
count = 1
saved = count
count += 1

print(count, saved)
```

输出为

```text
2 1
```

整数不可变。这里 `count += 1` 和 `count = count + 1` 的效果相同。`count` 指向计算结果 2，`saved` 仍指向整数 1。

把 `+=` 用在列表上，再看 `saved` 能读到什么。

```python
row = [10, 20]
saved = row
row += [30]

print(row)
print(saved)
```

输出为

```text
[10, 20, 30]
[10, 20, 30]
```

对列表执行 `row += [30]`，会把右侧列表中的元素逐个追加到原列表末尾。

下表各行独立运行，每次先执行 `row = [10, 20]` 和 `saved = row`。执行第三行后，`row` 的内容都是 `[10, 20, 30]`。

| 第三行 | `saved` 的值 |
| :--- | :--- |
| `row = row + [30]` | `[10, 20]` |
| `row[:] = row + [30]` | `[10, 20, 30]` |
| `row += [30]` | `[10, 20, 30]` |

> [!WARNING] 改写列表的增强赋值
> 把 `row += [30]` 改成 `row = row + [30]`，只检查 `row` 会以为两种写法等价。再检查 `row is saved` 就能发现，前一种写法得到 `True`，后一种得到 `False`。

## 保留修改前的数据

### 保存每一轮的结果

每轮把 `row` 的第一个元素加 1，再把这一行放进列表 `history`。我们希望第一条记录保留 11，第二条记录保留 12。这里用 `for _ in range(2):` 重复两次，循环体用不到轮次。

```python
row = [10, 20]
history = []

for _ in range(2):
    row[0] += 1
    history.append(row)

print(history)
```

输出为

```text
[[12, 20], [12, 20]]
```

`row[0] += 1` 算出新的整数，再把它写回下标 0 的位置。第一次调用 `append` 时，`row` 的内容确实是 `[11, 20]`。此后 `history[0]` 和 `row` 指向同一个列表。

**第二轮刚执行完 `row[0] += 1`，第一条记录里的 11 就已经变成了 12。** 接下来的 `append` 又把同一个列表放到了 `history[1]`。

要保留当时的内容，可以在每次追加前调用列表的 `copy()` 方法。

```python
row = [10, 20]
history = []

for _ in range(2):
    row[0] += 1
    history.append(row.copy())

print(history)
```

输出为

```text
[[11, 20], [12, 20]]
```

每次调用 `row.copy()` 都会创建一个新列表。在这里写成 `history.append(row[:])` 也能得到同样的结果。

### 嵌套列表的浅拷贝

如果列表中的元素也是列表，调用一次 `copy()` 会复制到哪一层？

```python
rows = [[10, 20], [30, 40]]
saved = rows.copy()

rows[0][0] = 99
rows[1] = [50, 60]

print(rows)
print(saved)
```

输出为

```text
[[99, 20], [50, 60]]
[[99, 20], [30, 40]]
```

`rows.copy()` 创建了新的外层列表，两个外层列表中对应位置的元素仍然指向原来的对象。这种复制方式称为「浅拷贝」（shallow copy）。

- `rows[0][0] = 99` 先取出第一行，再替换这一行的第一个元素。两个外层列表共用这一行，所以都能读到 99。
- `rows[1] = [50, 60]` 直接替换 `rows` 中的第二行。`saved[1]` 仍然指向原来的 `[30, 40]`。

> [!PRACTICE] 按修改的位置复制列表
> 对于上面的两行数据，如果只替换整行，执行 `saved = rows.copy()` 就够了。如果还要改动第一行里的数字，在修改前再执行 `saved[0] = rows[0].copy()`。此后把 `rows[0][0]` 改成 99，`saved[0][0]` 仍为 10。

## 小结

<div class="markdown-quick-reference">

### 名字与对象

[元组中的列表](#元组中的列表) · [重新赋值](#给变量重新赋值) · [原地修改](#修改列表中的元素) · [相等与同一对象](#判断两个名字是否指向同一对象)

下表各行独立运行，每次先执行 `row = [10, 20]` 和 `saved = row`。

| 操作 | 写法 | 执行后的 `saved` |
| --- | --- | --- |
| 重新赋值 | `row = [99, 20]` | `[10, 20]` |
| 替换元素 | `row[0] = 99` | `[99, 20]` |
| 替换整段 | `row[:] = [99, 20]` | `[99, 20]` |

**比较列表**　`a == b` 比较列表的内容，`a is b` 判断两个名字是否指向同一个列表。

**元组中的列表**　设 `a = ([10, 20], 30)`。`a[0].append(40)` 修改其中的列表。`a[0] = [10, 20, 40]` 尝试替换元组元素，会引发 `TypeError`。

### 写回原列表

[循环中修改元素](#循环中修改列表元素) · [切片赋值](#把结果写回原列表) · [增强赋值](#对整数和列表使用增强赋值)

**循环变量**　对整数列表执行 `for i, value in enumerate(row):` 时，`value = value + 1` 只改变变量 `value` 的值。用 `row[i] = value + 1` 可以把结果写回下标 `i` 对应的位置。

**列表拼接**　`row = row + [30]` 让 `row` 指向新列表。`row[:] = row + [30]` 把拼接结果写回原列表。`row += [30]` 直接扩展原列表。

### 保存副本

[保存每轮结果](#保存每一轮的结果) · [嵌套列表](#嵌套列表的浅拷贝)

设 `rows = [[10, 20], [30, 40]]`，下表各行独立运行。

| 操作 | 写法 | 仍然共用的对象 |
| --- | --- | --- |
| 直接赋值 | `saved = rows` | 外层列表和两行 |
| 浅拷贝 | `saved = rows.copy()` | 两行 |
| 完整切片 | `saved = rows[:]` | 两行 |

**逐轮记录**　反复修改同一个整数列表时，用 `history.append(row.copy())` 保存每轮的内容。`history.append(row)` 会让多条记录指向同一个列表。

</div>

---
title: 1.4 属性与方法
date: 2026-12-28
order: 4
---

# 1.4 属性与方法

一张照片的文件名是 `Cat.JPG`。要取出扩展名并将其中的字母转成小写，可以这样写。

```python
from pathlib import Path

path = Path("images/Cat.JPG")
print(path.suffix)
print(path.suffix.lower())
```

输出为

```text
.JPG
.jpg
```

两条输出语句最外层的圆括号都用来调用 `print`。再看括号里面，`path.suffix` 可以直接取出扩展名，`lower` 后面却还有一对空括号。这对括号起什么作用？

## 对象与属性

Python 用「对象」（object）表示数据。前面见过的整数、字符串、列表和元组都是对象。对象的类型决定了它支持哪些操作。

开头的程序从标准库的 `pathlib` 模块中导入了表示路径的类型 `Path`。`Path("images/Cat.JPG")` 创建了一个路径对象，表示 `images` 文件夹下的 `Cat.JPG`。这里只处理路径，电脑上不需要有这张照片。

对象可以提供一些按名称访问的值，称为「属性」（attribute）。读取属性时，在对象后面写一个句点，再写属性名。

对于上面的 `path`，可以分别读取文件名和扩展名。

| 表达式 | 含义 | 值 |
| :--- | :--- | :--- |
| `path.name` | 文件名，包含扩展名 | `"Cat.JPG"` |
| `path.suffix` | 扩展名，包含开头的点 | `".JPG"` |

`path.suffix` 求值得到一个字符串。写在 `path` 后面的句点用于访问属性，写在 `".JPG"` 引号里的点则是字符串的第一个字符。

[上一节](03-module-imports-and-function-calls.md#模块与函数)的 `math.prod` 也用到了属性访问。模块同样是对象，从 `math` 读出名为 `prod` 的属性，得到的是一个函数。

## 方法调用

字符串提供了将字母转成小写的操作 `lower`。像这样与对象关联、调用时作用于该对象的函数，称为「方法」（method）。

```python
suffix = ".JPG"
result = suffix.lower()

print(result)
print(suffix)
```

输出为

```text
.jpg
.JPG
```

`math.prod(size)` 和 `suffix.lower()` 都有句点和圆括号。前者调用模块中的函数，要处理的数据由参数 `size` 给出。后者调用字符串的方法，句点左边的 `suffix` 已经指明了要处理的字符串，括号里不用再写一遍 `suffix`。

字符串和[元组](02-indexing-and-slicing-lists-and-tuples.md#可变与不可变)一样不可变。`lower()` 返回转换后的字符串 `".jpg"`，原字符串 `".JPG"` 保持不变。

### 取得方法与调用方法

和[函数](03-module-imports-and-function-calls.md#函数与返回值)一样，方法也可以先赋给变量，稍后再调用。

```python
suffix = ".JPG"
to_lower = suffix.lower
print(to_lower())
```

第二行的 `suffix.lower` 取得了与字符串 `".JPG"` 关联的方法。此时还没有转换大小写。第三行的 `to_lower()` 才执行转换，所以程序输出 `.jpg`。

> [!IMPORTANT] 句点与圆括号的作用
> `对象.属性名` 按名称取值，取到的值也可以是方法。`suffix.lower` 取得方法，`suffix.lower()` 调用方法。即使无须传入参数，调用时也要保留圆括号。

反过来，给 `path.suffix` 加上圆括号，写成 `path.suffix()`，Python 就会尝试调用刚取得的字符串 `".JPG"`。字符串不能调用，因此会引发 `TypeError`。

同样的区别也出现在[《深度学习》的数据操作](../../deep-learning/01-preliminaries/01-data-manipulation.md#形状)中。对于 PyTorch 张量 `x`，`x.shape` 直接读出形状，`x.numel` 取得方法，`x.numel()` 才返回元素总数。

## 连续使用句点

**连续使用句点时，每一步都从上一步得到的对象上取值。** 在 `path.suffix.lower()` 中，第二个句点左边的表达式是整个 `path.suffix`。把它拆开来写，便能看清每一步处理的对象。

```python
from pathlib import Path

path = Path("images/Cat.JPG")
suffix = path.suffix
result = suffix.lower()
print(result)
```

先从路径对象中取出字符串 `".JPG"`，再调用这个字符串的 `lower` 方法，最后输出 `.jpg`。

只改变第一个句点后面的属性名，就可以改变转换的范围。

| 表达式 | 调用方法的对象 | 返回值 |
| :--- | :--- | :--- |
| `path.suffix.lower()` | `".JPG"` | `".jpg"` |
| `path.name.lower()` | `"Cat.JPG"` | `"cat.jpg"` |

若直接写 `path.lower()`，Python 就会在路径对象上查找 `lower`。路径对象没有这个属性，因而引发 `AttributeError`。这次在查找方法时就已出错，还没有执行到调用这一步。

> [!TIP] 检查句点左边的对象
> 如果 `path.name.suffix` 引发 `AttributeError`，先用 `print(path.name)` 查看第二个句点左边的值，再用内置函数 `type` 查看它的类型。
>
> 在本例中，`print(path.name)` 输出 `Cat.JPG`，`print(type(path.name))` 输出 `<class 'str'>`。`str` 表明文件名已经是字符串。要取得扩展名，应直接从路径对象读取 `path.suffix`。

## 方法的返回值与列表的变化

第 1.2 节用列表 `widths` 记录多张图像的宽度。列表可以修改。调用它的方法时，除了看方法返回什么，还要看列表中的元素有没有变化。

### 在末尾追加元素

前两张图像的宽度分别为 640 和 800。第三张图像的宽度为 1024，可以用列表的 `append` 方法把它加到末尾。

```python
widths = [640, 800]
result = widths.append(1024)

print(widths)
print(result)
```

输出为

```text
[640, 800, 1024]
None
```

`widths.append(1024)` 中，句点左边的 `widths` 指明要修改哪个列表，括号里的 `1024` 指明要追加哪个元素。

执行第二行时，`append` 先把 1024 加到原列表末尾，再返回 `None`。赋给 `result` 的是这个返回值。

> [!WARNING] 将返回值赋回列表变量
> 执行 `widths = widths.append(1024)` 时，Python 先把 1024 追加到原列表，再把返回值 `None` 赋给 `widths`。要继续用 `widths` 访问追加后的列表，单独写 `widths.append(1024)` 即可。

### 删除并返回元素

列表的 `pop` 方法会删除一个元素，并把被删除的元素作为返回值。括号里可以写要删除的元素的下标，省略下标时删除最后一个元素。

```python
widths = [640, 800, 1024]
removed = widths.pop()

print(removed)
print(widths)
```

输出为

```text
1024
[640, 800]
```

如果将第二行改为 `removed = widths.pop(0)`，从头运行，删除的就是下标为 0 的元素。此时 `removed` 得到 640，列表中剩下 `[800, 1024]`。

空列表没有可供删除的元素，对它调用 `pop()` 会引发 `IndexError`。

**修改原对象和返回一个值可以同时发生。** `append` 和 `pop` 都修改列表，前者返回 `None`，后者返回被删除的元素。

## 方法调用的先后顺序

要把文件名转成小写后加入列表，可以把 `lower()` 写在 `append` 的括号里。

```python
names = []
name = "Cat.JPG"
names.append(name.lower())
print(names)
```

按照[嵌套调用的求值顺序](03-module-imports-and-function-calls.md#嵌套调用与输出)，先求出 `name.lower()` 的值 `"cat.jpg"`，再把它传给 `append`。程序输出 `['cat.jpg']`。

如果把第三行改为 `names.append(name).lower()`，从头运行，执行过程就变了。

1. `names.append(name)` 先把原文件名 `"Cat.JPG"` 加入列表，返回 `None`。
2. 第二个句点左边的值是 `None`。Python 在这个值上找不到 `lower`，引发 `AttributeError`。程序没有执行到最后一行。

**报错时，第一步对列表的修改已经完成。** 此时 `names` 的值是 `['Cat.JPG']`。如果保留这个列表，只把第三行改回 `names.append(name.lower())` 并单独执行一次，列表就会变成 `['Cat.JPG', 'cat.jpg']`。

## 小结

<div class="markdown-quick-reference">

### 读取属性与调用方法

[对象与属性](#对象与属性) · [方法调用](#方法调用) · [取得方法与调用方法](#取得方法与调用方法)

执行 `from pathlib import Path` 和 `path = Path("images/Cat.JPG")` 后，设 `suffix = path.suffix`。

| 操作 | 写法 | 结果 |
| --- | --- | --- |
| 读取属性 | `path.suffix` | 字符串 `".JPG"` |
| 取得方法 | `suffix.lower` | 与字符串 `".JPG"` 关联的方法 |
| 调用方法 | `suffix.lower()` | 返回 `".jpg"`，`suffix` 仍为 `".JPG"` |

**报错位置**　`path.lower()` 在路径对象上找不到 `lower`，引发 `AttributeError`。`path.suffix()` 找到了扩展名，但字符串不能调用，引发 `TypeError`。

### 列表的变化与返回值

[追加元素](#在末尾追加元素) · [删除并返回元素](#删除并返回元素)

下表各行独立运行，每次先执行 `widths = [640, 800]`。

| 操作 | 写法 | 返回值与调用后的列表 |
| --- | --- | --- |
| 追加元素 | `widths.append(1024)` | 返回 `None`，列表变为 `[640, 800, 1024]` |
| 删除末项 | `widths.pop()` | 返回 `800`，列表变为 `[640]` |
| 删除首项 | `widths.pop(0)` | 返回 `640`，列表变为 `[800]` |

**追加元素**　直接写 `widths.append(1024)`。将返回值赋给 `widths` 会使这个变量的值变为 `None`。

### 连续取值与调用顺序

[连续使用句点](#连续使用句点) · [方法调用的先后顺序](#方法调用的先后顺序)

**句点左边的对象**　`path.suffix.lower()` 先取扩展名，再将扩展名转成小写。`path.name.lower()` 转换整个文件名。

下表各行独立运行，每次先执行 `names = []` 和 `name = "Cat.JPG"`。

| 顺序 | 写法 | 执行结果 |
| --- | --- | --- |
| 先转换 | `names.append(name.lower())` | 列表变为 `['cat.jpg']` |
| 先追加 | `names.append(name).lower()` | 列表变为 `['Cat.JPG']`，随后引发 `AttributeError` |

</div>

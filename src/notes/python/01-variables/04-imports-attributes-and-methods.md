---
title: 1.4 模块导入、属性与方法
date: 2026-12-31
order: 4
---

# 1.4 模块导入、属性与方法

一张正方形图像有 1024 个像素。已知边长的平方是 1024，可以用平方根求出边长。

```python
import math

side = math.sqrt(1024)
print(side)
```

输出为

```text
32.0
```

## 模块与函数

Python 用「模块」（module）组织相关的函数、变量等。`math` 就是一个提供数学函数的模块，属于随 Python 一同安装的「标准库」（standard library）。

开头的 `import math` 让 Python 找到这个模块，并在当前程序中引入名字 `math` 来指代它。这个过程称为「导入」（import）。

在 `math.sqrt(1024)` 中，句点左边的 `math` 指定模块，右边的 `sqrt` 指定其中求平方根的函数。这次调用的返回值是浮点数 `32.0`。

## 导入方式与名称

调用同一个函数时，用哪个名字取决于导入方式。下表各行独立运行。

| 导入语句 | 引入的名字 | 调用写法 |
| :--- | :--- | :--- |
| `import math` | 模块名 `math` | `math.sqrt(1024)` |
| `import math as m` | 模块别名 `m` | `m.sqrt(1024)` |
| `from math import sqrt` | 函数名 `sqrt` | `sqrt(1024)` |
| `from math import sqrt as root` | 函数别名 `root` | `root(1024)` |

比较第一行和第三行。`import math` 引入的是模块名 `math`，从模块中取出函数要写 `math.sqrt`。`from math import sqrt` 直接引入函数名 `sqrt`，调用时就可以省去 `math.`。

`as` 后面的名字称为「别名」（alias）。第二行给模块取了别名，仍需用句点指明要调用哪个函数。第四行给函数取了别名，可以直接用这个名字调用函数。

> [!TIP] 根据报错位置检查导入
> - 导入时遇到 `ModuleNotFoundError`，先看报错中缺少哪个模块。例如，`import maht` 把 `math` 拼错了。
> - 调用时遇到 `NameError`，核对未定义的名字和已经执行的导入语句。若只用 `import math as m` 导入了模块，调用时就要写 `m.sqrt(1024)`。写成 `math.sqrt(1024)` 时，Python 找不到名字 `math`。

### 取得函数与调用函数

函数本身也可以赋给变量。比较下面的 `root` 和 `side` 各自得到的值。

```python
import math

root = math.sqrt
side = root(1024)
print(side)
```

输出为

```text
32.0
```

`root = math.sqrt` 把函数本身赋给了变量 `root`。执行到这里还没有求平方根。下一行的 `root(1024)` 才调用这个函数，将返回值 `32.0` 赋给 `side`。

## 对象与属性

Python 用「对象」（object）表示数据。前面见过的整数、浮点数和字符串都是对象。对象的类型决定了它支持哪些操作。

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

这段程序从标准库的 `pathlib` 模块中导入了表示路径的类型 `Path`。`Path("images/Cat.JPG")` 创建了一个路径对象，表示 `images` 文件夹下的 `Cat.JPG`。这里只处理路径，电脑上不需要有这张照片。

对象可以提供一些按名称访问的值，称为「属性」（attribute）。读取属性时，在对象后面写一个句点，再写属性名。

对于上面的 `path`，可以分别读取文件名和扩展名。

| 表达式 | 含义 | 值 |
| :--- | :--- | :--- |
| `path.name` | 文件名，包含扩展名 | `"Cat.JPG"` |
| `path.suffix` | 扩展名，包含开头的点 | `".JPG"` |

`path.suffix` 求值得到一个字符串。写在 `path` 后面的句点用于访问属性，写在 `".JPG"` 引号里的点则是字符串的第一个字符。

`math.sqrt` 也用到了属性访问。模块同样是对象，从 `math` 读出名为 `sqrt` 的属性，得到的是一个函数。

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

`math.sqrt(1024)` 和 `suffix.lower()` 都有句点和圆括号。前者调用模块中的函数，要处理的数据由参数 `1024` 给出。后者调用字符串的方法，句点左边的 `suffix` 已经指明了要处理的字符串，括号里不用再写一遍 `suffix`。

字符串不可变。`lower()` 返回转换后的字符串 `".jpg"`，原字符串 `".JPG"` 保持不变。

### 取得方法与调用方法

和[函数](#取得函数与调用函数)一样，方法也可以先赋给变量，稍后再调用。

```python
suffix = ".JPG"
to_lower = suffix.lower
print(to_lower())
```

输出为

```text
.jpg
```

第二行的 `suffix.lower` 取得了与字符串 `".JPG"` 关联的方法。此时还没有转换大小写。第三行的 `to_lower()` 才执行转换。

> [!IMPORTANT] 句点与圆括号的作用
> `对象.属性名` 按名称取值，取到的值也可以是方法。`suffix.lower` 取得方法，`suffix.lower()` 调用方法。即使无须传入参数，调用时也要保留圆括号。

反过来，给 `path.suffix` 加上圆括号，写成 `path.suffix()`，Python 就会尝试调用刚取得的字符串 `".JPG"`。字符串不能调用，因此会引发 `TypeError`。

## 连续使用句点

**连续使用句点时，每一步都从上一步得到的对象上取值。** 在 `path.suffix.lower()` 中，第二个句点左边的表达式是整个 `path.suffix`。把它拆开来写，便能看清每一步处理的对象。

```python
from pathlib import Path

path = Path("images/Cat.JPG")
suffix = path.suffix
result = suffix.lower()
print(result)
```

输出为

```text
.jpg
```

先从路径对象中取出字符串 `".JPG"`，再调用这个字符串的 `lower` 方法。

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

## 小结

<div class="markdown-quick-reference">

### 导入与调用

[模块与函数](#模块与函数) · [导入方式与名称](#导入方式与名称) · [取得函数与调用函数](#取得函数与调用函数)

下表各行独立运行，三种调用都返回 `32.0`。

| 使用的名字 | 导入 | 调用 |
| --- | --- | --- |
| 模块名 | `import math` | `math.sqrt(1024)` |
| 模块别名 | `import math as m` | `m.sqrt(1024)` |
| 函数名 | `from math import sqrt` | `sqrt(1024)` |

**函数与调用**　执行 `import math` 后，`math.sqrt` 表示函数本身，`math.sqrt(1024)` 返回平方根。

### 读取属性与调用方法

[对象与属性](#对象与属性) · [方法调用](#方法调用) · [取得方法与调用方法](#取得方法与调用方法)

执行 `from pathlib import Path` 和 `path = Path("images/Cat.JPG")` 后，设 `suffix = path.suffix`。

| 操作 | 写法 | 结果 |
| --- | --- | --- |
| 读取属性 | `path.suffix` | 字符串 `".JPG"` |
| 取得方法 | `suffix.lower` | 与字符串 `".JPG"` 关联的方法 |
| 调用方法 | `suffix.lower()` | 返回 `".jpg"`，`suffix` 仍为 `".JPG"` |

**报错位置**　`path.lower()` 在路径对象上找不到 `lower`，引发 `AttributeError`。`path.suffix()` 找到了扩展名，但字符串不能调用，引发 `TypeError`。

### 连续取值

[连续使用句点](#连续使用句点)

**句点左边的对象**　`path.suffix.lower()` 先取扩展名，再将扩展名转成小写。`path.name.lower()` 转换整个文件名。

</div>

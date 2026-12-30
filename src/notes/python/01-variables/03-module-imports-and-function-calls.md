---
title: 1.3 模块导入与函数调用
date: 2026-12-28
order: 3
---

# 1.3 模块导入与函数调用

[上一节](02-indexing-and-slicing-lists-and-tuples.md#可变与不可变)用元组 `size = (640, 480)` 记录一张图像的宽度和高度。计算像素总数时，可以写 `size[0] * size[1]`，也可以直接求元组中各个数的乘积。

```python
import math

size = (640, 480)
pixels = math.prod(size)
print(pixels)
```

程序输出 `307200`。

## 模块与函数

「函数」（function）是完成特定任务、可以反复使用的一段程序。例如，`len` 用来求序列的长度，`print` 用来输出数据。

在函数名后加一对圆括号，把需要的数据写在括号里，就可以「调用」（call）这个函数。例如，`len(size)` 求出元组的长度 2。调用时传给函数的值称为「参数」（argument）。

`len` 和 `print` 都是 Python 的内置函数，可以直接调用。求乘积的函数 `prod` 则需要先从 `math` 模块中取得。

Python 用「模块」（module）组织相关的函数、变量等。`math` 就是一个提供数学函数的模块，属于随 Python 一同安装的「标准库」（standard library）。

开头的 `import math` 让 Python 找到这个模块，并在当前程序中引入名字 `math` 来指代它。这个过程称为「导入」（import）。

在 `math.prod(size)` 中，句点左边的 `math` 指定模块，右边的 `prod` 指定其中的函数。传给函数的参数是 `size` 所指的元组 `(640, 480)`。

## 导入方式与名称

调用同一个函数时，用哪个名字取决于导入方式。下表各行独立运行，`size` 均为 `(640, 480)`。

| 导入语句 | 引入的名字 | 调用写法 |
| :--- | :--- | :--- |
| `import math` | 模块名 `math` | `math.prod(size)` |
| `import math as m` | 模块别名 `m` | `m.prod(size)` |
| `from math import prod` | 函数名 `prod` | `prod(size)` |
| `from math import prod as product` | 函数别名 `product` | `product(size)` |

比较第一行和第三行。`import math` 引入的是模块名 `math`，从模块中取出函数要写 `math.prod`。`from math import prod` 直接引入函数名 `prod`，调用时就可以省去 `math.`。

`as` 后面的名字称为「别名」（alias）。第二行给模块取了别名，仍需用句点指明要调用哪个函数。第四行给函数取了别名，可以直接用这个名字调用函数。

> [!TIP] 根据报错位置检查导入
> - 导入时遇到 `ModuleNotFoundError`，先看报错中缺少哪个模块。例如，`import maht` 把 `math` 拼错了。
> - 调用时遇到 `NameError`，核对未定义的名字和已经执行的导入语句。若只用 `import math as m` 导入了模块，调用时就要写 `m.prod(size)`。写成 `math.prod(size)` 时，Python 找不到名字 `math`。

## 函数与返回值

函数正常执行完毕后，交给调用处的值称为「返回值」（return value）。例如，`size` 为 `(640, 480)` 时，`len(size)` 返回 `2`，`math.prod(size)` 返回 `307200`。

函数本身也可以赋给变量。比较下面的 `product` 和 `pixels` 各自得到的值。

```python
import math

size = (640, 480)
product = math.prod
pixels = product(size)
print(pixels)
```

`product = math.prod` 把函数本身赋给了变量 `product`。执行到这里，还没有计算乘积。

执行 `pixels = product(size)` 时，Python 才调用这个函数，将 640 和 480 相乘，把返回的整数 307200 赋给 `pixels`。最后一行输出 `307200`。

**空括号也表示调用。** `math.prod()` 缺少要相乘的数据，会引发 `TypeError`。而 `print()` 允许省略所有参数，默认只输出一个换行符。

## 位置参数与关键字参数

参数也可以用表达式给出。设 `size = (640, 480)`，执行 `print(size[0], size[1])` 时，Python 先取出宽度和高度，再调用 `print`。这次调用相当于 `print(640, 480)`。

### 一个元组与两个参数

调用时不写参数名、按位置传入的参数称为「位置参数」（positional argument）。`print` 按先后顺序输出各个位置参数，默认用一个空格隔开。

| 调用 | 位置参数 | 输出 |
| :--- | :--- | :--- |
| `print(640, 480)` | 两个整数 | `640 480` |
| `print(480, 640)` | 两个整数 | `480 640` |
| `print((640, 480))` | 一个元组 | `(640, 480)` |

第一行的逗号分隔两个参数。第三行有两对圆括号，外层用于调用 `print`，内层的 `(640, 480)` 是一个元组。逗号分隔的是元组里的两个元素，**整个元组只算一个参数**。

这种区别也决定了一次调用能否成功。`math.prod` 只接受一个位置参数，用它提供一组要相乘的数。

```python
import math

pixels = math.prod((640, 480))
print(pixels)
```

这段程序输出 `307200`。若把 `math.prod((640, 480))` 改成 `math.prod(640, 480)`，就传入了两个位置参数，调用会引发 `TypeError`。

### 用参数名指定用途

要把宽度和高度输出成 `640x480`，需要在两个数之间插入字母 x。Python 用「字符串」（str）表示文本。例如，`"x"` 是用引号括起来的单个字母。

```python
print(640, 480, "x")
print(640, 480, sep="x")
```

输出为

```text
640 480 x
640x480
```

第一行把 `"x"` 作为第三个位置参数。三个值按顺序输出，彼此之间仍用默认的空格分隔。`print` 输出字符串时不带两侧的引号。

第二行用 `参数名=值` 的形式传入 `sep="x"`。这种参数称为「关键字参数」（keyword argument）。`sep` 指定分隔符，`print` 便把 `x` 放在两个数之间。**这里的等号只为这次调用指定参数值**，不会给程序中的变量 `sep` 赋值。

哪些参数可以省略、哪些需要写出名字，由函数决定。例如，`print` 的 `sep` 只能按名称指定。省略 `sep` 时，`print` 使用它的「默认值」（default value），即一个空格。

普通位置参数要写在关键字参数之前。把 `sep="x"` 移到最前面，写成 `print(sep="x", 640, 480)`，会引发语法错误 `SyntaxError`。

## 嵌套调用与输出

函数的返回值可以直接作为另一个函数的参数。把一次调用写在另一次调用的括号里，称为「嵌套调用」。

> [!IMPORTANT] 函数调用的求值顺序
> 函数调用也是表达式，它的值是这次调用的返回值。调用函数前，Python 先对各个参数表达式求值。因此，执行 `print(math.prod(size))` 时，先调用 `math.prod`，再把它的返回值传给 `print`。

在本节开头的程序里，我们把乘积赋给了 `pixels`。如果把 `print` 也写在等号右侧，结果会怎样？

```python
import math

size = (640, 480)
pixels = print(math.prod(size))
print(pixels)
```

输出为

```text
307200
None
```

屏幕上出现了像素总数，`pixels` 得到的却是 `None`。按照[赋值顺序](01-variables-expressions-and-output.md#表达式与求值)，先求等号右侧 `print(math.prod(size))` 的值。

1. `math.prod(size)` 返回整数 `307200`。
2. 外层调用相当于 `print(307200)`。它向屏幕输出 `307200`，随后返回 `None`。在 Python 中，`None` 是一个特殊的值，常用来表示没有具体的结果。
3. 赋给 `pixels` 的是外层调用的返回值 `None`。最后一行 `print(pixels)` 因而输出 `None`。

> [!WARNING] 把输出当成返回值
> 执行 `result = print(value)` 后，屏幕上能看到 `value` 的内容，`result` 得到的却是 `None`。要保留计算结果并查看它，先把计算结果赋给变量，再把变量传给 `print`。

## 小结

<div class="markdown-quick-reference">

### 导入与调用

[模块与函数](#模块与函数) · [导入方式与名称](#导入方式与名称) · [函数与返回值](#函数与返回值)

设 `size = (640, 480)`。下表各行独立运行，三种调用都返回 `307200`。

| 使用的名字 | 导入 | 调用 |
| --- | --- | --- |
| 模块名 | `import math` | `math.prod(size)` |
| 模块别名 | `import math as m` | `m.prod(size)` |
| 函数名 | `from math import prod` | `prod(size)` |

**函数与调用**　执行 `import math` 后，`math.prod` 表示函数本身，`math.prod(size)` 返回乘积。`math.prod()` 缺少必需的参数，会引发 `TypeError`。

### 参数的个数与用途

[一个元组与两个参数](#一个元组与两个参数) · [关键字参数](#用参数名指定用途)

| 传入的参数 | 写法 | 屏幕输出 |
| --- | --- | --- |
| 一个元组 | `print((640, 480))` | `(640, 480)` |
| 两个整数 | `print(640, 480)` | `640 480` |
| 指定分隔符 | `print(640, 480, sep="x")` | `640x480` |

**参数顺序**　先写普通位置参数，再用 `参数名=值` 指定关键字参数。`print` 省略 `sep` 时，默认用一个空格分隔各个值。

### 保存结果与查看输出

[嵌套调用与输出](#嵌套调用与输出)

执行 `import math` 和 `size = (640, 480)` 后，分别运行下表中的语句。

| 操作 | 写法 | 运行结果 |
| --- | --- | --- |
| 保存乘积 | `pixels = math.prod(size)` | 无输出，`pixels` 的值为 `307200`。 |
| 先输出再赋值 | `pixels = print(math.prod(size))` | 输出 `307200`，`pixels` 的值为 `None`。 |

**嵌套调用**　内层调用的返回值传给外层函数。把整个调用表达式赋给变量时，变量得到外层调用的返回值。

</div>

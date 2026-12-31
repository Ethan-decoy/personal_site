---
title: 5.2 实例属性与方法
date: 2026-12-31
order: 2
---

# 5.2 实例属性与方法

要计算一个矩形的面积，可以把宽和高传给函数 `area(width, height)`。如果这两个数已经保存在 `size` 上，还可以把计算面积的操作写成 `Size` 的方法，直接调用 `size.area()`。

## 实例怎样传给方法

在[上一节](01-classes-and-instances.md)的 `Size` 里加上 `area`。两个 `def` 的缩进相同，它们都属于 `Size`。

```python
class Size:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height


small = Size(640, 480)
large = Size(800, 600)

print(small.area())
print(large.area())
print(Size.area(small))
```

输出为

```text
307200
480000
307200
```

`area` 是一个「实例方法」（instance method）。通过实例调用它时，**句点左边的实例会自动传给第一个形参**。因此，`small.area()` 和 `Size.area(small)` 在这里调用的是同一个函数，`self` 都指向 `small`。

换成 `large.area()`，`self` 就指向 `large`。方法里的 `self.width` 和 `self.height` 分别读到 `800` 和 `600`。

如果把方法里的 `self.width` 简写成 `width`，Python 会按[变量的作用域](../04-functions/03-scope-and-mutation.md#局部变量)查找这个名字。`__init__` 的形参 `width` 只在那次初始化期间可用，`area` 不能直接取用它。在这段程序里，改写后调用 `small.area()` 会引发 `NameError`。

## 保存方法与保存结果

[取得方法和调用方法](../01-variables/04-imports-attributes-and-methods.md#取得方法与调用方法)相差一对圆括号。把两者都保存下来，再改一次宽度，就能看出差别。

```python
size = Size(640, 480)
measure = size.area
before = size.area()

size.width = 800
print(before)
print(measure())
print(size.height)
```

输出为

```text
307200
384000
480
```

`measure = size.area` 取得了一个「绑定方法」（bound method）。它记住了要执行的函数和要传给 `self` 的实例。此时还没有做乘法。

`before = size.area()` 立即计算了 `640 * 480`，把得到的整数 `307200` 赋给 `before`。

改写 `size.width` 后，`before` 仍指向原来的整数。执行 `measure()` 时，方法才从同一个实例上读取现在的宽和高，算出 `800 * 480`。

## 类属性与实例属性

假设要分两组记录宽度，每组各有一份列表。把 `widths = []` 直接写在类的定义里，会得到什么结果？

```python
class Group:
    widths = []


first = Group()
second = Group()
first.widths.append(640)

print(second.widths)
print(first.widths is second.widths)
```

输出为

```text
[640]
True
```

定义 `Group` 时，`widths = []` 只执行了一次。这个列表保存在类上，`Group.widths` 是一个「类属性」（class attribute）。

这里两个实例都没有自己的 `widths`。通过它们读取这个属性时，都会找到 `Group.widths`。`append` 修改了找到的那一份列表，所以从 `second` 也能看到 `640`。

把创建列表的语句移到 `__init__` 里，每次初始化就会创建一份新列表。

```python
class Group:
    def __init__(self):
        self.widths = []


first = Group()
second = Group()
first.widths.append(640)

print(first.widths, second.widths)
print(first.widths is second.widths)
```

输出为

```text
[640] []
False
```

> [!TIP] 排查实例间的数据共享
> 改动一个实例的列表后，另一个实例也跟着变，可以用 `first.widths is second.widths` 检查两者是否共用列表。如果结果为真，检查列表创建于何处。即使写了 `self.widths = widths`，两次传入同一个列表也会[共享数据](../02-sequences-and-containers/05-sharing-and-copying.md)。

## 调用实例

[第 4.4 节](../04-functions/04-functions-as-arguments.md#传入函数与调用函数)的 `is_wide(width)` 判断宽度是否达到 `800`。如果要在不同场合使用不同的下限，可以让每个实例保存一个下限，调用它时再传入要检查的宽度。

```python
class MinWidth:
    def __init__(self, minimum):
        self.minimum = minimum

    def __call__(self, width):
        return width >= self.minimum


check = MinWidth(800)
print(check(640))
print(check(800))
```

输出为

```text
False
True
```

`MinWidth(800)` 调用类，创建实例并把下限 `800` 保存在 `check.minimum` 上。`check(640)` 调用这个实例，执行类里定义的特殊方法 `__call__`。这次 `self` 指向 `check`，`width` 是 `640`，比较结果为 `False`。

函数、类和这里的 `check` 都可以加圆括号调用，统称为「可调用对象」（callable）。前面的 `Size` 没有定义 `__call__`，所以能写 `size.area()`，直接写 `size()` 则会引发 `TypeError`。

## 小结

<div class="markdown-quick-reference">

### 读取属性与调用方法

[实例怎样传给方法](#实例怎样传给方法) · [保存方法与保存结果](#保存方法与保存结果) · [调用实例](#调用实例)

设 `size = Size(640, 480)`，`check = MinWidth(800)`。

| 操作 | 写法 | 结果 |
| --- | --- | --- |
| 读属性 | `size.width` | 整数 `640` |
| 取方法 | `measure = size.area` | 保存与 `size` 绑定的方法，尚未计算 |
| 调方法 | `size.area()` | 相当于 `Size.area(size)`，返回 `307200` |
| 稍后调用 | `measure()` | 用调用时的宽和高计算面积 |
| 调实例 | `check(640)` | 执行 `__call__`，返回 `False` |

### 列表的归属

[类属性与实例属性](#类属性与实例属性)

**共用列表**　在类里直接写 `widths = []`，没有同名实例属性的对象读到同一个列表。

**各自保存**　在 `__init__` 里写 `self.widths = []`，每次初始化都创建一个新列表。

</div>

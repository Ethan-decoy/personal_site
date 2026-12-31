---
title: 5.1 类与实例
date: 2026-12-31
order: 1
---

# 5.1 类与实例

用元组 `(640, 480)` 记录尺寸，得先约定哪个位置放宽度，哪个位置放高度。如果想用 `size.width` 和 `size.height` 分别读取这两个数，可以自己定义一个表示尺寸的类型。

## 定义类

在 Python 中，用 `class` 定义一个「类」（class），就得到了一种新的类型。下面把表示尺寸的类取名为 `Size`。

```python
class Size:
    def __init__(self, width, height):
        self.width = width
        self.height = height


size = Size(640, 480)
print(size.width, size.height)
```

输出为

```text
640 480
```

`class Size:` 下面缩进的部分是类体。这里用 `def` 定义了一个方法 `__init__`，名字两端各有两个下划线。

执行到 `size = Size(640, 480)` 时，Python 才创建一个表示具体尺寸的对象。这个对象叫作 `Size` 的一个「实例」（instance）。同样，`[640, 480]` 是 `list` 的一个实例，`640` 是 `int` 的一个实例。

## 初始化与 self

定义 `__init__` 时写了三个形参，调用 `Size(640, 480)` 时却只写了两个实参。第一个形参 `self` 从哪里来？

Python 先创建一个新的 `Size` 实例，再调用 `__init__` 给它设置初值。调用这个方法时，Python 把新实例作为第一个实参传入。按惯例，对应的形参取名为 `self`。

| 形参 | 本次调用时指向的对象 |
| --- | --- |
| `self` | 刚创建的 `Size` 实例 |
| `width` | 整数 `640` |
| `height` | 整数 `480` |

再看第一条赋值语句 `self.width = width`。等号右边的 `width` 是形参，这次取到 `640`。左边的 `self.width` 指定把这个值存到哪个对象的哪个属性上。这样保存在实例上的数据，称为「实例属性」（instance attribute）。

执行完下一行 `self.height = height`，两个属性就都设置好了。`Size(640, 480)` 将这个实例交回，等号左边的 `size` 才指向它。因此，在方法里写入的 `self.width`，在方法外就可以用 `size.width` 读出来。

> [!WARNING] 初始化方法的返回值
> 调用 `Size(...)` 得到实例。`__init__` 只负责初始化，通常省略 `return`，让它返回 `None`。如果在这里写 `return self`，创建实例时会引发 `TypeError`。

## 多个实例

继续使用上面的 `Size`。再创建一个尺寸，随后把它赋给另一个名字。

```python
other = Size(640, 480)
alias = size
alias.width = 800

print(size.width, other.width)
print(alias is size, other is size)
```

输出为

```text
800 640
True False
```

两次调用 `Size(640, 480)` 时，传入的宽高相同，`self` 指向的却是两个不同的实例。它们各有一个 `width` 属性。

`alias = size` 只给同一个实例添了一个名字。通过 `alias.width` 改写宽度，用 `size.width` 就能读到新值。`other.width` 仍是 `640`。这里的 `is` 检查两个名字是否指向[同一个对象](../02-sequences-and-containers/05-sharing-and-copying.md)。

## 判断实例的类型

```python
print(type(size) is Size)
print(isinstance(size, Size))
print(isinstance((640, 480), Size))
```

输出为

```text
True
True
False
```

`type(size)` 取得对象的类型，这里恰好就是 `Size`。`isinstance(size, Size)` 判断这个对象是否属于 `Size` 这一类。后一种判断也接受从 `Size` 继承而来的类的实例。第 5.3 节会讲到这种关系。

元组 `(640, 480)` 也能记录尺寸，它的类型仍然是 `tuple`。

## 小结

<div class="markdown-quick-reference">

### 创建与初始化

[定义类](#定义类) · [初始化与 self](#初始化与-self)

`size = Size(640, 480)` 创建一个实例。调用 `__init__(self, width, height)` 时，`self` 指向新实例，`width` 和 `height` 分别为 `640` 和 `480`。执行 `self.width = width` 后，宽度保存在实例上。

### 对象与类型

[多个实例](#多个实例) · [判断实例的类型](#判断实例的类型)

| 目的 | 写法 | 结果 |
| --- | --- | --- |
| 新建实例 | `other = Size(640, 480)` | `other` 与 `size` 是两个实例 |
| 共用实例 | `alias = size` | `alias is size` 为 `True` |
| 读取属性 | `size.width` | 该实例当前的宽度 |
| 精确类型 | `type(size) is Size` | 仅当类型恰好是 `Size` 时为真 |
| 判断归属 | `isinstance(size, Size)` | `Size` 及其子类的实例都符合 |

</div>

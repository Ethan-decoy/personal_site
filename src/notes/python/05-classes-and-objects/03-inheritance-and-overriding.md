---
title: 5.3 继承与方法重写
date: 2026-12-31
order: 3
---

# 5.3 继承与方法重写

[上一节](02-instance-attributes-and-methods.md#调用实例)的 `MinWidth(800)` 接受宽度不小于 `800` 的记录。现在有两种筛选要求，一种允许宽度恰好为 `800`，另一种要求严格大于 `800`。两者都要记住下限，也都需要从一组宽度中挑出符合要求的值。

## 继承已有的方法

给 `MinWidth` 增加一个筛选列表的方法 `select`。在这个方法里，`self` 就是用来检查宽度的实例，`self(width)` 检查当前的宽度。再定义一个类 `Above`，只改动比较时用的运算符。

```python
class MinWidth:
    def __init__(self, minimum):
        self.minimum = minimum

    def __call__(self, width):
        return width >= self.minimum

    def select(self, widths):
        return [width for width in widths if self(width)]


class Above(MinWidth):
    def __call__(self, width):
        return width > self.minimum


inclusive = MinWidth(800)
strict = Above(800)

print(strict.minimum)
print(inclusive(800), strict(800))
print(isinstance(strict, Above), isinstance(strict, MinWidth))
```

输出为

```text
800
True False
True True
```

`class Above(MinWidth):` 表示 `Above` 继承 `MinWidth`。括号里写的是「父类」（base class），新定义的 `Above` 是它的「子类」（subclass）。

创建 `Above(800)` 时，`Above` 没有定义 `__init__`，Python 就沿着继承关系找到 `MinWidth.__init__`。这次传给 `self` 的是新建的 `Above` 实例，所以 `strict.minimum` 也有了初值 `800`。

两个类都定义了 `__call__`。子类为已有的方法提供自己的实现，称为「重写」（override）。调用 `strict(800)` 时用的是 `Above` 里的 `>`，调用 `inclusive(800)` 时仍用 `MinWidth` 里的 `>=`。

`strict` 的类型是 `Above`。由于 `Above` 继承了 `MinWidth`，用 `isinstance` 检查这两个类，结果都为真。

## 父类方法里的 self

`Above` 没有重写 `select`。两个实例执行同一段筛选代码，结果会相同吗？

```python
widths = [640, 800, 1024]
print(inclusive.select(widths))
print(strict.select(widths))
```

输出为

```text
[800, 1024]
[1024]
```

调用 `strict.select(widths)` 时，在 `MinWidth` 里找到了 `select`，传给它的 `self` 仍然是 `strict`。把这次调用中的[列表推导式](../03-control-flow-and-iteration/06-comprehensions-and-generator-expressions.md)展开，筛选过程就很清楚了。

```python
result = []
for width in widths:
    if strict(width):
        result.append(width)

print(result)
```

输出为

```text
[1024]
```

第二轮取到 `800`。此时 `self(width)` 就是 `strict(800)`，执行的是子类的 `800 > 800`，结果为假，`800` 被跳过了。换成 `inclusive`，这一轮的 `800 >= 800` 为真，`800` 就会进入结果列表。

**调用继承来的方法时，`self` 仍然指向发起调用的实例。** 所以在父类的方法里，也可能执行到子类重写过的方法。

## 用 super 复用父类的实现

如果还要指定上限，可以保留 `MinWidth` 对下限的检查，再加上对上限的检查。下面约定包含下限，不包含上限。

```python
class WidthRange(MinWidth):
    def __init__(self, minimum, maximum):
        super().__init__(minimum)
        self.maximum = maximum

    def __call__(self, width):
        return super().__call__(width) and width < self.maximum


check = WidthRange(800, 1024)
print(check.minimum, check.maximum)
print(check.select([640, 800, 960, 1024]))
```

输出为

```text
800 1024
[800, 960]
```

在这里的单继承关系中，`super()` 让我们从父类开始查找方法。调用时，Python 仍会把当前实例传给方法的第一个形参。

创建 `WidthRange(800, 1024)` 时，`super().__init__(minimum)` 在当前实例上设置 `minimum`，下一行又在**同一个实例**上设置 `maximum`。这里没有额外创建一个 `MinWidth` 实例。

检查 `1024` 时，`super().__call__(1024)` 先按父类的规则判断 `1024 >= 800`，得到 `True`。再判断 `1024 < 1024`，得到 `False`。因此结果里没有上限 `1024`。

> [!WARNING] 子类重写初始化方法
> 子类自己定义了 `__init__`，Python 就不会再自动调用父类的 `__init__`。如果省略这里的 `super().__init__(minimum)`，创建 `check` 时仍能设置上限，随后读取 `check.minimum` 才会引发 `AttributeError`。

## 小结

<div class="markdown-quick-reference">

### 方法的选择

[继承已有的方法](#继承已有的方法) · [父类方法里的 self](#父类方法里的-self)

设 `strict = Above(800)`，`Above` 继承 `MinWidth`，只重写了 `__call__`。

| 操作 | 写法 | 结果 |
| --- | --- | --- |
| 继承初始化 | `Above(800)` | 由 `MinWidth.__init__` 设置下限 |
| 使用重写 | `strict(800)` | 按 `800 > 800` 判断，返回 `False` |
| 继承方法 | `strict.select([800, 960])` | 执行父类的 `select`，由 `strict` 判断，得到 `[960]` |
| 类型判断 | `isinstance(strict, MinWidth)` | `True` |

### 在重写的方法中继续调用父类方法

[用 super 复用父类的实现](#用-super-复用父类的实现)

在这里的 `WidthRange` 中，`super().__init__(minimum)` 给当前实例设置下限，`super().__call__(width)` 只检查下限。子类自行保存并检查上限。

</div>

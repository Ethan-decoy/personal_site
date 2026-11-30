---
title: 参数共享与对象修改（Argument Sharing and Mutation）
date: 2026-11-12
order: 3
---

# 参数共享与对象修改（Argument Sharing and Mutation）

`widths` 记录图像宽度，单位是像素。列表里已有 `320`，现在要用 `add_width(widths)` 再记入 `640`。调用结束后，原列表会变成 `[320, 640]` 吗？

以下均为 CPython 3.14.10 中独立运行的完整脚本。

## 参数可以成为共享引用

调用 `add_width(widths)` 时，[先对实参求值，再绑定参数](01-defining-calling-and-returning.md#定义与执行是两个时刻)。读取 `widths` 得到列表，本次调用的参数 `values` 就引用这个列表。`values.append(640)` 会[向原列表末尾追加元素并返回 `None`](../02-names-objects-and-assignment/04-mutation-and-shared-references.md#修改效果与返回值)。

```python
def add_width(values):
    values.append(640)


widths = [320]
result = add_width(widths)
print(widths)
print(result)
```

输出为：

```text
[320, 640]
None
```

`values.append(640)` 修改了 `widths` 引用的列表，所以第一行输出是 `[320, 640]`。`append` 的返回值在这条语句中被丢弃。`add_width` 随后[正常执行到函数末尾，也返回 `None`](01-defining-calling-and-returning.md#return-结束整个调用)。`result` 接收的是这次 `add_width` 调用的返回值。

## 重新绑定参数不会替换调用方名称

对两个内置列表，`left + right` 会创建一个新列表，按顺序保存两侧已有的元素引用。这样也能得到包含新宽度的列表，同时保留输入列表的内容。

这个版本用 `values = values + [640]` 把参数 `values` 重新绑定到拼接结果，再用 `return values` 把新列表交给调用方。

```python
def add_width(values):
    values = values + [640]
    return values


widths = [320]
result = add_width(widths)
print(widths)
print(result)
print(widths is result)
```

输出为：

```text
[320]
[320, 640]
False
```

进入函数体时，`values` 与 `widths` 都引用原来的 `[320]`。拼接创建 `[320, 640]`，随后的赋值只改变 `values` 的绑定。调用结束后，`widths` 仍引用原列表，`result` 引用返回的新列表，所以用 [`is` 比较两者的身份](../02-names-objects-and-assignment/03-object-identity-and-equality.md#相等与身份分别判断)得到 `False`。

> [!IMPORTANT] 重新绑定参数与修改共享对象
> **一个参数直接接收一个显式实参时，它绑定到实参表达式求得的那个对象。** 把参数名重新绑定到另一个对象，只改变本次调用中这个名称的指向。如果函数原地修改了共享对象，调用方通过仍引用它的名称也能读到修改后的内容。

[收集剩余实参](02-parameters-and-call-forms.md#接收数量可变的实参)时，参数会绑定到收集这些实参的元组或字典。例如，`*values` 只收集到 `widths` 这一个位置实参时，`values` 是单元素元组 `(widths,)`，其中的 `values[0]` 引用原列表。

## 返回并不复制对象

```python
def unchanged(values):
    return values


widths = [320]
result = unchanged(widths)
print(result is widths)

result.append(640)
print(widths)
```

输出为：

```text
True
[320, 640]
```

`unchanged` 执行 `return values` 时取到的就是原列表，因此 `result is widths` 为 `True`。随后 `result.append(640)` 向这个共享列表追加宽度，`print(widths)` 也就打印出 `[320, 640]`。

如果把函数体改成 `return values.copy()`，`result` 就会引用一个新的外层列表。再执行 `result.append(640)` 时，`widths` 仍是 `[320]`。若列表里装着可变对象，[浅复制会保留对这些元素的引用](../02-names-objects-and-assignment/05-shallow-list-copies.md#外层独立与内层共享)。

## 同一个对象可以绑定多个参数

```python
def add_and_read(target, source):
    target.append(640)
    return len(source)


widths = [320]
print(add_and_read(widths, widths))
print(widths)
```

输出为：

```text
2
[320, 640]
```

两次读取 `widths` 都得到同一个列表。`target.append(640)` 使它有了两项，紧接着的 `len(source)` 就返回 `2`。若从相同的初始状态调用 `add_and_read(widths, [320])`，第二个实参会创建另一个列表。它起初与 `widths` 内容相等，这次追加只使第一个列表变长，返回值就是 `1`。

> [!PRACTICE] 按修改位置决定是否复制
> 如果函数只读取输入，例如直接返回 `values + [640]`，调用方可以传入原列表。原地更新的函数应说明会修改哪个对象、返回什么。调用方要保留旧状态时，若函数只向外层追加，传入外层的浅副本就够了。若还会修改某个内层列表，新的外层也要在相应位置引用那个内层列表的副本。

## 参考资料

- [Python 3.14 官方教程：定义函数与参数传递](https://docs.python.org/3.14/tutorial/controlflow.html#defining-functions)
- [Python 3.14 语言参考：调用与参数绑定](https://docs.python.org/3.14/reference/expressions.html#calls)
- [Python 3.14 语言参考：return 语句](https://docs.python.org/3.14/reference/simple_stmts.html#the-return-statement)
- [Python 3.14 语言参考：对象、值与类型](https://docs.python.org/3.14/reference/datamodel.html#objects-values-and-types)
- [Python 3.14 内置类型：序列拼接](https://docs.python.org/3.14/builtins/stdtypes.html#common-sequence-operations)

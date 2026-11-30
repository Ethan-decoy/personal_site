---
title: 参数共享与对象修改（Argument Sharing and Mutation）
date: 2026-11-12
order: 3
---

# 参数共享与对象修改（Argument Sharing and Mutation）

第一张照片的宽度已经记在 `widths = [320]` 里，第二张宽 `640` 像素。调用 `add_width(widths, 640)` 之后，该从原来的 `widths` 里读取这两项记录，还是从函数的返回值读取？

以下 Python 示例均为独立的完整脚本，每段脚本后附 CPython 3.14.10 的运行输出。

## 参数可以成为共享引用

如果要把新宽度记进原列表，一次 `append` 就够了。调用 `add_width(widths, 640)` 时，Python [先对实参求值，再绑定参数](01-defining-calling-and-returning.md#定义与执行是两个时刻)。读 `widths` 得到的那个列表，在这次调用里多了一个名字 `values`。

```python
def add_width(values, width):
    values.append(width)


widths = [320]
result = add_width(widths, 640)
print(widths)
print(result)
```

```text
[320, 640]
None
```

`values.append(width)` 把 `640` 追加到两个名字共用的列表里，调用方读 `widths` 就能看到它。`append` 自己[返回 `None`](../02-names-objects-and-assignment/04-mutation-and-shared-references.md#修改效果与返回值)，函数体没有用这个值。`result` 得到 `None` 的原因是 `add_width` [执行到了函数末尾](01-defining-calling-and-returning.md#return-结束整个调用)。

按这个版本的写法，单独调用 `add_width(widths, 640)` 就能完成记录。如果写成 `widths = add_width(widths, 640)`，右边的调用会先把宽度记进原列表，随后的赋值却会让 `widths` 指向 `None`。

## 重新绑定参数不会替换调用方名称

如果还要留着第一张照片的记录作对照，可以用 `+` 拼出一份新记录。对两个内置列表，`+` 创建一个新的外层列表，按顺序放入两边已有的元素引用。

```python
def add_width(values, width):
    values = values + [width]
    return values


widths = [320]
result = add_width(widths, 640)
print(widths)
print(result)
print(result is widths)
```

```text
[320]
[320, 640]
False
```

在 `values = values + [width]` 这一行，右边的 `values` 还指向原列表。拼接得到 `[320, 640]` 后，左边的 `values` 才绑定到新列表。`return values` 把新列表交给 `result`，调用方的 `widths` 仍指向原来的 `[320]`。两个名字指向不同列表，所以[身份比较](../02-names-objects-and-assignment/03-object-identity-and-equality.md#相等与身份分别判断)得到 `False`。

只需要返回拼接结果时，函数体可以直接写成 `return values + [width]`。调用方可以像示例那样用 `result` 保存新记录，也可以直接使用返回值。如果像上一节那样只写 `add_width(widths, 640)`，再读 `widths` 时只能看到 `[320]`。

> [!IMPORTANT] 参数名的绑定与共享对象的修改
> 普通参数直接接收一个实参时，**参数名绑定到实参表达式求得的对象**。给参数名重新赋值，只改变它在本次调用中的绑定。若通过参数修改了对象，其他引用这个对象的名称也能读到修改后的内容。

对本例的内置列表，把赋值改写成增强赋值（augmented assignment）`values += [width]` 会改变结果。这里的 `+=` 把右边的元素追加到原列表，再把同一个列表绑定给 `values`。这样 `widths` 也会有两项，`result is widths` 会得到 `True`。对[不可变的整数](../02-names-objects-and-assignment/04-mutation-and-shared-references.md#不可变对象与重新绑定)写 `width += 1`，则会算出下一个整数，再把本次调用中的 `width` 绑定到它。

## 返回并不复制对象

同样一句 `return values`，也可以把原列表交回来。下面的函数先向列表追加宽度，再返回它。调用方随后通过 `result` 记入第三张照片的宽度。

```python
def add_width(values, width):
    values.append(width)
    return values


widths = [320]
result = add_width(widths, 640)
print(result is widths)
result.append(960)
print(widths)
```

```text
True
[320, 640, 960]
```

用 `values = values + [width]` 的版本在返回时，`values` 已经指向拼出来的新列表。这一次，`values` 从头到尾都引用原列表。**`return` 交回的是表达式求得的对象**，所以函数结束后，`result` 和 `widths` 仍然共用一份记录。经 `result` 加入的 `960` 也能从 `widths` 读到。

如果只把函数里的 `return values` 换成 `return values.copy()`，复制发生时 `640` 已经写进了原列表。调用方再执行 `result.append(960)`，副本中有三项，`widths` 中有两项 `[320, 640]`。

> [!PRACTICE] 把副本交给原地更新的函数
> 已有函数会原地追加，而调用方还需要原记录时，可以先用 `working = widths.copy()` 建立工作副本，再调用 `add_width(working, 640)`。只追加宽度，复制外层列表就够了。如果元素本身也是列表，函数还要改动其中一个内层列表，就要让 `working` 的对应位置指向那个内层列表的副本。外层列表的[浅复制保留了对原有元素的引用](../02-names-objects-and-assignment/05-shallow-list-copies.md#外层独立与内层共享)。

## 同一个对象可以绑定多个参数

一张照片的原图宽 `640` 像素，预览图宽 `160` 像素，这两个宽度要分别登记。`record_widths` 把原图宽度追加到 `originals`，把预览图宽度追加到 `previews`。

```python
def record_widths(originals, previews):
    originals.append(640)
    previews.append(160)


photos = []
previews = []
record_widths(photos, previews)
print(photos, previews)

widths = []
record_widths(widths, widths)
print(widths)
```

```text
[640] [160]
[640, 160]
```

第一次调用前，两次 `[]` 各创建一个空列表。它们起初内容相等，两次追加却各有去处。第二次调用传了两次 `widths`，`originals` 和 `previews` 引用同一个列表。第一次追加留下 `[640]`，第二次追加就把 `160` 放在它后面。要分开保存原图和预览图的宽度，调用时就要提供两份独立的列表。

如果把这两个 `widths` 传给一个[用 `*values` 收集位置实参](02-parameters-and-call-forms.md#接收数量可变的实参)的函数，`values` 绑定到元组 `(widths, widths)`。元组的两个位置保存着同一个列表的引用，`values[0] is values[1]` 仍为 `True`。

## 参考资料

- [Python 3.14 官方教程 · 函数定义与参数传递](https://docs.python.org/3.14/tutorial/controlflow.html#defining-functions)
- [Python 3.14 语言参考 · 调用与参数绑定](https://docs.python.org/3.14/reference/expressions.html#calls)
- [Python 3.14 语言参考 · 增强赋值语句](https://docs.python.org/3.14/reference/simple_stmts.html#augmented-assignment-statements)
- [Python 3.14 语言参考 · return 语句](https://docs.python.org/3.14/reference/simple_stmts.html#the-return-statement)
- [Python 3.14 内置类型 · 通用序列运算](https://docs.python.org/3.14/builtins/stdtypes.html#common-sequence-operations)
- [Python 3.14 内置类型 · 可变序列运算](https://docs.python.org/3.14/builtins/stdtypes.html#mutable-sequence-types)

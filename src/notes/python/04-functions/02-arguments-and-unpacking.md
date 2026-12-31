---
title: 4.2 参数传递与解包
date: 2026-12-31
order: 2
---

# 4.2 参数传递与解包

## 参数与默认值

[第 3.2 节](../03-control-flow-and-iteration/02-for-and-range.md#在循环中计数)统计了宽度至少为 800 像素的图像有几张。如果有时以 800 为下限，有时又想改成 1000，可以把比较式中的下限写成形参 `minimum`。

```python
def count_wide(widths, minimum=800):
    count = 0
    for width in widths:
        if width >= minimum:
            count += 1
    return count


data = [640, 800, 1024]
print(count_wide(data))
print(count_wide(data, 1000))
print(count_wide(data, minimum=640))
```

输出为

```text
2
1
3
```

`return count` 和 `for` 对齐，遍历完列表才返回计数。三次调用使用同一组宽度，得到的计数不同，区别在于 `minimum` 的取值。

定义中的 `minimum=800` 指定了默认值。调用时省略 `minimum`，就用 800。`widths` 没有默认值，每次调用都要提供。

| 下限的传法 | `minimum` 的值 | 计入的宽度 |
| --- | --- | --- |
| 省略参数 | 800 | 800、1024 |
| 位置参数 | 1000 | 1024 |
| 关键字参数 | 640 | 640、800、1024 |

三次调用中，`data` 都是第一个位置参数，传给形参 `widths`。调用处的变量名可以和形参名不同。若[按名称传参](../01-variables/03-function-calls-and-type-conversion.md#用参数名指定用途)，就要用定义中的形参名。例如，`count_wide(minimum=640, widths=data)` 也返回 3。

> [!TIP] 检查参数缺失和重复
> 遇到 `TypeError`，可以先按位置把实参与形参配对，再看关键字参数。`count_wide(minimum=640)` 缺少 `widths`。`count_wide(data, 1000, minimum=640)` 给 `minimum` 传了两次值。这两次调用都在进入函数体之前报错。

## 调用时展开实参

[上一节](01-defining-functions-and-return-values.md#函数的定义与调用)计算像素总数时，宽度和高度保存在同一个元组里，调用处分别写了 `size[0]` 和 `size[1]`。用 `*` 可以把这两个元素按顺序传给函数。

```python
def pixel_count(width, height):
    return width * height


size = (640, 480)
print(pixel_count(size[0], size[1]))
print(pixel_count(*size))
```

输出为

```text
307200
307200
```

在函数调用的括号里，`*size` 将这个元组[解包](../03-control-flow-and-iteration/05-unpacking-and-pairing.md#解包赋值)成两个位置参数。对照下面三种写法，可以看清函数收到了什么。

| 调用 | `width` | `height` | 结果 |
| --- | --- | --- | --- |
| `pixel_count(640, 480)` | `640` | `480` | `307200` |
| `pixel_count(*size)` | `640` | `480` | `307200` |
| `pixel_count(size)` | 整个元组 | 缺少实参 | `TypeError` |

`*` 也能展开列表等其他可迭代对象。展开迭代器时会取完余下的元素。

要计算多张图像的像素总数，可以把实参解包写进[生成器表达式](../03-control-flow-and-iteration/06-comprehensions-and-generator-expressions.md#逐个求和)。

```python
def pixel_count(width, height):
    return width * height


sizes = [(640, 480), (800, 600)]
print(sum(pixel_count(*size) for size in sizes))
```

输出为

```text
787200
```

`for size in sizes` 每轮取出一个元组。第一次调用相当于 `pixel_count(640, 480)`，第二次相当于 `pixel_count(800, 600)`。`sum` 把两次返回的 `307200` 和 `480000` 相加。

### 用字典传入关键字参数

如果保存的是形参名和对应的值，可以用 `**` 将字典展开成关键字参数。

```python
def pixel_count(width, height):
    return width * height


info = {"height": 480, "width": 640}
print(pixel_count(**info))
```

输出为

```text
307200
```

这次调用相当于 `pixel_count(height=480, width=640)`。字典中的键必须是字符串。即使先写 `"height"`，`480` 也会按名字传给 `height`。多出一个键 `"unit"` 时，函数没有相应的形参，会引发 `TypeError`。

## 定义时接收多个参数

如果每次调用提供的数目不固定，定义函数时可以把 `*` 写在形参名前面。

```python
def show(*values, **options):
    print(values)
    print(options)


show(640, 480, unit="px")
show(1024)
```

输出为

```text
(640, 480)
{'unit': 'px'}
(1024,)
{}
```

在这个定义中，`*values` 把位置参数收进一个元组，`**options` 把关键字参数收进一个字典。第二次调用只有一个位置参数，所以元组里只有一个元素，字典为空。

常见的 `*args`、`**kwargs` 采用了相同的写法。若函数还定义了普通形参，先为它们分配相应的值，剩余的位置参数和关键字参数才分别收进元组和字典。

> [!IMPORTANT] 星号写在定义处还是调用处
> `def show(*values):` 把多个位置参数收进一个元组。`show(*size)` 把一个可迭代对象展开成多个位置参数。`**` 对关键字参数做相应的收集或展开。

## 小结

<div class="markdown-quick-reference">

### 指定参数与省略参数

[参数与默认值](#参数与默认值)

设 `data = [640, 800, 1024]`，函数 `count_wide(widths, minimum=800)` 统计大于或等于下限的宽度个数。

| 下限 | 调用 | 结果 |
| --- | --- | --- |
| 默认 800 | `count_wide(data)` | 返回 `2`。 |
| 指定 1000 | `count_wide(data, 1000)` | 返回 `1`。 |
| 指定 640 | `count_wide(data, minimum=640)` | 返回 `3`。 |

### 展开与收集

[展开实参](#调用时展开实参) · [按名字传参](#用字典传入关键字参数) · [接收多个参数](#定义时接收多个参数)

| 位置 | 写法 | 作用 |
| --- | --- | --- |
| 调用 | `f(*size)` | 依次展开为位置参数 |
| 调用 | `f(**info)` | 把键和值展开为关键字参数 |
| 定义 | `def f(*args):` | 用元组接收位置参数 |
| 定义 | `def f(**kwargs):` | 用字典接收关键字参数 |

</div>

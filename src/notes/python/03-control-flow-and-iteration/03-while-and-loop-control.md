---
title: 3.3 while 循环与循环控制
date: 2026-12-31
order: 3
---

# 3.3 while 循环与循环控制

## 按条件重复执行

`for` 每轮从一组数据中取出下一项。`while` 则在每轮开始前检查条件，条件成立就执行循环体，不成立就结束。

例如，用第 2.1 节的 [`pop` 方法](../02-sequences-and-containers/01-lists-and-tuples.md#删除并返回元素)从列表末尾逐个取出宽度，直到列表为空。

```python
widths = [640, 800, 1024]

while widths:
    print(widths.pop())

print(widths)
```

输出为

```text
1024
800
640
[]
```

前三行来自循环体内的 `print(widths.pop())`。每次调用 `pop()` 都会删除并返回末尾的元素，所以宽度按倒序输出。第四次检查时列表已空，循环结束。最后的 `[]` 来自循环外的 `print(widths)`。

如果只读取 `widths[-1]`，列表的长度就不会改变。对于这个非空列表，条件会一直成立，循环无法自行结束。

### 循环何时停止

保留原列表时，可以改用一个变量记录下一个要读的下标。

```python
widths = [640, 800, 1024]
i = 0

while i < len(widths):
    print(i, widths[i])
    i += 1

print("结束", i)
```

输出为

```text
0 640
1 800
2 1024
结束 3
```

每次取值前都要检查 `i < len(widths)`。第三轮末尾，`i` 从 2 增加到 3。下一次检查得到 `False`，程序直接执行循环外的输出语句，不会访问 `widths[3]`。如果列表一开始就为空，第一次检查便不成立。

## 跳过本轮与提前结束

下面的程序在遇到宽度 800 时执行 `continue`。

```python
widths = [640, 800, 1024]

for width in widths:
    if width == 800:
        continue
    print(width)
```

输出为

```text
640
1024
```

`continue` 跳过本轮剩下的语句。第二轮跳过了 `print(width)`，所以没有输出 800。第三轮仍然照常进行。

只把 `continue` 换成 `break`，程序就只输出 `640`。`break` 立即结束当前循环，第三轮也不会开始。

> [!WARNING] 在更新下标之前跳过本轮
> `while` 中的 `continue` 会立即回到条件判断。若靠 `i += 1` 推进循环，在它之前执行 `continue` 可能让下一轮反复读取同一项。逐个读完列表时，直接用 `for` 可以省去手动更新下标的步骤。

### 嵌套循环

把一个循环写进另一个循环的循环体，称为「嵌套循环」。外层循环每取出一组宽度，内层循环就从这组的第一个元素开始遍历。

```python
groups = [[640, 800, 1024], [1280, 1600]]

for group in groups:
    for width in group:
        if width == 800:
            break
        print(width)
```

输出为

```text
640
1280
1600
```

第一组先输出 640，遇到 800 时执行 `break`，剩下的 1024 被跳过。**`break` 只结束包含它的最内层循环。** 外层循环取出第二组后，内层循环重新开始，输出了后两行。

## 小结

<div class="markdown-quick-reference">

### 选择循环

[按条件重复](#按条件重复执行) · [循环何时停止](#循环何时停止)

**遍历元素**　`for width in widths:` 每轮取一个宽度。`while widths:` 每轮检查列表是否非空，需要在循环中改变条件或主动退出。

**循环条件**　`while` 每轮开始前检查条件。初次检查就为假时，循环体执行 0 次。`while widths:` 在列表为空时停止。

### 跳过与结束

[跳过本轮与提前结束](#跳过本轮与提前结束) · [嵌套循环](#嵌套循环)

| 语句 | 接下来执行什么 |
| --- | --- |
| `continue` | `for` 取下一项，`while` 重新检查条件 |
| `break` | 离开最内层循环，继续执行这一层循环之后的语句 |

</div>

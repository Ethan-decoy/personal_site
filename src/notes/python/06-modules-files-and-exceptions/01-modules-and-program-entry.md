---
title: 6.1 模块与程序入口
date: 2026-12-31
order: 1
---

# 6.1 模块与程序入口

[第 1.4 节](../01-variables/04-imports-attributes-and-methods.md#模块与函数)用 `import math` 导入了标准库里的模块。自己写的 `.py` 文件也可以作为模块导入。假设在 `sizes.py` 里写好了计算面积的函数，还在文件末尾试算了一次。另一个程序只想借用这个函数，导入时也会跟着试算吗？

## 导入时执行的代码

新建一个空目录，在里面保存两个文件。这一节的命令都在这个目录的终端里运行，`python` 指启动 Python 解释器的命令。

先写 `sizes.py`。

```python
def area(width, height):
    return width * height


print(area(640, 480))
```

再写 `report.py`。

```python
import sizes

print(sizes.area(800, 600))
```

在终端运行 `report.py`。

```powershell
python report.py
```

输出为

```text
307200
480000
```

`report.py` 里只写了一条 `print`，却看到了两个结果。第一行是执行 `import sizes` 时打印的。

第一次导入 `sizes` 时，Python 找到 `sizes.py`，从上往下执行模块最外层的代码，通常称为「顶层代码」。执行 `def` 时定义了函数，函数体暂时不运行。执行到文件末尾的 `print`，才调用 `area(640, 480)` 并打印结果。

导入完成后，`report.py` 里的名字 `sizes` 指向这个模块。下一行通过 `sizes.area` 取得函数，传入另一组宽高，打印第二个结果。

## 直接运行与导入

希望 `python sizes.py` 保留试算，又希望 `import sizes` 时跳过试算，可以利用模块里的名字 `__name__`。

把 `sizes.py` 改成下面这样。先在顶层加一条 `print`，观察两种运行方式下 `__name__` 的值。

```python
def area(width, height):
    return width * height


def main():
    print(area(640, 480))


print("模块名", __name__)
if __name__ == "__main__":
    main()
```

直接运行这个文件。

```powershell
python sizes.py
```

输出为

```text
模块名 __main__
307200
```

再运行原来的 `report.py`。

```powershell
python report.py
```

输出为

```text
模块名 sizes
480000
```

直接运行 `sizes.py` 时，它是这次程序的入口，Python 把它的 `__name__` 设为字符串 `"__main__"`。条件成立，执行缩进里的 `main()`。

运行 `report.py` 时，入口换成了 `report.py`。这次 `sizes.py` 作为模块导入，它的 `__name__` 是 `"sizes"`，条件不成立，跳过 `main()`。函数 `area` 已经定义好，仍然可以调用。

## 入口处的 main

`main` 是通常给入口函数取的名字。**让函数运行的是 `main()` 这次调用。** 如果只写 `def main():` 和函数体，即使直接运行文件，Python 也不会主动调用它。

观察完模块名，删掉 `sizes.py` 里的 `print("模块名", __name__)`，保留末尾的条件判断。现在再运行 `report.py`。

```powershell
python report.py
```

输出为

```text
480000
```

`if` 只管它下面缩进的那段代码。刚才输出模块名的语句写在 `if` 上面，所以在两种运行方式下都执行了。

> [!PRACTICE] 让脚本可以被导入
> 把供其他文件调用的函数和类定义在模块顶层。只在直接运行时才需要的操作放进 `main`，在 `if __name__ == "__main__":` 下面调用它。这样，其他文件就能单独使用其中的函数和类。

## 再次导入

同一个解释器里，模块首次成功导入后，Python 通常会保存这个模块对象。后面按同一个模块名再次导入时，会直接取用已经加载的模块。

在同一目录里新建 `check.py`。

```python
import sizes
import sizes as other

print(sizes is other)
```

运行这个文件。

```powershell
python check.py
```

输出为

```text
True
```

`as other` 只换了访问模块的名字。两个名字指向同一个模块对象。

> [!TIP] 修改模块后结果没有变化
> 在 Notebook 中改过 `sizes.py`，重新执行 `import sizes` 可能仍在使用先前的模块。先用 `print(sizes.__file__)` 核对实际导入的文件。路径正确时，可在保存工作后重启内核，再按顺序运行代码单元。

## 小结

<div class="markdown-quick-reference">

### 文件的运行方式

[导入时执行的代码](#导入时执行的代码) · [直接运行与导入](#直接运行与导入) · [入口处的 main](#入口处的-main)

设 `sizes.py` 和 `report.py` 在同一目录，`sizes.py` 只在 `if __name__ == "__main__":` 下面调用 `main()`。

| 运行方式 | `sizes.py` 中的 `__name__` | `sizes.py` 的执行情况 |
| --- | --- | --- |
| 直接运行 | `"__main__"` | 执行顶层代码，条件成立，调用 `main()` |
| 首次导入 | `"sizes"` | 执行顶层代码，条件不成立，跳过 `main()` |

### 已加载的模块

[再次导入](#再次导入)

同一解释器里，`import sizes` 和 `import sizes as other` 通常取得同一模块。`as` 改变当前文件中使用的名字。检查导入的源文件路径可用 `print(sizes.__file__)`。

</div>

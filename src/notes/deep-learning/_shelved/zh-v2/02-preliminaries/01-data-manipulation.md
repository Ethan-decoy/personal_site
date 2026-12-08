---
title: 数据操作
date: 2026-11-20
order: 1
---

# 数据操作

## 入门

### 什么是张量

**张量（tensor）**是程序里用来存数、做计算的一种对象。它可以只存一个数，也可以把数排成一串或一张表。深度学习里的输入数据、计算结果和模型参数，都可以用张量表示。

- 只存一个 `0`，得到一个**标量（scalar）**。
- 把 `0` 到 `5` 排成一串 `[0, 1, 2, 3, 4, 5]`，得到一个**向量（vector）**。
- 把同一串数每三个分一行，得到下面这个**矩阵（matrix）**。

```math
\begin{bmatrix}
0 & 1 & 2 \\
3 & 4 & 5
\end{bmatrix}
```

### 轴、维度和形状

要从这张表里取出 `5`，得先找到第 2 行，再找到第 3 列。行和列各对应一条**轴（axis）**。从左上角的 `0` 往下到 `3`，换的是行，沿轴 `0` 移动。往右到 `1`，换的是列，沿轴 `1` 移动。

**维度**数的是有几条轴，**形状（shape）**按顺序记每条轴有多长。这张表有两条轴，所以是二维的。它有 2 行、3 列，形状是 `(2, 3)`。把这两个轴长相乘，就得到元素总数 `2 × 3 = 6`。

如果再把 `6` 到 `11` 摆成同样大小的第二张表，取数时就得先选哪张表，再选行和列。这时形状是 `(2, 2, 3)`，第一个 `2` 表示有两张表。

| 数字的摆法 | 轴数 | 形状 | 元素总数 |
| --- | ---: | --- | ---: |
| 单独一个 `0` | 0 | `()` | 1 |
| `0` 到 `5` 排成一串 | 1 | `(6,)` | 6 |
| 两行三列的表 | 2 | `(2, 3)` | 6 |
| 两张两行三列的表 | 3 | `(2, 2, 3)` | 12 |

标量的形状 `()` 表示没有轴，它仍然存着一个数。把同一个 `0` 排成只有一项的 `[0]`，就有了一条长度为 `1` 的轴，形状是 `(1,)`。两种摆法都只存了一个数。

一张 RGB 彩图也可以这样存。同一个像素有红、绿、蓝三个值，按颜色各放到一张表里。每张表对应一个**颜色通道**，三张表摆在一起的形状就是 `(3, 高度, 宽度)`。

### 创建一维张量

现在用代码把刚才的 12 个数排成一串，记作 `x`。让框架从 `0` 开始数，每次加 `1`，到 `12` 之前停下，就会得到 `0` 到 `11`。

**Notebook** 是一份带有可运行代码格的笔记。比如在一格里创建 `x`，后一格就可以接着查看它的形状。动手时开一个新的 Python 会话，用电脑的中央处理器（CPU）来计算。

在页面上选好框架，其他标签组也会随之切换。沿着所选框架的代码格顺序运行，`x`、`X` 和 `Y` 会在后面的步骤中重新赋值或被修改。下文以原书输出为对照，本站补充的实跑输出及有版本差异的地方会就近注明。

<div data-note-tabs="创建一维张量" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

`npx.set_np()` 启用 MXNet 的 NumPy 语义。原书的 `np.arange(12)` 生成浮点元素。

```python
from mxnet import np, npx
npx.set_np()
```

```python
x = np.arange(12)
x
```

原书运行时先显示了一行 CPU 日志，接着显示 `x` 的值。

```text
[07:09:13] ../src/storage/storage.cc:196: Using Pooled (Naive) StorageManager for CPU
```

```text
array([ 0.,  1.,  2.,  3.,  4.,  5.,  6.,  7.,  8.,  9., 10., 11.])
```

</div>

<div data-note-tab="PyTorch">

先运行 `import torch`，加载 PyTorch。下一格的 `torch.arange(12)` 创建包含这 12 个整数的张量。最后一行只写 `x`，Notebook 就会显示它存着哪些数。

本站用 Python `3.13.14` 和 PyTorch `2.15.0+cpu` 顺序核对本框架的示例。

```python
import torch
```

```python
x = torch.arange(12)
x
```

```text
tensor([ 0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11])
```

如果想用浮点数存这些值，可以用 `dtype` 指定元素类型。

</div>

<div data-note-tab="TensorFlow">

本站用 Python `3.13.14` 和 TensorFlow `2.21.0` 在 CPU 上核对本框架的示例。

```python
import tensorflow as tf
```

```python
x = tf.range(12)
x
```

```text
<tf.Tensor: shape=(12,), dtype=int32, numpy=array([ 0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11], dtype=int32)>
```

</div>

<div data-note-tab="Paddle">

本站用 Python `3.13.14` 和 Paddle `3.3.1` 在 CPU 上核对本框架的示例。

```python
import paddle
```

```python
x = paddle.arange(12)
x
```

```text
Tensor(shape=[12], dtype=int64, place=Place(cpu), stop_gradient=True,
       [0 , 1 , 2 , 3 , 4 , 5 , 6 , 7 , 8 , 9 , 10, 11])
```

</div>

</div>

现在 `x` 里存着这 12 个数。写 `x * 2`，框架会把每个数乘以 2，返回一个新张量，里面的数依次是 0、2、4，一直到 22。

### 形状与元素总数

刚创建的 `x` 应该只有一条轴，长度是 `12`。用 `x.shape` 查看形状，得到的是 `(12,)`。逗号是 Python 写单项元组时的写法。接着查元素总数，也会得到 `12`。

<div data-note-tabs="形状与元素总数" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

`x.shape` 查看轴长，`x.size` 给出元素总数。

```python
x.shape
```

```text
(12,)
```

```python
x.size
```

```text
12
```

</div>

<div data-note-tab="PyTorch">

`x.shape` 显示为 `torch.Size([12])`，这就是 PyTorch 写出形状 `(12,)` 的方式。`x.numel()` 返回 `12`，表示 `x` 中一共有 12 个数。

```python
x.shape
```

```text
torch.Size([12])
```

```python
x.numel()
```

```text
12
```

</div>

<div data-note-tab="TensorFlow">

`tf.size(x)` 返回包含元素总数的标量张量。

```python
x.shape
```

```text
TensorShape([12])
```

```python
tf.size(x)
```

```text
<tf.Tensor: shape=(), dtype=int32, numpy=12>
```

</div>

<div data-note-tab="Paddle">

```python
x.shape
```

```text
[12]
```

`x.numel()` 返回装有元素总数的张量。原书的结果显示 `shape=[1]`，有一条长度为 `1` 的轴。Paddle `3.3.1` 显示 `shape=[]`，用没有轴的零维张量保存同一个数。下面是本站实跑的输出。

```python
x.numel()
```

```text
Tensor(shape=[], dtype=int64, place=Place(cpu), stop_gradient=True,
       12)
```

</div>

</div>

### 改变形状

开头把六个数从一串排成了两行。现在对 `x` 做同样的事，每行放四个数。`[0, 1, 2, 3]` 放第一行，`[4, 5, 6, 7]` 放第二行，`[8, 9, 10, 11]` 放第三行。这个操作叫**改变形状（reshape）**，排出来的结果记作 `X`。

现在有 3 行，每行 4 个，所以形状是 `(3, 4)`，元素总数仍然是 12。`x` 的形状 `(12,)` 和 `X` 的形状 `(3, 4)` 描述的是同一组数的两种摆法。这里保留了数值和顺序。

改形状时，各轴长度的乘积仍要等于 12。知道每行放 4 个，行数就可以用 `12 / 4` 算出来。写形状时，可以用一个 `-1` 让框架算出这条轴的长度。

<div data-note-tabs="改变形状" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X = x.reshape(3, 4)
X
```

```text
array([[ 0.,  1.,  2.,  3.],
       [ 4.,  5.,  6.,  7.],
       [ 8.,  9., 10., 11.]])
```

</div>

<div data-note-tab="PyTorch">

```python
X = x.reshape(3, 4)
X
```

```text
tensor([[ 0,  1,  2,  3],
        [ 4,  5,  6,  7],
        [ 8,  9, 10, 11]])
```

在 PyTorch 中，`x.reshape(-1, 4)` 会算出这一轴的长度是 3，得到的形状也是 `(3, 4)`。

PyTorch 的 `reshape` 可能返回共享存储的视图，也可能复制数据，取决于输入的布局。后续需要通过写入来修改源数据时，要按[张量视图的规则](https://docs.pytorch.org/docs/2.15/tensor_view.html)判断。

</div>

<div data-note-tab="TensorFlow">

```python
X = tf.reshape(x, (3, 4))
X
```

```text
<tf.Tensor: shape=(3, 4), dtype=int32, numpy=
array([[ 0,  1,  2,  3],
       [ 4,  5,  6,  7],
       [ 8,  9, 10, 11]], dtype=int32)>
```

</div>

<div data-note-tab="Paddle">

```python
X = paddle.reshape(x, (3, 4))
X
```

```text
Tensor(shape=[3, 4], dtype=int64, place=Place(cpu), stop_gradient=True,
       [[0 , 1 , 2 , 3 ],
        [4 , 5 , 6 , 7 ],
        [8 , 9 , 10, 11]])
```

</div>

</div>

### 用常量、随机数与列表初始化

- **用常量填满张量。** `zeros` 和 `ones` 分别填入 0 和 1。这里的形状 `(2, 3, 4)` 可以读成两个 `3 × 4` 的矩阵。
- **让框架随机取数。** 下面按形状 `(3, 4)` 从标准正态分布抽取 12 个数。这种分布的均值为 `0`，标准差为 `1`，靠近 `0` 的值更常见。原书展示的是一次采样，重跑时主要核对形状。后面也会用随机数给模型参数设置初值。
- **填入已知的数据。** 要逐个指定值，可以直接传入列表。像下面这样在列表里放几个小列表，每个小列表就对应一行。

<div data-note-tabs="用常量、随机数与列表初始化" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
np.zeros((2, 3, 4))
```

```text
array([[[0., 0., 0., 0.],
        [0., 0., 0., 0.],
        [0., 0., 0., 0.]],

       [[0., 0., 0., 0.],
        [0., 0., 0., 0.],
        [0., 0., 0., 0.]]])
```

```python
np.ones((2, 3, 4))
```

```text
array([[[1., 1., 1., 1.],
        [1., 1., 1., 1.],
        [1., 1., 1., 1.]],

       [[1., 1., 1., 1.],
        [1., 1., 1., 1.],
        [1., 1., 1., 1.]]])
```

```python
np.random.normal(0, 1, size=(3, 4))
```

```text
array([[ 2.2122064 ,  1.1630787 ,  0.7740038 ,  0.4838046 ],
       [ 1.0434403 ,  0.29956347,  1.1839255 ,  0.15302546],
       [ 1.8917114 , -1.1688148 , -1.2347414 ,  1.5580711 ]])
```

```python
np.array([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

```text
array([[2., 1., 4., 3.],
       [1., 2., 3., 4.],
       [4., 3., 2., 1.]])
```

</div>

<div data-note-tab="PyTorch">

```python
torch.zeros((2, 3, 4))
```

```text
tensor([[[0., 0., 0., 0.],
         [0., 0., 0., 0.],
         [0., 0., 0., 0.]],

        [[0., 0., 0., 0.],
         [0., 0., 0., 0.],
         [0., 0., 0., 0.]]])
```

```python
torch.ones((2, 3, 4))
```

```text
tensor([[[1., 1., 1., 1.],
         [1., 1., 1., 1.],
         [1., 1., 1., 1.]],

        [[1., 1., 1., 1.],
         [1., 1., 1., 1.],
         [1., 1., 1., 1.]]])
```

`torch.randn(3, 4)` 中的 `3` 和 `4` 指定形状，`randn` 决定按标准正态分布取数。

```python
torch.randn(3, 4)
```

```text
tensor([[-0.0135,  0.0665,  0.0912,  0.3212],
        [ 1.4653,  0.1843, -1.6995, -0.3036],
        [ 1.7646,  1.0450,  0.2457, -0.7732]])
```

```python
torch.tensor([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

```text
tensor([[2, 1, 4, 3],
        [1, 2, 3, 4],
        [4, 3, 2, 1]])
```

</div>

<div data-note-tab="TensorFlow">

```python
tf.zeros((2, 3, 4))
```

```text
<tf.Tensor: shape=(2, 3, 4), dtype=float32, numpy=
array([[[0., 0., 0., 0.],
        [0., 0., 0., 0.],
        [0., 0., 0., 0.]],

       [[0., 0., 0., 0.],
        [0., 0., 0., 0.],
        [0., 0., 0., 0.]]], dtype=float32)>
```

```python
tf.ones((2, 3, 4))
```

```text
<tf.Tensor: shape=(2, 3, 4), dtype=float32, numpy=
array([[[1., 1., 1., 1.],
        [1., 1., 1., 1.],
        [1., 1., 1., 1.]],

       [[1., 1., 1., 1.],
        [1., 1., 1., 1.],
        [1., 1., 1., 1.]]], dtype=float32)>
```

```python
tf.random.normal(shape=[3, 4])
```

```text
<tf.Tensor: shape=(3, 4), dtype=float32, numpy=
array([[-1.9437447 ,  1.7360141 ,  0.03836465, -0.23741092],
       [-0.7939557 , -0.89138025,  0.17875476, -1.8298926 ],
       [ 1.0334245 , -0.06715401, -1.0667316 , -1.1286876 ]],
      dtype=float32)>
```

```python
tf.constant([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

```text
<tf.Tensor: shape=(3, 4), dtype=int32, numpy=
array([[2, 1, 4, 3],
       [1, 2, 3, 4],
       [4, 3, 2, 1]], dtype=int32)>
```

</div>

<div data-note-tab="Paddle">

```python
paddle.zeros((2, 3, 4))
```

```text
Tensor(shape=[2, 3, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [[[0., 0., 0., 0.],
         [0., 0., 0., 0.],
         [0., 0., 0., 0.]],

        [[0., 0., 0., 0.],
         [0., 0., 0., 0.],
         [0., 0., 0., 0.]]])
```

```python
paddle.ones((2, 3, 4))
```

```text
Tensor(shape=[2, 3, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [[[1., 1., 1., 1.],
         [1., 1., 1., 1.],
         [1., 1., 1., 1.]],

        [[1., 1., 1., 1.],
         [1., 1., 1., 1.],
         [1., 1., 1., 1.]]])
```

```python
paddle.randn((3, 4), 'float32')
```

```text
Tensor(shape=[3, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [[ 0.34377271,  1.05267835, -0.08373270,  1.80384696],
        [-0.71695501, -0.93773055,  0.46765271,  0.22694604],
        [ 0.48074690, -1.88347197,  0.66850376,  0.23313034]])
```

```python
paddle.to_tensor([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

```text
Tensor(shape=[3, 4], dtype=int64, place=Place(cpu), stop_gradient=True,
       [[2, 1, 4, 3],
        [1, 2, 3, 4],
        [4, 3, 2, 1]])
```

</div>

</div>

## 运算符

### 逐元素运算

这次用 `x = [1, 2, 4, 8]` 和 `y = [2, 2, 2, 2]` 演示。把 `y` 的每一项都设为 `2`，便于看到 `x` 中的数做完不同运算会变成什么。

先算 `x + y` 的第一项。从两个张量各取第一项，得到 `1 + 2 = 3`。第二项同样取两个数，得到 `2 + 2 = 4`。依次算完四个位置，就得到 `[3, 4, 6, 10]`。

**逐元素运算（elementwise operation）**就是在每个位置做同一种运算。写成 $c_i = f(x_i, y_i)$ 时，$i$ 表示位置，$f$ 表示加、减、乘、除或求幂等运算。只有一个输入时，就逐个处理它的值，例如 `exp(x)` 在每个位置计算 $e^{x_i}$。

<div data-note-tabs="逐元素运算" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
x = np.array([1, 2, 4, 8])
y = np.array([2, 2, 2, 2])
x + y, x - y, x * y, x / y, x ** y  # **运算符是求幂运算
```

```text
(array([ 3.,  4.,  6., 10.]),
 array([-1.,  0.,  2.,  6.]),
 array([ 2.,  4.,  8., 16.]),
 array([0.5, 1. , 2. , 4. ]),
 array([ 1.,  4., 16., 64.]))
```

```python
np.exp(x)
```

```text
array([2.7182817e+00, 7.3890562e+00, 5.4598148e+01, 2.9809580e+03])
```

</div>

<div data-note-tab="PyTorch">

```python
x = torch.tensor([1.0, 2, 4, 8])
y = torch.tensor([2, 2, 2, 2])
x + y, x - y, x * y, x / y, x ** y  # **运算符是求幂运算
```

```text
(tensor([ 3.,  4.,  6., 10.]),
 tensor([-1.,  0.,  2.,  6.]),
 tensor([ 2.,  4.,  8., 16.]),
 tensor([0.5000, 1.0000, 2.0000, 4.0000]),
 tensor([ 1.,  4., 16., 64.]))
```

```python
torch.exp(x)
```

```text
tensor([2.7183e+00, 7.3891e+00, 5.4598e+01, 2.9810e+03])
```

</div>

<div data-note-tab="TensorFlow">

```python
x = tf.constant([1.0, 2, 4, 8])
y = tf.constant([2.0, 2, 2, 2])
x + y, x - y, x * y, x / y, x ** y  # **运算符是求幂运算
```

```text
(<tf.Tensor: shape=(4,), dtype=float32, numpy=array([ 3.,  4.,  6., 10.], dtype=float32)>,
 <tf.Tensor: shape=(4,), dtype=float32, numpy=array([-1.,  0.,  2.,  6.], dtype=float32)>,
 <tf.Tensor: shape=(4,), dtype=float32, numpy=array([ 2.,  4.,  8., 16.], dtype=float32)>,
 <tf.Tensor: shape=(4,), dtype=float32, numpy=array([0.5, 1. , 2. , 4. ], dtype=float32)>,
 <tf.Tensor: shape=(4,), dtype=float32, numpy=array([ 1.,  4., 16., 64.], dtype=float32)>)
```

```python
tf.exp(x)
```

```text
<tf.Tensor: shape=(4,), dtype=float32, numpy=
array([2.7182817e+00, 7.3890562e+00, 5.4598148e+01, 2.9809580e+03],
      dtype=float32)>
```

</div>

<div data-note-tab="Paddle">

这里把两个输入的元素类型都设为 `float32`，用同一种浮点类型完成这五种运算。

```python
x = paddle.to_tensor([1, 2, 4, 8], dtype="float32")
y = paddle.to_tensor([2, 2, 2, 2], dtype="float32")
x + y, x - y, x * y, x / y, x ** y  # **运算符是求幂运算
```

```text
(Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [3. , 4. , 6. , 10.]),
 Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [-1.,  0.,  2.,  6.]),
 Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [2. , 4. , 8. , 16.]),
 Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [0.50000000, 1.        , 2.        , 4.        ]),
 Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [1. , 4. , 16., 64.]))
```

```python
paddle.exp(x)
```

```text
Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [2.71828175   , 7.38905621   , 54.59814835  , 2980.95800781])
```

</div>

</div>

逐元素乘法会把同一位置的两个值相乘。向量点积和矩阵乘法还涉及沿轴求和，见[线性代数](03-linear-algebra.md#线性代数)。

### 沿已有轴拼接

拼接把多个张量沿一个**已有的轴**接在一起。对下面的两个矩阵，拼接轴长度相加，另一轴长度须一致。

- 沿轴 `0` 拼接，把 `Y` 的行接在 `X` 下方，得到 `(6, 4)`。
- 沿轴 `1` 拼接，把 `Y` 的列接在 `X` 右侧，得到 `(3, 8)`。

这里用 `0` 到 `11` 重新创建 `X`，再用初始化一节的列表创建 `Y`。两者都是形状为 `(3, 4)` 的浮点张量，所以沿行、沿列都能拼接。后面的比较和索引从这两组值开始。

<div data-note-tabs="沿已有轴拼接" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X = np.arange(12).reshape(3, 4)
Y = np.array([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
np.concatenate([X, Y], axis=0), np.concatenate([X, Y], axis=1)
```

```text
(array([[ 0.,  1.,  2.,  3.],
        [ 4.,  5.,  6.,  7.],
        [ 8.,  9., 10., 11.],
        [ 2.,  1.,  4.,  3.],
        [ 1.,  2.,  3.,  4.],
        [ 4.,  3.,  2.,  1.]]),
 array([[ 0.,  1.,  2.,  3.,  2.,  1.,  4.,  3.],
        [ 4.,  5.,  6.,  7.,  1.,  2.,  3.,  4.],
        [ 8.,  9., 10., 11.,  4.,  3.,  2.,  1.]]))
```

</div>

<div data-note-tab="PyTorch">

```python
X = torch.arange(12, dtype=torch.float32).reshape(3, 4)
Y = torch.tensor([[2.0, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
torch.cat((X, Y), dim=0), torch.cat((X, Y), dim=1)
```

```text
(tensor([[ 0.,  1.,  2.,  3.],
         [ 4.,  5.,  6.,  7.],
         [ 8.,  9., 10., 11.],
         [ 2.,  1.,  4.,  3.],
         [ 1.,  2.,  3.,  4.],
         [ 4.,  3.,  2.,  1.]]),
 tensor([[ 0.,  1.,  2.,  3.,  2.,  1.,  4.,  3.],
         [ 4.,  5.,  6.,  7.,  1.,  2.,  3.,  4.],
         [ 8.,  9., 10., 11.,  4.,  3.,  2.,  1.]]))
```

</div>

<div data-note-tab="TensorFlow">

```python
X = tf.reshape(tf.range(12, dtype=tf.float32), (3, 4))
Y = tf.constant([[2.0, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
tf.concat([X, Y], axis=0), tf.concat([X, Y], axis=1)
```

```text
(<tf.Tensor: shape=(6, 4), dtype=float32, numpy=
 array([[ 0.,  1.,  2.,  3.],
        [ 4.,  5.,  6.,  7.],
        [ 8.,  9., 10., 11.],
        [ 2.,  1.,  4.,  3.],
        [ 1.,  2.,  3.,  4.],
        [ 4.,  3.,  2.,  1.]], dtype=float32)>,
 <tf.Tensor: shape=(3, 8), dtype=float32, numpy=
 array([[ 0.,  1.,  2.,  3.,  2.,  1.,  4.,  3.],
        [ 4.,  5.,  6.,  7.,  1.,  2.,  3.,  4.],
        [ 8.,  9., 10., 11.,  4.,  3.,  2.,  1.]], dtype=float32)>)
```

</div>

<div data-note-tab="Paddle">

```python
X = paddle.arange(12, dtype='float32').reshape((3, 4))
Y = paddle.to_tensor([[2.0, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
paddle.concat((X, Y), axis=0), paddle.concat((X, Y), axis=1)
```

```text
(Tensor(shape=[6, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [[0. , 1. , 2. , 3. ],
         [4. , 5. , 6. , 7. ],
         [8. , 9. , 10., 11.],
         [2. , 1. , 4. , 3. ],
         [1. , 2. , 3. , 4. ],
         [4. , 3. , 2. , 1. ]]),
 Tensor(shape=[3, 8], dtype=float32, place=Place(cpu), stop_gradient=True,
        [[0. , 1. , 2. , 3. , 2. , 1. , 4. , 3. ],
         [4. , 5. , 6. , 7. , 1. , 2. , 3. , 4. ],
         [8. , 9. , 10., 11., 4. , 3. , 2. , 1. ]]))
```

</div>

</div>

### 比较得到布尔张量

`X == Y` 比较两个张量同一位置的元素，相等得到 `True`，其余位置得到 `False`。本例返回一个形状为 `(3, 4)` 的布尔张量。首行的第二、第四个元素相等。

<div data-note-tabs="比较得到布尔张量" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X == Y
```

```text
array([[False,  True, False,  True],
       [False, False, False, False],
       [False, False, False, False]])
```

</div>

<div data-note-tab="PyTorch">

```python
X == Y
```

```text
tensor([[False,  True, False,  True],
        [False, False, False, False],
        [False, False, False, False]])
```

</div>

<div data-note-tab="TensorFlow">

```python
X == Y
```

```text
<tf.Tensor: shape=(3, 4), dtype=bool, numpy=
array([[False,  True, False,  True],
       [False, False, False, False],
       [False, False, False, False]])>
```

</div>

<div data-note-tab="Paddle">

```python
X == Y
```

```text
Tensor(shape=[3, 4], dtype=bool, place=Place(cpu), stop_gradient=True,
       [[False, True , False, True ],
        [False, False, False, False],
        [False, False, False, False]])
```

</div>

</div>

### 对所有元素求和

对拼接前的 `X` 求和，就是把其中的数依次加起来，得到 `0 + 1 + … + 11 = 66`。把多个元素合成一个结果的运算叫**归约（reduction）**。这里沿所有轴归约，只留下一个和值。

<div data-note-tabs="对所有元素求和" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X.sum()
```

```text
array(66.)
```

</div>

<div data-note-tab="PyTorch">

在 PyTorch 中，这个和值存在形状为 `()` 的零维张量里。

```python
X.sum()
```

```text
tensor(66.)
```

</div>

<div data-note-tab="TensorFlow">

```python
tf.reduce_sum(X)
```

```text
<tf.Tensor: shape=(), dtype=float32, numpy=66.0>
```

</div>

<div data-note-tab="Paddle">

下面是 Paddle `3.3.1` 的实跑输出。原书这里显示 `shape=[1]`，此处的 `shape=[]` 表示和值存于没有轴的张量里。

```python
X.sum()
```

```text
Tensor(shape=[], dtype=float32, place=Place(cpu), stop_gradient=True,
       66.)
```

</div>

</div>

## 广播机制

下面让一列数 `[0, 1, 2]` 和一行数 `[0, 1]` 相加。先看结果的第二行。左边这一行只有 `1`，就让它分别加上右边的 `0` 和 `1`。这一行得到 `[1 + 0, 1 + 1] = [1, 2]`。

第一行和第三行也取自己的那个数，各加一次右边的两个数。这样排出三行两列，结果是 `[[0, 1], [1, 2], [2, 3]]`。这种按形状为逐元素运算配对输入的规则叫**广播（broadcasting）**。在这里，`a` 的形状是 `(3, 1)`，列方向只有一项可取。`b` 的形状是 `(1, 2)`，三个结果行都从它的同一行取数。

> [!IMPORTANT] 广播从末轴对齐形状
> 从最右侧逐轴对齐，缺失的轴按长度 `1` 处理。两轴长度相同就保留该长度。有一个长度为 `1` 时，结果使用另一个轴的长度。两个长度不同且都不为 `1` 时，这两个形状无法广播。

| 左侧形状 | 右侧形状 | 结果 |
| --- | --- | --- |
| `(3, 1)` | `(1, 2)` | `(3, 2)` |
| `(2, 3, 1)` | `(4,)`，对齐为 `(1, 1, 4)` | `(2, 3, 4)` |
| `(2, 3)` | `(2, 4)` | 末轴的 `3` 与 `4` 冲突 |

<div data-note-tabs="广播机制" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
a = np.arange(3).reshape(3, 1)
b = np.arange(2).reshape(1, 2)
a, b
```

```text
(array([[0.],
        [1.],
        [2.]]),
 array([[0., 1.]]))
```

```python
a + b
```

```text
array([[0., 1.],
       [1., 2.],
       [2., 3.]])
```

</div>

<div data-note-tab="PyTorch">

PyTorch 可以按这条规则直接读取输入数据，无需先复制出两个 `(3, 2)` 的输入张量。[PyTorch 广播规则](https://docs.pytorch.org/docs/2.15/notes/broadcasting.html)

```python
a = torch.arange(3).reshape((3, 1))
b = torch.arange(2).reshape((1, 2))
a, b
```

```text
(tensor([[0],
         [1],
         [2]]),
 tensor([[0, 1]]))
```

```python
a + b
```

```text
tensor([[0, 1],
        [1, 2],
        [2, 3]])
```

</div>

<div data-note-tab="TensorFlow">

```python
a = tf.reshape(tf.range(3), (3, 1))
b = tf.reshape(tf.range(2), (1, 2))
a, b
```

```text
(<tf.Tensor: shape=(3, 1), dtype=int32, numpy=
 array([[0],
        [1],
        [2]], dtype=int32)>,
 <tf.Tensor: shape=(1, 2), dtype=int32, numpy=array([[0, 1]], dtype=int32)>)
```

```python
a + b
```

```text
<tf.Tensor: shape=(3, 2), dtype=int32, numpy=
array([[0, 1],
       [1, 2],
       [2, 3]], dtype=int32)>
```

</div>

<div data-note-tab="Paddle">

```python
a = paddle.reshape(paddle.arange(3), (3, 1))
b = paddle.reshape(paddle.arange(2), (1, 2))
a, b
```

```text
(Tensor(shape=[3, 1], dtype=int64, place=Place(cpu), stop_gradient=True,
        [[0],
         [1],
         [2]]),
 Tensor(shape=[1, 2], dtype=int64, place=Place(cpu), stop_gradient=True,
        [[0, 1]]))
```

```python
a + b
```

```text
Tensor(shape=[3, 2], dtype=int64, place=Place(cpu), stop_gradient=True,
       [[0, 1],
        [1, 2],
        [2, 3]])
```

</div>

</div>

## 索引和切片

### 读取指定的行

索引从 `0` 开始，`-1` 表示相应轴的最后一个位置。对前面的二维 `X`，只给一个索引会操作第一个轴，也就是行。`X[-1]` 取最后一行，结果形状为 `(4,)`。切片 `X[1:3]` 包含索引 `1` 和 `2`，选出第二、第三行，结果形状为 `(2, 4)`。

<div data-note-tabs="读取指定的行" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X[-1], X[1:3]
```

```text
(array([ 8.,  9., 10., 11.]),
 array([[ 4.,  5.,  6.,  7.],
        [ 8.,  9., 10., 11.]]))
```

</div>

<div data-note-tab="PyTorch">

```python
X[-1], X[1:3]
```

```text
(tensor([ 8.,  9., 10., 11.]),
 tensor([[ 4.,  5.,  6.,  7.],
         [ 8.,  9., 10., 11.]]))
```

</div>

<div data-note-tab="TensorFlow">

```python
X[-1], X[1:3]
```

```text
(<tf.Tensor: shape=(4,), dtype=float32, numpy=array([ 8.,  9., 10., 11.], dtype=float32)>,
 <tf.Tensor: shape=(2, 4), dtype=float32, numpy=
 array([[ 4.,  5.,  6.,  7.],
        [ 8.,  9., 10., 11.]], dtype=float32)>)
```

</div>

<div data-note-tab="Paddle">

```python
X[-1], X[1:3]
```

```text
(Tensor(shape=[4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [8. , 9. , 10., 11.]),
 Tensor(shape=[2, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
        [[4. , 5. , 6. , 7. ],
         [8. , 9. , 10., 11.]]))
```

</div>

</div>

### 写入元素与切片

用原书选的 `9` 和 `12` 观察写入。先把第二行第三列的 `6` 改成 `9`，看哪一格发生变化。再让前两行都变成 `12`。原来的数是 `0` 到 `11`，这样一眼就能看出哪些行写入了新值。

<div data-note-tabs="写入元素与切片" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
X[1, 2] = 9
X
```

```text
array([[ 0.,  1.,  2.,  3.],
       [ 4.,  5.,  9.,  7.],
       [ 8.,  9., 10., 11.]])
```

```python
X[0:2, :] = 12
X
```

```text
array([[12., 12., 12., 12.],
       [12., 12., 12., 12.],
       [ 8.,  9., 10., 11.]])
```

</div>

<div data-note-tab="PyTorch">

`X[1, 2] = 9` 将第二行第三列的元素写成 9。`X[0:2, :] = 12` 选前两行和所有列，把这个范围内的元素都写成 `12`。

```python
X[1, 2] = 9
X
```

```text
tensor([[ 0.,  1.,  2.,  3.],
        [ 4.,  5.,  9.,  7.],
        [ 8.,  9., 10., 11.]])
```

```python
X[0:2, :] = 12
X
```

```text
tensor([[12., 12., 12., 12.],
        [12., 12., 12., 12.],
        [ 8.,  9., 10., 11.]])
```

</div>

<div data-note-tab="TensorFlow">

普通 `tf.Tensor` 的值在创建后固定。写入时，先用 `tf.Variable` 管理可变状态，再对索引位置或切片调用 `assign`。

```python
X_var = tf.Variable(X)
X_var[1, 2].assign(9)
X_var
```

```text
<tf.Variable 'Variable:0' shape=(3, 4) dtype=float32, numpy=
array([[ 0.,  1.,  2.,  3.],
       [ 4.,  5.,  9.,  7.],
       [ 8.,  9., 10., 11.]], dtype=float32)>
```

```python
X_var = tf.Variable(X)
rows = X_var[0:2, :]
rows.assign(tf.ones(rows.shape, dtype=tf.float32) * 12)
X_var
```

```text
<tf.Variable 'Variable:0' shape=(3, 4) dtype=float32, numpy=
array([[12., 12., 12., 12.],
       [12., 12., 12., 12.],
       [ 8.,  9., 10., 11.]], dtype=float32)>
```

两个单元都从 `X` 创建各自的 `X_var`。`assign` 写入的是 `X_var`。涉及求导时，读取该变量会使用写入后的当前值。关于赋值与梯度路径的关系，见 [TensorFlow 自动微分指南](https://www.tensorflow.org/guide/autodiff#cases_where_gradient_returns_none)。

</div>

<div data-note-tab="Paddle">

```python
X[1, 2] = 9
X
```

```text
Tensor(shape=[3, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [[0. , 1. , 2. , 3. ],
        [4. , 5. , 9. , 7. ],
        [8. , 9. , 10., 11.]])
```

```python
X[0:2, :] = 12
X
```

```text
Tensor(shape=[3, 4], dtype=float32, place=Place(cpu), stop_gradient=True,
       [[12., 12., 12., 12.],
        [12., 12., 12., 12.],
        [8. , 9. , 10., 11.]])
```

</div>

</div>

## 节省内存

这里接着使用刚才的 `X` 和 `Y`。MXNet、PyTorch 和 Paddle 的切片直接写入 `X`，所以 `X` 的前两行都是 `12`。TensorFlow 的写入发生在 `X_var`，下面的 `X` 还存着 `0` 到 `11`。`Y` 仍是拼接示例里创建的那组数。

### 重新绑定名称

`Y = Y + X` 先取两边对应位置的数相加，再把名称 `Y` 绑定到结果。比如默认的 PyTorch 示例中，`Y` 左上角原来是 `2`，加上 `X` 左上角的 `12` 后得到 `14`。

若其他名称还指向原来的 `Y`，通过它们仍可读到旧值。Python 的 `id()` 可以用来核对一个名字前后是否指向同一个对象。这里比较得到 `False`，两次读取的是不同的对象。

<div data-note-tabs="重新绑定名称" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
before = id(Y)
Y = Y + X
id(Y) == before
```

```text
False
```

</div>

<div data-note-tab="PyTorch">

```python
before = id(Y)
Y = Y + X
id(Y) == before
```

```text
False
```

</div>

<div data-note-tab="TensorFlow">

```python
before = id(Y)
Y = Y + X
id(Y) == before
```

```text
False
```

</div>

<div data-note-tab="Paddle">

```python
before = id(Y)
Y = Y + X
id(Y) == before
```

```text
False
```

</div>

</div>

### 比较写入和重新绑定

先创建一个与 `Y` 同形状的全零目标 `Z`。算出 `X + Y` 后，可以把结果写进这个目标，也可以让 `Z` 指向结果张量。原书示例记录了两次 `id(Z)`，只需比较同一次运行里的两个编号是否相同。

<div data-note-tabs="比较写入和重新绑定" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
Z = np.zeros_like(Y)
print('id(Z):', id(Z))
Z[:] = X + Y
print('id(Z):', id(Z))
```

```text
id(Z): 139772097851776
id(Z): 139772097851776
```

</div>

<div data-note-tab="PyTorch">

```python
Z = torch.zeros_like(Y)
print('id(Z):', id(Z))
Z[:] = X + Y
print('id(Z):', id(Z))
```

```text
id(Z): 140327634811696
id(Z): 140327634811696
```

</div>

<div data-note-tab="TensorFlow">

`assign` 将 `X + Y` 写入已有的 `tf.Variable`，示例中的两次 `id(Z)` 对应同一个对象。

```python
Z = tf.Variable(tf.zeros_like(Y))
print('id(Z):', id(Z))
Z.assign(X + Y)
print('id(Z):', id(Z))
```

```text
id(Z): 140005044197312
id(Z): 140005044197312
```

</div>

<div data-note-tab="Paddle">

原书在这里用 `Z = X + Y` 重新绑定名称，所以前后 `id(Z)` 不同。

```python
Z = paddle.zeros_like(Y)
print('id(Z):', id(Z))
Z = X + Y
print('id(Z):', id(Z))
```

```text
id(Z): 140016047430960
id(Z): 140016046997040
```

</div>

</div>

> [!IMPORTANT] 重新绑定与原地写入
>
> 以 PyTorch 为例，`Y = Y + X` 改变名称指向的对象。`Z[:] = X + Y` 先生成加法结果，再把值写入已有的 `Z`。本例的 `X += Y` 直接把加法结果写进 `X`。

### 加法更新后检查对象身份

把更新后的 `Y` 加到 `X` 或由 `X` 建立的可写变量上，看看加法前后的对象身份是否相同。`True` 说明两次读到的是同一个对象，`False` 说明名称指向了另一个对象。

<div data-note-tabs="加法更新后检查对象身份" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
before = id(X)
X += Y
id(X) == before
```

```text
True
```

</div>

<div data-note-tab="PyTorch">

本例的 `X` 和 `Y` 形状相同，且不参与梯度计算，可以就地更新 `X`。涉及自动微分时，还要看旧值是否会在反向传播中用到。反向传播依次用到哪些值，见[从损失回到参数](05-automatic-differentiation.md#从损失回到参数)。

```python
before = id(X)
X += Y
id(X) == before
```

```text
True
```

</div>

<div data-note-tab="TensorFlow">

用 `tf.Variable(X)` 把 `X` 的值放进可写变量 `X_state`。`assign_add(Y)` 将它当前的值加上 `Y`，把结果写回同一个变量。下面是本站实跑的结果。

```python
X_state = tf.Variable(X)
before = id(X_state)
X_state.assign_add(Y)
id(X_state) == before
```

```text
True
```

> [!NOTE] TensorFlow 图中的多步加法
>
> 原书的这个例子从 `X` 开始，加四次 `Y`。`X_state` 是上面独立建立的变量，这里仍读 `X` 的原值。它左上角是 `0`，`Y` 左上角在 `Y = Y + X` 后是 `2 + 0 = 2`，所以结果的左上角是 `0 + 4 × 2 = 8`。
>
> `tf.function` 把这些步骤连成计算图。创建 `Z` 的那一步和返回值无关，图优化可以去掉它。临时存储能否复用取决于具体的图和运行条件。[TensorFlow 图执行指南](https://www.tensorflow.org/guide/intro_to_graphs)
>
> ```python
> @tf.function
> def computation(X, Y):
>     Z = tf.zeros_like(Y)  # Z 不参与返回值的计算
>     A = X + Y
>     B = A + Y
>     C = B + Y
>     return C + Y
>
> computation(X, Y)
> ```
>
> ```text
> <tf.Tensor: shape=(3, 4), dtype=float32, numpy=
> array([[ 8.,  9., 26., 27.],
>        [24., 33., 42., 51.],
>        [56., 57., 58., 59.]], dtype=float32)>
> ```

</div>

<div data-note-tab="Paddle">

原书和本站的 Paddle `3.3.1` 实跑都得到 `False`。在这里执行 `X += Y` 之后，名称 `X` 指向另一个 Python 对象。

```python
before = id(X)
X += Y
id(X) == before
```

```text
False
```

</div>

</div>

`id()` 验证的是对象身份。张量的底层存储和临时分配由框架管理，评价峰值内存需要在给定设备和运算条件下单独测量。

## 转换为其他Python对象

### 在张量与 NumPy 数组之间转换

框架张量和 NumPy 的 `ndarray` 都能表示这里的数值。转换时分别核对返回类型和共享存储的条件。

<div data-note-tabs="在张量与 NumPy 数组之间转换" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
A = X.asnumpy()
B = np.array(A)
type(A), type(B)
```

```text
(numpy.ndarray, mxnet.numpy.ndarray)
```

</div>

<div data-note-tab="PyTorch">

先用 `X.numpy()` 得到 NumPy 数组，再用 `torch.tensor(A)` 构造 PyTorch 张量。下面的输出可以用来核对两次转换的对象类型。

```python
A = X.numpy()
B = torch.tensor(A)
type(A), type(B)
```

```text
(numpy.ndarray, torch.Tensor)
```

> [!IMPORTANT] 共享存储使两侧都能看到写入
> 对本例的普通 CPU 张量，`X.numpy()` 返回共享存储的数组。`torch.from_numpy(A)` 也为兼容数组建立共享存储的张量。`torch.tensor(A)` 会复制元素，创建独立的数据。

`numpy()` 的默认转换要求张量在 CPU 上、不需要梯度，且类型和布局受 NumPy 支持。共轭视图等其他情况参见[张量转 NumPy 的条件](https://docs.pytorch.org/docs/2.15/generated/torch.Tensor.numpy.html)，共享数据的用法可看 [PyTorch 示例](https://docs.pytorch.org/tutorials/beginner/basics/tensorqs_tutorial.html#bridge-with-numpy)。

下面用新的两元素张量独立演示修改的传播。写入数组后，共享同一存储的两个张量 `original` 和 `shared` 都读到 `9`，通过复制创建的 `copied` 仍读到 `1`。输出来自本站实跑。

```python
original = torch.tensor([1, 2])
array = original.numpy()
copied = torch.tensor(array)
shared = torch.from_numpy(array)

array[0] = 9
original.tolist(), copied.tolist(), shared.tolist()
```

```text
([9, 2], [1, 2], [9, 2])
```

</div>

<div data-note-tab="TensorFlow">

```python
A = X.numpy()
B = tf.constant(A)
type(A), type(B)
```

```text
(numpy.ndarray, tensorflow.python.framework.ops.EagerTensor)
```

</div>

<div data-note-tab="Paddle">

```python
A = X.numpy()
B = paddle.to_tensor(A)
type(A), type(B)
```

```text
(numpy.ndarray, paddle.Tensor)
```

</div>

</div>

### 从单元素张量提取 Python 数值

包含一个元素的张量可以用 `.item()` 提取对应的 Python 数值，再按需调用 `float()` 或 `int()`。这里 `int(3.5)` 得到 `3`。

<div data-note-tabs="从单元素张量提取 Python 数值" data-note-tabs-default="PyTorch" data-note-tabs-sync="framework">

<div data-note-tab="MXNet">

```python
a = np.array([3.5])
value = a.item()
a, value, float(value), int(value)
```

```text
(array([3.5]), 3.5, 3.5, 3)
```

</div>

<div data-note-tab="PyTorch">

```python
a = torch.tensor([3.5])
value = a.item()
a, value, float(value), int(value)
```

```text
(tensor([3.5000]), 3.5, 3.5, 3)
```

</div>

<div data-note-tab="TensorFlow">

`tf.constant([3.5]).numpy()` 返回一维 `ndarray`。NumPy 2.4 起，这类数组需要先用 `.item()` 等方式提取单个值，再调用 `float()` 或 `int()`。[NumPy 2.4 发布说明](https://numpy.org/doc/2.4/release/2.4.0-notes.html)

```python
a = tf.constant([3.5]).numpy()
value = a.item()
a, value, float(value), int(value)
```

```text
(array([3.5], dtype=float32), 3.5, 3.5, 3)
```

</div>

<div data-note-tab="Paddle">

```python
a = paddle.to_tensor([3.5])
value = a.item()
a, value, float(value), int(value)
```

```text
(Tensor(shape=[1], dtype=float32, place=Place(cpu), stop_gradient=True,
        [3.50000000]),
 3.5,
 3.5,
 3)
```

</div>

</div>

## 小结

- 先看形状和轴，再判断逐元素运算、广播、拼接或索引后的输出形状。
- 写入时看名称绑定、对象与底层存储。多个对象共享存储时，可以看到同一份数据的修改。
- 在张量、NumPy 数组和 Python 数值之间转换时，分别核对返回类型与复制条件。

## 练习

1. 重新运行[拼接示例](#沿已有轴拼接)以恢复 `X` 和 `Y` 的初值，再把 `X == Y` 分别改为 `X < Y` 和 `X > Y`。先判断哪些位置会为 `True`，再核对输出的形状、类型和值。
1. 用三维张量替换[广播示例](#广播机制)中的两个输入，例如形状为 `(2, 1, 3)` 和 `(1, 4, 1)`。先预测结果形状，再运行代码确认。若把后一形状改为 `(1, 4, 2)`，观察哪一轴使加法无法进行。

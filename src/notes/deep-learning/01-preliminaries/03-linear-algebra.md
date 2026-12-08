---
title: 线性代数
date: 2026-12-03
order: 3
---

# 线性代数<span id="sec-linear-algebra"></span>

将图像小批量除以 $255$ 只是孤立地缩放每个像素，而预测模型必须把成百上千个输入特征组合起来做出决策。*线性代数*正是描述这类加权组合的数学语言，让我们能够用一条简洁的方程表达整层网络在一个小批量上的前向传播，并提前读出其输出形状与浮点运算开销。

考虑一个将 $28 \times 28$ 灰度服装图像（[第 3 章](https://zh.d2l.ai/chapter_linear-classification/index.html)）分入 $10$ 个类别的线性图像分类器。展平每张照片得到 $28 \times 28 = 784$ 个像素。将一个含 $256$ 张展平图像的小批量按行堆叠为数据矩阵 $\mathbf{X} \in \mathbb{R}^{256 \times 784}$，将 $10$ 个类别各自对应的 $784$ 个权重按列排成矩阵 $\mathbf{W} \in \mathbb{R}^{784 \times 10}$，并将 $10$ 个类别偏置收集到 $\mathbf{b} \in \mathbb{R}^{10}$ 中（共计 $7{,}850$ 个参数），则整个小批量全部 $256 \times 10 = 2{,}560$ 个类别得分可统一表示为

<span id="eq-linear-algebra-auto-1"></span>

```math
\mathbf{O} = \mathbf{X}\mathbf{W} + \mathbf{b}, \tag{1.3.1}
```

其中 $\mathbf{b}$ 通过广播加到每一行上（[图 1.3.1](#fig-la-matmul)）。

<figure class="markdown-illustration" id="fig-la-matmul">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.1: 线性分类器对含 256 张图像和 10 个类别的小批量的得分计算。\(\mathbf{X}\) 的第 \(i\) 行保存第 \(i\) 张图像，\(\mathbf{W}\) 的第 \(j\) 列保存第 \(j\) 类的权重，两者汇合得到得分 \(o_{ij}\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/linear-algebra-matmul.svg" width="496" height="303" alt="图 1.3.1: 线性分类器对含 256 张图像和 10 个类别的小批量的得分计算。\(\mathbf{X}\) 的第 \(i\) 行保存第 \(i\) 张图像，\(\mathbf{W}\) 的第 \(j\) 列保存第 \(j\) 类的权重，两者汇合得到得分 \(o_{ij}\)。"></div>

<figcaption id="fig-la-matmul-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.1: 线性分类器对含 256 张图像和 10 个类别的小批量的得分计算。$\mathbf{X}$ 的第 $i$ 行保存第 $i$ 张图像，$\mathbf{W}$ 的第 $j$ 列保存第 $j$ 类的权重，两者汇合得到得分 $o_{ij}$。

</figcaption>

</figure>

在本节中，我们从标量、向量、矩阵与张量出发，依次经过归约、点积与矩阵乘法，最终推导出 $\mathbf{O} = \mathbf{X}\mathbf{W} + \mathbf{b}$，并以*范数*和*特征值*收尾（符号约定汇总于 [符号](https://zh.d2l.ai/chapter_notation/index.html)）。

```python
import torch
```

## 1.3.1 标量、向量、矩阵与张量<span id="标量向量矩阵与张量"></span>

我们在 [1.1 节](01-data-manipulation.md) 中已经创建并变形过 $0^\textrm{th}$、$1^\textrm{st}$、$2^\textrm{nd}$ 与 $4^\textrm{th}$ 阶数组；这里我们将每个阶数（代码中的 `ndim`）与其标准数学名称和符号一一对应起来。

### 1.3.1.1 标量<span id="标量"></span>

单个数字称为*标量*，用普通小写斜体字母（$x, y, z$）表示。写作 $x \in \mathbb{R}$ 表示 $x$ 是一个实数。在代码中，标量是形状为空元组 `()` 的 $0^\textrm{th}$ 阶张量：

```python
x = torch.tensor(3.0)
x, x.shape
```

```text
(tensor(3.), torch.Size([]))
```

### 1.3.1.2 向量<span id="向量"></span>

*向量*是固定长度的标量一维数组（其中的标量称为*元素*或*分量*），用粗体小写字母（$\mathbf{x}, \mathbf{y}, \mathbf{w}$）表示。我们用 $\mathbf{x} \in \mathbb{R}^n$ 表示一个 $n$ 维实向量，默认将其视为*列向量*：

<span id="eq-vec-def"></span>

```math
\mathbf{x} =\begin{bmatrix}x_{1} \\ \vdots \\ x_{n}\end{bmatrix}, \tag{1.3.2}
```

或者行内写作 $\mathbf{x} = (x_1, \ldots, x_n)$。在代码中，向量是 $1^\textrm{st}$ 阶张量：

```python
x = torch.arange(3, dtype=torch.float32)
x
```

```text
tensor([0., 1., 2.])
```

数学记号采用从 1 开始的索引（$x_1, \ldots, x_n$），而 Python 采用从 0 开始的索引，因此第三个分量 $x_3$ 通过 `x[2]` 访问：

```python
x[2]
```

```text
tensor(2.)
```

向量的*维度* $n$（即分量个数）可由 Python 内置的 `len(x)` 返回，或作为单元素形状元组 `x.shape` 中的唯一元素给出：

```python
len(x), x.shape
```

```text
(3, torch.Size([3]))
```

为避免在非正式语境中混淆“维度”一词，我们将*阶*（`ndim`）专门用于表示张量的轴数，而将*维度*保留给向量的分量个数。

### 1.3.1.3 矩阵<span id="矩阵"></span>

*矩阵*是 $2^\textrm{nd}$ 阶张量，用粗体大写字母（$\mathbf{A}, \mathbf{X}, \mathbf{W}$）表示。写作 $\mathbf{A} \in \mathbb{R}^{m \times n}$ 表示该矩阵有 $m$ 行和 $n$ 列（当 $m = n$ 时称 $\mathbf{A}$ 为*方阵*），第 $i$ 行第 $j$ 列的元素记作 $a_{ij}$：

<span id="eq-matrix-def"></span>

```math
\mathbf{A}=\begin{bmatrix} a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} \\ \end{bmatrix}. \tag{1.3.3}
```

表格与展平后的小批量矩阵 $\mathbf{X} \in \mathbb{R}^{n \times d}$ 按每行一个样本、每列一个特征来存储。下面我们构造一个 $2 \times 3$ 矩阵 `A`：

```python
A = torch.arange(6, dtype=torch.float32).reshape(2, 3)
A
```

```text
tensor([[0., 1., 2.],
        [3., 4., 5.]])
```

交换矩阵的行与列得到其*转置* $\mathbf{A}^\top \in \mathbb{R}^{n \times m}$，满足 $[\mathbf{A}^\top]_{ij} = a_{ji}$，在代码中通过 `.T` 访问：

```python
A.T
```

```text
tensor([[0., 3.],
        [1., 4.],
        [2., 5.]])
```

如果方阵满足 $\mathbf{S} = \mathbf{S}^\top$（对所有 $i, j$ 均有 $s_{ij} = s_{ji}$），则称其为*对称矩阵*：

```python
S = torch.tensor([[2.0, 1.0], [1.0, 2.0]])
(S == S.T).all()
```

```text
tensor(True)
```

### 1.3.1.4 高阶张量<span id="高阶张量"></span>

具有三个或更多轴的张量用无衬线大写字母（$\mathsf{X}, \mathsf{Y}, \mathsf{Z}$）表示。下面我们生成一个形状为 $(256, 1, 28, 28)$、元素位于 $[0, 1]$ 的合成四维图像小批量 `images`，并将每张图像展平，构成二维矩阵 $\mathbf{X} \in \mathbb{R}^{256 \times 784}$：

```python
images = torch.rand(256, 1, 28, 28)
X = images.reshape(256, -1)  # One row of 784 pixels per image
images.shape, X.shape
```

```text
(torch.Size([256, 1, 28, 28]), torch.Size([256, 784]))
```

## 1.3.2 按元素运算与归约<span id="按元素运算与归约"></span>

### 1.3.2.1 按元素运算与 Hadamard 积<span id="按元素运算与-hadamard-积"></span>

两个形状相同的矩阵 $\mathbf{A}, \mathbf{B} \in \mathbb{R}^{m \times n}$ 的按元素乘积称为它们的 *Hadamard 积* $\mathbf{A} \odot \mathbf{B}$，其元素为 $[\mathbf{A} \odot \mathbf{B}]_{ij} = a_{ij} b_{ij}$，在代码中用 `*` 计算：

```python
A * A
```

```text
tensor([[ 0.,  1.,  4.],
        [ 9., 16., 25.]])
```

### 1.3.2.2 沿轴归约<span id="sec-lin-alg-reduction"></span>

向 `.sum()` 传入 `axis=0` 会沿行求和，生成由各列之和构成的向量（$\sum_{i=1}^m a_{ij}$）；传入 `axis=1` 则沿列求和，生成由各行之和构成的向量（$\sum_{j=1}^n a_{ij}$）；省略 `axis` 则对所有元素求和（[图 1.3.2](#fig-la-reduce)）：

<figure class="markdown-illustration" id="fig-la-reduce">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.2: 对 \(2 \times 3\) 矩阵执行归约。沿轴 0 求和每列留下一个和，沿轴 1 求和每行留下一个和；被归约的轴从形状中消失。设置 keepdims=True 后，行和保留形状 \((2, 1)\)，因此广播会将其拉伸到三列，使除法 A / sum_A 将每一行缩放到和为 1。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/linear-algebra-reduce-axes.svg" width="555" height="340" alt="图 1.3.2: 对 \(2 \times 3\) 矩阵执行归约。沿轴 0 求和每列留下一个和，沿轴 1 求和每行留下一个和；被归约的轴从形状中消失。设置 keepdims=True 后，行和保留形状 \((2, 1)\)，因此广播会将其拉伸到三列，使除法 A / sum_A 将每一行缩放到和为 1。"></div>

<figcaption id="fig-la-reduce-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.2: 对 $2 \times 3$ 矩阵执行归约。沿轴 0 求和每列留下一个和，沿轴 1 求和每行留下一个和；被归约的轴从形状中消失。设置 `keepdims=True` 后，行和保留形状 $(2, 1)$，因此广播会将其拉伸到三列，使除法 `A / sum_A` 将每一行缩放到和为 1。

</figcaption>

</figure>

```python
A.sum(), A.sum(axis=0), A.sum(axis=1)
```

```text
(tensor(15.), tensor([3., 5., 7.]), tensor([ 3., 12.]))
```

### 1.3.2.3 为广播保留被归约的轴<span id="sec-lin-alg-non-reduction"></span>

如果要将 `A`（形状 `(2, 3)`）的每一行除以其行和来规范化，`A.sum(axis=1)`（形状 `(2,)`）无法与 `(2, 3)` 广播，因为末尾维度 $2$ 和 $3$ 冲突。传入 `keepdims=True` 会保留长度为 $1$ 的归约轴，使 `sum_A` 的形状为 `(2, 1)`：

```python
sum_A = A.sum(axis=1, keepdims=True)
sum_A, sum_A.shape
```

```text
(tensor([[ 3.],
         [12.]]),
 torch.Size([2, 1]))
```

PyTorch 同时接受 `dim`/`keepdim` 以及 NumPy 风格别名 `axis`/`keepdims`。

由于 `sum_A` 的形状为 `(2, 1)`，除法 `A / sum_A` 会将每个行和广播到全部三列，使所得 $2 \times 3$ 矩阵的每一行之和都等于 $1$：

```python
A / sum_A
```

```text
tensor([[0.0000, 0.3333, 0.6667],
        [0.2500, 0.3333, 0.4167]])
```

在 $256 \times 784$ 的小批量 $\mathbf{X}$ 上，减去逐像素列均值（`axis=0`，形状 `(784,)`）可直接广播；而减去逐图像行均值（`axis=1`）则需要设置 `keepdims=True`（形状 `(256, 1)`）：

```python
col_means = X.mean(axis=0)
row_means = X.mean(axis=1, keepdims=True)
col_means.shape, row_means.shape, (X - row_means).shape
```

```text
(torch.Size([784]), torch.Size([256, 1]), torch.Size([256, 784]))
```

注意：如果 $\mathbf{X}$ 恰好是方阵（$784 \times 784$），在 `X - X.mean(axis=1)` 中遗漏 `keepdims=True` 并不会报错，而是静默地从每张图像的第 $j$ 列减去第 $j$ 张图像的均值（见 [2](#ex_linear-algebra-shape-prediction)）。

## 1.3.3 乘积<span id="乘积"></span>

### 1.3.3.1 点积<span id="点积"></span>

给定两个向量 $\mathbf{x}, \mathbf{y} \in \mathbb{R}^d$，它们的*点积*（或*内积*）$\mathbf{x}^\top \mathbf{y}$（也写作 $\langle \mathbf{x}, \mathbf{y} \rangle$）是对应元素乘积之和：

<span id="eq-linear-algebra-auto-2"></span>

```math
\mathbf{x}^\top \mathbf{y} = \sum_{i=1}^{d} x_i y_i. \tag{1.3.4}
```

在代码中，我们直接用框架的 `dot` 函数计算两个一维向量 `x` 和 `y` 的点积：

```python
y = torch.ones(3)
x, y, torch.dot(x, y)
```

```text
(tensor([0., 1., 2.]), tensor([1., 1., 1.]), tensor(3.))
```

等价地，我们也可以先按元素相乘 `x * y`，再用 `sum` 对所得乘积求和（当 $\mathbf{y} = \mathbf{1}$ 时返回 $\sum_i x_i = 0 + 1 + 2 = 3$）：

```python
torch.sum(x * y)
```

```text
tensor(3.)
```

### 1.3.3.2 矩阵–向量积<span id="矩阵向量积"></span>

将 $\mathbf{A} \in \mathbb{R}^{m \times n}$ 按行拆分为 $m$ 个行向量 $\mathbf{a}_1^\top, \ldots, \mathbf{a}_m^\top \in \mathbb{R}^n$，则它与 $\mathbf{x} \in \mathbb{R}^n$ 的*矩阵–向量积* $\mathbf{A}\mathbf{x}$ 是由各行点积构成的 $m$ 维向量（[图 1.3.3](#fig-la-matvec)）：

```math
\mathbf{A}\mathbf{x}
= \begin{bmatrix}
\mathbf{a}^\top_{1} \\
\vdots \\
\mathbf{a}^\top_m \\
\end{bmatrix}\mathbf{x}
= \begin{bmatrix}
\mathbf{a}^\top_{1} \mathbf{x}  \\
\vdots\\
\mathbf{a}^\top_{m} \mathbf{x}\\
\end{bmatrix} \in \mathbb{R}^m.
```

<figure class="markdown-illustration" id="fig-la-matvec">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.3: 矩阵–向量积 \(\mathbf{A}\mathbf{x}\) 对 \(\mathbf{A}\) 的每一行计算一次点积，因此 \(2\times3\) 矩阵将长度为 3 的向量映射为长度为 2 的向量。第一行给出 \(0 \cdot 0 + 1 \cdot 1 + 2 \cdot 2 = 5\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/linear-algebra-matvec.svg" width="337" height="189" alt="图 1.3.3: 矩阵–向量积 \(\mathbf{A}\mathbf{x}\) 对 \(\mathbf{A}\) 的每一行计算一次点积，因此 \(2\times3\) 矩阵将长度为 3 的向量映射为长度为 2 的向量。第一行给出 \(0 \cdot 0 + 1 \cdot 1 + 2 \cdot 2 = 5\)。"></div>

<figcaption id="fig-la-matvec-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.3: 矩阵–向量积 $\mathbf{A}\mathbf{x}$ 对 $\mathbf{A}$ 的每一行计算一次点积，因此 $2\times3$ 矩阵将长度为 3 的向量映射为长度为 2 的向量。第一行给出 $0 \cdot 0 + 1 \cdot 1 + 2 \cdot 2 = 5$。

</figcaption>

</figure>

在 Python 中，中缀运算符 `@` 可同时计算矩阵–向量积和矩阵–矩阵乘法：

```python
A.shape, x.shape, A @ x
```

```text
(torch.Size([2, 3]), torch.Size([3]), tensor([ 5., 14.]))
```

按列来看，$\mathbf{A}\mathbf{x} = \sum_{j=1}^n x_j (\mathbf{A}\mathbf{e}_j)$ 是 $\mathbf{A}$ 各列的线性组合，其中 $j^\textrm{th}$ 列 $\mathbf{A}\mathbf{e}_j$ 是 $j^\textrm{th}$ 个标准基向量 $\mathbf{e}_j$ 的像。在 $\mathbb{R}^2$ 中，$2 \times 2$ 矩阵将由 $\mathbf{e}_1, \mathbf{e}_2$ 张成的单位正方形映射到由其各列张成的平行四边形（[图 1.3.4](#fig-la-maps)）。

<figure class="markdown-illustration" id="fig-la-maps">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.4: \(2 \times 2\) 矩阵将单位正方形（虚线）映射到由其列 \(\mathbf{A}\mathbf{e}_1\) 与 \(\mathbf{A}\mathbf{e}_2\) 张成的平行四边形。从左到右依次为：旋转 \(90^\circ\)、沿 \(\mathbf{e}_1\) 缩放 2 倍并沿 \(\mathbf{e}_2\) 缩放 \(1/2\)，以及错切变换。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/mdl-prelim-linear-maps.svg" width="544" height="98" alt="图 1.3.4: \(2 \times 2\) 矩阵将单位正方形（虚线）映射到由其列 \(\mathbf{A}\mathbf{e}_1\) 与 \(\mathbf{A}\mathbf{e}_2\) 张成的平行四边形。从左到右依次为：旋转 \(90^\circ\)、沿 \(\mathbf{e}_1\) 缩放 2 倍并沿 \(\mathbf{e}_2\) 缩放 \(1/2\)，以及错切变换。"></div>

<figcaption id="fig-la-maps-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.4: $2 \times 2$ 矩阵将单位正方形（虚线）映射到由其列 $\mathbf{A}\mathbf{e}_1$ 与 $\mathbf{A}\mathbf{e}_2$ 张成的平行四边形。从左到右依次为：旋转 $90^\circ$、沿 $\mathbf{e}_1$ 缩放 2 倍并沿 $\mathbf{e}_2$ 缩放 $1/2$，以及错切变换。

</figcaption>

</figure>

### 1.3.3.3 矩阵–矩阵乘法<span id="矩阵矩阵乘法"></span>

给定 $\mathbf{A} \in \mathbb{R}^{m \times k}$ 和 $\mathbf{B} \in \mathbb{R}^{k \times n}$，它们的矩阵乘积 $\mathbf{C} = \mathbf{A}\mathbf{B} \in \mathbb{R}^{m \times n}$ 的第 $(i, j)$ 个元素等于 $\mathbf{A}$ 的第 $i$ 行与 $\mathbf{B}$ 的第 $j$ 列的点积：

<span id="eq-matmul"></span>

```math
c_{ij} = \sum_{l=1}^{k} a_{il}\, b_{lj}. \tag{1.3.5}
```

```python
B = torch.ones(3, 4)
A @ B
```

```text
tensor([[ 3.,  3.,  3.,  3.],
        [12., 12., 12., 12.]])
```

现在我们就可以在 $256 \times 784$ 的小批量 `X` 上计算 10 类线性分类器 $\mathbf{O} = \mathbf{X}\mathbf{W} + \mathbf{b}$，并沿轴 $1$ 通过 `argmax` 选出每张图像得分最高的类别：

```python
W = 0.01 * torch.randn(784, 10)  # Column j: category j
b = torch.zeros(10)              # Entry j: category j
O = X @ W + b                    # Row i: image i
O.shape, O.argmax(dim=1).shape
```

```text
(torch.Size([256, 10]), torch.Size([256]))
```

将 $m \times k$ 矩阵与 $k \times n$ 矩阵相乘需要计算 $mn$ 个长度为 $k$ 的点积，开销约为 $\approx 2mkn$ 次浮点运算（对于 `X @ W` 即 $2 \times 256 \times 784 \times 10 \approx 4 \times 10^6$ FLOPs；而对两个 $n \times n$ 矩阵相乘，开销为 $2n^3$ FLOPs，内存元素仅需 $3n^2$；见 [第 13 章](https://zh.d2l.ai/chapter_computational-performance/index.html)）。有两个特殊方阵贯穿线性代数：*单位矩阵* $\mathbf{I} \in \mathbb{R}^{n \times n}$（主对角线为 $1$、其余全为 $0$），它使任意向量保持不变（$\mathbf{I}\mathbf{x} = \mathbf{x}$）；以及可逆矩阵 $\mathbf{A}$ 的*逆矩阵* $\mathbf{A}^{-1}$，满足 $\mathbf{A}^{-1}\mathbf{A} = \mathbf{A}\mathbf{A}^{-1} = \mathbf{I}$（[33.2.2.3 节](https://zh.d2l.ai/chapter_mdl-linear-algebra/mdl-linear-maps.html#sec-mdl-inverses)）。

后续模型经常一次性将一整叠矩阵相乘，小批量中的每个样本对应其中一个矩阵。`@` 运算符无需循环即可完成这一操作：作用于多于两轴的张量时，它沿最后两个轴执行矩阵乘法，并在前面的轴上广播（[1.1.3.2 节](01-data-manipulation.md#sec-broadcasting)）。在 `@` 不便表达的地方，`einsum` 允许我们逐索引写出 [式 1.3.5](#eq-matmul) 中的求和。字符串 `'bil,lj->bij'` 命名了每个因子和结果的轴，未出现在结果中的索引（此处为 `l`）会被求和消去。下面我们将 `A` 的三个倍数堆叠起来，并一次性全部乘以 `B`：

```python
As = torch.stack([A, 2 * A, 3 * A])  # Three 2 x 3 matrices, shape (3, 2, 3)
C = As @ B                           # B is broadcast across the batch
C.shape, (torch.einsum('bil,lj->bij', As, B) == C).all()
```

```text
(torch.Size([3, 2, 4]), tensor(True))
```

结果包含三个 $2 \times 4$ 乘积矩阵，对应堆叠中的每一个矩阵，且 `einsum` 与 `@` 的每个元素完全一致。

## 1.3.4 范数<span id="sec-lin-algebra-norms"></span>

*范数*衡量向量或矩阵的大小，在机器学习中既充当*损失函数*（衡量预测误差 $\hat{\mathbf{y}} - \mathbf{y}$），也充当*正则化惩罚项*（约束权重大小）。

### 1.3.4.1 欧几里得长度与夹角<span id="欧几里得长度与夹角"></span>

$\mathbf{x} \in \mathbb{R}^n$ 的 *$\ell_2$ 范数*（或*欧几里得范数*）为

<span id="eq-linear-algebra-auto-3"></span>

```math
\|\mathbf{x}\|_2 = \sqrt{\mathbf{x}^\top \mathbf{x}} = \sqrt{\sum_{i=1}^n x_i^2}, \tag{1.3.6}
```

常简写为 $\|\mathbf{x}\|$。对于夹角为 $\theta$ 的两个平面向量 $\mathbf{x}, \mathbf{y}$，将余弦定理 $\|\mathbf{x} - \mathbf{y}\|^2 = \|\mathbf{x}\|^2 + \|\mathbf{y}\|^2 - 2\|\mathbf{x}\|\|\mathbf{y}\|\cos\theta$ 与双线性展开 $(\mathbf{x} - \mathbf{y})^\top(\mathbf{x} - \mathbf{y}) = \|\mathbf{x}\|^2 - 2\mathbf{x}^\top\mathbf{y} + \|\mathbf{y}\|^2$ 联立即可得到（[图 1.3.5](#fig-la-dot)）

<span id="eq-dot-cos"></span>

```math
\mathbf{x}^\top \mathbf{y} = \|\mathbf{x}\| \|\mathbf{y}\| \cos\theta. \tag{1.3.7}
```

在任意维度 $d$ 中，反向解读 [式 1.3.7](#eq-dot-cos) 即可定义两个非零向量之间的*余弦相似度*：

<span id="eq-cos-sim"></span>

```math
\cos\theta = \frac{\mathbf{x}^\top \mathbf{y}}{\|\mathbf{x}\| \|\mathbf{y}\|}, \tag{1.3.8}
```

它仅取决于方向，取值范围从 $+1$（同向）经 $0$（正交）到 $-1$（反向）（[图 1.3.6](#fig-la-cosine)）。

<figure class="markdown-illustration" id="fig-la-dot">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.5: 点积 \(\mathbf{x}^\top\mathbf{y} = \|\mathbf{x}\|\|\mathbf{y}\|\cos\theta\) 等于 \(\mathbf{x}\) 的长度乘以 \(\mathbf{y}\) 在 \(\mathbf{x}\) 所在直线上投影的有向长度 \(\|\mathbf{y}\|\cos\theta\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/linear-algebra-dot.svg" width="207" height="189" alt="图 1.3.5: 点积 \(\mathbf{x}^\top\mathbf{y} = \|\mathbf{x}\|\|\mathbf{y}\|\cos\theta\) 等于 \(\mathbf{x}\) 的长度乘以 \(\mathbf{y}\) 在 \(\mathbf{x}\) 所在直线上投影的有向长度 \(\|\mathbf{y}\|\cos\theta\)。"></div>

<figcaption id="fig-la-dot-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.5: 点积 $\mathbf{x}^\top\mathbf{y} = \|\mathbf{x}\|\|\mathbf{y}\|\cos\theta$ 等于 $\mathbf{x}$ 的长度乘以 $\mathbf{y}$ 在 $\mathbf{x}$ 所在直线上投影的有向长度 $\|\mathbf{y}\|\cos\theta$。

</figcaption>

</figure>

<figure class="markdown-illustration" id="fig-la-cosine">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.6: 夹角为 \(\theta\) 的两个单位向量：它们的点积等于 \(\cos\theta\)，取值从 \(1\)（同向）经 \(0\)（垂直）到 \(-1\)（反向）。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/mdl-prelim-cosine.svg" width="550" height="93" alt="图 1.3.6: 夹角为 \(\theta\) 的两个单位向量：它们的点积等于 \(\cos\theta\)，取值从 \(1\)（同向）经 \(0\)（垂直）到 \(-1\)（反向）。"></div>

<figcaption id="fig-la-cosine-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.6: 夹角为 $\theta$ 的两个单位向量：它们的点积等于 $\cos\theta$，取值从 $1$（同向）经 $0$（垂直）到 $-1$（反向）。

</figcaption>

</figure>

*柯西–施瓦茨不等式*保证了 $|\mathbf{x}^\top\mathbf{y}| \leq \|\mathbf{x}\|\|\mathbf{y}\|$（因此 $\cos\theta \in [-1, 1]$）：对于单位向量 $\mathbf{u} = \mathbf{x}/\|\mathbf{x}\|$ 与 $\mathbf{v} = \mathbf{y}/\|\mathbf{y}\|$，展开 $0 \leq \|\mathbf{u} \mp \mathbf{v}\|^2 = 2 \mp 2\mathbf{u}^\top\mathbf{v}$ 即可得出 $|\mathbf{u}^\top\mathbf{v}| \leq 1$。

```python
def cosine(x, y):
    return torch.dot(x, y) / (torch.linalg.vector_norm(x) *
                              torch.linalg.vector_norm(y))

x, y = torch.tensor([1.0, 1, 1, 1]), torch.tensor([1.0, 1, 1, -1])
cosine(x, y), cosine(2 * x, y), torch.acos(cosine(x, y))
```

```text
(tensor(0.5000), tensor(0.5000), tensor(1.0472))
```

### 1.3.4.2 $\ell_1$、$\ell_p$ 与 Frobenius 范数<span id="ell_1ell_p-与-frobenius-范数"></span>

*$\ell_1$ 范数*（或*曼哈顿距离*）对各分量的绝对值求和（[图 1.3.7](#fig-la-norms)）：

<span id="eq-linear-algebra-auto-4"></span>

```math
\|\mathbf{x}\|_1 = \sum_{i=1}^n |x_i|. \tag{1.3.9}
```

<figure class="markdown-illustration max-w-xl!" id="fig-la-norms">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.7: \(\mathbf{x}\) 的 \(\ell_2\) 范数是通往 \(\mathbf{x}\) 的直线路径长度；\(\ell_1\) 范数是沿网格行进的路径长度。" tabindex="0"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/linear-algebra-norms.svg" width="264" height="216" alt="图 1.3.7: \(\mathbf{x}\) 的 \(\ell_2\) 范数是通往 \(\mathbf{x}\) 的直线路径长度；\(\ell_1\) 范数是沿网格行进的路径长度。"></div>

<figcaption id="fig-la-norms-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.7: $\mathbf{x}$ 的 $\ell_2$ 范数是通往 $\mathbf{x}$ 的直线路径长度；$\ell_1$ 范数是沿网格行进的路径长度。

</figcaption>

</figure>

```python
x = torch.tensor([3.0, -4.0])
torch.linalg.vector_norm(x), torch.abs(x).sum()
```

```text
(tensor(5.), tensor(7.))
```

由于 $\ell_2$ 对分量取平方而 $\ell_1$ 不取平方，$\ell_1$ 损失对较大离群误差更稳健，且 $\ell_1$ 权重惩罚会将权重精确压缩至零（稀疏性）。两者同属 *$\ell_p$ 范数*族 $\|\mathbf{x}\|_p = (\sum_{i=1}^n |x_i|^p)^{1/p}$（$p \geq 1$），当 $p \to \infty$ 时退化为 $\|\mathbf{x}\|_\infty = \max_i |x_i|$。任何合法范数都满足：（i）绝对齐次性 $\|\alpha\mathbf{x}\| = |\alpha|\|\mathbf{x}\|$；（ii）三角不等式 $\|\mathbf{x} + \mathbf{y}\| \leq \|\mathbf{x}\| + \|\mathbf{y}\|$；（iii）正定性（对 $\mathbf{x} \neq \mathbf{0}$ 有 $\|\mathbf{x}\| > 0$）。

对于 $m \times n$ 矩阵 $\mathbf{A}$，*Frobenius 范数*计算其全部 $mn$ 个元素的 $\ell_2$ 范数：

<span id="eq-linear-algebra-auto-5"></span>

```math
\|\mathbf{A}\|_\textrm{F} = \sqrt{\sum_{i=1}^m \sum_{j=1}^n a_{ij}^2}. \tag{1.3.10}
```

```python
torch.linalg.matrix_norm(torch.ones(4, 9))
```

```text
tensor(6.)
```

PyTorch 将 `torch.linalg.vector_norm` 与 `torch.linalg.matrix_norm` 区分开来；后者会将三维张量视为一批二维矩阵。

## 1.3.5 特征向量与特征值<span id="sec-lin-alg-eigenvalues"></span>

当一个 50 层网络反复用矩阵乘以输入向量 $\mathbf{x}$ 时，会发生什么？若非零向量 $\mathbf{v} \neq \mathbf{0}$ 乘以 $\mathbf{A} \in \mathbb{R}^{n \times n}$ 后仅被缩放而不发生旋转，则称 $\mathbf{v}$ 是 $\mathbf{A}$ 的*特征向量*，对应的标量 $\lambda$ 为*特征值*：

<span id="eq-linear-algebra-auto-6"></span>

```math
\mathbf{A}\mathbf{v} = \lambda \mathbf{v} \quad \Longrightarrow \quad \mathbf{A}^k\mathbf{v} = \lambda^k\mathbf{v}. \tag{1.3.11}
```

对于对称矩阵 $\mathbf{S} = \left[\begin{smallmatrix} 2 & 1 \\ 1 & 2 \end{smallmatrix}\right]$，$(1, 1)$ 是特征值 $\lambda = 3$ 的特征向量，$(-1, 1)$ 是特征值 $\lambda = 1$ 的特征向量（[图 1.3.8](#fig-la-eigen)）。

<figure class="markdown-illustration" id="fig-la-eigen">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.3.8: 左图：\(\mathbf{S}\) 将单位圆（虚线）映射到以其特征向量为主轴的椭圆，分别沿两轴拉伸 \(\lambda = 3\) 倍与 \(\lambda = 1\) 倍，同时将 \(\mathbf{e}_1\) 旋转至 \(\mathbf{S}\mathbf{e}_1 = (2, 1)\)。右图：当 \(k = 0, \ldots, 4\) 时，\(\mathbf{S}^k\mathbf{e}_1\) 的方向逐渐逼近最大特征值对应的特征向量 \((1, 1)\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/mdl-prelim-eigen.svg" width="477" height="205" alt="图 1.3.8: 左图：\(\mathbf{S}\) 将单位圆（虚线）映射到以其特征向量为主轴的椭圆，分别沿两轴拉伸 \(\lambda = 3\) 倍与 \(\lambda = 1\) 倍，同时将 \(\mathbf{e}_1\) 旋转至 \(\mathbf{S}\mathbf{e}_1 = (2, 1)\)。右图：当 \(k = 0, \ldots, 4\) 时，\(\mathbf{S}^k\mathbf{e}_1\) 的方向逐渐逼近最大特征值对应的特征向量 \((1, 1)\)。"></div>

<figcaption id="fig-la-eigen-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.3.8: 左图：$\mathbf{S}$ 将单位圆（虚线）映射到以其特征向量为主轴的椭圆，分别沿两轴拉伸 $\lambda = 3$ 倍与 $\lambda = 1$ 倍，同时将 $\mathbf{e}_1$ 旋转至 $\mathbf{S}\mathbf{e}_1 = (2, 1)$。右图：当 $k = 0, \ldots, 4$ 时，$\mathbf{S}^k\mathbf{e}_1$ 的方向逐渐逼近最大特征值对应的特征向量 $(1, 1)$。

</figcaption>

</figure>

我们使用 `linalg.eigh` 计算实对称矩阵的特征值与单位特征向量：

```python
S = torch.tensor([[2.0, 1.0], [1.0, 2.0]])
eigenvalues, eigenvectors = torch.linalg.eigh(S)
eigenvalues, eigenvectors
```

```text
(tensor([1., 3.]),
 tensor([[-0.7071,  0.7071],
         [ 0.7071,  0.7071]]))
```

根据*谱定理*（[33.3 节](https://zh.d2l.ai/chapter_mdl-linear-algebra/mdl-eigendecomposition.html)），每个 $n \times n$ 实对称矩阵 $\mathbf{A}$ 都有 $n$ 个实特征值以及一组完备的标准正交特征向量基 $\mathbf{v}_1, \ldots, \mathbf{v}_n$。将任意向量展开为 $\mathbf{x} = \sum_{i=1}^n c_i \mathbf{v}_i$（其中 $c_i = \mathbf{v}_i^\top \mathbf{x}$），可得

<span id="eq-matrix-power"></span>

```math
\mathbf{A}^k \mathbf{x} = \sum_{i=1}^n c_i \lambda_i^k \mathbf{v}_i. \tag{1.3.12}
```

随着 $k$ 增大，$|\lambda_i|$ 最大的那一项占据主导：$\mathbf{A}^k\mathbf{x}$ 会与主特征向量对齐，且每步按 $\max_i |\lambda_i|$ 增长（*幂迭代*）。对对称矩阵而言，这一增长率也正是矩阵能将任意向量拉伸的最大倍数，即其*谱范数* $\|\mathbf{A}\|_2 = \max_{\mathbf{x}\neq\mathbf{0}} \|\mathbf{A}\mathbf{x}\|/\|\mathbf{x}\|$。

```python
norm = torch.linalg.vector_norm
v = torch.tensor([1.0, 0.0])
for _ in range(10):
    v_prev, v = v, S @ v
growth = norm(v) / norm(v_prev)
growth, v / norm(v)
```

```text
(tensor(3.0000), tensor([0.7071, 0.7071]))
```

回到我们的 50 层思想实验：对于 $\mathbf{M} = \left[\begin{smallmatrix} 1 & 0.1 \\ 0.1 & 1 \end{smallmatrix}\right]$，其特征值 $\lambda_1 = 1.1$ 与 $\lambda_2 = 0.9$ 与 $1$ 仅相差 $10\%$，但将它的两个单位特征向量连乘 $\mathbf{M}$ 共 $50$ 次后，第一个会被放大到 $1.1^{50} \approx 117.4$，第二个则会衰减到 $0.9^{50} \approx 0.0052$：

```python
M = torch.tensor([[1.0, 0.1], [0.1, 1.0]])
# The eigenvectors (1, 1) and (-1, 1) of M, as columns of length 1
V = torch.tensor([[1.0, -1.0], [1.0, 1.0]]) / 2 ** 0.5
for _ in range(50):  # 50 "layers"
    V = M @ V
torch.linalg.vector_norm(V, dim=0)
```

```text
tensor([1.1739e+02, 5.1538e-03])
```

神经网络的权重矩阵既不对称，大多也并非方阵。此时特征值还能告诉我们矩阵会将向量拉伸多远吗？不能。矩阵 $\mathbf{A} = \left[\begin{smallmatrix} 0 & 2 \\ 0 & 0 \end{smallmatrix}\right]$ 的两个特征值都是 $0$，且 $\mathbf{A}^2 = \mathbf{0}$，然而 $\mathbf{A}$ 将 $\mathbf{e}_2$ 映射到 $2\mathbf{e}_1$，长度翻了一倍。由于 $\|\mathbf{A}\mathbf{x}\|_2^2 = \mathbf{x}^\top\mathbf{A}^\top\mathbf{A}\mathbf{x}$，拉伸幅度由对称矩阵 $\mathbf{A}^\top\mathbf{A}$ 决定。其特征值的平方根 $\sigma_i = \sqrt{\lambda_i(\mathbf{A}^\top\mathbf{A})}$ 称为 $\mathbf{A}$ 的*奇异值*，且对任何矩阵（无论是否方阵）均存在。下面我们分别计算 $\mathbf{S}$ 和 $\mathbf{A}$ 的奇异值：

```python
A = torch.tensor([[0.0, 2.0], [0.0, 0.0]])  # Both eigenvalues are 0
svdvals = torch.linalg.svdvals
(svdvals(S), svdvals(A), torch.linalg.eigvalsh(A.T @ A).sqrt(),
 torch.linalg.matrix_rank(A))
```

```text
(tensor([3., 1.]), tensor([2., 0.]), tensor([0., 2.]), tensor(1))
```

对于对称矩阵 $\mathbf{S}$，奇异值为 $3$ 和 $1$（在舍入误差范围内），恰好等于其特征值的绝对值：对对称矩阵而言，这两个概念一致。对于 $\mathbf{A}$，奇异值为 $2$ 和 $0$，$\mathbf{A}^\top\mathbf{A}$ 的特征值按升序返回同样的两个数。最大奇异值就是任意矩阵的谱范数。非零奇异值的个数是矩阵的*秩*，即乘法后得以保留的线性无关方向数——对 $\mathbf{A}$ 而言为 1。这两条结论均源于奇异值分解（[33.5 节](https://zh.d2l.ai/chapter_mdl-linear-algebra/mdl-svd-low-rank.html)）。

除非每一层的权重矩阵都能在平均意义下将向量长度保持在 $1$ 附近，否则激活值和梯度就会随网络深度呈指数级*爆炸*或*消失*（[4.4 节](https://zh.d2l.ai/chapter_multilayer-perceptrons/numerical-stability-and-init.html)）。

## 1.3.6 小结<span id="小结"></span>

线性代数以极为紧凑的形式表达整个小批量的模型计算：将 $256$ 张展平图像堆叠为 $\mathbf{X} \in \mathbb{R}^{256 \times 784}$，即可通过 $\mathbf{O} = \mathbf{X}\mathbf{W} + \mathbf{b}$ 一次算出全部 $2{,}560$ 个类别得分。归约沿指定轴聚合数据（`keepdims=True` 将被归约轴保留为长度 $1$ 以便广播）。点积 $\mathbf{x}^\top\mathbf{y} = \sum_i x_i y_i$ 构筑了矩阵–向量积 $\mathbf{A}\mathbf{x}$ 和矩阵–矩阵乘法 $\mathbf{A}\mathbf{B}$（开销 $\approx 2mkn$ FLOPs）。范数（$\ell_2$、$\ell_1$、$\ell_p$、Frobenius 范数与谱范数）度量向量和矩阵的大小，规范化点积给出余弦相似度 $\cos\theta = \mathbf{x}^\top\mathbf{y}/(\|\mathbf{x}\|\|\mathbf{y}\|)$，而特征向量（$\mathbf{A}\mathbf{v} = \lambda\mathbf{v}$）解释了为何重复矩阵乘法会按 $\lambda^k$ 缩放分量。对于非对称矩阵，拉伸幅度由奇异值衡量，其中最大奇异值即为谱范数。

## 1.3.7 练习<span id="练习"></span>

<span id="ex_linear-algebra-shape-prediction"></span>

1. **转置与矩阵乘积**。证明以下代数恒等式：

   1. 证明矩阵乘积的转置会反转因子顺序：只要 $\mathbf{A}\mathbf{B}$ 有定义，就有 $(\mathbf{A}\mathbf{B})^\top = \mathbf{B}^\top\mathbf{A}^\top$。（利用 [式 1.3.5](#eq-matmul) 写出等式两边的第 $(i, j)$ 个元素。）
   2. 证明对*任意*长方矩阵 $\mathbf{X} \in \mathbb{R}^{m \times n}$，乘积 $\mathbf{X}\mathbf{X}^\top$ 恒为对称方阵（$\mathbf{X}^\top\mathbf{X}$ 同样如此）。对于我们 $256 \times 784$ 的图像小批量 $\mathbf{X}$，$\mathbf{X}\mathbf{X}^\top$ 的形状是什么？其第 $(i, j)$ 个元素衡量什么？
2. \[code\] **预测归约与广播形状**。先不运行代码，针对形状为 $(256, 1, 28, 28)$ 的 `images` 与形状为 $(256, 784)$ 的 `X`，预测以下每个表达式的形状（或报错），再用代码验证：

   1. `len(images)` 返回什么？`images.sum(axis=(2, 3))` 在 `keepdims=False` 与 `keepdims=True` 下的形状分别是什么？哪一个可以直接通过广播来除 `images`，而 `images / images.sum(axis=(2, 3), keepdims=True)` 计算的是什么？
   2. 在 $256 \times 784$ 矩阵 `X` 上计算 `X - X.mean(axis=1)` 会发生什么？`keepdims=True` 如何修复这一问题？
   3. 现在假设小批量恰好包含 $n = 784$ 张图像，使 `X` 成为 $784 \times 784$ 的方阵。说明 `X - X.mean(axis=1)` 会在*不抛出任何错误*的情况下运行。用 `X` 的元素写出 `X - X.mean(axis=1)` 的第 $(i, j)$ 个元素实际计算的内容，并解释为何方阵上的静默广播缺陷远比形状报错危险。
3. **一组向量彼此间可以有多钝角**？以下问题探讨 $k$ 个向量之间所有两两点积能同时负到什么程度。

   1. 平面上的三个向量 $\mathbf{u}, \mathbf{v}, \mathbf{w} \in \mathbb{R}^2$ 能否同时满足 $\mathbf{u}^\top\mathbf{v} < 0$、$\mathbf{v}^\top\mathbf{w} < 0$ 且 $\mathbf{u}^\top\mathbf{w} < 0$？给出一个具体数值例子，或证明不存在这样的向量。
   2. 假设 $k \geq 2$ 个单位向量 $\mathbf{u}_1, \ldots, \mathbf{u}_k \in \mathbb{R}^d$（$d \geq k - 1$）对称排布，使得任意两个不同向量的点积都严格相等，即对所有 $i \neq j$ 有 $\mathbf{u}_i^\top\mathbf{u}_j = c$。通过展开 $0 \leq \|\mathbf{u}_1 + \cdots + \mathbf{u}_k\|_2^2$，证明 $c \geq -\frac{1}{k - 1}$。对于 10 类分类器中的 $10$ 个单位长度类别模板，当这 $10$ 个模板两两夹角相等时，这一界对它们的两两余弦相似度意味着什么？

   *改编自 MIT 18.06，[Problem Set 1](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/22297c2a6dcf06d82e93ee4af115e91a_MIT18_06S10_pset1_s10_soln.pdf)，第 1.2 节，第 28 题。*
4. \[code\] **跨多个参数张量的范数**。本节介绍的向量范数函数同样可以应用于高阶张量。

   1. 用默认参数在形状为 $(2, 3, 4)$ 的三维张量上计算向量范数，用文字说明它计算的数学公式，并通过手工平方、求和再开方验证结果。
   2. 深度神经网络将可学习参数分散存储在多个阶数和形状各异的权重与偏置张量列表中。在监控训练或执行梯度裁剪（[8.4.2 节](https://zh.d2l.ai/chapter_recurrent-neural-networks/rnn.html#sec-rnn-scratch)）时，我们常需要把所有参数连结成一个巨型向量后的单一全局 $\ell_2$ 范数。在不展平也不连结张量的前提下，用各个张量自身的范数写出这一全局 $\ell_2$ 范数，并在形状分别为 $(3, 4)$、$(4,)$ 与 $(2, 3, 5)$ 的三个张量上用代码验证你的公式。
5. **矩阵乘法的结合律与计算开销**。虽然矩阵乘法满足结合律，即数学上 $(\mathbf{A}\mathbf{B})\mathbf{C} = \mathbf{A}(\mathbf{B}\mathbf{C})$，但对一串矩阵乘积加括号的顺序可能使计算开销相差数个数量级。给定 $\mathbf{A} \in \mathbb{R}^{1000 \times 50000}$、$\mathbf{B} \in \mathbb{R}^{50000 \times 20}$ 与 $\mathbf{C} \in \mathbb{R}^{20 \times 10000}$，分别计算 $(\mathbf{A}\mathbf{B})\mathbf{C}$ 与 $\mathbf{A}(\mathbf{B}\mathbf{C})$ 两种求值顺序下的总 FLOP 次数以及中间乘积矩阵的元素个数。这两种顺序在算术工作量和中间内存上分别相差多少倍？
6. \[code\] **无循环计算两两欧几里得距离矩阵**。● 给定两组各含 $50$ 个 $\mathbb{R}^8$ 向量的集合，按行堆叠为 $\mathbf{X} \in \mathbb{R}^{50 \times 8}$ 与 $\mathbf{Y} \in \mathbb{R}^{50 \times 8}$，不使用 Python 循环计算 $50 \times 50$ 的平方欧几里得距离矩阵 $\mathbf{D}$，其中 $D_{ij} = \|\mathbf{x}_i - \mathbf{y}_j\|_2^2$：

   1. 第一种方法使用三维广播计算 $\mathbf{D}$：将 $\mathbf{X}$ 变形为 $(50, 1, 8)$、$\mathbf{Y}$ 变形为 $(1, 50, 8)$，相减、平方并沿最后一个轴求和。第二种方法使用二次展开式计算 $\mathbf{D}$： $\|\mathbf{x}_i - \mathbf{y}_j\|_2^2 = \|\mathbf{x}_i\|_2^2 + \|\mathbf{y}_j\|_2^2 - 2\mathbf{x}_i^\top\mathbf{y}_j$，只需行范数归约、二维广播和单次矩阵乘法 $\mathbf{X}\mathbf{Y}^\top$。验证两种结果在浮点精度内一致。
   2. 当 $\mathbf{X}$ 和 $\mathbf{Y}$ 各包含 $10{,}000$ 个 $\mathbb{R}^{128}$ 中的向量时，三维广播法与矩阵乘法相比各自需要分配多少个中间浮点数？在大规模场景下应选用哪种方法？
   3. 解释为何当 $\mathbf{x}_i = \mathbf{y}_j$ 时，$\|\mathbf{x}_i\|_2^2 + \|\mathbf{y}_j\|_2^2 - 2\mathbf{x}_i^\top\mathbf{y}_j$ 的浮点舍入偶尔会产生微小负数（如 $-10^{-7}$），并展示如何在开方前对输出进行截断。

   *改编自 Stanford CS231n，[Assignment 1](https://cs231n.github.io/assignments2026/assignment1/)（$k$ 近邻距离），以及 fast.ai，[Deep Learning from the Foundations](https://github.com/fastai/course-v3/blob/master/files/dl-2019/notes/notes-2-8.md)，第 8 课。*
7. \[code\] **幂迭代与收敛速率**。● 在 $3 \times 3$ 对称矩阵

   <span id="eq-linear-algebra-auto-7"></span>

   ```math
   \mathbf{A} = \begin{bmatrix} 1 & 2 & 3 \\ 2 & 0 & 4 \\ 3 & 4 & 5 \end{bmatrix}. \tag{1.3.13}
   ```

   上实现规范化幂迭代：从随机单位向量 $\mathbf{v}_0$ 出发，反复更新 $\mathbf{v}_{k+1} = \mathbf{A}\mathbf{v}_k / \|\mathbf{A}\mathbf{v}_k\|_2$。

   1. 记录连续迭代向量间绝对余弦相似度 $|\mathbf{v}_k^\top \mathbf{v}_{k-1}|$ 首次超过 $0.999$ 时的迭代次数 $k$。将收敛后的向量 $\mathbf{v}_k$ 与 `eigh(A)` 返回的主特征向量对比，并解释为何两者可能相差一个整体符号 $\pm 1$。
   2. 在每一步测量 $\mathbf{v}_k$ 与真实主特征向量 $\mathbf{u}_{\max}$ 夹角的正弦值 $\sin\theta_k = \sqrt{1 - (\mathbf{v}_k^\top \mathbf{u}_{\max})^2}$，并计算单步收缩比 $\sin\theta_{k+1} / \sin\theta_k$。利用 [式 1.3.12](#eq-matrix-power) 将这一渐近比值表示为 $\mathbf{A}$ 特征值的函数，并据此解释为何幂迭代仅需寥寥几步就收敛了。
   3. 现在在平移矩阵 $\mathbf{B} = \mathbf{A} - 9\mathbf{I}$ 上运行幂迭代。此时幂迭代会收敛到 $\mathbf{A}$ 的哪一个特征值和特征向量？连续迭代向量 $\mathbf{v}_k$ 与 $\mathbf{v}_{k+1}$ 的符号会发生什么变化，为什么？

   *改编自 MIT 18.06，[Problem Set 1](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/22297c2a6dcf06d82e93ee4af115e91a_MIT18_06S10_pset1_s10_soln.pdf)，第 2.1 节，第 29–30 题。*

[讨论](https://d2l.discourse.group/t/1751)

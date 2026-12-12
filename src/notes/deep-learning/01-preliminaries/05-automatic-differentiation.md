---
title: 自动微分
date: 2026-12-03
order: 5
---

# 自动微分<span id="sec-autograd"></span>

在[链式法则的直线模型](04-calculus.md#sec-calculus-chain-rule)里，两个参数取 $\mathbf{w} = (1, 0)$ 时，损失是 $1$，损失对这两个参数的梯度是 $(2, 4)$。这次沿用同一组数据，让 PyTorch 算出这两个数，再和手算结果核对。

我们要写的是从参数算出损失的程序。程序向前计算时，PyTorch 把需要求导的运算记录成一张**计算图**。从损失出发，沿图往回应用链式法则，就能算出损失对每个参数的偏导数。这种求导方式叫**反向模式自动微分**。

参数再多，标量损失对各个参数的梯度也可以在一次反向传播中一起求出。代价是需要保留反向计算用到的中间结果。

```python
import torch
```

## 计算梯度<span id="151-计算梯度"></span>

### 前向传播<span id="1511-前向传播"></span>

矩阵 $\mathbf{X}$ 的每一行代表一个样本。第一列全是 $1$，第二列是输入值 $0, 1, 2$。参数 `w` 依次给出截距和斜率。函数 `loss` 先算预测值，再减去对应的真实值 $\mathbf{y}$，最后把每个差值的平方加起来。

```python
X = torch.tensor([[1.0, 0.0], [1.0, 1.0], [1.0, 2.0]])  # [1, input]
y = torch.tensor([1.0, 1.0, 0.0])
w = torch.tensor([1.0, 0.0])

def loss(w):
    return ((X @ w - y) ** 2).sum()
```

这里要求损失对 `w` 的梯度。先调用 `w.requires_grad_(True)`，让 PyTorch 从这一步起追踪涉及 `w` 的运算。`X` 和 `y` 在这个例子中保持不变。

```python
w.requires_grad_(True)
```

```text
tensor([1., 0.], requires_grad=True)
```

接着调用 `loss(w)`。注意返回结果中的数值和 `grad_fn`。

```python
L = loss(w)
L
```

```text
tensor(1., grad_fn=<SumBackward0>)
```

截距为 $1$、斜率为 $0$，三个预测值都是 $1$。减去真实值 $(1, 1, 0)$，得到残差 $(0, 0, 1)$，所以损失是 $0^2 + 0^2 + 1^2 = 1$。输出中的 `grad_fn=<SumBackward0>` 对应最后一步求和。

记录下来的轨迹构成了 [图 1.5.1](#fig-autograd-graph) 所示的*计算图*，将损失拆解为四项基本运算：$\hat{\mathbf{y}} = \mathbf{X}\mathbf{w}$、$\mathbf{r} = \hat{\mathbf{y}} - \mathbf{y}$、$\mathbf{s} = \mathbf{r} \odot \mathbf{r}$ 以及 $L = \sum_i s_i$。

<figure class="markdown-illustration" id="fig-autograd-graph">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.5.1: \(L = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2\) 在 \(\mathbf{w} = (1, 0)\) 处的计算图，为 \(\mathbf{w}\) 及由它算出的每个中间值各画一个节点；常数 \(\mathbf{X}\) 和 \(\mathbf{y}\) 未画出，\(\mathbf{r} \odot \mathbf{r}\) 表示按元素平方。每个节点显示其取值（黑色）与 \(L\) 对它的梯度（红色）。前向传播（蓝色）从左向右运行；反向传播（红色）从 \(L\) 处的 \(1\) 出发，自右向左依次应用各运算的局部法则。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/autograd-comp-graph.svg" width="699" height="175" alt="图 1.5.1: \(L = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2\) 在 \(\mathbf{w} = (1, 0)\) 处的计算图，为 \(\mathbf{w}\) 及由它算出的每个中间值各画一个节点；常数 \(\mathbf{X}\) 和 \(\mathbf{y}\) 未画出，\(\mathbf{r} \odot \mathbf{r}\) 表示按元素平方。每个节点显示其取值（黑色）与 \(L\) 对它的梯度（红色）。前向传播（蓝色）从左向右运行；反向传播（红色）从 \(L\) 处的 \(1\) 出发，自右向左依次应用各运算的局部法则。"></div>

<figcaption id="fig-autograd-graph-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.5.1: $L = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2$ 在 $\mathbf{w} = (1, 0)$ 处的计算图，为 $\mathbf{w}$ 及由它算出的每个中间值各画一个节点；常数 $\mathbf{X}$ 和 $\mathbf{y}$ 未画出，$\mathbf{r} \odot \mathbf{r}$ 表示按元素平方。每个节点显示其取值（黑色）与 $L$ 对它的梯度（红色）。前向传播（蓝色）从左向右运行；反向传播（红色）从 $L$ 处的 $1$ 出发，自右向左依次应用各运算的局部法则。

</figcaption>

</figure>

### 反向传播<span id="1512-反向传播"></span>

沿着[计算图](#fig-autograd-graph)从右往左看。损失对自身的导数是 $1$。求和时，每个平方项对总和的贡献系数都是 $1$。再经过平方这一步，对残差的梯度就变成了 $2\mathbf{r}$。

<span id="eq-autograd-auto-1"></span>

```math
\nabla_{\mathbf{s}} L = \mathbf{1} \to \nabla_{\mathbf{r}} L = 2\mathbf{r} \to \nabla_{\hat{\mathbf{y}}} L = 2\mathbf{r} \to \nabla_{\mathbf{w}} L = \mathbf{X}^\top(2\mathbf{r}), \tag{1.5.1}
```

代入刚才的残差，$2\mathbf{r} = (0, 0, 2)$。只有第三个样本的这一项非零。它在 $\mathbf{X}$ 中对应的行是 $(1, 2)$，所以截距的偏导数是 $2 \times 1 = 2$，斜率的偏导数是 $2 \times 2 = 4$。

执行 `L.backward()` 后，查看 `w.grad` 中这两个分量的顺序和值。

```python
L.backward()
w.grad
```

```text
tensor([2., 4.])
```

由于局部反向传播法则需要用到前向传播的中间激活值（如 $\mathbf{r}$ 和 $\mathbf{X}$），训练消耗的内存远大于推理（[图 1.5.2](#fig-autograd-memory)）。

<figure class="markdown-illustration" id="fig-autograd-memory">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.5.2: 穿过四个网络层（输出为 \(\mathbf{h}_1, \ldots, \mathbf{h}_4\)）前向传播时的内存占用。（a）追踪梯度时，每一层输出都必须保留，因为反向传播（红色）需要用到它们。（b）不追踪梯度时（如推理阶段），某层输出一旦被下一层使用完毕即可立即释放。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/autograd-activation-memory.svg" width="528" height="212" alt="图 1.5.2: 穿过四个网络层（输出为 \(\mathbf{h}_1, \ldots, \mathbf{h}_4\)）前向传播时的内存占用。（a）追踪梯度时，每一层输出都必须保留，因为反向传播（红色）需要用到它们。（b）不追踪梯度时（如推理阶段），某层输出一旦被下一层使用完毕即可立即释放。"></div>

<figcaption id="fig-autograd-memory-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.5.2: 穿过四个网络层（输出为 $\mathbf{h}_1, \ldots, \mathbf{h}_4$）前向传播时的内存占用。（a）追踪梯度时，每一层输出都必须保留，因为反向传播（红色）需要用到它们。（b）不追踪梯度时（如推理阶段），某层输出一旦被下一层使用完毕即可立即释放。

</figcaption>

</figure>

### 重复反向传播<span id="1513-重复反向传播"></span>

如果在同一参数向量 $\mathbf{w}$ 处第二次计算梯度，会发生什么？

```python
L = loss(w)
L.backward()
w.grad  # the new gradient was added to the old one
```

```text
tensor([4., 8.])
```

在 PyTorch 中，`w.grad` 变成了 `(4, 8)`，因为 PyTorch 默认将每次新算出的梯度*累加*进 `w.grad`——这在跨微批量或多个损失项求和时十分方便。在标准训练循环中，进入下一步前务必调用 `w.grad.zero_()` 清零缓冲区。

### 向量值函数<span id="1514-向量值函数"></span>

当一个运算从 $n$ 个输入 $\mathbf{x} \in \mathbb{R}^n$ 生成包含 $m$ 个输出的向量 $\mathbf{u} \in \mathbb{R}^m$（对应 $m \times n$ 雅可比矩阵 $\mathbf{J}$）时，以权重向量 $\mathbf{v} \in \mathbb{R}^m$ 为起点启动反向传播，可在不物化 $\mathbf{J}$ 的情况下直接算出转置的*向量雅可比积* $\mathbf{J}^\top \mathbf{v} = \nabla_{\mathbf{x}}(\mathbf{v}^\top \mathbf{u})$。对逐样本平方误差 $(r_1^2, r_2^2, r_3^2)$ 传入 $\mathbf{v} = \mathbf{1}$ 等价于对它们的和求导：

对非标量张量调用 `backward()` 时，必须通过 `gradient=torch.ones(3)` 显式传入 $\mathbf{v}$（等价于 `losses.sum().backward()`）。

```python
w.grad.zero_()
losses = (X @ w - y) ** 2  # one loss per example
losses.backward(gradient=torch.ones(3))  # = losses.sum().backward()
w.grad
```

```text
tensor([2., 4.])
```

## 控制计算图<span id="152-控制计算图"></span>

### 分离计算<span id="1521-分离计算"></span>

*分离*一个张量会创建一个数值相同、但与计算图中祖先节点断开连接的视图或拷贝，从而让反向传播将其视作常数。考虑在 $\mathbf{x} = (0, 1, 2, 3)$ 上计算 $u = x^2$ 与 $z = u x$（[图 1.5.3](#fig-autograd-detach)）：当 $u$ 保持连接时，梯度沿两条路径流回，得到 $\partial z/\partial x = 3x^2$；当 $u$ 被分离为 $c$ 时，对 $z = c x$ 求导会把 $c$ 视作常数，得到 $\partial z/\partial x = c = x^2$（每当网络计算自身的自举目标时，例如深度 Q 学习 [15.4 节](https://zh.d2l.ai/chapter_deep-reinforcement-learning/dqn.html)，这一操作不可或缺）。

<figure class="markdown-illustration" id="fig-autograd-detach">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.5.3: \(z = ux\)（其中 \(u = x^2\)）在（a）保持连接与（b）分离时的计算图。蓝色箭头为前向传播运算；红色箭头表示反向传播，并标出了所乘的局部导数。分离 \(u\) 会创建一个值相同、但与 \(x\) 无连接的常数 \(c\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/autograd-detach.svg" width="704" height="276" alt="图 1.5.3: \(z = ux\)（其中 \(u = x^2\)）在（a）保持连接与（b）分离时的计算图。蓝色箭头为前向传播运算；红色箭头表示反向传播，并标出了所乘的局部导数。分离 \(u\) 会创建一个值相同、但与 \(x\) 无连接的常数 \(c\)。"></div>

<figcaption id="fig-autograd-detach-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.5.3: $z = ux$（其中 $u = x^2$）在（a）保持连接与（b）分离时的计算图。蓝色箭头为前向传播运算；红色箭头表示反向传播，并标出了所乘的局部导数。分离 $u$ 会创建一个值相同、但与 $x$ 无连接的常数 $c$。

</figcaption>

</figure>

`u.detach()` 返回一个共享 `u` 的数值、但剥离了计算历史的张量。

```python
x = torch.arange(4.0, requires_grad=True)
u = x * x
c = u.detach()  # values of u, no history
z = c * x
z.sum().backward()
x.grad
```

```text
tensor([0., 1., 4., 9.])
```

相反，如果不分离 `u` 而直接计算 `z = u * x`，反向传播会同时穿过 $z = x^3$ 的两个因子，返回 $\partial z / \partial x = 3x^2 = (0, 3, 12, 27)$：

```python
x.grad.zero_()
z = u * x
z.sum().backward()
x.grad
```

```text
tensor([ 0.,  3., 12., 27.])
```

### 禁用梯度追踪<span id="1522-禁用梯度追踪"></span>

在验证、推理或执行参数更新 $\mathbf{w} \leftarrow \mathbf{w} - \eta \nabla L(\mathbf{w})$ 时，我们禁用梯度追踪，以避免将这些操作记录进损失计算图：

`with torch.no_grad():` 禁用梯度追踪（原地修改 `requires_grad=True` 的叶张量时必须使用）。

```python
with torch.no_grad():  # nothing in this block is recorded
    w -= 0.1 * w.grad
    L = loss(w)
w, L
```

```text
(tensor([ 0.8000, -0.4000], requires_grad=True), tensor(0.4000))
```

与 [1.4 节](04-calculus.md) 中一致，取 $\eta = 0.1$ 更新一步后，$\mathbf{w}$ 从 $(1, 0)$ 移至 $(0.8, -0.4)$，损失从 $1$ 降至 $0.4$。

## 对程序求导<span id="153-对程序求导"></span>

### 控制流<span id="sec-autograd-control-flow"></span><span id="1531-控制流"></span>

由于自动微分记录的是在给定输入上*实际执行*的基本运算序列，它可以直接对包含数据相关 `while` 循环与 `if`/`else` 分支的 Python 函数求导：

```python
def f(a):
    b = a * 2
    while torch.linalg.vector_norm(b) < 1000:
        b = b * 2
    if b.sum() > 0:
        c = b
    else:
        c = 100 * b
    return c
```

对于任意非零标量 $a$（在 $a = 0$ 处 `while` 循环将永不终止），`f(a)` 执行一连串固定的乘 $2$ 运算（以及可能乘以 $100$），因此 `f(a) = k * a` 是分段线性函数，局部斜率为 $k = f(a)/a$（[图 1.5.4](#fig-autograd-dynamic)）。具体而言，$a = 0.3$ 翻倍 $12$ 次达到 $0.3 \times 2^{12} = 1228.8 \ge 1000$ 并走正数分支（$k = 2^{12} = 4096$），而 $a = -0.75$ 翻倍 $11$ 次达到 $-1536$ 并走 `else` 分支（$k = 100 \times 2^{11} = 204{,}800$）。自动微分精确还原了这两个斜率：

```python
for value in (0.3, -0.75):
    a = torch.tensor(value, requires_grad=True)
    fa = f(a)
    fa.backward()
    print(f'a = {value:5.2f}   f(a) / a = {fa.item() / value:6.0f}   '
          f'gradient = {a.grad.item():6.0f}')
```

```text
a =  0.30   f(a) / a =   4096   gradient =   4096
a = -0.75   f(a) / a = 204800   gradient = 204800
```

<figure class="markdown-illustration" id="fig-autograd-dynamic">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.5.4: f 为两个不同输入记录的计算图。对 \(a = 0.3\)，f 将 \(a\) 翻倍 \(12\) 次并执行第一个分支；对 \(a = -0.75\)，将 \(a\) 翻倍 \(11\) 次并执行第二个分支。两张图关于 \(a\) 都是线性的，各自对应不同的斜率。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/autograd-dynamic.svg" width="687" height="182" alt="图 1.5.4: f 为两个不同输入记录的计算图。对 \(a = 0.3\)，f 将 \(a\) 翻倍 \(12\) 次并执行第一个分支；对 \(a = -0.75\)，将 \(a\) 翻倍 \(11\) 次并执行第二个分支。两张图关于 \(a\) 都是线性的，各自对应不同的斜率。"></div>

<figcaption id="fig-autograd-dynamic-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.5.4: `f` 为两个不同输入记录的计算图。对 $a = 0.3$，`f` 将 $a$ 翻倍 $12$ 次并执行第一个分支；对 $a = -0.75$，将 $a$ 翻倍 $11$ 次并执行第二个分支。两张图关于 $a$ 都是线性的，各自对应不同的斜率。

</figcaption>

</figure>

需要牢记，自动微分求导的对象是*已执行的轨迹*，而非抽象的数学函数：在循环次数发生跳变的阈值点，$f(a)$ 是不连续的，但自动微分仍会返回实际运行的那个分支的斜率。

## 前向模式与反向模式<span id="sec-autograd-fwd-rev"></span><span id="154-前向模式与反向模式"></span>

对于具有 $m \times n$ 雅可比矩阵 $\mathbf{J}$ 的映射 $\mathbf{f} : \mathbb{R}^n \to \mathbb{R}^m$，链式法则可以沿任意方向遍历（[图 1.5.5](#fig-autograd-fwd-rev)；见 [Wengert (1964年)](https://zh.d2l.ai/references.html#ref-Wengert.1964); [Linnainmaa (1970年)](https://zh.d2l.ai/references.html#ref-Linnainmaa.1970) 与 [34.5 节](https://zh.d2l.ai/chapter_mdl-calculus/mdl-matrix-calculus-autodiff.html)）：

- **反向模式（向量雅可比积，VJP）**：在输出端以 $\mathbf{v} \in \mathbb{R}^m$ 为起点执行反向扫描，计算 $\mathbf{J}^\top \mathbf{v}$；以 $j^\textrm{th}$ 个标准基向量 $\mathbf{v} = \mathbf{e}_j$ 为起点即可提取 $\mathbf{J}$ 的第 $j$ 行（求完整雅可比矩阵需 $m$ 次扫描）。
- **前向模式（雅可比向量积，JVP）**：在输入端以切向量 $\mathbf{d} \in \mathbb{R}^n$ 为起点执行前向扫描，将导数与前向值同步向前传播以计算 $\mathbf{J}\mathbf{d}$；以 $\mathbf{d} = \mathbf{e}_i$ 为起点即可提取 $\mathbf{J}$ 的第 $i$ 列（求完整雅可比矩阵需 $n$ 次扫描，内存开销恒为 $2\times$）。

<figure class="markdown-illustration" id="fig-autograd-fwd-rev">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.5.5: 填充具有 \(n\) 个输入和 \(m\) 个输出的函数的 \(m \times n\) 雅可比矩阵 \(\mathbf{J}\) 的两种方式：（a）前向模式，共需 \(n\) 次扫描；（b）反向模式，共需 \(m\) 次扫描。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/autograd-fwd-vs-rev.svg" width="689" height="246" alt="图 1.5.5: 填充具有 \(n\) 个输入和 \(m\) 个输出的函数的 \(m \times n\) 雅可比矩阵 \(\mathbf{J}\) 的两种方式：（a）前向模式，共需 \(n\) 次扫描；（b）反向模式，共需 \(m\) 次扫描。"></div>

<figcaption id="fig-autograd-fwd-rev-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.5.5: 填充具有 $n$ 个输入和 $m$ 个输出的函数的 $m \times n$ 雅可比矩阵 $\mathbf{J}$ 的两种方式：（a）前向模式，共需 $n$ 次扫描；（b）反向模式，共需 $m$ 次扫描。

</figcaption>

</figure>

PyTorch 提供 `torch.func.vjp`、`torch.func.jvp`、`torch.func.jacrev` 与 `torch.func.jacfwd`。

标量损失函数有 $m = 1$ 个输出和 $n$ 个参数，因此其雅可比矩阵是单行向量 $\nabla_{\mathbf{w}} L^\top$。反向模式（*反向传播*）只需*一次扫描*即可算出梯度的全部 $n$ 个分量，而前向模式则需要 $n$ 次扫描——这正是反向模式在深度网络训练中占据统治地位的原因。

## 小结<span id="155-小结"></span>

自动微分将前向传播的基本运算追踪记录成计算图，并反向套用局部求导法则计算精确梯度，无需手写导数代码即可在直线模型上复现 $\nabla_{\mathbf{w}} L = (2, 4)$。分离中间值会切断其计算历史，使反向传播将其视作常数；禁用梯度追踪则将参数更新与推理求值排除在计算图之外，避免缓存前向激活值。由于计算图记录的是给定输入上实际执行的运算，自动微分能够无缝穿透 Python 循环与条件分支求导。最后，单次前向模式扫描计算雅可比向量积 $\mathbf{J}\mathbf{d}$（每个基种子对应一列），单次反向模式扫描计算向量雅可比积 $\mathbf{J}^\top\mathbf{v}$（每个基种子对应一行），因此对于标量损失（$m = 1$），一次反向扫描即可求得全部 $n$ 个参数的梯度。

## 练习<span id="156-练习"></span>

1. \[code\] **分离中间变量**。令 `u = x * x` 且 `c = u.detach()`，考虑 `z = c * c`、`z = u * c` 与 `z = u * u`。对每个 `z`，重新计算 `u` 和 `c`，重置 `x.grad`，并对 `z` 各元素之和调用 `backward`。在运行代码之前，先预测每次调用的结果（包括所得的 `x.grad`）。检验你的预测，并解释 `z = u * c` 与 `z = u * u` 梯度之间的比例关系。
2. \[code\] **手动参数更新**。在 `torch.no_grad()` 之外将本节的梯度更新步写为 `w = w - 0.1 * w.grad`，并检查 `w.requires_grad`、`w.grad_fn`、`w.is_leaf` 与 `w.grad`。解释这次更新对计算图造成了什么影响，预测第二次前向和反向传播后 `w.grad` 中会留下什么，然后运行代码验证。
3. \[code\] **从标量输入到向量输入**。将 [控制流](#sec-autograd-control-flow)中定义的函数 `f` 的标量输入 `a` 替换为长度为 5 的随机向量，并对 `fa = f(a)` 各元素之和关于 `a` 求导。

   1. 用 `a` 表示 `f(a)`，并给出 `f` 在 `a` 处的雅可比矩阵以及 `fa` 元素之和的梯度。
   2. 用自动微分计算该梯度，检查它是否仍然按元素等于 `fa / a`。
   3. 描述使 `f` 发生跳变的输入 `a` 的集合。该集合中的哪一部分在标量输入情形下没有对应物？
4. \[code\] **程序与函数之别**。自动微分对程序执行的运算求导，而非对程序所计算的数学函数求导。

   1. 函数 $|x|$ 与 $\sqrt{x^2}$ 数学上相等。使用框架的绝对值和平方根函数，通过自动微分分别计算两者在 $x = 0$ 处的导数。从所涉及运算的局部导数出发解释两个结果。两个函数在 $0$ 处都不可导；这两个结果中哪一个在训练中危害更大，为什么？
   2. 编写一个对所有输入 $x$ 都返回 $x^2$、但其在 $x = 0$ 处的自动微分导数为 $1$ 而非 $0$ 的程序。解释为何自动微分无法察觉这一差异。
5. **二阶导数的开销**。● [前向模式与反向模式](#sec-autograd-fwd-rev)中的计数论证将含 $n$ 个参数的标量损失的梯度开销定为一次反向扫描。用同样的论证，以函数求值次数为单位，估算完整海森矩阵（$n \times n$ 二阶导数矩阵）的开销以及单次海森–向量积的开销，并解释两者开销差异的原因。

[讨论](https://d2l.discourse.group/t/1759)

<details>

<summary>参考文献</summary>

<span id="ref-Linnainmaa.1970"></span>Linnainmaa, Seppo. 1970年. 《The representation of the cumulative rounding error of an algorithm as a Taylor expansion of the local rounding errors》. Mathesis, University of Helsinki.

<span id="ref-Wengert.1964"></span>Wengert, Robert Edwin. 1964年. 《A simple automatic derivative evaluation program》. *Communications of the ACM* 7 (8): 463～64. [https://doi.org/10.1145/355588.365726](https://doi.org/10.1145/355588.365726).

</details>

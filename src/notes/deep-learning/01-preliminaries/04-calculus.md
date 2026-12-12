---
title: 微积分
date: 2026-12-03
order: 4
---

# 微积分<span id="sec-calculus"></span>

在古希腊，阿基米德通过向圆内接边数不断增加（$n \to \infty$）的正多边形来计算圆的面积（[图 1.4.1](#fig-circle-area)）：随着三角形越来越窄，它们的高趋近于 $r$，底边总和趋近于圆周长 $2\pi r$，从而给出面积 $\frac{1}{2} r (2\pi r) = \pi r^2$。在微小步长的极限下用简单的线性片段逼近弯曲量，正是积分学与*微分学*共同的根基。

<figure class="markdown-illustration" id="fig-circle-area">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.1: 圆内接正 4、5、6、8 边形。随着边数增加，多边形的面积趋近于圆的面积。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/polygon-circle.svg" width="422" height="100" alt="图 1.4.1: 圆内接正 4、5、6、8 边形。随着边数增加，多边形的面积趋近于圆的面积。"></div>

<figcaption id="fig-circle-area-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.1: 圆内接正 4、5、6、8 边形。随着边数增加，多边形的面积趋近于圆的面积。

</figcaption>

</figure>

在深度学习中，微分学是*优化*的引擎。训练模型意味着调整参数，以最小化衡量模型拟合训练样本好坏程度的标量损失函数。面对数百万乃至数十亿个参数，逐一试探每个参数在每次更新时都需要数百万次前向传播。相反，*导数*给出了损失随每个参数变化的瞬时速率；将所有偏导数汇集而成的*梯度*向量指明了最速上升方向；而*链式法则*则能在单次反向传播中跨越多层嵌套组合出全部梯度。

本节借助一个规模小到每个数字都能手工验算的贯穿线性回归示例，依次展开导数、梯度与链式法则。在 [1.5 节](05-automatic-differentiation.md) 中，我们将看到深度学习框架如何对任意程序自动完成这些计算。

## 导数<span id="141-导数"></span>

### 作为极限的导数<span id="1411-作为极限的导数"></span>

假设一个单参数模型对每个样本都预测常数 $w$，我们在标签分别为 $1$、$1$ 和 $0$ 的三个训练样本上评估它。将平方误差求和得到

<span id="eq-calculus-auto-1"></span>

```math
L(w) = (w-1)^2 + (w-1)^2 + (w-0)^2 = 3w^2 - 4w + 2. \tag{1.4.1}
```

在 $w = 1$ 处，损失为 $L(1) = 1$：

```python
def loss(w):
    return 3 * w ** 2 - 4 * w + 2
```

为了观察 $L(w)$ 对微小扰动 $h \neq 0$ 的响应，我们在 $h$ 从 $10^{-1}$ 缩小到 $10^{-5}$ 时计算差商 $\frac{L(1+h) - L(1)}{h}$：

```python
for h in 10.0 ** -np.arange(1, 6):
    print(f'h = {h:.0e}   ratio = {(loss(1 + h) - loss(1)) / h:.5f}')
```

```text
h = 1e-01   ratio = 2.30000
h = 1e-02   ratio = 2.03000
h = 1e-03   ratio = 2.00300
h = 1e-04   ratio = 2.00030
h = 1e-05   ratio = 2.00003
```

展开 $L(1+h) = 1 + 2h + 3h^2$ 可见，当 $h \to 0$ 时 $\frac{L(1+h) - L(1)}{h} = 2 + 3h \to 2$。形式化地，对于 $f: \mathbb{R} \rightarrow \mathbb{R}$，$f$ 在 $x$ 处的*导数*定义为极限

<span id="eq-derivative"></span>

```math
f'(x) = \lim_{h \rightarrow 0} \frac{f(x+h) - f(x)}{h}. \tag{1.4.2}
```

从几何上看，差商是过点 $P = (x, f(x))$ 与 $Q = (x+h, f(x+h))$ 的*割线*斜率；当 $h \to 0$ 时，割线旋转为点 $P$ 处的*切线*，其斜率为 $f'(x)$（[图 1.4.2](#fig-calc-secant-tangent)）。

<figure class="markdown-illustration" id="fig-calc-secant-tangent">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.2: 差商 \((f(x+h)-f(x))/h\) 是过 \(P\) 和 \(Q\) 的割线斜率。当 \(h \to 0\) 时，\(Q\) 沿曲线滑向 \(P\)，割线变为 \(P\) 处的切线，其斜率为 \(f'(x)\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-secant-tangent.svg" width="470" height="345" alt="图 1.4.2: 差商 \((f(x+h)-f(x))/h\) 是过 \(P\) 和 \(Q\) 的割线斜率。当 \(h \to 0\) 时，\(Q\) 沿曲线滑向 \(P\)，割线变为 \(P\) 处的切线，其斜率为 \(f'(x)\)。"></div>

<figcaption id="fig-calc-secant-tangent-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.2: 差商 $(f(x+h)-f(x))/h$ 是过 $P$ 和 $Q$ 的割线斜率。当 $h \to 0$ 时，$Q$ 沿曲线滑向 $P$，割线变为 $P$ 处的切线，其斜率为 $f'(x)$。

</figcaption>

</figure>

并非所有函数都处处可微：$|x|$ 在 $x = 0$ 处有一个尖角（左侧斜率为 $-1$，右侧斜率为 $+1$）。更糟的是，离散分类准确率几乎处处平坦（$f'(x) = 0$），仅在预测翻转处发生不连续跳变，无法提供梯度信号。正因如此，训练分类器时要改为最小化交叉熵等平滑代理损失（[图 1.4.3](#fig-calc-surrogate)）。

<figure class="markdown-illustration" id="fig-calc-surrogate">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.3: 0–1 误差（预测错误为 \(1\)，正确为 \(0\)）与平滑代理损失随得分 \(z\)（分类正确时为正）的变化曲线。0–1 误差在跳变点两侧都是平的，斜率不提供任何信息；代理损失处处向下倾斜，明确指示参数应朝哪个方向移动。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-surrogate-loss.svg" width="380" height="250" alt="图 1.4.3: 0–1 误差（预测错误为 \(1\)，正确为 \(0\)）与平滑代理损失随得分 \(z\)（分类正确时为正）的变化曲线。0–1 误差在跳变点两侧都是平的，斜率不提供任何信息；代理损失处处向下倾斜，明确指示参数应朝哪个方向移动。"></div>

<figcaption id="fig-calc-surrogate-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.3: 0–1 误差（预测错误为 $1$，正确为 $0$）与平滑代理损失随得分 $z$（分类正确时为正）的变化曲线。0–1 误差在跳变点两侧都是平的，斜率不提供任何信息；代理损失处处向下倾斜，明确指示参数应朝哪个方向移动。

</figcaption>

</figure>

### 微分法则<span id="1412-微分法则"></span>

给定 $y = f(x)$，我们记 $f'(x) = y' = \frac{dy}{dx} = \frac{df}{dx} = \frac{d}{dx} f(x) = Df(x)$。常见初等函数的导数为

```math
\frac{d}{dx} C = 0, \quad \frac{d}{dx} x^n = n x^{n-1}, \quad
\frac{d}{dx} e^x = e^x, \quad \frac{d}{dx} \log x = \frac{1}{x} \quad (x > 0),
```

可微函数 $f, g$ 的组合满足

```math
\begin{aligned}
\frac{d}{dx} [C f(x)] & = C f'(x), &
\frac{d}{dx} [f(x) + g(x)] & = f'(x) + g'(x), \\
\frac{d}{dx} [f(x) g(x)] & = f'(x) g(x) + f(x) g'(x), &
\frac{d}{dx} \frac{f(x)}{g(x)} & = \frac{f'(x) g(x) - f(x) g'(x)}{g(x)^2}.
\end{aligned}
```

[图 1.4.4](#fig-calc-product-rule) 通过边长为 $f(x) \times g(x)$ 的矩形面积直观展示了乘积法则（完整证明见 [34.1 节](https://zh.d2l.ai/chapter_mdl-calculus/mdl-single-variable-calculus.html)）。将这些法则应用于 $L(w) = 3w^2 - 4w + 2$，立即得到 $L'(w) = 6w - 4$，因此 $L'(1) = 2$。

<figure class="markdown-illustration" id="fig-calc-product-rule">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.4: 以矩形面积理解乘积法则。当 \(x\) 增加 \(h\) 时，两条边 \(f(x)\) 与 \(g(x)\) 分别增加约 \(f'(x) h\) 与 \(g'(x) h\)，面积增加两个细长条外加一个面积为 \(f'(x) g'(x) h^2\) 的角块；当 \(h\) 很小时该角块可忽略不计。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-product-rule.svg" width="411" height="212" alt="图 1.4.4: 以矩形面积理解乘积法则。当 \(x\) 增加 \(h\) 时，两条边 \(f(x)\) 与 \(g(x)\) 分别增加约 \(f'(x) h\) 与 \(g'(x) h\)，面积增加两个细长条外加一个面积为 \(f'(x) g'(x) h^2\) 的角块；当 \(h\) 很小时该角块可忽略不计。"></div>

<figcaption id="fig-calc-product-rule-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.4: 以矩形面积理解乘积法则。当 $x$ 增加 $h$ 时，两条边 $f(x)$ 与 $g(x)$ 分别增加约 $f'(x) h$ 与 $g'(x) h$，面积增加两个细长条外加一个面积为 $f'(x) g'(x) h^2$ 的角块；当 $h$ 很小时该角块可忽略不计。

</figcaption>

</figure>

### 一阶线性近似与极小值<span id="1413-一阶线性近似与极小值"></span>

将 $\frac{f(x+h) - f(x)}{h} \approx f'(x)$ 两边同乘 $h$，得到*一阶线性近似*

<span id="eq-calculus-linear-1d"></span>

```math
f(x + h) \approx f(x) + f'(x)\, h. \tag{1.4.3}
```

由于 $L'(1) = 2 > 0$，减小 $w$ 可以降低损失。取步长 $\eta = 0.1$ 沿导数反方向更新 $w \leftarrow w - \eta L'(w)$，将 $w$ 从 $1$ 移至 $1 - 0.1(2) = 0.8$，损失 $L$ 从 $1$ 降至 $L(0.8) = 0.72$，与切线预测值 $1 + 2(-0.2) = 0.60$ 十分接近（$0.12$ 的差距来自被忽略的二次曲率项 $3h^2$）。在任意光滑局部极小值处，切线必为水平（$f'(x) = 0$）；令 $L'(w) = 6w - 4 = 0$ 即得唯一全局极小值点 $w^* = 2/3$，恰好是三个标签 $1, 1, 0$ 的样本均值。

```python
w = np.linspace(0, 2, 101)
d2l.plot(w, [loss(w), 2 * w - 1], 'w', 'L(w)',
         legend=['L(w)', 'tangent at w = 1'])
```

<figure class="markdown-illustration">

<div class="markdown-illustration-scroll" role="region" aria-label="示例输出图" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-calculus-visualization-utilities-5-pytorch-1.svg" width="237" height="184" alt="示例输出图"></div>

</figure>

## 偏导数与梯度<span id="sec-calculus-grad"></span><span id="142-偏导数与梯度"></span>

### 偏导数<span id="1421-偏导数"></span>

现在为这三个样本配上标量输入 $0$、$1$ 和 $2$（对应标签 $1$、$1$ 和 $0$），并拟合仿射直线 $w_1 + w_2 \cdot \textrm{input}$：

<span id="eq-calculus-auto-2"></span>

```math
L(w_1, w_2) = (w_1 - 1)^2 + (w_1 + w_2 - 1)^2 + (w_1 + 2 w_2 - 0)^2. \tag{1.4.4}
```

对于多元函数 $y = f(x_1, \ldots, x_n)$，关于 $x_i$ 的*偏导数*在固定其余所有变量不变的前提下，仅扰动第 $i$ 个坐标：

<span id="eq-calculus-auto-3"></span>

```math
\frac{\partial f}{\partial x_i} = \lim_{h \rightarrow 0} \frac{f(x_1, \ldots, x_i + h, \ldots, x_n) - f(x_1, \ldots, x_i, \ldots, x_n)}{h}. \tag{1.4.5}
```

在 $(w_1, w_2) = (1, 0)$ 处，固定 $w_2 = 0$ 得到 $L(w_1, 0) = 3w_1^2 - 4w_1 + 2$，因此 $\frac{\partial L}{\partial w_1}(1, 0) = 2$；固定 $w_1 = 1$ 得到 $L(1, w_2) = 5w_2^2 + 4w_2 + 1$，导数为 $10w_2 + 4$，因此 $\frac{\partial L}{\partial w_2}(1, 0) = 4$（[图 1.4.5](#fig-calc-partial-slices)）。

<figure class="markdown-illustration" id="fig-calc-partial-slices">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.5: 直线模型在 \(\mathbf{w} = (1, 0)\)（黑点）附近的损失 \(L(w_1, w_2)\)。固定 \(w_2 = 0\) 截出橙色曲线（即常数模型的损失）；固定 \(w_1 = 1\) 截出绿色曲线。它们在黑点处的切线（虚线）斜率分别为 \(\partial L / \partial w_1 = 2\) 与 \(\partial L / \partial w_2 = 4\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-partial-slices.svg" width="253" height="253" alt="图 1.4.5: 直线模型在 \(\mathbf{w} = (1, 0)\)（黑点）附近的损失 \(L(w_1, w_2)\)。固定 \(w_2 = 0\) 截出橙色曲线（即常数模型的损失）；固定 \(w_1 = 1\) 截出绿色曲线。它们在黑点处的切线（虚线）斜率分别为 \(\partial L / \partial w_1 = 2\) 与 \(\partial L / \partial w_2 = 4\)。"></div>

<figcaption id="fig-calc-partial-slices-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.5: 直线模型在 $\mathbf{w} = (1, 0)$（黑点）附近的损失 $L(w_1, w_2)$。固定 $w_2 = 0$ 截出橙色曲线（即常数模型的损失）；固定 $w_1 = 1$ 截出绿色曲线。它们在黑点处的切线（虚线）斜率分别为 $\partial L / \partial w_1 = 2$ 与 $\partial L / \partial w_2 = 4$。

</figcaption>

</figure>

写成矩阵–向量形式（[1.3 节](03-linear-algebra.md)），将每个样本写作 $\mathbf{X}$ 的一行 $(1, \textrm{input}_i)$，即得

<span id="eq-calculus-auto-4"></span>

```math
\mathbf{X} = \begin{bmatrix} 1 & 0 \\ 1 & 1 \\ 1 & 2 \end{bmatrix}, \quad \mathbf{y} = \begin{bmatrix} 1 \\ 1 \\ 0 \end{bmatrix}, \quad L(\mathbf{w}) = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2. \tag{1.4.6}
```

我们可以通过定义 `line_loss(w)` 以及一个有限差分辅助函数 `numerical_gradient(f, w, h=1e-6)`（在 `float64` 下逐个将 `w` 的每个坐标扰动 $h = 10^{-6}$）来数值检验这些偏导数：

```python
X = np.array([[1.0, 0.0], [1.0, 1.0], [1.0, 2.0]])  # rows [1, input]
y = np.array([1.0, 1.0, 0.0])

def line_loss(w):
    return np.sum((X @ w - y) ** 2)

def numerical_gradient(f, w, h=1e-6):
    """Finite differences of f at w, moving one coordinate at a time."""
    grad = np.zeros_like(w)
    for i in range(len(w)):
        step = np.zeros_like(w)
        step[i] = h
        grad[i] = (f(w + step) - f(w)) / h
    return grad
```

在 $\mathbf{w} = (1, 0)$ 处调用 `numerical_gradient(line_loss, w)` 可以在 $O(h) \approx 10^{-6}$ 的截断误差内复现我们的解析偏导数 $(2, 4)$：

```python
w = np.array([1.0, 0.0])
numerical_gradient(line_loss, w)
```

```text
array([2.000003, 4.000005])
```

注意，对 $n$ 个参数，`numerical_gradient` 需要额外计算 $n$ 次 $f$，当 $n = 10^8$ 时这一开销完全无法承受。

### 有限差分的数值精度极限<span id="1422-有限差分的数值精度极限"></span>

当 $h$ 过小时，有限差分还会遭遇浮点相消问题。在有限精度下（`float64` 的机器精度 $\epsilon \approx 2.2 \times 10^{-16}$，`float32` 为 $\epsilon \approx 1.2 \times 10^{-7}$），两个几乎相等的数相减 $f(x+h) - f(x)$ 会消去高位有效数字（*灾难性相消*），并将 $\sim \epsilon$ 量级的舍入残差除以 $h$。因此*截断误差*（$\propto h$）与*舍入误差*（$\propto \epsilon / h$）彼此抗衡：

```python
def quotient_error(f, x, df, h):
    """Error of (f(x + h) - f(x)) / h as an estimate of f'(x) = df."""
    return abs((f(x + h) - f(x)) / h - df)

h = np.logspace(-1, -16, 61)  # 61 values of h, evenly spaced on a log scale
```

为了比较 64 位 NumPy 运算与深度学习默认使用的 32 位浮点格式，我们将步长网格 `h` 转换为 `float32` 框架张量 `h32`：

```python
h32 = torch.tensor(h, dtype=torch.float32)
```

下面我们在 $w = 1$（此处精确导数为 $L'(1) = 2$）处，针对 `float64`（`h`）和 `float32`（`h32`）的全部 $61$ 个步长评估 `quotient_error(loss, 1, 2, ...)`，并叠加截断误差直线 $3h$ 与 `float32` 舍入渐近线 $\epsilon / h$：

```python
eps32 = np.finfo(np.float32).eps
d2l.plot(h, [quotient_error(loss, 1, 2, h), quotient_error(loss, 1, 2, h32),
             3 * h, eps32 / h], 'h', 'error', xscale='log', yscale='log',
         ylim=(1e-10, 1e1), legend=['float64', 'float32', '3h', 'ε/h'],
         figsize=(5, 3.5))
```

<figure class="markdown-illustration">

<div class="markdown-illustration-scroll" role="region" aria-label="示例输出图" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-calculus-finite-differences-2-pytorch-1.svg" width="342" height="241" alt="示例输出图"></div>

</figure>

令 $3h \approx \epsilon / h$ 平衡两项误差，可得最优步长 $h^* \approx \sqrt{\epsilon / 3}$，损失了该浮点格式一半的有效位数（`float64` 在 $h \approx 10^{-8}$ 处取得最佳误差 $\sim 10^{-8}$，`float32` 在 $h \approx 10^{-4}$ 处取得最佳误差 $\sim 10^{-4}$）。基于链式法则的解析微分既避免了 $O(n)$ 的计算代价，又避免了 $\sqrt{\epsilon}$ 的精度损失，从而把 `float64` 有限差分专门留给单元测试中的梯度检验。

### 梯度与最速下降<span id="1423-梯度与最速下降"></span>

将 $f: \mathbb{R}^n \to \mathbb{R}$ 的全部 $n$ 个偏导数连结起来，便构成*梯度*向量 $\nabla_{\mathbf{x}} f(\mathbf{x}) = (\frac{\partial f}{\partial x_1}, \ldots, \frac{\partial f}{\partial x_n})^\top$（与 $\mathbf{x}$ 形状一致），它将 [式 1.4.3](#eq-calculus-linear-1d) 推广到了同时施加扰动 $\mathbf{h} \in \mathbb{R}^n$ 的情形：

<span id="eq-calculus-linear"></span>

```math
f(\mathbf{x} + \mathbf{h}) \approx f(\mathbf{x}) + \nabla f(\mathbf{x})^\top \mathbf{h}. \tag{1.4.7}
```

沿单位向量 $\mathbf{d}$（$\|\mathbf{d}\|_2 = 1$）迈出长度为 $t > 0$ 的一步 $\mathbf{h} = t\mathbf{d}$，由 [式 1.3.7](03-linear-algebra.md#eq-dot-cos) 可得 $f(\mathbf{x} + t\mathbf{d}) - f(\mathbf{x}) \approx t\,\|\nabla f(\mathbf{x})\|\cos\theta$。因此，$\nabla f(\mathbf{x})$ 指向*最速上升*方向（$\theta = 0^\circ$），$-\nabla f(\mathbf{x})$ 指向*最速下降*方向（$\theta = 180^\circ$），且 $\nabla f(\mathbf{x})$ 垂直于经过 $\mathbf{x}$ 的等值面（$\theta = 90^\circ$）（[图 1.4.6](#fig-calc-gradient-field)）。

<figure class="markdown-illustration" id="fig-calc-gradient-field">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.6: 直线模型损失 \(L(w_1, w_2)\) 的等值线。梯度（红色）垂直于其起点处的等值线并指向上坡方向。从 \(\mathbf{w} = (1, 0)\)（黑点）出发，学习率 \(\eta = 0.1\) 的梯度下降（橙色）沿 \(-\nabla L\) 起步——并不直接指向极小值点——而是呈之字形逼近极小值。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-gradient-field.svg" width="329" height="285" alt="图 1.4.6: 直线模型损失 \(L(w_1, w_2)\) 的等值线。梯度（红色）垂直于其起点处的等值线并指向上坡方向。从 \(\mathbf{w} = (1, 0)\)（黑点）出发，学习率 \(\eta = 0.1\) 的梯度下降（橙色）沿 \(-\nabla L\) 起步——并不直接指向极小值点——而是呈之字形逼近极小值。"></div>

<figcaption id="fig-calc-gradient-field-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.6: 直线模型损失 $L(w_1, w_2)$ 的等值线。梯度（红色）垂直于其起点处的等值线并指向上坡方向。从 $\mathbf{w} = (1, 0)$（黑点）出发，学习率 $\eta = 0.1$ 的梯度下降（橙色）沿 $-\nabla L$ 起步——并不直接指向极小值点——而是呈之字形逼近极小值。

</figcaption>

</figure>

这正是*梯度下降* $\mathbf{w} \leftarrow \mathbf{w} - \eta \nabla L(\mathbf{w})$ 的出发点：从 $\mathbf{w} = (1, 0)$ 出发，取学习率 $\eta = 0.1$，一步便移动到 $(1, 0) - 0.1(2, 4) = (0.8, -0.4)$，使损失从 $1.0$ 降至 $0.4$。为什么 [图 1.4.6](#fig-calc-gradient-field) 中的最速下降会在山谷里呈之字形振荡，而不直指全局极小值 $\mathbf{w}^* = (7/6, -1/2)$？因为“最速”是按单位欧几里得步长 $\|\mathbf{h}\|_2$ 衡量的，而它依赖于各坐标的量纲：拉伸某一特征轴会压扁其等值线，使 $-\nabla L$ 偏离极小值点。正因如此，特征标准化（[1.2 节](02-data-preprocessing.md)）与曲率预条件（[第 9 章](https://zh.d2l.ai/chapter_optimization/index.html)）在实践中至关重要。

### 矩阵微积分恒等式<span id="1424-矩阵微积分恒等式"></span>

三条向量梯度恒等式（[34.4 节](https://zh.d2l.ai/chapter_mdl-calculus/mdl-matrix-calculus.html)）使我们无需展开坐标即可直接对向量表达式求导：

```math
\begin{aligned}
\nabla_{\mathbf{x}}\, (\mathbf{a}^\top \mathbf{x}) &= \mathbf{a}, \qquad
\nabla_{\mathbf{x}}\, (\mathbf{x}^\top \mathbf{A} \mathbf{x}) = (\mathbf{A} + \mathbf{A}^\top)\mathbf{x}, \\
\nabla_{\mathbf{x}} \|\mathbf{x}\|^2 &= 2\mathbf{x}.
\end{aligned}
```

将 $L(\mathbf{w}) = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2 = \mathbf{w}^\top(\mathbf{X}^\top\mathbf{X})\mathbf{w} - 2(\mathbf{X}^\top\mathbf{y})^\top\mathbf{w} + \mathbf{y}^\top\mathbf{y}$ 展开并应用上述法则，得到

<span id="eq-calculus-line-grad"></span>

```math
\nabla L(\mathbf{w}) = 2\mathbf{X}^\top \mathbf{X} \mathbf{w} - 2\mathbf{X}^\top \mathbf{y} = 2\mathbf{X}^\top (\mathbf{X}\mathbf{w} - \mathbf{y}). \tag{1.4.8}
```

用语言表述，梯度的每个分量等于 $\mathbf{X}$ 对应特征列与残差向量 $\mathbf{r} = \mathbf{X}\mathbf{w} - \mathbf{y}$ 点积的两倍；在最优点 $\nabla L(\mathbf{w}^*) = \mathbf{0}$ 处，预测误差与每一个特征都正交。

## 链式法则<span id="sec-calculus-chain-rule"></span><span id="143-链式法则"></span>

深度网络将许多嵌套层复合在一起，$y = f_L(f_{L-1}(\cdots f_1(\mathbf{x})\cdots))$；在不展开复合表达式的前提下对其求导，依赖的正是*链式法则*。

对于标量函数 $z = f(u)$ 与 $u = g(x)$，变化率直接相乘：$\frac{dz}{dx} = \frac{dz}{du}\frac{du}{dx}$。更一般地，如果 $z = f(u_1, \ldots, u_m)$ 且每个 $u_j = g_j(x_1, \ldots, x_n)$，则沿每条路径 $x_i \to u_j \to z$ 将变化率相乘，并对所有并行路径求和：

<span id="eq-calculus-auto-5"></span>

```math
\frac{\partial z}{\partial x_i} = \sum_{j=1}^m \frac{\partial z}{\partial u_j} \frac{\partial u_j}{\partial x_i} \quad \Longrightarrow \quad \nabla_{\mathbf{x}} z = \mathbf{J}^\top \nabla_{\mathbf{u}} z, \tag{1.4.9}
```

其中 $\mathbf{J} \in \mathbb{R}^{m \times n}$ 是 $\mathbf{u}$ 关于 $\mathbf{x}$ 的*雅可比矩阵*，其元素为 $J_{ji} = \frac{\partial u_j}{\partial x_i}$。对于仿射映射 $\mathbf{u} = \mathbf{A}\mathbf{x} - \mathbf{y}$，雅可比矩阵恰好就是 $\mathbf{J} = \mathbf{A}$。

一个小型例子值得亲手演算。设 $z = u^2 + v$，其中 $u = x_1 x_2$、$v = x_2^2$，在 $(x_1, x_2) = (1, 2)$ 处求值。输入 $x_2$ 通过两条路径到达 $z$，一条经由 $u$，另一条经由 $v$（[图 1.4.7](#fig-calc-chain-paths)）。每条路径贡献其局部导数之积，两条路径的贡献相加即得：$\partial z / \partial x_2 = 4 \cdot 1 + 1 \cdot 4 = 8$。

<figure class="markdown-illustration" id="fig-calc-chain-paths">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.4.7: \(z = u^2 + v\)（其中 \(u = x_1 x_2\)、\(v = x_2^2\)）在 \((x_1, x_2) = (1, 2)\) 处的链式法则。每个方框显示变量的值（黑色）以及 \(z\) 对它的导数（红色），每条红色箭头携带一个局部导数。导数沿路径相乘，并在两条路径汇合处相加（正如在 \(x_2\) 处所见）。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/calculus-parallel-dag.svg" width="594" height="248" alt="图 1.4.7: \(z = u^2 + v\)（其中 \(u = x_1 x_2\)、\(v = x_2^2\)）在 \((x_1, x_2) = (1, 2)\) 处的链式法则。每个方框显示变量的值（黑色）以及 \(z\) 对它的导数（红色），每条红色箭头携带一个局部导数。导数沿路径相乘，并在两条路径汇合处相加（正如在 \(x_2\) 处所见）。"></div>

<figcaption id="fig-calc-chain-paths-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.4.7: $z = u^2 + v$（其中 $u = x_1 x_2$、$v = x_2^2$）在 $(x_1, x_2) = (1, 2)$ 处的链式法则。每个方框显示变量的值（黑色）以及 $z$ 对它的导数（红色），每条红色箭头携带一个局部导数。导数沿路径相乘，并在两条路径汇合处相加（正如在 $x_2$ 处所见）。

</figcaption>

</figure>

将我们的直线损失 $L(\mathbf{w}) = \|\mathbf{X}\mathbf{w} - \mathbf{y}\|^2$ 拆分为两个阶段，即（1）内层残差 $\mathbf{r} = \mathbf{X}\mathbf{w} - \mathbf{y}$（雅可比矩阵 $\mathbf{J} = \mathbf{X}$）与（2）外层平方范数 $L = \|\mathbf{r}\|^2$（梯度 $\nabla_{\mathbf{r}} L = 2\mathbf{r}$），多元链式法则通过两遍扫描即可还原 $\nabla_{\mathbf{w}} L = \mathbf{X}^\top(2\mathbf{r})$：

```python
r = X @ w - y    # forward: errors, from which the loss is r @ r
grad_r = 2 * r   # backward: gradient of the loss with respect to r
X.T @ grad_r     # backward: gradient with respect to w
```

```text
array([2., 4.])
```

*前向传播*计算 $\mathbf{r} = \mathbf{X}\mathbf{w} - \mathbf{y}$ 与 $L = \mathbf{r}^\top\mathbf{r}$；*反向传播*将 $2\mathbf{r}$ 左乘 $\mathbf{X}^\top$，以大约相当于一次前向求值的开销算出关于全部参数的精确梯度。在 [1.5 节](05-automatic-differentiation.md) 中，我们将这一机械的反向传播过程交给框架的自动微分引擎来完成。

## 小结<span id="144-小结"></span>

导数 $f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$ 给出了切线斜率与局部线性近似 $f(x+h) \approx f(x) + f'(x)h$。对于 $f: \mathbb{R}^n \to \mathbb{R}$，梯度 $\nabla_{\mathbf{x}} f(\mathbf{x})$ 汇集了全部偏导数，满足 $f(\mathbf{x}+\mathbf{h}) \approx f(\mathbf{x}) + \nabla f(\mathbf{x})^\top \mathbf{h}$，并指向最速上升方向（垂直于等值面），由此引出梯度下降 $\mathbf{w} \leftarrow \mathbf{w} - \eta \nabla L(\mathbf{w})$。有限差分需要 $O(n)$ 次求值且会因灾难性相消损失精度（$\sim \sqrt{\epsilon}$），与之不同，多元链式法则 $\nabla_{\mathbf{x}} z = \mathbf{J}^\top \nabla_{\mathbf{u}} z$ 仅需单次反向扫描即可将精确梯度从损失反向传播至所有参数（*反向传播*）。

## 练习<span id="145-练习"></span>

1. **当底数与指数同时变化时对 $x^x$ 求导**。对于 $x > 0$，考虑函数 $f(x) = x^x$，其中 $x$ 同时出现在底数和指数位置。

   1. 解释为何单独套用幂法则（将指数视作常数得到 $x \cdot x^{x-1} = x^x$）或单独套用指数法则（将底数视作常数得到 $x^x \log x$）都是错误的。
   2. 将表达式改写为 $x^x = e^{x \log x}$，并应用链式法则与乘积法则求 $f'(x)$。注意真实导数恰好是第 1 部分两个朴素答案的*和*；通过对 $g(u, v) = u^v$ 沿 $u = x, v = x$ 应用二元链式法则解释其原因。
2. **为何平方误差导出均值而绝对误差导出中位数**。假设单参数模型对带有标量标签 $y_1, \ldots, y_n$ 的 $n$ 个训练样本预测常数 $w \in \mathbb{R}$。

   1. 对平方误差和 $L_2(w) = \sum_{i=1}^n (w - y_i)^2$ 关于 $w$ 求导并令导数为零，证明唯一极小值点是样本*均值* $w^* = \frac{1}{n}\sum_{i=1}^n y_i$。
   2. 现在考虑绝对误差和 $L_1(w) = \sum_{i=1}^n |w - y_i|$。证明在任意不等于任何标签 $y_i$ 的点 $w$ 处，导数 $L_1'(w)$ 等于严格小于 $w$ 的标签个数减去严格大于 $w$ 的标签个数。$L_1'(w)$ 在哪些 $w$ 取值处不存在？由此得出 $L_1(w)$ 在 $\{y_1, \ldots, y_n\}$ 的任意样本*中位数*处取得最小值。
   3. 对于四个标签 $\{1, 1, 0, 10\}$，计算 $L_2$ 极小值点（均值）与 $L_1$ 极小值点（中位数）。如果离群标签 $10$ 被污染为 $100$，这两个极小值点分别会如何变化？
3. **欧几里得范数的梯度**。计算任意非零向量 $\mathbf{x} \neq \mathbf{0}$ 处未平方欧几里得范数 $f(\mathbf{x}) = \|\mathbf{x}\|_2 = \sqrt{\sum_{i=1}^n x_i^2}$ 的梯度 $\nabla_{\mathbf{x}} f(\mathbf{x})$，并验证在梯度存在的每一处都有 $\|\nabla_{\mathbf{x}} f(\mathbf{x})\|_2 = 1$。在原点 $\mathbf{x} = \mathbf{0}$ 处梯度会发生什么，为什么？
4. **梯度下降的步长稳定性**。考虑使用学习率为 $\eta > 0$ 的梯度下降更新 $\mathbf{x}_{k+1} = \mathbf{x}_k - \eta \nabla f(\mathbf{x}_k)$ 最小化各向同性二次碗函数 $f(\mathbf{x}) = \|\mathbf{x}\|_2^2$。

   1. 从 $\mathbf{x}_0 = (1, 1)^\top$ 出发，分别计算三种学习率 $\eta = 0.1$、$\eta = 1.0$ 与 $\eta = 2.0$ 迭代一步后的 $\mathbf{x}_1$ 以及新目标函数值 $f(\mathbf{x}_1)$。
   2. 用 $\mathbf{x}_k$ 和 $\eta$ 写出 $\mathbf{x}_{k+1}$ 的闭式表达。学习率 $\eta > 0$ 在什么范围内，梯度下降步能保证从任意非零起点 $\mathbf{x}_k \neq \mathbf{0}$ 严格降低 $f(\mathbf{x})$？哪一个特殊的 $\eta$ 值能一步直达全局极小值 $\mathbf{x}^* = \mathbf{0}$？当 $\eta > 1$ 时会发生什么？
   3. 刻画使梯度下降步保持参数向量不变（$\mathbf{x}_{k+1} = \mathbf{x}_k$）的驻点 $\mathbf{x}$，分别针对 $f(\mathbf{x}) = \|\mathbf{x}\|_2^2$ 和一般可微目标函数 $f$ 作答。
5. \[code\] **中心差分与前向差分对比**。● 本节分析的单侧*前向差分* $\frac{f(x+h) - f(x)}{h}$ 具有 $O(h)$ 的截断误差。对称的*中心差分*

   <span id="eq-calculus-auto-6"></span>

   ```math
   \frac{f(x+h) - f(x-h)}{2h} \tag{1.4.10}
   ```

   在 $x+h$ 与 $x-h$ 两处对 $f$ 求值，使 $O(h)$ 的二次项相互抵消。编写中心差分版本的 `quotient_error`，并在 `float64` 下沿对数步长网格 $h$ 对其求值：

   1. 对于二次损失 $L(w) = 3w^2 - 4w + 2$ 在 $w = 1$ 处，在同一双对数坐标轴上绘制前向差分与中心差分的误差曲线。解释为何在二次函数上，即便步长高达 $h = 10^{-1}$，中心差分误差也能直降到机器精度（$\sim 10^{-16}$）？
   2. 现在在非二次函数 $f(x) = e^x$ 于 $x = 0$ 处（$f'(0) = 1$）重复上述对比。比较中心差分曲线大 $h$ 截断分支的斜率与前向差分斜率为 $1$ 的分支，找出两种方法各自的最优步长 $h^*$ 与最小可达误差，并利用泰勒展开 $e^{\pm h} = 1 \pm h + \frac{h^2}{2} \pm \frac{h^3}{6} + \cdots$ 给出解释。
6. \[code\] **`float64` 与 `float32` 下的梯度检验**。● 虽然有限差分用于训练实在太慢，但中心有限差分是对人工推导或自定义内核梯度进行单元测试的黄金标准。

   1. 编写函数 `central_gradient(f, x, h=1e-5)`，通过中心差分估计 $f: \mathbb{R}^n \to \mathbb{R}$ 的梯度 $\nabla f(\mathbf{x})$。在 `float64` 下用它检验随机*非对称* $5 \times 5$ 矩阵 $\mathbf{A}$ 在随机向量 $\mathbf{x} \in \mathbb{R}^5$ 处的二次型梯度恒等式 $\nabla_{\mathbf{x}}(\mathbf{x}^\top \mathbf{A} \mathbf{x}) = (\mathbf{A} + \mathbf{A}^\top)\mathbf{x}$，并报告五个坐标上的最大相对误差。
   2. 现在改用*错误*公式 $2\mathbf{A}\mathbf{x}$（忘记 $\mathbf{A}$ 非对称时的常见错误）运行同一校验。此时的相对误差有多大？
   3. 最后，使用框架张量在 32 位 `float32` 下、遍历 $h \in \{10^{-1}, 10^{-2}, \ldots, 10^{-6}\}$ 重复检验正确公式 $(\mathbf{A} + \mathbf{A}^\top)\mathbf{x}$。哪个 $h$ 在 `float32` 下取得最小相对误差？为何它不同于前向差分的最优步长 $h^* \approx 10^{-4}$？在 `float32` 下应选用多大的相对误差阈值来清晰区分正确的梯度实现与错误实现？

[讨论](https://d2l.discourse.group/t/1756)

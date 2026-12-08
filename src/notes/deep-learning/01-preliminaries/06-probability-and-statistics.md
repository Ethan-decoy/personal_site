---
title: 概率与统计
date: 2026-12-03
order: 6
---

# 概率与统计<span id="sec-prob"></span>

机器学习的核心是在不确定性下推理：预测患者心脏病发作的可能性、判断传感器读数是否异常，或者分辨准确率从 $0.90$（$230/256$ 张测试图像）变到下一个小批量的 $0.87$ 究竟反映了真实变化，还是仅仅源于随机采样波动。

概率论最清晰的思想实验依然是抛硬币：如果一枚硬币在 $100$ 次抛掷中出现 $56$ 次正面，我们是否应该怀疑它有偏？即便是均匀硬币也很少恰好出现 $50$ 次正面，因此我们必须追问：多出 $6$ 次正面的偏差是否超出了偶然波动的常见范围。*概率*从已知模型（均匀硬币）正向推演结果的似然，而*统计*则从观测数据（$100$ 次抛掷中 $56$ 次正面）反向推断底层过程的性质。

本节首先模拟抛硬币以直观观察采样波动，接着引入样本空间、事件、随机变量、联合分布与独立性，并通过期望与方差推导*标准误* $\sigma/\sqrt{n}$ 来解答抛硬币问题。随后，我们借助一个两阶段医学诊断检测案例展开条件概率与贝叶斯定理。

```python
import random
from torch.distributions.multinomial import Multinomial
```

## 1.6.1 采样<span id="采样"></span>

### 1.6.1.1 模拟抛硬币<span id="模拟抛硬币"></span>

对于一枚*均匀*硬币，正反两面的对称性意味着 $P(\textrm{heads}) = 0.5$。从随机过程中抽取实现称为*采样*：下面我们模拟 $100$ 次抛掷，先检验从 $[0, 1)$ 均匀抽样的值是否超过 $0.5$，再使用框架的*多项分布*采样器（参数 $n = 100$、概率 $(0.5, 0.5)$）：

```python
num_tosses = 100
heads = sum([random.random() > 0.5 for _ in range(num_tosses)])
tails = num_tosses - heads
print("heads, tails: ", [heads, tails])
```

```text
heads, tails:  [45, 55]
```

```python
fair_probs = torch.tensor([0.5, 0.5])
Multinomial(100, fair_probs).sample()
```

```text
tensor([48., 52.])
```

### 1.6.1.2 频率与概率<span id="频率与概率"></span>

将观测计数除以 $n$ 得到经验*频率* $\hat{p}$，它是真实概率 $p = P(\textrm{heads}) = 0.5$ 的一个*估计量*。同时重复五次 100 次抛掷实验会得到一个 $5 \times 2$ 的经验频率矩阵，它在 $0.5$ 附近有明显波动：

```python
Multinomial(100, fair_probs).sample((5,)) / 100
```

```text
tensor([[0.5000, 0.5000],
        [0.4500, 0.5500],
        [0.5000, 0.5000],
        [0.4900, 0.5100],
        [0.5800, 0.4200]])
```

将样本量扩大一百倍至 $n = 10{,}000$ 次抛掷，典型采样误差会缩小 $\sqrt{100} = 10$ 倍，将正反面的经验频率拉近到 $(0.5, 0.5)$ 附近：

```python
Multinomial(10000, fair_probs).sample() / 10000
```

```text
tensor([0.4959, 0.5041])
```

借助 `cumsum` 追踪从第 $1$ 次到第 $10{,}000$ 次抛掷后的累计频率，直观展示了*大数定律*（[36.5 节](https://zh.d2l.ai/chapter_mdl-probability-statistics/mdl-statistics.html)），它保证当 $n \to \infty$ 时 $\hat{p} \to p$：

```python
n = 10000
tosses = (torch.rand(n) < 0.5).to(torch.float32)  # 1 is heads, 0 is tails
estimates = tosses.cumsum(dim=0) / torch.arange(1, n + 1)
d2l.plot(torch.arange(1, n + 1), [estimates, torch.full((n,), 0.5)],
         'tosses', 'frequency of heads',
         legend=['running frequency', 'P(heads)'], xscale='log',
         figsize=(4.5, 3))
```

<figure class="markdown-illustration">

<div class="markdown-illustration-scroll" role="region" aria-label="示例输出图" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-probability-a-simple-example-tossing-coins-5-pytorch-1.svg" width="307" height="212" alt="示例输出图"></div>

</figure>

为了弄清 $\hat{p}$ 收敛得*有多快*——以及 $56/100$ 是否可疑——下面我们形式化刻画随机变量及其离散程度。

## 1.6.2 事件与随机变量<span id="事件与随机变量"></span>

### 1.6.2.1 样本空间与事件<span id="样本空间与事件"></span>

随机试验所有可能结果的集合称为其*样本空间* $\mathcal{S}$（掷一次骰子时，$\mathcal{S} = \{1, 2, 3, 4, 5, 6\}$）。*事件*是任意子集 $\mathcal{A} \subseteq \mathcal{S}$（例如“掷出偶数” $\mathcal{A} = \{2, 4, 6\}$，或“至少为 $5$” $\mathcal{B} = \{5, 6\}$）。*概率*函数 $P$ 为每个事件 $\mathcal{A} \subseteq \mathcal{S}$ 赋予一个实数，并满足柯尔莫哥洛夫三条公理 ([Kolmogorov 1933年](https://zh.d2l.ai/references.html#ref-Kolmogorov.1933))：

- **非负性**：$P(\mathcal{A}) \geq 0$；
- **规范性**：$P(\mathcal{S}) = 1$；
- **可数可加性**：对于互斥事件 $\mathcal{A}_1, \mathcal{A}_2, \ldots$（$i \neq j$ 时 $\mathcal{A}_i \cap \mathcal{A}_j = \emptyset$），有 $P(\bigcup_i \mathcal{A}_i) = \sum_i P(\mathcal{A}_i)$。

由这些公理可直接推出补事件法则 $P(\mathcal{A}') = 1 - P(\mathcal{A})$、$P(\emptyset) = 0$ 以及容斥公式（[图 1.6.1](#fig-prob-venn)）：

<span id="eq-probability-auto-1"></span>

```math
P(\mathcal{A} \cup \mathcal{B}) = P(\mathcal{A}) + P(\mathcal{B}) - P(\mathcal{A} \cap \mathcal{B}). \tag{1.6.1}
```

<figure class="markdown-illustration" id="fig-prob-venn">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.1: 样本空间 \(\mathcal{S}\) 中的两个事件 \(\mathcal{A}\) 与 \(\mathcal{B}\)。相加 \(P(\mathcal{A}) + P(\mathcal{B})\) 会将重叠部分 \(\mathcal{A} \cap \mathcal{B}\) 计算两次。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-venn.svg" width="378" height="218" alt="图 1.6.1: 样本空间 \(\mathcal{S}\) 中的两个事件 \(\mathcal{A}\) 与 \(\mathcal{B}\)。相加 \(P(\mathcal{A}) + P(\mathcal{B})\) 会将重叠部分 \(\mathcal{A} \cap \mathcal{B}\) 计算两次。"></div>

<figcaption id="fig-prob-venn-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.1: 样本空间 $\mathcal{S}$ 中的两个事件 $\mathcal{A}$ 与 $\mathcal{B}$。相加 $P(\mathcal{A}) + P(\mathcal{B})$ 会将重叠部分 $\mathcal{A} \cap \mathcal{B}$ 计算两次。

</figcaption>

</figure>

### 1.6.2.2 随机变量与分布<span id="随机变量与分布"></span>

*随机变量* $X$ 将 $\mathcal{S}$ 中的结果映射为数值（例如，$100$ 次抛硬币中的正面次数将 $2^{100}$ 种序列映射到 $\{0, \ldots, 100\}$）。*离散*随机变量为每个取值 $v$ 分配概率质量 $P(X = v)$（即其*分布* $P(X)$）。*连续*随机变量（例如一个人的精确身高）则改由*概率密度* $p(x)$ 描述（[图 1.6.2](#fig-prob-density)），落入区间 $[a, b]$ 的概率等于密度曲线下方的面积 $P(a \leq X \leq b) = \int_a^b p(x)\,dx$（[36.1 节](https://zh.d2l.ai/chapter_mdl-probability-statistics/mdl-random-variables.html)）。

<figure class="markdown-illustration" id="fig-prob-density">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.2: 离散随机变量将概率分配在各个单独取值上（左图）。连续随机变量具有概率密度，区间的概率等于密度曲线下方的面积（右图）。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-density.svg" width="620" height="249" alt="图 1.6.2: 离散随机变量将概率分配在各个单独取值上（左图）。连续随机变量具有概率密度，区间的概率等于密度曲线下方的面积（右图）。"></div>

<figcaption id="fig-prob-density-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.2: 离散随机变量将概率分配在各个单独取值上（左图）。连续随机变量具有概率密度，区间的概率等于密度曲线下方的面积（右图）。

</figcaption>

</figure>

### 1.6.2.3 联合分布、边缘分布与独立性<span id="联合分布边缘分布与独立性"></span>

两个随机变量的*联合分布* $P(X = x, Y = y)$ 给出 $X = x$ 与 $Y = y$ 同时发生的概率。例如，随机某一天下雨（$X$）与带伞（$Y$）的联合分布为：

| $P(X, Y)$ | 带伞 | 不带伞 |
| :--- | ---: | ---: |
| 下雨 | 0.25 | 0.05 |
| 不下雨 | 0.10 | 0.60 |

对其中一个变量求和即可还原另一个变量的*边缘分布*（*边缘化*，[图 1.6.3](#fig-prob-joint)）：

<span id="eq-probability-auto-2"></span>

```math
P(X = x) = \sum_y P(X = x, Y = y), \tag{1.6.2}
```

因此 $P(\textrm{rain}) = 0.25 + 0.05 = 0.30$，而 $P(\textrm{umbrella}) = 0.25 + 0.10 = 0.35$。

<figure class="markdown-illustration" id="fig-prob-joint">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.3: 以表格形式表示的联合分布 \(P(X, Y)\)。对一行或一列求和得到边缘分布；将一行除以其行和得到条件分布，此处为 \(P(Y \mid X = x_2)\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-joint-grid.svg" width="336" height="334" alt="图 1.6.3: 以表格形式表示的联合分布 \(P(X, Y)\)。对一行或一列求和得到边缘分布；将一行除以其行和得到条件分布，此处为 \(P(Y \mid X = x_2)\)。"></div>

<figcaption id="fig-prob-joint-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.3: 以表格形式表示的联合分布 $P(X, Y)$。对一行或一列求和得到边缘分布；将一行除以其行和得到条件分布，此处为 $P(Y \mid X = x_2)$。

</figcaption>

</figure>

如果两个随机变量 $X$ 与 $Y$ 的联合分布可以分解为各自边缘分布之积，则称它们*独立*（$X \perp Y$）：

<span id="eq-probability-auto-3"></span>

```math
P(X, Y) = P(X) P(Y). \tag{1.6.3}
```

连续抛硬币的结果彼此独立，而下雨与带伞并不独立（$0.25 \neq 0.30 \cdot 0.35 = 0.105$）。

## 1.6.3 期望与方差<span id="期望与方差"></span>

### 1.6.3.1 期望<span id="期望"></span>

离散随机变量 $X$ 的*期望*（或*均值*）是其按概率加权的平均值：

<span id="eq-probability-auto-4"></span>

```math
\mathbb{E}[X] = \sum_x x \, P(X = x), \tag{1.6.4}
```

对任意函数 $f$，有 $\mathbb{E}[f(X)] = \sum_x f(x)\,P(X = x)$。对于一项以 $0.5$ 概率回报 $0\times$、以 $0.4$ 概率回报 $2\times$、以 $0.1$ 概率回报 $10\times$ 的投资，$\mathbb{E}[X] = 0.5(0) + 0.4(2) + 0.1(10) = 1.8$。对于抛硬币指示变量 $X = \mathbf{1}(\textrm{heads}) \in \{0, 1\}$，$\mathbb{E}[X] = 1\cdot p + 0\cdot(1-p) = p$。

期望始终满足*线性性*：无论 $X$ 与 $Y$ 是否独立，$\mathbb{E}[aX + bY] = a\,\mathbb{E}[X] + b\,\mathbb{E}[Y]$ 恒成立。因此，样本频率 $\hat{p} = \frac{1}{n}\sum_{i=1}^n X_i$ 满足 $\mathbb{E}[\hat{p}] = \frac{1}{n}\sum_{i=1}^n \mathbb{E}[X_i] = p$，使 $\hat{p}$ 成为 $p$ 的*无偏*估计量。

### 1.6.3.2 方差与独立变量之和<span id="方差与独立变量之和"></span>

为了衡量围绕 $\mu = \mathbb{E}[X]$ 的离散程度，*方差*对偏差的平方取平均，而*标准差* $\sigma = \sqrt{\textrm{Var}(X)}$ 则恢复了原始量纲：

<span id="eq-probability-auto-5"></span>

```math
\textrm{Var}(X) = \mathbb{E}\left[(X - \mu)^2\right] = \mathbb{E}[X^2] - \mu^2, \qquad \textrm{Var}(aX + b) = a^2\,\textrm{Var}(X). \tag{1.6.5}
```

对上述投资而言，$\mathbb{E}[X^2] = 0.5(0) + 0.4(4) + 0.1(100) = 11.6$，因此 $\textrm{Var}(X) = 11.6 - 1.8^2 = 8.36$（$\sigma \approx 2.9$）。对单次抛硬币指示变量 $X \in \{0, 1\}$，有 $X^2 = X$，因此 $\textrm{Var}(X) = p - p^2 = p(1 - p)$，在 $p = 0.5$ 处达到最大值 $1/4$。如 [1.2 节](02-data-preprocessing.md) 中那样围绕样本均值用 $n$ 个观测估计方差时，除以 $n - 1$（*贝塞尔校正*）可以补偿除以 $n$ 所带来的轻微向下偏差。

对两个随机变量之和，展开 $\mathbb{E}[(X - \mu_X + Y - \mu_Y)^2]$ 可得

```math
\begin{aligned}
\textrm{Var}(X + Y) &= \textrm{Var}(X) + \textrm{Var}(Y) + 2\,\textrm{Cov}(X, Y), \\
\textrm{Cov}(X, Y) &= \mathbb{E}\left[(X - \mu_X)(Y - \mu_Y)\right],
\end{aligned}
```

其中*协方差* $\textrm{Cov}(X, Y)$ 与无量纲*相关性*系数 $\rho = \textrm{Cov}(X, Y)/(\sigma_X\sigma_Y) \in [-1, 1]$ 衡量线性协同变化（[图 1.6.4](#fig-prob-covariance)）。更一般地，对于均值为 $\boldsymbol{\mu} = \mathbb{E}[\mathbf{x}]$ 的随机向量 $\mathbf{x} \in \mathbb{R}^d$，收集所有两两协方差 $\Sigma_{ij} = \textrm{Cov}(x_i, x_j)$ 即构成对称的 $d \times d$ *协方差矩阵* $\boldsymbol{\Sigma} = \mathbb{E}[(\mathbf{x}-\boldsymbol{\mu})(\mathbf{x}-\boldsymbol{\mu})^\top]$，且任意线性组合 $\mathbf{v}^\top\mathbf{x}$ 的方差为 $\textrm{Var}(\mathbf{v}^\top\mathbf{x}) = \mathbf{v}^\top\boldsymbol{\Sigma}\mathbf{v}$。

<figure class="markdown-illustration" id="fig-prob-covariance">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.4: 三对随机变量的样本，分别呈现正协方差、近零协方差和负协方差。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-covariance.svg" width="609" height="208" alt="图 1.6.4: 三对随机变量的样本，分别呈现正协方差、近零协方差和负协方差。"></div>

<figcaption id="fig-prob-covariance-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.4: 三对随机变量的样本，分别呈现正协方差、近零协方差和负协方差。

</figcaption>

</figure>

当 $X$ 与 $Y$ *独立*时，其期望可因子分解，因此 $\textrm{Cov}(X, Y) = \mathbb{E}[X - \mu_X]\mathbb{E}[Y - \mu_Y] = 0$，于是**独立变量的方差具有可加性**：

<span id="eq-probability-auto-6"></span>

```math
\textrm{Var}(X + Y) = \textrm{Var}(X) + \textrm{Var}(Y). \tag{1.6.6}
```

然而，零协方差并不意味着独立：如果 $X$ 以等概率取 $-1, 0, +1$ 且 $Y = X^2$，那么 $Y$ 完全由 $X$ 决定，但由对称性可知 $\mathbb{E}[X] = 0$ 且 $\mathbb{E}[XY] = \mathbb{E}[X^3] = 0$，从而 $\textrm{Cov}(X, Y) = 0$。

## 1.6.4 估计误差<span id="估计误差"></span>

### 1.6.4.1 频率的标准误<span id="频率的标准误"></span>

由于 $n$ 次独立抛硬币各自的方差均为 $p(1 - p)$，它们之和的方差为 $np(1 - p)$，再除以 $n$ 会将方差缩放 $1/n^2$ 倍：

<span id="eq-prob-var-phat"></span>

```math
\textrm{Var}(\hat{p}) = \frac{p(1-p)}{n}. \tag{1.6.7}
```

开平方即得 $\hat{p}$ 的*标准误*：$\sqrt{p(1-p)/n}$；对于均匀硬币（$p = 0.5$），标准误为 $0.5/\sqrt{n}$（$n = 100$ 时为 $0.05$；$n = 10{,}000$ 时为 $0.005$）。受制于 $1/\sqrt{n}$ 的速率，要将误差减半需要 $4\times$ 的数据量。更一般地，任意 $n$ 次方差为 $\sigma^2$ 的独立抽样之平均值的标准误均为 $\sigma/\sqrt{n}$。在每个 $n \in \{10, 100, 1000, 10000\}$ 上模拟 $1000$ 次重复实验，验证了斜率为 $-1/2$ 的 $0.5/\sqrt{n}$ 直线：

```python
ns = [10, 100, 1000, 10000]
stds = [float((torch.rand(1000, n) < 0.5).to(torch.float32)
              .mean(dim=1).std()) for n in ns]
d2l.plot(ns, [stds, [0.5 / n ** 0.5 for n in ns]], 'tosses n',
         'std of frequency', legend=['simulation', r'$0.5/\sqrt{n}$'],
         xscale='log', yscale='log', fmts=('o', '-'))
```

<figure class="markdown-illustration">

<div class="markdown-illustration-scroll" role="region" aria-label="示例输出图" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-probability-a-simple-example-tossing-coins-6-pytorch-1.svg" width="266" height="184" alt="示例输出图"></div>

</figure>

### 1.6.4.2 检验偏差与不确定性<span id="检验偏差与不确定性"></span>

现在我们可以回答抛硬币问题了。在 $100$ 次抛掷中，$\hat{p} = 0.56$ 偏离 $0.5$ 达 $0.06 / 0.05 = 1.2$ 个标准误；在 $10{,}000$ 次抛掷中，同样的频率 $\hat{p} = 0.56$（$5{,}600$ 次正面）偏离了 $0.06 / 0.005 = 12$ 个标准误。模拟 $1000$ 次均匀硬币实验即可看出均匀硬币至少偏离这么远的频率（即估计 *p 值*）：

```python
def fraction_as_far(heads, n, num_experiments=1000):
    """Fraction of fair-coin experiments at least as far from n/2 as heads."""
    counts = (torch.rand(num_experiments, n) < 0.5).sum(dim=1)
    far = (counts - n / 2).abs() >= abs(heads - n / 2)
    return far.to(torch.float32).mean()

fraction_as_far(56, 100), fraction_as_far(5600, 10000)
```

```text
(tensor(0.2820), tensor(0.))
```

在 100 次均匀硬币抛掷中，约有四分之一的实验偏离了 $6$ 次或更多正面，因此 $56/100$ 并不能证明硬币有偏；而在 $1000$ 次 10,000 抛实验里，没有一次接近 $5{,}600$。两条通用定理量化了这些尾部概率：*切比雪夫不等式*（[36.1 节](https://zh.d2l.ai/chapter_mdl-probability-statistics/mdl-random-variables.html)）保证对任意具有有限方差的分布都有 $P(|X - \mu| \geq k\sigma) \leq 1/k^2$；而*中心极限定理*（[36.3 节](https://zh.d2l.ai/chapter_mdl-probability-statistics/mdl-distributions.html)）表明独立抽样的均值趋近于高斯钟形曲线，约 $95\%$ 的时间落在 $2$ 个标准误以内。同样的算术也支配着模型评估：真实准确率为 $0.9$ 的分类器在单个 $256$ 张图像的小批量上标准误为 $\sqrt{0.9 \cdot 0.1 / 256} \approx 0.019$（因此 $\pm 2\%$ 的波动纯属正常噪声），而在 $10{,}000$ 张图像的测试集上标准误仅为 $0.003$。

最后需要注意，收集更多数据能够缩小*认知不确定性*（关于模型参数 $p$ 的不确定性，按 $1/\sqrt{n}$ 衰减），但永远无法消除*偶然不确定性*（下一次抛硬币本身固有的 50/50 随机性，或一张本质上模棱两可的图像） ([Der Kiureghian 和 Ditlevsen 2009年](https://zh.d2l.ai/references.html#ref-Der-Kiureghian.Ditlevsen.2009))。

## 1.6.5 条件概率<span id="条件概率"></span>

### 1.6.5.1 条件化、贝叶斯定理与条件独立性<span id="条件化贝叶斯定理与条件独立性"></span>

将注意力限定在满足 $X = x$（$P(X = x) > 0$）的结果上并重新规范化，即定义了给定 $X = x$ 时 $Y = y$ 的*条件概率*：

<span id="eq-probability-auto-7"></span>

```math
P(Y = y \mid X = x) = \frac{P(X = x, Y = y)}{P(X = x)} \quad \Longrightarrow \quad P(X, Y) = P(Y \mid X) P(X). \tag{1.6.8}
```

在我们的天气表中，以“下雨”为条件会把下雨那一行 $(0.25, 0.05)$ 除以 $0.30$，得到 $P(\textrm{umbrella} \mid \textrm{rain}) = 0.25/0.30 \approx 0.83$（而无条件概率仅为 $0.35$）。按两种顺序写出联合概率 $P(X, Y) = P(Y \mid X)P(X) = P(X \mid Y)P(Y)$，再除以 $P(Y) = \sum_x P(Y \mid X = x)P(X = x)$，即得*贝叶斯定理* ([Bayes 1763年](https://zh.d2l.ai/references.html#ref-Bayes.1763))：

<span id="eq-probability-auto-8"></span>

```math
P(X \mid Y) = \frac{P(Y \mid X) P(X)}{P(Y)}. \tag{1.6.9}
```

对于假设 $H$ 与观测数据 $D$，贝叶斯定理借助*似然* $P(D \mid H)$ 与证据 $P(D)$ 更新*先验* $P(H)$，得到*后验* $P(H \mid D) \propto P(D \mid H)P(H)$。

若 $P(X, Y \mid Z) = P(X \mid Z)P(Y \mid Z)$，则称变量 $X$ 与 $Y$ 在给定 $Z$ 时*条件独立*（$X \perp Y \mid Z$）。条件化既可能消除依赖，也可能引入依赖（[图 1.6.5](#fig-prob-explaining-away)）：观测到*共同原因* $Z$（如儿童年龄）会消除鞋码与阅读水平之间的相关性；在*马尔可夫链* $X \to Y \to Z$ 中观测当前状态 $Y$ 会使过去 $X$ 与未来 $Z$ 相互独立；相反，以*共同结果* $Z$ 为条件（*解释消除*）会把两个原本独立的原因耦合在一起——例如得知一名住院患者发生了骨折，会降低其因肺癌住院的概率。

<figure class="markdown-illustration" id="fig-prob-explaining-away">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.5: 条件化会改变依赖关系。共同原因 \(Z\) 使 \(X\) 与 \(Y\) 相关，而观测到 \(Z\) 会消除这种依赖。在链式结构中，给定 \(Y\) 时 \(X\) 与 \(Z\) 独立。对于共同结果 \(Z\)，一旦观测到 \(Z\)，其原本独立的两个原因就会变得相互依赖。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-explaining-away.svg" width="602" height="218" alt="图 1.6.5: 条件化会改变依赖关系。共同原因 \(Z\) 使 \(X\) 与 \(Y\) 相关，而观测到 \(Z\) 会消除这种依赖。在链式结构中，给定 \(Y\) 时 \(X\) 与 \(Z\) 独立。对于共同结果 \(Z\)，一旦观测到 \(Z\)，其原本独立的两个原因就会变得相互依赖。"></div>

<figcaption id="fig-prob-explaining-away-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.5: 条件化会改变依赖关系。共同原因 $Z$ 使 $X$ 与 $Y$ 相关，而观测到 $Z$ 会消除这种依赖。在链式结构中，给定 $Y$ 时 $X$ 与 $Z$ 独立。对于共同结果 $Z$，一旦观测到 $Z$，其原本独立的两个原因就会变得相互依赖。

</figcaption>

</figure>

### 1.6.5.2 示例：医学诊断检测<span id="sec-probability-hiv-app"></span>

假设一名患者接受 HIV 筛查检测 $D_1 \in \{0, 1\}$，其真实 HIV 状态为 $H \in \{0, 1\}$。该检测具有 $100\%$ 的灵敏度和 $1\%$ 的假阳性率：

| $P(D_1 \mid H)$ | $H=1$（感染 HIV） | $H=0$（健康） |
| :--- | ---: | ---: |
| 检测阳性，$D_1 = 1$ | 1.00 | 0.01 |
| 检测阴性，$D_1 = 0$ | 0.00 | 0.99 |

如果人群患病率为 $P(H = 1) = 0.0015$（$P(H = 0) = 0.9985$），且患者检测呈阳性（$D_1 = 1$），边缘化给出 $P(D_1 = 1) = 0.01(0.9985) + 1(0.0015) = 0.011485$，由贝叶斯定理可得

<span id="eq-probability-auto-9"></span>

```math
P(H = 1 \mid D_1 = 1) = \frac{P(D_1=1 \mid H=1) P(H=1)}{P(D_1=1)} = \frac{0.0015}{0.011485} = 0.1306. \tag{1.6.10}
```

在 $10{,}000$ 人中（[图 1.6.6](#fig-prob-natural-freq)），全部 $15$ 名感染者都会呈阳性，但 $9{,}985$ 名健康人中也有 $1\%$（$\approx 100$ 例误报）呈阳性，导致所有阳性检测中只有 $15 / 115 \approx 13\%$ 是真正感染。

<figure class="markdown-illustration" id="fig-prob-natural-freq">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.6: 对 10,000 人实施 HIV 检测。15 名感染者全部呈阳性，同时 9,985 名健康人中约有 100 人也呈阳性，因此约 115 份阳性结果中只有 15 份是真正感染。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-natural-frequencies.svg" width="512" height="326" alt="图 1.6.6: 对 10,000 人实施 HIV 检测。15 名感染者全部呈阳性，同时 9,985 名健康人中约有 100 人也呈阳性，因此约 115 份阳性结果中只有 15 份是真正感染。"></div>

<figcaption id="fig-prob-natural-freq-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.6: 对 10,000 人实施 HIV 检测。15 名感染者全部呈阳性，同时 9,985 名健康人中约有 100 人也呈阳性，因此约 115 份阳性结果中只有 15 份是真正感染。

</figcaption>

</figure>

现在假设后续复检 $D_2$（满足 $P(D_2 = 1 \mid H = 1) = 0.98$，假阳性率 $P(D_2 = 1 \mid H = 0) = 0.03$）同样呈阳性。假设 $D_1$ 与 $D_2$ 在给定 $H$ 时条件独立，则联合假阳性率骤降至 $0.01 \cdot 0.03 = 0.0003$，而灵敏度为 $1 \cdot 0.98 = 0.98$。边缘化给出 $P(D_1 = 1, D_2 = 1) = 0.0003(0.9985) + 0.98(0.0015) = 0.00176955$，贝叶斯定理将感染的后验概率（[图 1.6.7](#fig-prob-update)）提升至

<span id="eq-probability-auto-10"></span>

```math
P(H = 1 \mid D_1 = 1, D_2 = 1) = \frac{0.98 \cdot 0.0015}{0.00176955} = 0.8307. \tag{1.6.11}
```

模拟两百万名虚拟患者所得的经验比例约为 $0.82\text{--}0.83$，在约 $\approx 3{,}500$ 名双阳性患者上落于精确值 $0.8307$ 的两个 $\pm 0.006$ 标准误（$\sqrt{0.83 \cdot 0.17 / 3500}$）之内：

<figure class="markdown-illustration" id="fig-prob-update">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.6.7: 患者感染 HIV 的概率：先验概率、一次检测阳性后的后验概率，以及两次条件独立检测均呈阳性后的后验概率。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/probability-bayes-update.svg" width="464" height="193" alt="图 1.6.7: 患者感染 HIV 的概率：先验概率、一次检测阳性后的后验概率，以及两次条件独立检测均呈阳性后的后验概率。"></div>

<figcaption id="fig-prob-update-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.6.7: 患者感染 HIV 的概率：先验概率、一次检测阳性后的后验概率，以及两次条件独立检测均呈阳性后的后验概率。

</figcaption>

</figure>

```python
n = 2000000
H = torch.rand(n) < 0.0015
D1 = torch.rand(n) < torch.where(H, 1.00, 0.01)
D2 = torch.rand(n) < torch.where(H, 0.98, 0.03)
H[D1 & D2].to(torch.float32).mean()  # Exact value: 0.8307
```

```text
tensor(0.8220)
```

## 1.6.6 小结<span id="小结"></span>

概率从模型出发正向推演结果的似然，而统计则从观测数据出发反向推断底层过程的性质。建立在柯尔莫哥洛夫三条公理之上，联合分布 $P(X, Y)$ 可通过对其余变量求和实现边缘化，并在变量独立时分解为 $P(X)P(Y)$。期望 $\mathbb{E}[X]$ 恒具线性性，而方差 $\textrm{Var}(X) = \mathbb{E}[(X-\mu)^2]$ 在独立变量间可加，从而使 $n$ 次独立抽样均值的标准误为 $\sigma/\sqrt{n}$：以标准误度量偏差解释了为何 $56/100$ 次正面（$1.2$ 个标准误）只是常规随机波动而 $5{,}600/10{,}000$（$12$ 个标准误）构成决定性证据，也解释了为何收集更多数据会按 $1/\sqrt{n}$ 缩小*认知*不确定性却无法改变*偶然*不确定性。最后，贝叶斯定理 $P(H \mid D) = P(D \mid H)P(H)/P(D)$ 依据证据更新先验信念，说明了为何罕见疾病（患病率 $0.15\%$、假阳性率 $1\%$）单次阳性仅对应 $13.1\%$ 的后验概率，直到第二次条件独立的检测才将其提升至 $83.1\%$。

## 1.6.7 练习<span id="练习"></span>

1. **投资组合收益与风险**。假设你管理一个由 $n$ 只股票组成的投资组合，它们的收益率 $\mathbf{s} \in \mathbb{R}^n$ 是均值为 $\boldsymbol{\mu} = \mathbb{E}[\mathbf{s}]$、协方差矩阵为 $\boldsymbol{\Sigma}$ 的随机向量。你将资金的比例 $\alpha_i \geq 0$ 投入第 $i$ 只股票，满足 $\sum_i \alpha_i = 1$。

   1. 计算投资组合 $\boldsymbol{\alpha}$ 收益率的期望与方差。
   2. 假设每只股票的方差均为 $\sigma^2$，且任意两只不同股票的相关系数均为 $\rho \geq 0$。计算等权投资组合 $\alpha_i = 1/n$ 的方差及其在 $n \to \infty$ 时的极限。将 $\rho = 0$ 的情形与 [式 1.6.7](#eq-prob-var-phat) 对比。
   3. （选做。）写出一个在将方差约束于某一上界的前提下最大化期望收益的优化问题。这就是 [Markowitz 投资组合](https://en.wikipedia.org/wiki/Markowitz_model)问题 ([Markowitz 1952年](https://zh.d2l.ai/references.html#ref-Markowitz.1952))。此类约束优化问题的求解方法将在 [35.6 节](https://zh.d2l.ai/chapter_mdl-optimization/mdl-constrained-optimization-duality.html) 中展开。
2. \[code\] **抛硬币估计量的切比雪夫界**。[式 1.6.7](#eq-prob-var-phat) 给出了 $n$ 次抛掷后正面频率 $\hat{p}$ 的方差。

   1. 对于均匀硬币和 $n = 100$，利用切比雪夫不等式给出 $P(|\hat{p} - p| \geq 0.1)$ 的上界。
   2. 通过模拟 10,000 次 100 抛重复实验估计同一概率，将其与上述上界对比，并解释两者之间的差距。
   3. 确定切比雪夫不等式需要多少次抛掷才能保证均匀硬币满足 $P(|\hat{p} - p| \geq 0.01) \leq 0.05$，并与使标准误 $\sqrt{p(1-p)/n}$ 本身等于 $0.01$ 所需的 $n$ 对比。
3. **比较两个分类器**。● 两个分类器在同一个包含 $n = 10{,}000$ 张图像的测试集上评估。分类器 A 正确标注了 9,050 张图像，分类器 B 正确标注了 9,000 张。将测试图像视为独立抽样。

   1. 分别计算两个准确率的标准误。
   2. 假定两个准确率相互独立，计算它们之差的标准误。与噪声相比，$0.005$ 的差异大吗？
   3. 两个准确率是在同一批图像上测得的，因此并不独立。假设两个分类器在 300 张图像上意见不一，其中 A 正确 175 张、B 正确 125 张。对第 $i$ 张图像，令 $Z_i = 1$（仅 A 正确）、$Z_i = -1$（仅 B 正确）以及 $Z_i = 0$（其余情形），则准确率之差等于 $Z_i$ 的平均值。计算这一平均值的标准误，并与上一部分的答案对比。
   4. 利用 $\textrm{Var}(X - Y) = \textrm{Var}(X) + \textrm{Var}(Y) - 2\,\textrm{Cov}(X, Y)$ 解释这一差异。两个分类器在同一张图像上正确与否之间的协方差是什么符号，为什么？
4. **链式结构的因子分解**。设随机变量 $X$、$Y$ 与 $Z$ 满足给定 $Y$ 时 $Z$ 与 $X$ 条件独立，正如 [图 1.6.5](#fig-prob-explaining-away) 中的链式结构。

   1. 将联合概率 $P(X, Y, Z)$ 写作若干因子的乘积，每个因子至多涉及其中两个变量。
   2. 将其推广到序列 $X_1, \ldots, X_T$，其中每个 $X_t$ 仅通过 $X_{t-1}$ 依赖于更早的变量。如果每个 $X_t$ 取 $k$ 个值，与 $T$ 个此类变量的任意联合分布相比，指定该联合分布分别需要多少个数字？
5. **以共同结果为条件**。抛掷两枚独立的均匀硬币，令 $X, Y \in \{0, 1\}$ 分别指示两枚硬币是否正面朝上。令 $Z = \max(X, Y)$ 指示至少有一枚硬币正面朝上。计算 $P(X = 1)$、$P(X = 1 \mid Z = 1)$ 以及 $P(X = 1 \mid Z = 1, Y = 1)$。利用这些数值判断 $X$ 与 $Y$ 在给定 $Z = 1$ 时是否条件独立，并将第二个值到第三个值的变化与 [图 1.6.5](#fig-prob-explaining-away) 联系起来。
6. **第二次相关检测**。● 重温 [1.6.5.2 节](#sec-probability-hiv-app)，现改用两种新检测：对 HIV 感染者两次结果条件独立，但对健康人群并不独立。单独使用任一检测时，假阳性率均为 10%，假阴性率均为 1%：

   <span id="eq-probability-auto-11"></span>

   ```math
   P(D_i = 1 \mid H = 0) = 0.1, \quad P(D_i = 0 \mid H = 1) = 0.01 \quad \textrm{for } i = 1, 2. \tag{1.6.12}
   ```

   当 $H = 1$ 时，联合分布分解为 $P(D_1, D_2 \mid H = 1) = P(D_1 \mid H = 1)\, P(D_2 \mid H = 1)$。当 $H = 0$ 时，两次结果通过 $P(D_1 = D_2 = 1 \mid H = 0) = 0.02$ 耦合。基准概率仍为 $P(H = 1) = 0.0015$。

   1. 推导出给定 $H = 0$ 时 $D_1$ 与 $D_2$ 的联合概率表。
   2. 推导第一次检测呈阳性后（尚未做第二次检测时）患者感染 HIV 的概率。
   3. 推导两次检测均呈阳性后患者感染 HIV 的概率。
   4. 对在 $H = 0$ 下同样条件独立的检测重复上一步计算，并解释为何两个后验概率不同。
7. **辩护律师的统计学**。一名嫌疑人有记录在案的长期虐待其现已遇害妻子的历史。他的律师辩称，据统计每千名虐妻者中只有一人最终谋杀妻子，因此虐待史只是微弱证据，陪审团应当宣判无罪。记 $M$ 为“嫌疑人谋杀了妻子”，$K$ 为“妻子被杀害”，$B$ 为“他有虐待妻子的历史”。

   1. 用上述符号表示律师提到的千分之一数字以及有罪的后验概率，并指出律师将哪两个概率混为一谈了。
   2. 假设在律师所引统计对应的时间跨度内，一名受虐妻子被丈夫以外的人杀害的概率为 $10^{-5}$。计算有罪的后验概率，并与律师的数字对比。

   *改编自 MIT 18.05，[problem set 7](https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/mit18_05_s22_pset07_sol.pdf)，第 4 题。*

[讨论](https://d2l.discourse.group/t/1762)

<details>

<summary>参考文献</summary>

<span id="ref-Bayes.1763"></span>Bayes, Thomas. 1763年. 《An essay towards solving a problem in the doctrine of chances》. *Philosophical Transactions of the Royal Society of London* 53: 370～418.

<span id="ref-Der-Kiureghian.Ditlevsen.2009"></span>Der Kiureghian, Armen, 和 Ove Ditlevsen. 2009年. 《Aleatory or epistemic? Does it matter?》 *Structural Safety* 31 (2): 105～12. [https://doi.org/10.1016/j.strusafe.2008.06.020](https://doi.org/10.1016/j.strusafe.2008.06.020).

<span id="ref-Kolmogorov.1933"></span>Kolmogorov, Andrey. 1933年. *Grundbegriffe der Wahrscheinlichkeitsrechnung*. Springer. [https://doi.org/10.1007/978-3-642-49888-6](https://doi.org/10.1007/978-3-642-49888-6).

<span id="ref-Markowitz.1952"></span>Markowitz, Harry. 1952年. 《Portfolio Selection》. *The Journal of Finance* 7 (1): 77～91.

</details>

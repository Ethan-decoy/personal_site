---
title: 线性回归
date: 2026-11-27
order: 1
---

# 线性回归

知道一套房的面积和房龄，怎样估计它的成交价？像这样根据已知信息预测一个数值，就是**回归（regression）**。

本节用同一套房走一遍训练的基本过程。先算出预测价，再用实际成交价算损失，最后动一次模型参数，看看损失怎么变。

## 线性回归的基本元素

### 一条样本里有什么

先看一条用来手算的示意交易记录。

| 面积（平方米） | 房龄（年） | 成交价（万元） |
| ---: | ---: | ---: |
| 40 | 8 | 50 |

这条记录是一个**样本（sample）**。面积和房龄是估价时用到的信息，叫**特征（features）**，分别记作 $x_1=40$ 和 $x_2=8$。实际成交的 $50$ 万元是训练时用来对照的答案，叫**标签（label）**，记作 $y=50$。

### 线性模型

我们先给面积和房龄各选一个**权重（weight）**。为了便于手算，面积权重取 $w_1=1$，房龄权重取 $w_2=-1$。两项分别相乘，得到 $40\times1=40$ 和 $8\times(-1)=-8$，加起来是 $32$ 万元。

接下来还要加一个数 $b$，叫**偏置（bias）**。为了演示怎样把预测调准，我们把第一次预测定成比成交价低 $2$ 万元，也就是 $48$ 万元。

要从加权和 $32$ 凑到 $48$，需要取 $b=48-32=16$。代入后，预测价就是 $40\times1+8\times(-1)+16=48$ 万元。

用 $\hat y$ 记预测价，读作“$y$ 帽”。把上面的面积权重和房龄权重写成 $w_{\mathrm{area}}$ 和 $w_{\mathrm{age}}$，刚才的算法就写成下面这个式子。

<div id="equation-eq-price-area" role="region" aria-label="公式 3.1.1" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\hat y = w_{\mathrm{area}} \cdot \mathrm{area} + w_{\mathrm{age}} \cdot \mathrm{age} + b.
\tag{3.1.1}
$$

</div>

> [!IMPORTANT] 先乘对应权重，再加上偏置
>
> 其他特征固定时，一项特征增加一单位，预测值的改变量就是这项特征的权重。用同一组参数预测时，每次都加上同一个偏置。**权重和偏置是训练要调整的参数。**

在线性回归里，我们把这种“先做加权和，再加偏置”的规则称为**线性模型**。数学上，这种在线性变换之后加一个固定值的形式叫**仿射变换（affine transformation）**。

### 从一套房算到一批房

刚才只用了面积和房龄两个特征。假如还想用楼层来预测，就再添一项“楼层乘对应权重”。用 $d$ 表示选用的特征总数，原来的例子有 $d=2$。无论有几项特征，都照样逐项相乘、相加，最后加上偏置。

<div id="equation-chapter-linear-networks-linear-regression-0" role="region" aria-label="公式 3.1.2" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\hat y = w_1x_1+\cdots+w_dx_d+b.
\tag{3.1.2}
$$

</div>

把这套房的特征 $[40,8]$ 排成向量 $\mathbf x$，把对应的权重 $[1,-1]$ 排成向量 $\mathbf w$。两个向量里的第一项都对着面积，第二项都对着房龄。把对应项乘起来再相加，就是前面学过的[点积](../02-preliminaries/03-linear-algebra.md#点积)。

<div id="equation-eq-linreg-y" role="region" aria-label="公式 3.1.3" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\hat y = \mathbf w^\top \mathbf x+b.
\tag{3.1.3}
$$

</div>

如果同时给三套房估价，每套房还是只看面积和房龄，就可以把特征排成三行两列，分别算出三个预测。

推广到 $n$ 套房、每套房 $d$ 项特征时，就得到形状为 $(n,d)$ 的特征矩阵 $\mathbf X$。**一行是一套房，一列是一个特征。** $\mathbf X$ 乘上长度为 $d$ 的权重向量，每一行得到一个点积，所以预测向量 $\hat{\mathbf y}$ 有 $n$ 项。

<div id="equation-chapter-linear-networks-linear-regression-1" role="region" aria-label="公式 3.1.4" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\hat{\mathbf y}=\mathbf X\mathbf w+b\mathbf 1_n.
\tag{3.1.4}
$$

</div>

$\mathbf X\mathbf w$ 已经算出了每套房的加权和，接下来还要给每项都加 $b$。式中的 $\mathbf 1_n$ 是长度为 $n$ 的全 $1$ 向量，乘上 $b$ 后就得到 $n$ 个 $b$。代码里可以写成 `X @ w + b`，加偏置这一步由[广播机制](../02-preliminaries/01-data-manipulation.md#广播机制)完成。

### 损失函数

模型报了 $48$ 万元，这套房实际成交 $50$ 万元。我们用预测减去实际值，得到 $48-50=-2$ 万元，这个差值叫**残差（residual）**。负号告诉我们，模型报低了。

图上这条预测线用的是起始参数。画图时把房龄固定为样本里的 $8$ 年，房龄项加偏置就是 $(-1)\times8+16=8$ 万元。面积权重是 $1$，所以沿横轴找到面积 $40$，线上该处的预测就是 $40+8=48$ 万元。图上还画出了这套房的实际成交价 $50$ 万元。

<figure class="markdown-illustration" id="fig-fit-linreg" style="max-width: 446px;">
  <div class="markdown-illustration-scroll" role="region" aria-label="预测价与成交价示意图" tabindex="0">
    <img src="/assets/notes/deep-learning/linear-networks/linear-regression-fit-example.svg" alt="房龄固定为 8 年。面积为 40 平方米时，预测线上的值为 48 万元，实际成交价为 50 万元。残差为 −2 万元。" width="420" height="254" style="min-width: 340px;" />
  </div>
  <figcaption>图 3.1.1 房龄固定为 8 年时的预测线。面积为 40 平方米的样本上，竖线连接预测价与成交价。</figcaption>
</figure>

假如预测成 $52$ 万元，残差就是 $52-50=2$ 万元。它和刚才的 $-2$ 离零同样远。把残差平方，两个结果都是 $4$，因此可以用同样大的损失来衡量这两种偏差。

> [!IMPORTANT] 先算单条损失，再对训练集取平均
>
> 每条样本用预测减去实际值，得到残差。本节把残差平方的一半作为单条损失，再对所有训练样本取平均。

这套房的平方损失是 $\tfrac12(-2)^2=2$，单位是万元的平方。定义里特意乘上 $\tfrac12$，是为了让后面求导时带出的 $2$ 刚好抵消。

有多条记录时，用上标 $(i)$ 标记第 $i$ 条的预测与标签。先用 $r_i=\hat y^{(i)}-y^{(i)}$ 算这条记录的残差，再算它的平方损失 $l^{(i)}$。

<div id="equation-eq-mse" role="region" aria-label="公式 3.1.5" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
l^{(i)}=\frac12\left(\hat y^{(i)}-y^{(i)}\right)^2=\frac12r_i^2.
\tag{3.1.5}
$$

</div>

手边只有这一条记录时，平均损失就是它的损失 $2$。如果训练集有 $n$ 条记录，就把各条损失加起来，再除以 $n$。这个平均值就是要尽量减小的**训练目标** $L(\mathbf w,b)$，即均方误差的一半。

式中的 $1/(2n)$ 来自两个步骤。每一条的残差平方先乘 $1/2$，所有损失相加后再乘 $1/n$。

<div id="equation-chapter-linear-networks-linear-regression-2" role="region" aria-label="公式 3.1.6" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
L(\mathbf w,b)=\frac{1}{n}\sum_{i=1}^n l^{(i)}
=\frac{1}{2n}\sum_{i=1}^n r_i^2.
\tag{3.1.6}
$$

</div>

怎样选权重和偏置，才能让这个平均值最小？下面的 $\operatorname{argmin}$ 给出能做到这一点的参数，而上标 $*$ 标出其中一组解。

<div id="equation-chapter-linear-networks-linear-regression-3" role="region" aria-label="公式 3.1.7" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
(\mathbf w^*,b^*)\in\operatorname*{argmin}_{\mathbf w,b}L(\mathbf w,b).
\tag{3.1.7}
$$

</div>

样本数固定时，算损失总和和算平均损失会找到同样的最优参数。直接求和得到的梯度是平均梯度的 $n$ 倍，所以手算更新时要看用的是哪一种。

### 解析解

假设只用这套房来训练，并且固定两个权重，只求偏置。预测价就是 $32+b$。让它等于成交价 $50$，残差和损失就都变成 $0$，解得 $b=50-32=18$。这里通过解方程直接求到的最优值，就是一个**解析解（closed-form solution）**。

同时求全部权重和偏置时，可以先把预测写成一次矩阵乘法。想想这套房的三个加数。$40$ 乘面积权重，$8$ 乘房龄权重，最后还有一项 $1\cdot b$。所以可以在特征后面补一个 $1$，再把 $b$ 放在权重的末尾。

对整张表做同样的事，就在 $\mathbf X$ 的末尾补一列全 $1$，得到 $\tilde{\mathbf X}=[\mathbf X\ \mathbf 1_n]$。把 $b$ 并入参数后得到 $\tilde{\mathbf w}$。现在所有预测都写在 $\tilde{\mathbf X}\tilde{\mathbf w}$ 里。

平方损失的最低点满足梯度等于 $0$。把梯度设为零，得到 $\tilde{\mathbf X}^{\top}\tilde{\mathbf X}\tilde{\mathbf w}=\tilde{\mathbf X}^{\top}\mathbf y$。这里的 $\mathbf y$ 排着所有样本的实际成交价。

**只有当增广矩阵的各列线性独立时**，才能用下面的求逆公式得到唯一的一组最优参数。

<div id="equation-chapter-linear-networks-linear-regression-4" role="region" aria-label="公式 3.1.8" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\tilde{\mathbf w}^{*}
=(\tilde{\mathbf X}^{\top}\tilde{\mathbf X})^{-1}
\tilde{\mathbf X}^{\top}\mathbf y.
\tag{3.1.8}
$$

</div>

为什么要各列线性独立？假如把面积列复制一份，两列用的是同一个面积，合起来的贡献只取决于这两个权重的总和。比如给一个权重加 $1$，同时从另一个减 $1$，得到的预测和损失都相同。这时上式的逆矩阵不存在，最优参数可以有多组。

### 随机梯度下降

也可以从起始偏置 $16$ 出发，每次往损失降低的方向调一点。[梯度](../02-preliminaries/04-calculus.md#梯度)用来判断在当前参数下，损失会怎样随参数变化。先看只调一个偏置时怎么用它。

#### 手算一次偏置更新

这次只用开头的那条记录，固定两个权重。起始预测是 $48$ 万元，残差为 $-2$ 万元。偏置加 $1$，预测和残差也各加 $1$，这一步就往成交价靠近了。

为了算出梯度，对 $\tfrac12r^2$ 求导。前面的 $\tfrac12$ 和平方带出的 $2$ 抵消，残差又随偏置一比一变化，因此损失对 $b$ 的梯度就是当前残差 $-2$。

我们选**学习率（learning rate）** $\eta=0.5$，让这次预测向实际价格靠近一半。用当前偏置减去“学习率乘梯度”，得到 $b=16-0.5\times(-2)=17$。减去一个负数，所以偏置增加了 $1$。

把 $17$ 代回模型，预测变成 $32+17=49$ 万元。新的残差是 $49-50=-1$ 万元，损失从 $2$ 降到了 $\tfrac12(-1)^2=0.5$。学习率是我们预先挑的 $0.5$，新损失是更新后算出的 $0.5$。

#### 用一小批样本更新

训练集里有很多条记录时，可以先把它们打乱，每次取一小批来算梯度。这就是**小批量随机梯度下降（minibatch SGD）**。刚才的手算只取了一条，所以这一批的样本数是 $1$，平均梯度就是这条记录的梯度。

> [!IMPORTANT] 用当前批次的平均梯度更新参数
>
> 用更新前的参数求出这一批各条样本的梯度，加起来再除以样本条数。把得到的平均梯度乘上学习率，再从当前参数里减去。

$\mathcal B$ 是这一批的样本编号集合，$\lvert\mathcal B\rvert$ 就是实际取到的条数。符号 $\leftarrow$ 表示把右侧算出的新值写回参数。

<div id="equation-chapter-linear-networks-linear-regression-5" role="region" aria-label="公式 3.1.9" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
(\mathbf w,b)\leftarrow(\mathbf w,b)
-\frac{\eta}{|\mathcal B|}\sum_{i\in\mathcal B}
\nabla_{(\mathbf w,b)}l^{(i)}.
\tag{3.1.9}
$$

</div>

如果把权重也一起更新，每个权重的梯度还要乘上对应的特征。用更新前的那次预测举例。房屋面积为 $40$ 平方米，面积权重每增加 $1$，预测就会多 $40$ 万元。因此这一项的梯度是残差乘面积，也就是 $(-2)\times40=-80$。

用同一组旧参数算好全部梯度后，再一起更新 $\mathbf w$ 和 $b$。把权重和偏置的梯度分别写开，就得到下面两行。

<div id="equation-eq-linreg-batch-update" role="region" aria-label="公式 3.1.10" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
\begin{aligned}
\mathbf w &\leftarrow \mathbf w
-\frac{\eta}{|\mathcal B|}\sum_{i\in\mathcal B} r_i\,\mathbf x^{(i)},\\
b &\leftarrow b
-\frac{\eta}{|\mathcal B|}\sum_{i\in\mathcal B} r_i.
\end{aligned}
\tag{3.1.10}
$$

</div>

训练时会一批接一批地做这件事。每批样本给出的梯度可能不同，所以**一次小批量更新后，整个训练集的损失也可能升高**。学习率选得太大，还可能一步越过损失较低的位置。

学习率决定每次调多少，批量大小规定每次取多少条记录。这些由人设定的训练设置叫**超参数（hyperparameter）**。训练可以按预先选定的轮数结束，也可以看验证集的表现来决定何时停止、保留哪组参数。

### 用训练好的模型做预测

假设接下来要给一套面积 $42$ 平方米、房龄 $8$ 年的房子估价。这里把刚才手算更新后的参数当作训练结果，面积权重还是 $1$，房龄权重还是 $-1$，偏置是 $17$。把新房的特征代进去，预测价就是 $42-8+17=51$ 万元。

做预测时只需要新房的特征和已经学到的参数。等拿到真实成交价，就能算出这次的误差。训练损失反映的是模型在已见记录上的表现。要看模型能否对没见过的房子也报得准，就用未参与训练的记录来评估它的[泛化（generalization）](../01-introduction/01-introduction.md#目标函数)能力。

## 矢量化加速

拿两个小数组 $[1,1,1]$ 相加。第一个位置是 $1+1=2$，后两个位置也一样，所以得到 $[2,2,2]$。

可以写一个 `for` 循环，每次算一个位置。也可以用一次 `np.add`，把两个数组一并交给 NumPy。这种**让数组运算一次处理整组数据**的写法叫矢量化（vectorization）。前面用 $\mathbf X\mathbf w$ 一次算出一批房价，也是同一个思路。

### 核对结果并测量耗时

下面在 CPU 上比较这两种写法。计时用两个长度为 $10\,000$ 的数组，各项都填 $1$，元素类型选为 `float32`。

两种加法共用输入，各自把结果写进事先准备好的数组。`np.add(a, b, out=vector_result)` 里的 `out` 指定结果写到哪里。

有 NumPy 的 Python 环境就能运行下面的脚本，也可以把整段放进 Notebook 的一个单元格。程序先各算一遍，检查结果完全相同且每项都是 $2$，然后才开始计时。

这次给每种写法测 $7$ 组，每组连续调用 $200$ 次。把多次调用放在一起测，可以减小计时器本身的开销对单次结果的影响。计时只覆盖加法，输入构造、输出分配和结果核对都已在前面做完。

```python
from statistics import median
from timeit import repeat

import numpy as np

a = np.ones(10_000, dtype=np.float32)
b = np.ones_like(a)
loop_result = np.empty_like(a)
vector_result = np.empty_like(a)


def add_one_by_one():
    for i in range(a.size):
        loop_result[i] = a[i] + b[i]


def add_vectorized():
    np.add(a, b, out=vector_result)


add_one_by_one()
add_vectorized()
assert np.array_equal(loop_result, vector_result)
assert np.all(vector_result == 2)
print(vector_result[:3].tolist())

calls_per_sample = 200
for label, add in [("loop", add_one_by_one), ("vectorized", add_vectorized)]:
    samples = repeat(add, repeat=7, number=calls_per_sample)
    milliseconds = median(samples) / calls_per_sample * 1_000
    print(f"{label}: {milliseconds:.4f} ms")
```

下面的第一行列出了相加结果的前三项，后两行给出两种写法各做一次完整数组加法的耗时。代码先取 $7$ 组总耗时的中位数，再除以一组的 $200$ 次。`1_000` 把秒换成毫秒，`.4f` 把结果显示到小数点后四位。

```text
[2.0, 2.0, 2.0]
loop: 4.5695 ms
vectorized: 0.0027 ms
```

这次记录来自 Windows 11 x64、AMD Ryzen 9 7945HX CPU、Python 3.13.14 和 NumPy 2.2.6。两种写法都完成了 $10\,000$ 对数的相加，调用一次 `np.add` 更快，因为 NumPy 在底层完成循环，省去了 Python 逐项取数和写回的开销。具体耗时会随设备、库版本和数组大小变化。

## 正态分布与平方损失

面积和房龄相同的两套房，最终也可能卖出不同的价格。我们可以想成先有模型的估价，再加上一点价格波动。给这种波动选一个分布，就能从概率的角度解释为什么会用到平方损失。

### 均值决定位置，标准差决定宽度

先看图里的三条曲线。画图时拿均值为 $0$、标准差为 $1$ 的标准正态分布作对照，再各改动一个数。**改均值是在挪动曲线的中心，改标准差是在改变曲线散开的程度。**

<figure class="markdown-illustration" id="fig-linear-regression-normal" style="max-width: 446px;">
  <div class="markdown-illustration-scroll" role="region" aria-label="正态密度曲线对照图" tabindex="0">
    <img src="/assets/notes/deep-learning/linear-networks/linear-regression-normal-curves.svg" alt="三条正态密度曲线。基准的均值为 0、标准差为 1。标准差增至 2 后曲线变宽、峰值下降。标准差保持 1 而均值变为 3 时，曲线整体向右移动。" width="420" height="280" style="min-width: 340px;" />
  </div>
  <figcaption>用同一套坐标比较三条密度曲线。均值从 0 变到 3 时形状不变。均值固定为 0、标准差从 1 变到 2 时，曲线变宽，峰值变低。</figcaption>
</figure>

在横轴取一个值 $z$，曲线在这个位置的高度就是[概率密度](../02-preliminaries/06-probability.md#随机变量) $p(z)$。要算 $z$ 落在一段区间的概率，就看这段区间上曲线下面的面积。

想算出曲线的高度，可以把均值 $\mu$、标准差 $\sigma>0$ 和横坐标 $z$ 代入密度公式。

<div id="equation-chapter-linear-networks-linear-regression-6" role="region" aria-label="公式 3.1.11" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
p(z)=\frac{1}{\sqrt{2\pi}\sigma}
\exp\left(-\frac{(z-\mu)^2}{2\sigma^2}\right).
\tag{3.1.11}
$$

</div>

例如，把中心位置 $z=\mu$ 代进去，指数部分等于 $\exp(0)=1$，所以峰值就是前面的 $1/(\sqrt{2\pi}\sigma)$。标准差从 $1$ 变成 $2$，峰值就减半。

式里的 $2$ 和 $\pi$ 是正态密度的固定常数。前面的系数让整条曲线下的面积为 $1$。

### 给定特征，价格还会波动

回到开头的房价。第一次预测是 $48$ 万元，记录里的成交价是 $50$ 万元。如果把预测当作中心，这次成交就比中心高了 $50-48=2$ 万元。我们用**噪声** $\epsilon$ 表示这个差值，也就是成交价减去预测价。它和前面定义的残差差一个负号。

给定房屋的特征，我们假设**噪声服从均值为 $0$ 的正态分布**。这样，预测价就是成交价分布的中心。再假设给定所有特征后，各条记录的噪声互相独立，方差也相同。

<div id="equation-chapter-linear-networks-linear-regression-7" role="region" aria-label="公式 3.1.12" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
y=\mathbf w^\top\mathbf x+b+\epsilon,
\qquad \epsilon\mid\mathbf x\sim\mathcal N(0,\sigma^2).
\tag{3.1.12}
$$

</div>

记号 $\mathcal N(0,\sigma^2)$ 的第一项 $0$ 是假设的噪声均值，第二项 $\sigma^2$ 是各条记录共用的方差。$\sigma$ 是标准差。把正态密度里的中心 $\mu$ 换成预测价 $\mathbf w^\top\mathbf x+b$，就得到给定特征时成交价 $y$ 的密度。

<div id="equation-chapter-linear-networks-linear-regression-8" role="region" aria-label="公式 3.1.13" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
p(y\mid\mathbf x;\mathbf w,b,\sigma)=
\frac{1}{\sqrt{2\pi}\sigma}
\exp\left(-\frac{(y-\mathbf w^\top\mathbf x-b)^2}{2\sigma^2}\right).
\tag{3.1.13}
$$

</div>

### 从似然取对数得到平方损失

先用同样的标准差比较前面两次预测。预测为 $48$ 万元时，实际的 $50$ 万元离中心有 $2$ 万元。预测改成 $49$ 万元后，实际成交价离中心只剩 $1$ 万元。正态曲线越靠近中心越高，所以第二组参数在实际成交价处给出的密度更大。

训练记录已经给定，变化的是我们拿来比较的参数。这样用观测数据的密度来衡量一组参数，得到的函数就是**似然（likelihood）**。如果有多条记录，给定它们的特征后，独立性允许我们把各条记录的条件密度相乘。

<div id="equation-chapter-linear-networks-linear-regression-9" role="region" aria-label="公式 3.1.14" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
p(\mathbf y\mid\mathbf X;\mathbf w,b,\sigma)=
\prod_{i=1}^{n}p(y^{(i)}\mid\mathbf x^{(i)};\mathbf w,b,\sigma).
\tag{3.1.14}
$$

</div>

让这个乘积最大的一组参数，就是**极大似然估计（maximum likelihood estimation）**要找的结果。对数把连乘变成连加，而且给出的大小顺序相同。再取负号，最大的似然就对应最小的负对数似然。

一条记录的密度由两部分相乘。取负对数时，可以分别算出这两部分的贡献，再加起来。

- 密度式前面的 $1/(\sqrt{2\pi}\sigma)$ 取负对数，得到 $\log(\sqrt{2\pi}\sigma)$，也就是 $\tfrac12\log(2\pi\sigma^2)$。
- 指数部分取对数后是 $-r_i^2/(2\sigma^2)$，再把符号变过来，得到 $r_i^2/(2\sigma^2)$。

每条记录的第一项都一样。把 $n$ 条记录的结果加起来，这一项重复了 $n$ 次，所以式子的第一项带上 $n/2$。

<div id="equation-chapter-linear-networks-linear-regression-10" role="region" aria-label="公式 3.1.15" tabindex="0" style="max-width: 100%; overflow-x: auto;">

$$
-\log p(\mathbf y\mid\mathbf X;\mathbf w,b,\sigma)=
\frac{n}{2}\log(2\pi\sigma^2)
+\frac{1}{2\sigma^2}\sum_{i=1}^n r_i^2.
\tag{3.1.15}
$$

</div>

固定任意一个 $\sigma>0$，只比较 $\mathbf w$ 和 $b$。第一项对每组候选参数都一样，哪组更好只看第二项。第二项和之前的式（3.1.6）都把残差平方相加，系数从 $1/(2n)$ 换成了 $1/(2\sigma^2)$。这相当于把原来的损失乘上正数 $n/\sigma^2$，两个目标会在同样的参数处取得最小值。

因此，**在样本噪声独立、均值为零且共用固定方差的高斯模型下，平方损失拟合与极大似然估计的最优参数集合相同。**

## 从线性回归到深度网络

### 神经网络图

这套房价公式也可以画成网络。从图的左边开始读。面积 $40$ 经过权重 $1$ 得到 $40$，房龄 $8$ 经过权重 $-1$ 得到 $-8$。右边的节点把两项相加，再加上起始偏置 $16$。这张图用的是更新前的参数，所以读到的是第一次预测的 $48$ 万元。

<figure class="markdown-illustration" id="fig-single-neuron" style="max-width: 446px;">
  <div class="markdown-illustration-scroll">
    <img src="/assets/notes/deep-learning/linear-networks/linear-regression-layer.svg" alt="面积 40 乘权重 1 得 40，房龄 8 乘权重 −1 得 −8。把两项与偏置 16 相加，得到预测 48 万元。" width="420" height="174" style="min-width: 0;" />
  </div>
  <figcaption>图 3.1.2 同一个房价例子画成单层全连接网络，输出就是算出的 48 万元。</figcaption>
</figure>

这个输出要用到每一个输入特征，所以每个特征都有一条线连过去。这种连接构成**全连接层（fully connected layer）**，也叫**稠密层（dense layer）**。从输入到输出只做了一次加权求和再加偏置，所以这里是一层。

“神经元”这个叫法来自生物启发。麦卡洛克和皮茨在 1943 年用逻辑和二值信号构造过一种人工神经元模型。这里的网络图描述的是本节的人工模型，每条连线都能回到式（3.1.3）里的对应乘法。[McCulloch 与 Pitts 的论文](https://doi.org/10.1007/BF02478259)

## 小结

- 做预测时，**把特征与对应权重相乘并求和，再加偏置**。把多条记录排成矩阵，就能用数组运算一次算出多条预测。
- 算损失时，先用预测减去实际值。每条记录取残差平方的一半，再对训练集取平均。
- 调参数时，可以在增广矩阵满列秩的条件下用式（3.1.8）直接求解，也可以用小批量平均梯度一步步更新。
- 给定独立、零均值且共用固定方差的高斯噪声，最小化平方损失和最大化似然得到相同的最优参数。

## 练习

1. 用同一个预测值 $b$ 来拟合一组观测值。
   1. 先拿 $2$、$4$、$6$ 这三个数试算。分别把预测值设为 $3$、$4$、$5$，算出每种预测的平方误差之和，看看哪个最小。
   2. 给定任意 $n\ge 1$ 个观测值 $x_1,\ldots,x_n$，怎样选 $b$ 才能让 $\sum_i(x_i-b)^2$ 最小？
   3. 如果各观测值独立地来自均值为 $b$、方差相同且固定的正态分布，这个答案与极大似然估计有什么关系？

   > [!ANSWER]
   >
   > 三种预测的平方误差和依次是 $11$、$8$、$11$。取 $b=4$ 时，三个误差的平方是 $4$、$0$、$4$，相加得 $8$，在三个候选里最小。
   >
   > 对任意一组观测值，每项 $(x_i-b)^2$ 对 $b$ 求导都得到 $2(b-x_i)$。把它们相加，$2b$ 出现 $n$ 次，所以总导数是 $2nb-2\sum_i x_i$。令导数为零，得到 $b=\frac1n\sum_i x_i$，也就是样本均值。因为二阶导数 $2n>0$，这是唯一的最优值。
   >
   > 在题设的正态模型里，负对数似然去掉与 $b$ 无关的常数后，就是平方和乘上正数 $1/(2\sigma^2)$。所以同一个样本均值也是 $b$ 的极大似然估计。

2. 把偏置并进参数向量 $\tilde{\mathbf w}$，给特征矩阵补上一列全 $1$，得到 $\tilde{\mathbf X}$。
   1. 用这两个量写出训练目标和梯度。令梯度为零，试着推到解析解。
   2. 什么条件下可以用逆矩阵？什么情况下分批更新更合适？

   > [!ANSWER]
   >
   > $\tilde{\mathbf X}\tilde{\mathbf w}-\mathbf y$ 排着每条记录的残差。把各项平方后相加，乘上 $1/(2n)$，就是训练目标 $\frac{1}{2n}\|\tilde{\mathbf X}\tilde{\mathbf w}-\mathbf y\|^2$。
   >
   > 平方求导带出的 $2$ 抵消了系数中的 $1/2$，所以梯度是 $\frac{1}{n}\tilde{\mathbf X}^\top(\tilde{\mathbf X}\tilde{\mathbf w}-\mathbf y)$。令梯度为零，得到 $\tilde{\mathbf X}^\top\tilde{\mathbf X}\tilde{\mathbf w}=\tilde{\mathbf X}^\top\mathbf y$。
   >
   > 增广矩阵的列线性独立时，左边的系数矩阵可逆，得到式（3.1.8）。列相关时，逆矩阵写法失效，并可能找到多组给出相同预测的参数。特征数较少且整个设计矩阵方便处理时，可以直接求解最小二乘问题。数据量较大或希望逐批读取数据时，可以用小批量更新近似训练目标的最优解。

3. 换一种关于噪声的假设。各条样本的噪声仍然独立，密度改为标准拉普拉斯分布 $p(\epsilon)=\tfrac12\exp(-|\epsilon|)$。这里指数里用的是噪声的绝对值。
   1. 写出数据的负对数似然。
   2. 如果模型只用一个常数预测所有样本，什么值能让它最小？
   3. 加上特征后，怎样用小批量更新参数？残差等于零时要处理什么？

   > [!ANSWER]
   >
   > 题设密度前的 $\tfrac12$ 让曲线下的总面积为 $1$。取负对数时，$-\log(\tfrac12)=\log 2$，所以每条样本贡献 $\log 2+|r_i|$。把这些相加，$\log 2$ 出现 $n$ 次，得到 $n\log 2+\sum_i|r_i|$。
   >
   > 只拟合一个常数时，取样本中位数就能最小化绝对误差之和。样本数为偶数时，排序后中间两个值之间的任意值都可以。
   >
   > 加上特征后，分别用当前批次各样本的残差符号乘上对应特征并取平均，就能得到用于更新权重的一组**次梯度**。偏置只需平均残差符号。绝对值在零点没有普通导数，这里可以选 $0$ 作次梯度，让这条刚好预测正确的样本对本次更新的贡献为 $0$。步长较大时更新可能来回跨过零点，可以尝试减小学习率。

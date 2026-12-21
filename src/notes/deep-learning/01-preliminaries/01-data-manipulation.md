---
title: 数据操作
date: 2026-12-03
order: 1
---

# 数据操作<span id="sec-ndarray"></span>

张量（tensor）可以先理解为一个多维数组。我们用它按形状存放一组数。**把整批数据存进张量，就可以用一个表达式对每个元素做同样的运算。**

假设我们一次处理 256 张 28 × 28 像素的 8 位灰度图。这 256 张图组成一个小批量（mini-batch）。每个像素的值在 `0` 到 `255` 之间。把像素值除以 `255`，`0` 还是 `0`，`255` 变成 `1`，其余的值也随之落在 `[0, 1]`。这里把像素缩放到约定范围的做法叫归一化（normalization）。

| 原始像素值 | 缩放后的像素值 |
| :---: | :---: |
| 0 | 0 |
| 64 | 0.251 |
| 128 | 0.502 |
| 192 | 0.753 |
| 255 | 1 |

用 Python 列表来做，需要逐张图、逐行、逐列找到这 200,704 个像素，再分别做除法。把这批图像存进张量 `images` 后，直接写 `images / 255`。这条式子写的是对一个像素要做的运算，张量库会把它应用到整批像素上。

用 `float32` 保存缩放结果时，有些值会略有舍入。这里的舍入误差远小于相邻两个灰度级缩放后的间隔。

在 PyTorch 中，`images` 属于 `torch.Tensor` 类型，用法和 NumPy 的 `ndarray` 相近。[Harris 等（2020）](#ref-Harris.Millman.Walt.ea.2020)

PyTorch 可以在 CPU 或受支持的 GPU 上执行张量运算。训练模型时，它还能记录求梯度所需的运算，并在反向传播时算出梯度。[1.5 自动微分](05-automatic-differentiation.md)

接下来先导入 `torch`，试着创建几个张量。

```python
import torch
```

## 创建张量<span id="111-创建张量"></span>

**创建张量，要确定形状、数据类型和初始值。** 我们就用前面那批灰度图，看看每个像素放在哪里、用什么类型存，再给每个位置填上一个数。

### 形状

先看一张 3 行 4 列的灰度图。每个像素值是张量里的一个元素（element）。要找到它，给出行号和列号就够了。这两个编号都从 `0` 开始，叫索引（index）。索引的每一项对应一个轴（axis）。行号是第一项，对应轴 0，列号是第二项，对应轴 1。

从图里的 `[1, 1]` 往下一行，只改行号，得到 `[2, 1]`。往右一列，只改列号，得到 `[1, 2]`。

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-axes">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-axes.svg" width="460" height="236" alt="3 行 4 列的像素网格。轴 0 对应行号，轴 1 对应列号。两个箭头从 [1, 1] 出发，分别向下指向 [2, 1] 和向右指向 [1, 2]。"></div>

<figcaption>从同一个像素出发，分别改一项索引。</figcaption>

</figure>

**形状（shape）按轴的顺序记录各轴的长度。** 图中有 3 个行号、4 个列号可选，形状是 `(3, 4)`。如果放进一批图像，还要用两个轴分别确定第几张图和第几个通道。按图像、通道、行、列的顺序排，前面的灰度图批次就是 `(256, 1, 28, 28)`。其中的 `1` 表示每张图只有一个通道。

**ResNet-50 是一种 50 层的卷积神经网络，可以用来做图像分类。** 用 TorchVision 提供的默认预训练权重做推理时，先按这套权重的要求准备 RGB 图像。把图像调整尺寸并从中心裁成 `224 × 224`，再把像素值缩放到 `[0, 1]`，按通道标准化。这样处理过的单张图按通道、行、列排成 `(3, 224, 224)`。如果把 256 张这样的图放进一个批次，形状就是 `(256, 3, 224, 224)`。[ResNet 原论文](https://arxiv.org/abs/1512.03385) · [ResNet-50 推理预处理](https://docs.pytorch.org/vision/0.29/models/generated/torchvision.models.resnet50.html)

轴的个数也叫张量的阶（order）。向量（vector）有一个轴，矩阵（matrix）有两个轴，标量（scalar）只存一个数，形状写成 `()`，阶是 0。把各轴的长度相乘，可以数出张量里有多少个元素。前面的图像批次有 $256 \times 1 \times 28 \times 28 = 200{,}704$ 个像素，标量的元素数按 1 计。图里的三阶张量比矩阵多了一个表示层的轴。[图 1.1.1](#fig-ndarray-shapes)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-shapes">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-rank-ladder.svg" width="460" height="292" alt="标量、向量、矩阵和三阶张量的形状依次是 ()、(4,)、(3, 4) 和 (2, 3, 4)，分别有 1、4、12 和 24 个元素。最后一组有前后两层，只标出前层的数值。"></div>

<figcaption id="fig-ndarray-shapes-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.1　每格表示一个元素。`(2, 3, 4)` 表示前后两层，每层 3 行 4 列。图中只标出了前层的数值。

</figcaption>

</figure>

接着上文的 `import torch`，在同一个 CPU 会话里创建向量 `x`。`torch.arange(12)` 从 `0` 开始每次加 `1`，到 `11` 为止。我们用 `shape`、`ndim` 和 `numel()` 分别查看各轴的长度、轴的个数和元素总数。

```python
x = torch.arange(12, dtype=torch.float32)
print(x)
print(x.shape, x.ndim, x.numel())
```

```text
tensor([ 0.,  1.,  2.,  3.,  4.,  5.,  6.,  7.,  8.,  9., 10., 11.])
torch.Size([12]) 1 12
```

`torch.Size([12])` 对应普通元组 `(12,)`，表示一个长度为 12 的轴。

### 数据类型<span id="1112-数据类型"></span>

数据类型（`dtype`）决定每个元素怎样存。原始像素是 `0` 到 `255` 的整数，可以用每元素 1 字节的 `uint8`。除以 `255` 后，有些值会变成小数，例如 `128 / 255` 约等于 `0.502`。这时可以用 `float32`，它每元素占 4 字节，大约能保留 7 位十进制有效数字。同样存 200,704 个像素，两种类型的数据分别占约 0.2 MB 和 0.8 MB。

`torch.arange(12)` 的参数是整数，省略 `dtype` 时会生成 `int64`。上面给 `x` 指定了 `dtype=torch.float32`，所以输出里会写作 `0.`、`1.`。用 `x.dtype` 可以查看类型，用 `x.to(torch.int32)` 可以转成 32 位整数。如果把类别编号作为分类标签传给 `CrossEntropyLoss`，标签要用 `int64`。[PyTorch 交叉熵目标类型](https://docs.pytorch.org/docs/2.15/generated/torch.nn.CrossEntropyLoss.html)

前面提到的 TorchVision ResNet-50 有一份公开训练配方。它把图像转成 `float32` 再做标准化，训练命令沿用默认精度，自动混合精度（AMP）保持关闭。TorchVision 的 ViT-B/16 配方则通过 `--amp` 开启混合精度。复现公开成绩时，按对应配方的精度设置运行。[ResNet-50 训练配方](https://pytorch.org/blog/how-to-train-state-of-the-art-models-using-torchvision-latest-primitives/#the-training-recipe) · [ViT-B/16 训练配方](https://github.com/pytorch/vision/blob/v0.29.0/references/classification/README.md#vit_b_16)

**张量的存储类型和运算精度可以不同。** 开启 AMP 后，输入图像和模型参数可以继续用 `float32` 存。以 PyTorch 的 CUDA 混合精度为例，卷积可用选定的 `float16` 或 `bfloat16`，计算交叉熵仍用 `float32`。[PyTorch 自动混合精度](https://docs.pytorch.org/docs/2.15/amp.html)

`float16` 和 `bfloat16` 每个元素都占 2 字节。**`bfloat16` 能表示的数值范围更宽，`float16` 在同一数量级能分辨更小的差别。** 训练时，可以用 `bfloat16` 作为矩阵乘法的输入，用 `float32` 累加乘积和更新权重。[矩阵乘法中的混合精度](https://cloud.google.com/blog/products/ai-machine-learning/bfloat16-the-secret-to-high-performance-on-cloud-tpus) · [原书 5.5 节 · 数值格式](https://zh.d2l.ai/chapter_builders-guide/numerics.html)

自己训练图像分类模型时，可以先用 `float32` 跑一版作为对照。需要提速或节省显存时，可以在支持的设备上先试 `bfloat16` 混合精度。用 `float16` 训练时通常会配合梯度缩放，减少很小的梯度变成 0 的情况。用相同的批量大小对比验证集准确率、每秒处理的图像数和显存峰值，再决定采用哪种精度。[PyTorch 混合精度训练示例](https://docs.pytorch.org/tutorials/recipes/recipes/amp_recipe.html)

### 初始值<span id="1113-初始值"></span>

**初始值是张量刚创建时填在各个位置的数。** 比如要按类别累计预测正确的图像数，计数就从 `0` 开始。要给图像各通道乘一个可调整的缩放系数，可以从 `1` 开始，乘 `1` 得到原来的像素值。

用 `torch.zeros` 填 `0`，用 `torch.ones` 填 `1`。把形状 `(2, 3, 4)` 交给 `torch.zeros`，会得到两层，每层 3 行 4 列，值都是 `0`。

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

手头已经有具体数值时，可以直接交给 `torch.tensor`。下面每个内层列表给出一行。三个内层列表各有四个数，得到一个 3 行 4 列的矩阵。

```python
torch.tensor([[2, 1, 4, 3], [1, 2, 3, 4], [4, 3, 2, 1]])
```

```text
tensor([[2, 1, 4, 3],
        [1, 2, 3, 4],
        [4, 3, 2, 1]])
```

需要随机值时，可以先选一个分布。`torch.randn(3, 4)` 从均值为 `0`、标准差为 `1` 的标准正态分布取值，排成一个 3 行 4 列的矩阵。

从头训练模型时，模型用初始权重算出第一批预测，再根据误差更新参数。如果同一层的两个单元初始参数相同，连到下一层的权重也相同，它们就会算出相同的结果，也会得到相同的更新。给权重随机取值，可以让这些单元从不同的起点学习。

**随机值的幅度也要按层选。** 许多层都要把多项乘积加起来。初始权重太大或太小，输出和用来更新参数的梯度可能越传越大或越传越小。做正态初始化时，可以先用 `torch.randn` 取样，再乘一个根据这一层的连接数量和计算方式选出的标准差。[原书 4.4 节 · 参数初始化](https://zh.d2l.ai/chapter_multilayer-perceptrons/numerical-stability-and-init.html)

比如用 `resnet50(weights=None)` 创建用于从头训练的 ResNet-50 时，TorchVision 会按层填好初始参数。卷积权重用 Kaiming 正态初始化，按输出侧的连接数量调整取样幅度。批归一化层的缩放系数和偏置分别设为 `1` 和 `0`。[TorchVision 的初始化实现](https://github.com/pytorch/vision/blob/v0.29.0/torchvision/models/resnet.py#L196-L201)

随机种子（seed）用来确定随机数序列的起点。下面先把种子设成 `42`，连续取样两次得到 `a` 和 `b`。再把种子设回 `42`，用同样的调用得到 `c`。

```python
torch.manual_seed(42)
a = torch.randn(3)
b = torch.randn(3)
torch.manual_seed(42)
c = torch.randn(3)
a, b, c
```

```text
(tensor([0.3367, 0.1288, 0.2345]),
 tensor([ 0.2303, -1.1229, -0.1863]),
 tensor([0.3367, 0.1288, 0.2345]))
```

在本例的 CPU 会话里，`c` 和 `a` 的三个值相同，因为它们都是从同一个起点取出的前三个数。

要先检查图像处理代码能否接收前面那种灰度图批次，可以用随机整数模拟一批输入。`torch.randint(0, 256, ...)` 给每个位置填一个 `0` 到 `255` 的整数。形状 `(256, 1, 28, 28)` 里的 `256` 表示图像张数，`torch.uint8` 用来保存这些像素值。

```python
images = torch.randint(0, 256, (256, 1, 28, 28), dtype=torch.uint8)
images.shape, images.dtype
```

```text
(torch.Size([256, 1, 28, 28]), torch.uint8)
```

## 改变形状与索引<span id="112-改变形状与索引"></span>

### 改变形状<span id="1121-改变形状"></span>

**`reshape` 按原来的元素顺序排出新的形状。** 前面创建的向量 `x` 有 12 个数。用 `x.reshape(3, 4)` 时，前 4 个数 `0`、`1`、`2`、`3` 排成第 0 行，再用接下来的数排出第 1 行和第 2 行。原来索引 `6` 处的值，在新矩阵里可以用 `X[1, 2]` 取到。[图 1.1.2](#fig-ndarray-reshape)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-reshape">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-reshape.svg" width="460" height="248" alt="向量 x 的 12 个元素每四个一组，依次排成矩阵 X 的三行。加粗的 6 从 x[6] 对应到 X[1, 2]。"></div>

<figcaption id="fig-ndarray-reshape-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.2　每 4 个数排成一行。`x[6]` 对应矩阵里的 `X[1, 2]`。

</figcaption>

</figure>

```python
X = x.reshape(3, 4)
X
```

```text
tensor([[ 0.,  1.,  2.,  3.],
        [ 4.,  5.,  6.,  7.],
        [ 8.,  9., 10., 11.]])
```

新形状各轴的长度相乘，必须等于原来的元素数。这里 `3 × 4` 正好等于 12。结果 `X` 是和 `x` 共享存储的**视图（view）**。PyTorch 会根据原张量的存储布局返回视图或复制一份数据。[PyTorch `reshape` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.reshape.html)

给按一维特征做分类的模型准备数据时，可以把每张灰度图展平成一行。用 `images.shape[0]` 读取这批图的张数，把另一轴写成 `-1`，让 PyTorch 算出这一轴的长度。`-1` 只能用在一个轴上。每张图有 `1 × 28 × 28 = 784` 个像素，所以这批图排成 `(256, 784)`。

```python
images.reshape(images.shape[0], -1).shape
```

```text
torch.Size([256, 784])
```

**在这个展平例子里，特征索引是一个数在那一行的列号。** 对按图像、通道、行、列排列的张量，把 `torch.flatten(features, 1)` 的结果记作 `flat`。第 `0` 轴仍用来选图。每张图按通道号从小到大排，每个通道从上往下逐行读，每一行从左往右读。

图中的小批次有一张图和两个通道，每个通道是一张 `2 × 2` 的数值网格。找到通道 `1`、行 `1`、列 `1` 上的 `23`，再看它展平后排到了哪里。[图 1.1.3](#fig-ndarray-flatten-index)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-flatten-index">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-flatten-index.svg" width="460" height="416" alt="第 0 张图的两个通道各有两行两列。通道 1 的右下角是 23。两个通道展平成一行后，23 前面有前一个通道的 4 个数、同通道前一行的 2 个数和同一行前一列的 1 个数，特征索引为 7。"></div>

<figcaption id="fig-ndarray-flatten-index-caption">

图 1.1.3　通道 `0` 的四个数排在前面，通道 `1` 的四个数接在后面。两处加粗的 `23` 对应 `features[0, 1, 1, 1]` 和 `flat[0, 7]`。

</figcaption>

</figure>

**求特征索引，就是数这个值前面有多少个数。** 在图里找 `23` 时，可以按通道、行和列逐步数。

1. 先跳过通道 `0` 的全部两行，总共 `2 × 2 = 4` 个数。
2. 到通道 `1` 后，再跳过第 `0` 行的 `2` 个数。
3. 进入第 `1` 行后，跳过第 `0` 列的 `1` 个数。

前面总共有 `4 + 2 + 1 = 7` 个数。索引从 `0` 开始，所以用 `flat[0, 7]` 取到同一个 `23`，开头的 `0` 仍用来选图。

若每个通道有 `H` 行、`W` 列，位置 `(c, row, col)` 对应的特征索引就是 `c * H * W + row * W + col`。这三项依次计算前面通道、当前通道前面几行和当前行前面几列的元素数。[PyTorch `flatten` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.flatten.html)

是否展平取决于下一层怎样读取数据。例如，卷积层按行和列读取相邻位置，通常会保留通道、行和列这三条轴。

**ResNet-50 的分类层也按一行读取每张图的特征。** 分类前，平均池化对每个特征通道的网格求平均，让每个通道只留一个 `1 × 1` 的网格。对 256 张图，源码中的 `x` 在这里的形状是 `(256, 2048, 1, 1)`。[特征通道怎样生成 · 原书 6.4.2 节](https://zh.d2l.ai/chapter_convolutional-neural-networks/channels.html)

这时每跳过一个通道，只跳过一个数。通道 `1` 的唯一值原来用 `x[0, 1, 0, 0]` 取，展平后用 `flat[0, 1]` 取。整个批次用 `torch.flatten(x, 1)` 展平为 `(256, 2048)`，分类层在每一行的同一列都会读到同一个通道的输出。[ResNet-50 分类层源码](https://github.com/pytorch/vision/blob/v0.29.0/torchvision/models/resnet.py#L261-L265) · [ResNet-50 的通道数 · 原书 7.4 节第 4 题](https://zh.d2l.ai/chapter_convolutional-modern/resnet.html)

从批次里取出一张图 `image = images[0]`，形状是 `(1, 28, 28)`，第一个 `1` 对应通道。要把它作为一个只有一张图的批次，可以用 `image[None]` 或 `image.unsqueeze(0)` 在最前面加一个长度为 `1` 的轴。如果只需要二维像素矩阵，可以用 `image.squeeze(0)` 去掉长度为 `1` 的通道轴。

```python
image = images[0]
image[None].shape, image.squeeze(0).shape
```

```text
(torch.Size([1, 1, 28, 28]), torch.Size([28, 28]))
```

**用 `permute` 换轴时，按新顺序列出原来的轴编号。** 例如接收端要求把通道放在最后，就把原来表示通道的轴 `1` 移到最后。`images.permute(0, 2, 3, 1)` 的各轴依次表示图像、行、列和通道。[PyTorch `permute` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.permute.html)

```python
images.permute(0, 2, 3, 1).shape
```

```text
torch.Size([256, 28, 28, 1])
```

只交换两个轴时，可以用 `transpose(i, j)`。对二维矩阵 `X`，`X.transpose(0, 1)` 也可以写成 `X.T`，叫作转置。我们用同一个 `X`，看看转置和变成 `(4, 3)` 的结果。

```python
print(X.reshape(4, 3))
print(X.T)
```

```text
tensor([[ 0.,  1.,  2.],
        [ 3.,  4.,  5.],
        [ 6.,  7.,  8.],
        [ 9., 10., 11.]])
tensor([[ 0.,  4.,  8.],
        [ 1.,  5.,  9.],
        [ 2.,  6., 10.],
        [ 3.,  7., 11.]])
```

两个结果的形状都是 `(4, 3)`。看第 0 行、第 1 列。`reshape` 的结果按顺序每 3 个数排成一行，这里是 `1`。转置把原矩阵的列变成行，这里取的是 `X[1, 0]`，值是 `4`。

### 索引与切片<span id="1122-索引与切片"></span>

沿用上一节的矩阵 `X`。`X[-1]` 和 `X[-1:]` 都取出最后一行。索引从 `0` 开始，负索引从末尾倒数，`-1` 指最后一项。

```python
X[-1], X[-1:]
```

```text
(tensor([ 8.,  9., 10., 11.]),
 tensor([[ 8.,  9., 10., 11.]]))
```

`X[-1]` 用整数选定了一行，**结果去掉行轴**，形状是 `(4,)`。`X[-1:]` 用切片从最后一行取到末尾，**结果保留行轴**，形状是 `(1, 4)`。[图 1.1.4](#fig-ndarray-index)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-index">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-index-read.svg" width="460" height="260" alt="矩阵 X 的最后一行是 8、9、10、11。X[-1] 去掉行轴，得到形状 (4,) 的向量。X[-1:] 保留行轴，得到形状 (1, 4) 的单行矩阵。"></div>

<figcaption id="fig-ndarray-index-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.4　同一行的四个数，取成一个向量或一个单行矩阵。

</figcaption>

</figure>

切片 `start:stop` 从 `start` 取到 `stop` 的前一项。`X[1:3]` 取第 `1`、`2` 行，形状是 `(2, 4)`。

对形状为 `(256, 1, 28, 28)` 的图像批次，`images[0]` 取出第一张图，`images[:32]` 取前 32 张并保留图像轴。

用逗号可以为各个轴分别指定选法。`images[:, 0, 14, 14]` 中的 `:` 选中全部图像，`0` 选中灰度通道，两个 `14` 分别指定行和列。这样就从每张图取出一个靠近中心的像素，得到形状为 `(256,)` 的向量。

```python
images[0].shape, images[:32].shape, images[:, 0, 14, 14].shape
```

```text
(torch.Size([1, 28, 28]), torch.Size([32, 1, 28, 28]), torch.Size([256]))
```

已经知道要取哪些位置时，可以把行号和列号分别放进两个等长的一维整数张量。**`X[rows, cols]` 按顺序把行号和列号配成坐标，一对坐标取一个元素。** 这里依次取 `(0, 3)`、`(1, 0)` 和 `(2, 2)`。

```python
rows, cols = torch.arange(3), torch.tensor([3, 0, 2])
X[rows, cols]
```

```text
tensor([ 3.,  4., 10.])
```

要从 `X` 里取出大于 `2` 且小于 `8` 的数，可以先逐个位置判断。第 `0` 行、第 `3` 列的值是 `3`，`3 > 2` 和 `3 < 8` 都得到 `True`，所以这个位置记作 `True`。值为 `8` 的位置，`8 > 2` 得到 `True`，`8 < 8` 得到 `False`，所以这个位置记作 `False`。这里的 `&` 表示两个条件都成立才选中。

把这些 `True` 和 `False` 按 `X` 原来的行列排好，就得到**布尔掩码（Boolean mask）**。左边是 `X`，右边是 `mask`，每个位置一一对应。

```text
X           mask
0 1  2  3   False False False True
4 5  6  7   True  True  True  True
8 9 10 11   False False False False
```

**`X[mask]` 只取掩码为 `True` 的位置上的值。** 按行读 `X`，第一行取出 `3`，第二行取出 `4`、`5`、`6`、`7`，第三行跳过。取出的五个数依次排成形状为 `(5,)` 的向量。

```python
mask = (X > 2) & (X < 8)
X[mask]
```

```text
tensor([3., 4., 5., 6., 7.])
```

如果结果还要按原来的行列读取，可以用 `torch.where(mask, X, 0)`。它生成一个新张量，在 `mask` 为 `True` 的位置取 `X` 中同一位置的值，其余位置取 `0`。本例的结果形状是 `(3, 4)`。[PyTorch `where` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.where.html)

```python
torch.where(mask, X, 0)
```

```text
tensor([[0., 0., 0., 3.],
        [4., 5., 6., 7.],
        [0., 0., 0., 0.]])
```

在[图 1.1.5](#fig-ndarray-gather-mask)中找同一个值 `3`。它在前两种结果里都排在向量的第一个位置，在 `torch.where` 的结果里还在第 `0` 行、第 `3` 列。

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-gather-mask">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-gather-mask.svg" width="460" height="482" alt="按三对坐标从 X 取出 3、4、10，得到形状 (3,) 的向量。用同一个掩码，X[mask] 收集 3 到 7，得到形状 (5,) 的向量。where 将这五个数保留在原位置，其余位置取 0，结果形状为 (3, 4)。"></div>

<figcaption id="fig-ndarray-gather-mask-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.5　按坐标取数得到三个值。对同一份掩码，`X[mask]` 收集满足条件的值，`torch.where` 在原位置保留这些值，结果中其余位置为 `0`。

</figcaption>

</figure>

### 写入元素<span id="1123-写入元素"></span>

**把索引写在赋值号左边，就能改写对应位置的值。** `X[1, 2] = 17` 把第 `1` 行、第 `2` 列原来的 `6` 改成 `17`。把新值直接写到张量原来存数的位置，叫作**原地写入（in-place assignment）**。

在前面的 `X = x.reshape(3, 4)` 例子中，`X` 和 `x` 共用同一份存储。矩阵里的 `X[1, 2]` 和向量里的 `x[6]` 读的是同一个位置。写入之后，用这两个索引都能读到 `17`。[图 1.1.2](#fig-ndarray-reshape)

```python
X[1, 2] = 17
X[1, 2], x[6]
```

```text
(tensor(17.), tensor(17.))
```

**用切片可以一次改写多个位置。** `X[:2, :]` 中的 `:2` 选第 `0`、`1` 行，逗号后的 `:` 选这两行的全部 4 列。右边的 `12` 会写到选中的 8 个位置。刚才改成 `17` 的 `X[1, 2]` 也在这个范围里，所以它接着变成 `12`。

```python
X[:2, :] = 12
X
```

```text
tensor([[12., 12., 12., 12.],
        [12., 12., 12., 12.],
        [ 8.,  9., 10., 11.]])
```

## 运算<span id="113-运算"></span>

### 按元素运算<span id="1131-按元素运算"></span>

**对两个形状相同的张量做按元素运算时，每个位置的两个数单独计算。** 例如 `x + y` 在索引 `0` 处把 `1` 和 `2` 相加，结果的第一个数就是 `3`。这里两个向量各有 4 个数，所以和也是形状为 `(4,)` 的向量。减法、乘法、除法和乘方也按同样的位置配对。

```python
x = torch.tensor([1.0, 2, 4, 8])
y = torch.tensor([2.0, 2, 2, 2])
x + y, x - y, x * y, x / y, x ** y
```

```text
(tensor([ 3.,  4.,  6., 10.]),
 tensor([-1.,  0.,  2.,  6.]),
 tensor([ 2.,  4.,  8., 16.]),
 tensor([0.5000, 1.0000, 2.0000, 4.0000]),
 tensor([ 1.,  4., 16., 64.]))
```

`torch.exp(x)` 只需要一个输入。它对 `x` 中每个值计算指数，例如第一个值是 `1`，结果的第一个值就是 $e^1$。

```python
torch.exp(x)
```

```text
tensor([2.7183e+00, 7.3891e+00, 5.4598e+01, 2.9810e+03])
```

`images / 255` 把这批灰度图里的每个像素值都除以 `255`。两个输入都是整数时，`/` 使用 PyTorch 的默认浮点类型，在这里的默认设置下是 `float32`。下面对照第一张图首行的前四个像素。示例沿用前文按顺序生成的 `images`，单独生成时具体像素值取决于随机数状态。[PyTorch 除法文档](https://docs.pytorch.org/docs/2.15/generated/torch.div.html)

```python
scaled = images / 255
print(scaled.dtype, images[0, 0, 0, :4], scaled[0, 0, 0, :4], sep='\n')
```

```text
torch.float32
tensor([102, 121, 210, 214], dtype=torch.uint8)
tensor([0.4000, 0.4745, 0.8235, 0.8392])
```

`x == y` 也按位置比较。这里两个向量只有索引 `1` 处的值都是 `2`，所以结果只有那个位置是 `True`。

```python
x == y
```

```text
tensor([False,  True, False, False])
```

**`sum()` 把所有位置的值加成一个数。** 这种把多个元素汇总起来的运算叫**归约（reduction）**。`x.sum()` 把 `1`、`2`、`4`、`8` 加起来得到 `15`。对比较结果求和时，`True` 计为 `1`，`False` 计为 `0`，所以 `(x == y).sum()` 得到匹配的个数 `1`。

```python
x.sum(), (x == y).sum()
```

```text
(tensor(15.), tensor(1))
```

### 广播机制<span id="sec-broadcasting"></span><span id="1132-广播机制"></span>

如果矩阵 `X` 的每一行都要加上同一组数，可以把这 4 个数存成向量 `v`，直接写 `X + v`。比如 `X[1, 2]` 原来的值是 `6`，与同一列的 `v[2]` 相加后得到 `306`。

```python
X = torch.arange(12, dtype=torch.float32).reshape(3, 4)
v = torch.tensor([100.0, 200, 300, 400])
X + v
```

```text
tensor([[100., 201., 302., 403.],
        [104., 205., 306., 407.],
        [108., 209., 310., 411.]])
```

**广播（broadcasting）按轴确定不同形状的输入怎样配对。** 在 `X + v` 中，`v` 的形状 `(4,)` 先按 `(1, 4)` 对齐。列轴长度相同，同一列上的值直接配对。行轴一边长度是 `1`，同一组 `v` 用在 `X` 的三行上，结果形状是 `(3, 4)`。

1. **从最右边对齐形状。** 轴数少的一边在形状左侧补 `1`。
2. **逐轴确定结果的长度。** 两边长度相同就用这个长度。一边长度为 `1`，就用另一边的长度，运算时从长度为 `1` 的那一边复用原来的值。其他组合会报错。

PyTorch 在广播时按需要读取输入里的原值。`X + v` 会生成加法的结果张量。[PyTorch 广播规则](https://docs.pytorch.org/docs/2.15/notes/broadcasting.html)

两个输入也可以沿不同的轴复用各自的值。下面的 `a` 有 3 行 1 列，`b` 有 1 行 2 列。[图 1.1.6](#fig-ndarray-broadcasting)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-broadcasting">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-broadcasting.svg" width="460" height="426" alt="a 的形状为 (3, 1)，同一列的值用于两列。b 的形状为 (1, 2)，同一行的值用于三行。两边按位置相加得到 (3, 2)，右下角的 3 来自 a 的 2 和 b 的 1。"></div>

<figcaption id="fig-ndarray-broadcasting-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.6　`a` 的一列用于两列，`b` 的一行用于三行。虚线格表示复用的值。加粗的 `2` 和 `1` 相加得到结果右下角的 `3`。

</figcaption>

</figure>

```python
a = torch.arange(3).reshape(3, 1)
b = torch.arange(2).reshape(1, 2)
a, b
```

```text
(tensor([[0],
         [1],
         [2]]),
 tensor([[0, 1]]))
```

`a + b` 的结果有 3 行 2 列。看第 `2` 行、第 `1` 列。这个位置从 `a[2, 0]` 取 `2`，从 `b[0, 1]` 取 `1`，相加得到 `3`。

```python
a + b
```

```text
tensor([[0, 1],
        [1, 2],
        [2, 3]])
```

把 `(3, 2)` 和 `(2, 3)` 从右往左对齐，最后一轴的长度一个是 `2`，一个是 `3`，因此报错。

```python
try:
    torch.ones((3, 2)) + torch.ones((2, 3))
except RuntimeError as error:
    print(error)
```

```text
The size of tensor a (2) must match the size of tensor b (3) at non-singleton dimension 1
```

在缩放后的批次 `scaled` 中，对 256 张图中同一行、同一列的像素求平均，可以得到形状为 `(28, 28)` 的均值图。用 `scaled` 减去这张均值图时，先把均值图按 `(1, 1, 28, 28)` 对齐，每张图都减去同一组对应位置的均值。**减法的结果形状是 `(256, 1, 28, 28)`。**

如果要给展平后的每张图加一个偏移量，`(256,)` 会按 `(1, 256)` 与 `(256, 784)` 对齐，最后一轴的 `256` 和 `784` 对不上。把偏移量排成 `(256, 1)` 后，第 `0` 轴对应图像，同一张图的 784 个位置都加上它自己的偏移量。

**形状能广播，样本也可能配错。** 假设每个样本都有一个预测值和一个标签。预测值 `y_hat` 的形状是 `(3, 1)`，标签 `y` 的形状是 `(3,)`。相减时，`y` 按 `(1, 3)` 对齐，第一行的预测值 `10` 会分别减去 `9`、`19`、`29`，结果变成 `(3, 3)`。把 `y` 排成 `(3, 1)` 后，每一行才对应同一个样本，三个差值都是 `1`。[图 1.1.7](#fig-ndarray-broadcast-bug)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-broadcast-bug">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-broadcast-bug.svg" width="460" height="376" alt="预测列中的 10、20、30 减去一维标签 9、19、29 时得到九个差值，实线框标出同一样本的三个差值。把标签也排成一列后，两列逐行相减，得到三个 1。"></div>

<figcaption id="fig-ndarray-broadcast-bug-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.1.7　上方把每个预测值和三个标签分别相减，实线框标出同一样本的差值。下方把 `y` 排成一列，两列逐行相减。

</figcaption>

</figure>

**均方误差（mean squared error）**把差值逐个平方再取平均。九个差值平方后取平均约为 `134.33`，按样本配对算出的均方误差是 `1`。两种汇总都得到一个标量，所以要在相减前检查两边的形状，确认每一行对应的是同一个样本。[PyTorch 均方误差文档](https://docs.pytorch.org/docs/2.15/generated/torch.nn.MSELoss.html)

```python
y_hat = torch.tensor([[10.0], [20.0], [30.0]])
y = torch.tensor([9.0, 19.0, 29.0])
all_differences = y_hat - y
paired_differences = y_hat - y.reshape(3, 1)
all_differences.square().mean(), paired_differences.square().mean()
```

```text
(tensor(134.3333), tensor(1.))
```

### 连结<span id="1133-连结"></span>

**`torch.cat` 沿一条已有的轴把张量接起来。** 下面的 `X` 和 `Y` 都有 3 行 4 列。`dim=0` 选行轴，把 `Y` 的三行接在 `X` 的三行后面，得到 `(6, 4)`。`dim=1` 选列轴，在每行的四个数后面再接四个数，得到 `(3, 8)`。两个矩阵在拼接轴以外的轴上需要有相同的长度。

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

`torch.stack` 要求输入形状相同。先跟着 `X` 和 `Y` 左上角的 `0` 和 `2`，看它们在两种堆叠结果中排到了哪里。[图 1.1.8](#fig-ndarray-stack-axes)

<figure class="markdown-illustration max-w-lg!" id="fig-ndarray-stack-axes">

<div class="markdown-illustration-scroll"><img class="min-w-0!" src="/assets/notes/deep-learning/preliminaries-2026/ndarray-stack-axes.svg" width="460" height="442" alt="X 和 Y 各有三行四列，左上角分别是 0 和 2。dim=0 的结果是 (2, 3, 4)，两个数分别位于第 0 层和第 1 层的左上角。dim=2 的结果是 (3, 4, 2)，两个数在左上角合成一对 [0, 2]。"></div>

<figcaption id="fig-ndarray-stack-axes-caption">

图 1.1.8　上方先选矩阵，`0` 和 `2` 分别在两层的左上角。下方先选行和列，两个数并排放在左上角的同一格。

</figcaption>

</figure>

**用 `dim=0` 堆叠时，每张矩阵各占一层。** 看下面输出中空行分开的两块，上面是 `X`，下面是 `Y`。

```python
stacked = torch.stack((X, Y), dim=0)
stacked
```

```text
tensor([[[ 0.,  1.,  2.,  3.],
         [ 4.,  5.,  6.,  7.],
         [ 8.,  9., 10., 11.]],

        [[ 2.,  1.,  4.,  3.],
         [ 1.,  2.,  3.,  4.],
         [ 4.,  3.,  2.,  1.]]])
```

形状 `(2, 3, 4)` 的三个数依次表示层数、行数和列数。`stacked[1]` 取出第二层，也就是 `Y` 的 12 个数。`stacked[1, 0, 0]` 接着取这一层第 `0` 行、第 `0` 列的 `2`。在前面 `cat(dim=0)` 的结果里，`Y` 的第一行接在 `X` 的三行后面，同一个值用 `[3, 0]` 取。

`dim` 指新轴在结果里的编号。**用 `dim=2` 时，新轴加在行、列之后，每个行列位置都有一对数。** 第 `0` 行、第 `0` 列在 `X` 中是 `0`，在 `Y` 中是 `2`，所以这个位置读到 `[0., 2.]`。形状 `(3, 4, 2)` 的前两轴对应行和列，最后一轴用 `0` 选 `X` 的值，用 `1` 选 `Y` 的值。[PyTorch `cat` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.cat.html) · [PyTorch `stack` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.stack.html)

```python
stacked_last = torch.stack((X, Y), dim=2)
print(stacked_last.shape)
print(stacked_last[0, 0])
```

```text
torch.Size([3, 4, 2])
tensor([0., 2.])
```

## 内存与类型转换<span id="114-内存与类型转换"></span>

### 内存分配与原地更新<span id="sec-saving-memory"></span><span id="1141-内存分配与原地更新"></span>

**`Y = Y + X` 先把和存进一个新张量，再让名字 `Y` 指向它。** 沿用上一节的 `X` 和 `Y`，两者在第 `0` 行、第 `1` 列的值都是 `1`。我们先用 `old_y = Y` 留下一个指向旧张量的名字。`id()` 用来核对两个名字是否指向同一个 Python 对象，`data_ptr()` 返回张量第一个元素的内存地址。

```python
old_y = Y
Y = Y + X
print(id(Y) == id(old_y))
print(Y.data_ptr() == old_y.data_ptr())
print(old_y[0, 1], Y[0, 1])
```

```text
False
False
tensor(1.) tensor(2.)
```

两个 `False` 分别说明对象不同、地址也不同。从 `old_y[0, 1]` 仍然读到 `1`，从现在的 `Y[0, 1]` 读到相加得到的 `2`。[Python `id()` 文档](https://docs.python.org/3.13/library/functions.html#id) · [PyTorch `data_ptr()` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.Tensor.data_ptr.html)

**`Z[:] = X + Y` 把算好的结果写进已有的张量 `Z`。** 我们先用 `torch.zeros_like(Y)` 创建一个形状和数据类型都与 `Y` 相同的全零张量。算到 `[0, 1]` 时，用的是 `X` 原来的 `1` 和上一步 `Y` 得到的 `2`。

```python
Z = torch.zeros_like(Y)
z_address = Z.data_ptr()
Z[:] = X + Y
print(Z.data_ptr() == z_address)
print(Z[0, 1])
```

```text
True
tensor(3.)
```

`Z` 的地址保持不变，原先存 `0` 的位置现在存 `3`。**这条语句复用了 `Z` 的存储，右边的 `X + Y` 仍会先生成一个临时张量。**

**`X += Y` 则把和直接写回 `X` 原来存数的位置。** 我们先让 `same_x` 也指向 `X`，再看两个名字在同一位置读到什么。

```python
same_x = X
x_address = X.data_ptr()
X += Y
print(X.data_ptr() == x_address)
print(same_x[0, 1], X[0, 1])
```

```text
True
tensor(3.) tensor(3.)
```

`X` 的地址没变，`same_x` 和 `X` 都读到写入后的 `3`。做这种**原地更新（in-place update）**前，要确认后续计算是否还需要旧值。训练时，有些值在前向计算结束后还要留给反向传播。[自动微分](05-automatic-differentiation.md)

### 转换为其他 Python 对象<span id="1142-转换为其他-python-对象"></span>

**转换得到的 NumPy 数组可能与张量共用同一份数据。** 这里的 `X` 是 CPU 上不需要梯度的 `float32` 张量。我们用 `X.numpy()` 得到数组 `A`，再用 `torch.from_numpy(A)` 得到张量 `B`。

```python
A = X.numpy()
B = torch.from_numpy(A)
print(type(A), type(B))
```

```text
<class 'numpy.ndarray'> <class 'torch.Tensor'>
```

把 `A[0, 1]` 从 `3` 改成 `100`，再从两个张量读这个位置。

```python
A[0, 1] = 100
print(X[0, 1], B[0, 1])
```

```text
tensor(100.) tensor(100.)
```

两个张量都读到 `100`，因为 `X`、`A` 和 `B` 共用同一份元素数据。这里如果要修改数组并保留 `X` 原来的值，可以用 `X.numpy().copy()` 先复制一份。[PyTorch `numpy()` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.Tensor.numpy.html) · [PyTorch `from_numpy()` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.from_numpy.html)

记录损失时，常要把张量里的值取成一个 Python 数。**只要张量恰好有一个元素，就可以用 `.item()` 取出它。** 下面的 `a` 有一条长度为 `1` 的轴，里面只有一个数 `3.5`。

```python
a = torch.tensor([3.5])
print(a.shape)
print(a.item(), float(a), int(a))
```

```text
torch.Size([1])
3.5 3.5 3
```

这里 `float(a)` 得到 `3.5`，`int(a)` 截去小数部分，得到 `3`。如果数值在 CUDA 设备上，取出 Python 数时，CPU 要等这个值传回来。[PyTorch `item()` 文档](https://docs.pytorch.org/docs/2.15/generated/torch.Tensor.item.html) · [PyTorch 性能调优指南](https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html#avoid-unnecessary-cpu-gpu-synchronization)

> [!TIP] 核对函数用法
>
> 用 `help(torch.from_numpy)` 查看函数接受什么输入、返回什么，以及它对共享内存的说明。遇到类似的行为，可以先用一个小例子验证，改一个位置，再从另一个对象读同一位置。

## 小结<span id="115-小结"></span>

**形状记录各轴的长度，数据类型决定每个值怎样存。** 开头的 256 张灰度图排成 `(256, 1, 28, 28)`，四条轴依次对应图像、通道、行和列。原始像素用 `uint8` 存。用 `images / 255` 把整批 200,704 个像素缩放到 `[0, 1]`，本例得到的是 `float32` 张量。

调整张量时，`reshape` 按新形状重新分组，`permute` 调整轴的顺序。按条件取数时，`X[mask]` 把符合条件的值收成一个向量。本例中的 `torch.where(mask, X, 0)` 把这些值留在原来的行列位置，其余位置取 `0`，得到与 `X` 同形状的新张量。

**张量之间的运算要看轴怎样对应。** 广播从右对齐形状，长度为 `1` 的一侧沿该轴复用原值。`torch.cat` 沿已有的轴把张量接起来，`torch.stack` 增加一条轴来选择原来的张量。

**同样是相加，写法决定结果存到哪里。** `Y = Y + X` 让 `Y` 指向新张量。`Z[:] = X + Y` 先算出临时的和，再写入已有的 `Z`。`X += Y` 直接把和写回 `X`。转成 NumPy 数组时也要留意共享内存。本例中改了数组里的一个值，张量里对应的值也会变。

## 参考资料

- <span id="ref-Harris.Millman.Walt.ea.2020"></span>[NumPy 的数组编程（Harris 等，2020）](https://www.nature.com/articles/s41586-020-2649-2)

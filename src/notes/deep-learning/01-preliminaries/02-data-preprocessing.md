---
title: 数据预处理
date: 2026-12-03
order: 2
---

# 数据预处理<span id="sec-pandas"></span>

**本节把一张房屋成交表整理成房价预测要用的两个张量。** 示例表里有十套房。我们用房间数（`NumRooms`）、屋顶材料（`RoofType`）和室内面积（`Area`，单位为平方英尺）作为特征（features），处理后放进张量 `X`。售价（`Price`，单位为美元）是要预测的目标（target），单独放进张量 `y`。`X` 的每一行和 `y` 中同一位置的售价对应同一套房。

原始数据保存在逗号分隔值（CSV）文件里。用 pandas 读取后，得到一张有列名的二维表格（DataFrame）。分出售价列后，其余三列还要处理下面几种情况。[pandas](https://pandas.pydata.org/) · [McKinney（2010）](https://zh.d2l.ai/references.html#ref-McKinney.2010)

1. **六套房的特征有缺失。** 三套缺房间数，四套缺屋顶材料，其中一套两项都缺。删掉含空值的行后只剩四套，所以示例保留全部记录，用已有房间数的平均值填上这三处空缺。
2. **屋顶材料要按类别编码。** 若把 `Slate`、`Tile` 和未记录依次记成 `0, 1, 2`，再把编号当作数值特征，`Tile` 就被放在另外两种状态的正中间。示例用独热编码（one-hot encoding）为三种状态各设一列，对应的一列填 `1`，其余两列填 `0`。
3. **房间数和面积的数值尺度不同。** 表中两套同为 `Slate` 屋顶的房屋相差 2 间房和 1,100 平方英尺。直接用两列原始数值计算欧氏距离（Euclidean distance）时，面积差的平方几乎占了距离平方的全部。标准化（standardization）把每个值与本列均值的差换算成标准差的倍数。

沿着两条路径可以看到售价在哪一步分出，以及哪一步创建张量。[图 1.2.1](#fig-pandas-pipeline)

<figure class="markdown-illustration" id="fig-pandas-pipeline">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.1 数据预处理流程" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-pipeline.svg" width="780" height="236" alt="CSV 读入表格后分成特征和售价两路。填补、编码和标准化在特征列上进行。两路数据分别转成 float32 的 NumPy 数组，再构造成特征张量 X 和目标张量 y。"></div>

<p class="markdown-illustration-hint">横向滚动可查看完整流程。</p>

<figcaption id="fig-pandas-pipeline-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.1 从 CSV 到张量。售价列分出后直接转换，特征列先处理缺失值、类别和尺度。两路数据分别用 `to_numpy(dtype='float32')` 转成 NumPy 数组，再用 `torch.tensor` 构造张量。

</figcaption>

</figure>

接下来先写入并读取示例 CSV。`os` 用来准备文件路径，`pd` 是 pandas 的别名，最后用 `torch` 构造张量。

```python
import os

import pandas as pd
import torch
```

## 1.2.1 加载与检查<span id="加载与检查"></span>

### 1.2.1.1 CSV 文件<span id="csv-文件"></span>

*逗号分隔值*（CSV）文件以纯文本存储表格数据：第一行为列名，此后每行是一条以逗号分隔的记录。我们将这套十户住宅数据集写入 `../data/house_tiny.csv`，其中相邻逗号之间的空字段（如 `,Tile,2100,290000`）表示未记录的取值：

```python
os.makedirs(os.path.join('..', 'data'), exist_ok=True)
data_file = os.path.join('..', 'data', 'house_tiny.csv')
with open(data_file, 'w') as f:
    f.write('''NumRooms,RoofType,Area,Price
3,Slate,1500,210000
,Tile,2100,290000
2,,850,127500
4,Slate,1940,258000
,,1200,168000
3,Tile,1650,225000
5,Slate,2600,375000
2,,900,142000
,Tile,1750,240000
4,,2050,295000''')
```

调用 `pd.read_csv` 会将文件解析为 pandas *DataFrame*——一张由具名、带类型的列构成的二维表，左侧附带行索引（$0$ 到 $9$）：

```python
data = pd.read_csv(data_file)
data
```

```text
   NumRooms RoofType  Area   Price
0       3.0    Slate  1500  210000
1       NaN     Tile  2100  290000
2       2.0      NaN   850  127500
3       4.0    Slate  1940  258000
4       NaN      NaN  1200  168000
5       3.0     Tile  1650  225000
6       5.0    Slate  2600  375000
7       2.0      NaN   900  142000
8       NaN     Tile  1750  240000
9       4.0      NaN  2050  295000
```

注意，`pandas` 自动将每个空字段（以及 `NA` 等标准标记）替换为 `NaN`（*非数字*），作为*缺失值*的哨兵标记。

### 1.2.1.2 数据类型与汇总统计<span id="数据类型与汇总统计"></span>

在修改刚加载的数据集之前，先用 `data.info()` 检查其行列数、非缺失项数量以及推断出的类型：

```python
data.info()
```

```text
<class 'pandas.DataFrame'>
RangeIndex: 10 entries, 0 to 9
Data columns (total 4 columns):
 #   Column    Non-Null Count  Dtype  
---  ------    --------------  -----  
 0   NumRooms  7 non-null      float64
 1   RoofType  6 non-null      str    
 2   Area      10 non-null     int64  
 3   Price     10 non-null     int64  
dtypes: float64(1), int64(2), str(1)
memory usage: 481.0 bytes
```

在全部 $10$ 行中，`Area` 和 `Price` 完整无缺（`int64`），`NumRooms` 有 $7$ 条观测记录（`float64`），`RoofType` 有 $6$ 条（`str`，在较早版本 pandas 中为 `object`）。注意 `NumRooms` 统计的是整数房间数，却被提升为 `float64`：在 IEEE 754 标准下，`NaN` 是浮点位模式，标准整数数组无法表示缺失项。

对于数值列，`data.describe()` 会报告观测项的数量、均值、样本标准差（`std`）、最小值、四分位数与最大值：

```python
data.describe()
```

```text
       NumRooms         Area          Price
count  7.000000    10.000000      10.000000
mean   3.285714  1654.000000  233050.000000
std    1.112697   556.421104   76128.710455
min    2.000000   850.000000  127500.000000
25%    2.500000  1275.000000  178500.000000
50%    3.000000  1700.000000  232500.000000
75%    4.000000  2022.500000  282000.000000
max    5.000000  2600.000000  375000.000000
```

`NumRooms` 的取值范围是 $2$ 到 $5$（均值 $3.29$），而 `Area` 的范围是 $850$ 到 $2{,}600$ 平方英尺（均值 $1{,}654$），`Price` 的范围是 $$\$127{,}500$$ 到 $$\$375{,}000$$。

### 1.2.1.3 分离输入与目标<span id="分离输入与目标"></span>

在监督学习中，我们根据其余*输入*（*特征*）列（`NumRooms`、`RoofType`、`Area`）来预测指定的*目标*（或*标签*）列（此处为 `Price`）。一开始就将特征与目标分离开来，可防止后续的特征变换触及或泄漏目标信息。通过 `.iloc` 使用从 $0$ 开始的位置切片，`data.iloc[:, :3]` 选取前三列，`data.iloc[:, 3]` 选取第四列：

```python
inputs, targets = data.iloc[:, :3], data.iloc[:, 3]
list(inputs.columns), targets.name
```

```text
(['NumRooms', 'RoofType', 'Area'], 'Price')
```

位置切片写法紧凑，但在生产流水线中，如果上游 CSV 插入或重排了列，`data.iloc[:, 3]` 就会静默抓错目标列；按列名选取（`targets = data['Price']` 与 `inputs = data.drop(columns='Price')`）可以规避这一风险（见练习 1）。

## 1.2.2 清洗与编码<span id="清洗与编码"></span>

### 1.2.2.1 缺失值<span id="缺失值"></span>

当传感器掉线、问卷受访者跳过题目或历史记录遗漏时，缺失值就会频繁出现。将 `.isna()` 与 `.sum()` 链式调用即可统计每列的缺失项数量（`True` 计为 $1$）：

```python
inputs.isna().sum()
```

```text
NumRooms    3
RoofType    4
Area        0
dtype: int64
```

处理缺失值有三种标准策略，各自对应不同的统计权衡（[图 1.2.2](#fig-pandas-missing)）：

- **删除法**直接丢弃所有包含缺失值的行（或列）。这种方法实现起来毫不费力，但既会损失数据，又会在数据并非完全随机缺失时给留存样本引入偏差（例如，如果单间公寓更常遗漏房间数）。
- **插补法**用列均值或中位数等估计值替换每个 `NaN`，从而保留全部样本行，代价是用近似值替代真实值，使该列的表观离散度缩小。
- **缺失指示列**在插补的同时额外增加一列二元（$0/1$）标志，记录每个条目原本*是否*缺失，使模型能够利用带有信息量的缺失模式（例如未填写房间数的情况主要出现在豪宅中），代价是每插补一列就多增加一个特征。

<figure class="markdown-illustration" id="fig-pandas-missing">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.2: 在 NumRooms 前四行上处理缺失房间数的三种方式。删除法直接丢弃该行；插补法填入七条观测值的均值 \(23/7 \approx 3.29\)；缺失指示列在填入同一均值的同时增加一列记录缺失位置。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-missing.svg" width="513" height="465" alt="图 1.2.2: 在 NumRooms 前四行上处理缺失房间数的三种方式。删除法直接丢弃该行；插补法填入七条观测值的均值 \(23/7 \approx 3.29\)；缺失指示列在填入同一均值的同时增加一列记录缺失位置。"></div>

<figcaption id="fig-pandas-missing-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.2: 在 `NumRooms` 前四行上处理缺失房间数的三种方式。删除法直接丢弃该行；插补法填入七条观测值的均值 $23/7 \approx 3.29$；缺失指示列在填入同一均值的同时增加一列记录缺失位置。

</figcaption>

</figure>

在我们这张十户住宅表上，按行删除（`inputs.dropna()`）几乎剩不下多少数据：

```python
len(inputs.dropna()), len(inputs)
```

```text
(4, 10)
```

丢弃不完整行会舍弃 $10$ 套房屋中的 $6$ 套（占整个数据集的 $60\%$），因此我们改用插补法。调用 `inputs.fillna(inputs.mean(numeric_only=True))` 会用每列观测值的均值替换所有数值型 `NaN`（存在离群点拉偏均值时则宜改用中位数），同时将文本列 `RoofType` 留待下一步类别编码处理：

```python
inputs = inputs.fillna(inputs.mean(numeric_only=True))
inputs
```

```text
   NumRooms RoofType  Area
0  3.000000    Slate  1500
1  3.285714     Tile  2100
2  2.000000      NaN   850
3  4.000000    Slate  1940
4  3.285714      NaN  1200
5  3.000000     Tile  1650
6  5.000000    Slate  2600
7  2.000000      NaN   900
8  3.285714     Tile  1750
9  4.000000      NaN  2050
```

现在第 $1$、$4$、$8$ 行的值均为 $23/7 \approx 3.285714$，即七条观测房间数的平均值。现实中没有哪套房子有 $3.29$ 间房；插补均值只是一个中性的统计占位值。

### 1.2.2.2 类别特征<span id="类别特征"></span>

若将缺失项本身视为一种独立状态，`RoofType` 可分为三个无序类别：`Slate`、`Tile` 与 `NaN`。如果直接赋以单个整数编码（如 $\textrm{Slate} = 0$、$\textrm{Tile} = 1$、$\textrm{missing} = 2$），就会迫使特征的任意线性组合把 `Tile` 当作介于 `Slate` 与未记录屋顶正中间的取值，从而强加了人为的度量与顺序。

*独热编码*（*哑变量编码*）通过将 $k$ 类别列替换为 $k$ 个二元（$0/1$）指示列来规避这一陷阱：当前所属类别对应位置设为 $1.0$，其余 $k - 1$ 个位置设为 $0.0$。在 `pandas` 中，`pd.get_dummies` 会对所有字符串/类别列编码，同时保持数值列不变；`dummy_na=True` 会显式添加 `RoofType_nan` 缺失指示列，`dtype=float` 则以 $0.0/1.0$ 浮点数而非布尔值存储：

```python
inputs = pd.get_dummies(inputs, dummy_na=True, dtype=float)
inputs
```

```text
   NumRooms  Area  RoofType_Slate  RoofType_Tile  RoofType_nan
0  3.000000  1500             1.0            0.0           0.0
1  3.285714  2100             0.0            1.0           0.0
2  2.000000   850             0.0            0.0           1.0
3  4.000000  1940             1.0            0.0           0.0
4  3.285714  1200             0.0            0.0           1.0
5  3.000000  1650             0.0            1.0           0.0
6  5.000000  2600             1.0            0.0           0.0
7  2.000000   900             0.0            0.0           1.0
8  3.285714  1750             0.0            1.0           0.0
9  4.000000  2050             0.0            0.0           1.0
```

在每一行中，`RoofType_Slate`、`RoofType_Tile` 和 `RoofType_nan` 之和恒为 $1.0$（配合截距偏置项时其中一列是冗余的；同样，不含缺失值的二元列只需一个 $0/1$ 指示列即可）。独热编码适合类别数量适中的列；而对于拥有数万个类别的列（如邮政编码、用户 ID 或词表中的词语），则会改为映射到紧凑的可学习*嵌入*（[8.4 节](https://zh.d2l.ai/chapter_recurrent-neural-networks/rnn.html)）。

## 1.2.3 缩放与转换<span id="缩放与转换"></span>

### 1.2.3.1 标准化<span id="标准化"></span>

尽管 `inputs` 中的每一列现在都是数值，但 `NumRooms` 和 `Area` 处于不可通约的度量尺度上：在原始单位下，相差 $2$ 间房在数值上比相差 $3$ 平方英尺还小。未缩放的面积会主导欧几里得距离和权重惩罚；而且正如我们将在 [2.3 节](https://zh.d2l.ai/chapter_linear-regression/linear-regression-scratch.html) 和 [第 9 章](https://zh.d2l.ai/chapter_optimization/index.html) 中看到的，跨越多个数量级的尺度差异会把损失曲面拉成狭长的山谷，拖慢梯度下降的收敛速度。

*标准化*（*Z-分数规范化*）通过将每个条目 $x$ 映射为以下形式，使连续特征处于共同尺度上：

<span id="eq-pandas-auto-1"></span>

```math
\frac{x - \mu}{\sigma}, \tag{1.2.1}
```

其中 $\mu$ 是该列的样本均值，$\sigma = \sqrt{\frac{1}{n-1}\sum_{i=1}^n (x_i - \mu)^2}$ 是其样本标准差（贝塞尔校正的 $n - 1$ 分母将在 [1.6 节](06-probability-and-statistics.md) 中推导）。每个标准化后的列都具有均值 $0$ 和标准差 $1$，无论面积原本以平方英尺还是平方米记录，都统一以无量纲的标准差倍数来度量观测值。由于独热指示列已经位于 $\{0, 1\}$ 中，我们只标准化 `['NumRooms', 'Area']`：

```python
numerical = ['NumRooms', 'Area']
mu, sigma = inputs[numerical].mean(), inputs[numerical].std()
inputs[numerical] = (inputs[numerical] - mu) / sigma
inputs
```

```text
   NumRooms      Area  RoofType_Slate  RoofType_Tile  RoofType_nan
0 -0.314485 -0.276769             1.0            0.0           0.0
1  0.000000  0.801551             0.0            1.0           0.0
2 -1.415185 -1.444949             0.0            0.0           1.0
3  0.786214  0.513999             1.0            0.0           0.0
4  0.000000 -0.815929             0.0            0.0           1.0
5 -0.314485 -0.007189             0.0            1.0           0.0
6  1.886913  1.700151             1.0            0.0           0.0
7 -1.415185 -1.355089             0.0            0.0           1.0
8  0.000000  0.172531             0.0            1.0           0.0
9  0.786214  0.711691             0.0            0.0           1.0
```

第 $6$ 行（$5$ 间房、$2{,}600$ 平方英尺）现在变为 $(1.89, 1.70)$，在两个维度上都高出均值约 $1.7$ 到 $1.9$ 个标准差；而第 $1$、$4$、$8$ 行中经过均值插补的房间数则恰好位于 $0.0$。注意 [图 1.2.3](#fig-pandas-imputation-spread) 所揭示的副作用：把三个插补行放在 $\mu$ 处对 $\sigma$ 的分子贡献为零，却将 $n$ 从 $7$ 增大到了 $10$，结果使房间数的标准差从 $1.11$ 缩小到 $0.91$，并拉大了观测样本的 $z$-分数（例如第 $6$ 行从 $1.54$ 升至 $1.89$）。

<figure class="markdown-illustration" id="fig-pandas-imputation-spread">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.3: 均值插补前后的房间数分布。三个插补值（橙色）全部落在七个观测值的均值 \(\mu\) 处，因此该列的离散程度小于原始观测数据：其标准差从 \(1.11\) 降至 \(0.91\)。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-imputation-spread.svg" width="592" height="186" alt="图 1.2.3: 均值插补前后的房间数分布。三个插补值（橙色）全部落在七个观测值的均值 \(\mu\) 处，因此该列的离散程度小于原始观测数据：其标准差从 \(1.11\) 降至 \(0.91\)。"></div>

<figcaption id="fig-pandas-imputation-spread-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.3: 均值插补前后的房间数分布。三个插补值（橙色）全部落在七个观测值的均值 $\mu$ 处，因此该列的离散程度小于原始观测数据：其标准差从 $1.11$ 降至 $0.91$。

</figcaption>

</figure>

每当数据集划分为*训练集*和*测试集*时，有一条方法论原则至关重要：**所有预处理统计量——包括插补均值或中位数、类别词表以及标准化参数 $(\mu, \sigma)$——都必须仅在训练集上拟合**，再原封不动地应用到测试集上（[图 1.2.4](#fig-pandas-leakage)）。在合并后的数据集上拟合统计量会将留出测试集的信息泄漏到训练过程中（*数据泄漏*），从而虚高测试得分；我们将在 [4.7 节](https://zh.d2l.ai/chapter_multilayer-perceptrons/kaggle-house-price.html) 的完整房价基准上严格执行这一原则（另见练习 4）。

<figure class="markdown-illustration" id="fig-pandas-leakage">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.4: 拟合与划分的顺序。（a）在全部行上拟合的统计量已经见过测试集，因此测试得分偏于乐观。（b）仅在训练集上拟合统计量并原样应用于两个划分，测试集才能保持真正未见。" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-leakage-split.svg" width="550" height="262" alt="图 1.2.4: 拟合与划分的顺序。（a）在全部行上拟合的统计量已经见过测试集，因此测试得分偏于乐观。（b）仅在训练集上拟合统计量并原样应用于两个划分，测试集才能保持真正未见。"></div>

<figcaption id="fig-pandas-leakage-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.4: 拟合与划分的顺序。（a）在全部行上拟合的统计量已经见过测试集，因此测试得分偏于乐观。（b）仅在训练集上拟合统计量并原样应用于两个划分，测试集才能保持真正未见。

</figcaption>

</figure>

### 1.2.3.2 转换为张量<span id="转换为张量"></span>

最后，`.to_numpy(dtype='float32')` 将清洗后的各列提取为连续的 32 位浮点 NumPy 数组（从 pandas 默认的 `float64` 向下转换），随时可以传给框架的张量构造函数（[1.1 节](01-data-manipulation.md)）：

```python
X = torch.tensor(inputs.to_numpy(dtype='float32'))
y = torch.tensor(targets.to_numpy(dtype='float32'))
X.shape, X.dtype, y.shape, y.dtype
```

```text
(torch.Size([10, 5]), torch.float32, torch.Size([10]), torch.float32)
```

特征矩阵 `X` 的形状为 `(10, 5)`（$10$ 套房屋，对应 $2$ 个标准化数值特征加 $3$ 个屋顶类型指示列），目标向量 `y` 的形状为 `(10,)`，两者均为 `float32`。生产级流水线在此之前往往还需要连接多张关系表，并排查损坏记录或哨兵编码（例如用 `-9999` 表示未知坐标）；一旦组装成设计矩阵 $\mathbf{X}$，数据便进入下一节的线性代数运算。

## 1.2.4 小结<span id="小结"></span>

真实世界的表格数据集几乎总是包含缺失值、类别型文本字段以及尺度迥异的数值列，而神经网络需要干净的 `float32` 张量。借助 `pandas`，我们用 `read_csv` 将 CSV 文件加载为 DataFrame，用 `info()` 和 `describe()` 检查列类型、缺失值计数与取值分布，并在一开始就把目标列与输入特征分离开来。缺失值可通过删除、插补（例如用训练集均值或中位数填补数值空缺）或缺失指示列处理。无序类别列通过独热编码（`get_dummies`）转换为二元（$0/1$）指示列，以避免捏造数值顺序；连续数值列则利用仅在训练集上计算的统计量标准化为零均值和单位方差（$x \mapsto (x - \mu)/\sigma$）。最后，`.to_numpy(dtype='float32')` 将清洗后的 DataFrame 直接桥接到深度学习框架张量。

## 1.2.5 练习<span id="练习"></span>

1. \[code\] **按列名选取与按位置选取**。本节使用 `data.iloc[:, :3]` 和 `data.iloc[:, 3]` 按整数位置将 `data` 拆分为特征和目标。假设新版 `house_tiny.csv` 在 `Area` 和 `Price` 之间插入了一列 `YearBuilt`。

   1. 在更新后的文件上，按位置切分 `data.iloc[:, :3]` 和 `data.iloc[:, 3]` 分别会把哪些列放进 `inputs` 和 `targets`？本节后续代码是否会抛出异常，还是流水线会在悄无声息中训练模型去预测错误的目标？
   2. 改用列名重写特征/目标拆分（例如使用 `data['Price']` 和 `data.drop(...)`），使 `targets` 始终提取 `Price`、`inputs` 保留其余所有列，而不受列顺序或新增特征影响。详情可查阅 pandas 用户指南中的[数据索引与选取](https://pandas.pydata.org/docs/user_guide/indexing.html)。
2. \[code\] **比较插补策略**。分别采用三种方案插补 `NumRooms` 中的缺失项：（i）均值插补；（ii）中位数插补；（iii）均值插补并附加二元指示列 `NumRooms_isna`。

   1. 分别计算均值插补和中位数插补后 `NumRooms` 列的样本均值和样本标准差，与原本 $7$ 条观测值的均值和标准差对比，并解释标准差为何朝该方向变化。
   2. 假设在更大的房地产数据集中，`NumRooms` 未记录的情况主要发生在豪华宅邸中。仅使用均值插补时，模型为这些豪宅看到的房间数是多少？解释线性模型（将输入列的加权和加上偏置作为房价预测值）如何利用额外的 `NumRooms_isna` 指示列来补偿这种系统性低估。
   3. 清晰陈述这三种处理方式（删除、单独均值插补、插补加指示列）各自对数据缺失机制所作的统计假设。

   *改编自 Kaggle Learn，[Intermediate Machine Learning](https://www.kaggle.com/learn/intermediate-machine-learning)，练习 2。*
3. **高基数类别特征**。独热编码会将包含 $k$ 个不同类别的列展开为 $k$ 个二元列（启用 `dummy_na=True` 时为 $k + 1$ 列）。

   1. 假设一张包含 $n = 10^6$ 套房屋的表格里有一列 `ZipCode`，含 $k = 10^4$ 个不同邮政编码且无缺失值。计算若以 64 位浮点数（`float64`）稠密存储所得独热编码矩阵需要多少 GB 内存，并指出其非零元素占比。
   2. 假设该表还包含一列 `ListingID`，为每一行分配了唯一的标识符字符串。比较处理 `ListingID` 的三种方案：（i）独热编码；（ii）将每个 ID 映射到可学习的嵌入向量；（iii）直接丢弃该列。在每种方案下，模型从 `ListingID` 中学到的内容能否泛化到 `ListingID` 从未在训练集中出现过的新挂牌房屋？应当选择哪一种方案？

   *改编自 Kaggle Learn，[Intermediate Machine Learning](https://www.kaggle.com/learn/intermediate-machine-learning)，练习 3。*
4. \[code\] **量化数据泄漏**。正文中我们在全部 $10$ 行上计算样本均值和标准差，来插补 `NumRooms` 缺失值并标准化 `NumRooms` 和 `Area`。现在将 `data` 划分为前 $8$ 行构成的训练集（`data.iloc[:8]`）和后 $2$ 行构成的测试集（`data.iloc[8:]`）。

   1. 重新运行预处理流水线，使插补均值与标准化参数（$\mu$ 和 $\sigma$）*仅在 $8$ 个训练行上计算*，然后原样用这组训练参数插补并标准化训练集和测试集。将所得的标准化测试行与使用全部 $10$ 行计算 $\mu$ 和 $\sigma$ 时的结果进行对比。
   2. 精确解释在全表处理方案中，关于留出测试房屋的哪些信息泄漏进了训练特征。
   3. 假设某个类别或数值特征在所有训练行中恰好取常数值（因此训练标准差 $\sigma = 0$），但在测试行中发生变化。仅用训练集参数的标准化公式 $(x - \mu)/\sigma$ 在训练集和测试集上会产生什么结果？稳健的预处理流水线应如何处理零方差特征？

[讨论](https://d2l.discourse.group/t/1750)

<details>

<summary>参考文献</summary>

<span id="ref-McKinney.2010"></span>McKinney, Wes. 2010年. 《Data Structures for Statistical Computing in Python》. *Proceedings of the 9th Python in Science Conference*, 56～61. [https://doi.org/10.25080/Majora-92bf1922-00a](https://doi.org/10.25080/Majora-92bf1922-00a).

</details>

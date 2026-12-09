---
title: 数据预处理
date: 2026-12-03
order: 2
---

# 数据预处理<span id="sec-pandas"></span>

**本节把一张房屋成交表整理成房价预测要用的两个张量。** 示例表里有十套房。我们用房间数（`NumRooms`）、屋顶材料（`RoofType`）和室内面积（`Area`，单位为平方英尺）作为特征（features），处理后放进张量 `X`。售价（`Price`，单位为美元）是要预测的目标（target），单独放进张量 `y`。`X` 的每一行和 `y` 中同一位置的售价对应同一套房。

原始数据保存在逗号分隔值（CSV）文件里。用 pandas 读取后，得到一张有列名的二维表格（DataFrame）。[pandas 的 `read_csv` 文档](https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html) · [McKinney（2010）](#ref-McKinney.2010)

分出售价列后，其余三列还要处理下面几种情况。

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

## 加载与检查<span id="121-加载与检查"></span>

### CSV 文件<span id="1211-csv-文件"></span>

**这份 CSV 的第一行是列名，后面每行记录一套房。** 例如 `,Tile,2100,290000` 的第一个字段空着，表示这套房的房间数没有记录。

从前面的导入开始，在同一个 Notebook 里依次运行各个代码块。读表后的 `data` 写在单元末尾，用来显示读出的表格。下面把示例写到 `../data/house_tiny.csv`，也就是当前工作目录上一级的 `data` 目录。同名文件若已存在，这一步会覆盖它。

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

`pd.read_csv(data_file)` 把文件读成 `DataFrame`，赋给 `data`。这次读取用首行作列名，给十条记录生成从 `0` 到 `9` 的行索引。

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

按默认设置读取时，pandas 会把空字段和 `NA` 等标记识别为缺失值。本例用 `NaN`（Not a Number）显示这些空缺。刚才的 `,Tile,2100,290000` 位于索引 `1`，它的 `NumRooms` 就显示为 `NaN`。

### 数据类型与汇总统计<span id="1212-数据类型与汇总统计"></span>

**先用 `info()` 检查哪些列有缺失，以及各列读成了什么类型。** `Non-Null Count` 是各列的非缺失项数，`Dtype` 是各列的数据类型。

```python
data.info(memory_usage=False)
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
```

用总行数减去非缺失项数，就能算出缺失项数。十行里，`NumRooms` 有七项记录，因此缺三项。`RoofType` 有六项记录，因此缺四项。`Area` 和 `Price` 每行都有值。

默认推断类型时，pandas 用 `float64` 同时存放 `NumRooms` 的房间数和 `NaN`。所以 CSV 里的 `3` 在表中显示为 `3.0`。本例使用 pandas 3.1.2，`RoofType` 显示为 `str`，较早版本可能显示为 `object`。

**再用 `describe()` 查看数值列的统计量。** 对这张表，它默认汇总 `NumRooms`、`Area` 和 `Price`，计算时跳过各列的缺失值。输出包括观测数 `count`、均值 `mean`、样本标准差 `std`、最小值、四分位数与最大值。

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

`NumRooms` 的均值约为 3.29，来自七条已有记录。后面会用这个均值填上房间数的三个空缺。看 `min` 和 `max`，房间数在 2 到 5 之间，面积在 850 到 2,600 平方英尺之间，售价在 127,500 到 375,000 美元之间。

### 分离输入与目标<span id="1213-分离输入与目标"></span>

**把前三列特征放进 `inputs`，把售价 `Price` 单独放进 `targets`。** 后续的填补、编码和标准化都在 `inputs` 上进行。

```python
inputs = data.iloc[:, :3]
targets = data.iloc[:, 3]
```

从分列后的两份结果各取前两行，就能和前面读出的表逐行对照。

| 行索引 | `inputs`（`NumRooms`、`RoofType`、`Area`） | `targets`（`Price`） |
| ---: | --- | ---: |
| `0` | `3.0`、`Slate`、`1500` | `210000` |
| `1` | `NaN`、`Tile`、`2100` | `290000` |

`data.iloc[行, 列]` 的逗号前选行，逗号后选列。两处逗号前的 `:` 都取全部十行。列位置从 `0` 开始，`:3` 选位置 `0`、`1`、`2` 的三列，`3` 单独选位置 `3` 的售价列。

两边的索引 `0` 指向同一套房，左边是它的三项特征，右边的 `210000` 是它的售价。完整的 `inputs` 是十行三列的 `DataFrame`，形状为 `(10, 3)`。`targets` 每个行索引对应一个售价，是形状为 `(10,)` 的一维序列（Series）。

按位置取售价依赖 `Price` 在第四列。如果把 `Area` 和 `Price` 对调，`data.iloc[:, 3]` 就会取到 `Area`，索引 `0` 对应的值是 `1500`。按列名可以用 `data['Price']` 取售价，用 `data.drop(columns='Price')` 取其余列。

## 清洗与编码<span id="122-清洗与编码"></span>

### 缺失值<span id="1221-缺失值"></span>

**先数出各个特征列的缺失值。** 对 `inputs` 调用 `isna()`，空缺的位置标为 `True`。`sum()` 再按列加总，每个 `True` 计为 `1`。

```python
inputs.isna().sum()
```

```text
NumRooms    3
RoofType    4
Area        0
dtype: int64
```

房间数缺三项，屋顶材料缺四项。沿着图中的索引 `1`，可以对照三种做法会怎样处理这套房缺少的房间数。[图 1.2.2](#fig-pandas-missing)

- **删除缺失行。** 直接舍弃有空缺的记录。如果小户型更容易漏填房间数，删行可能降低它们在留存样本中的占比。
- **均值填补。** 用已有房间数的均值填上空缺，保留所有房屋记录。这也叫均值插补（mean imputation）。如果少数极端值明显拉动了均值，可以考虑用中位数填补。
- **填补并加缺失指示列。** 填补前先记下房间数是否缺失，再把这项记录作为一列特征。原本缺失记为 `1`，已有记录记为 `0`。这样模型可以把记录是否缺失也用作预测房价的信息。

<figure class="markdown-illustration" id="fig-pandas-missing">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.2 缺失房间数处理对照" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-missing.svg" width="700" height="234" alt="按索引 0 到 3 对照三种做法。索引 1 缺少房间数。删行会移除这条记录，均值填补会写入约 3.29，填补并加指示列会再把原本缺失标为 1，其余标为 0。均值取自全表七条已记录的房间数。"></div>

<p class="markdown-illustration-hint">横向滚动可查看三种做法的对照。</p>

<figcaption id="fig-pandas-missing-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.2 处理缺失房间数的三种做法。图中展示 `NumRooms` 的索引 `0` 到 `3`。填补值 $23/7 \approx 3.29$ 来自全表七条已记录的房间数。指示列用 `1` 标记原本缺失，用 `0` 标记已有记录。

</figcaption>

</figure>

图中根据房间数判断删哪一行。对整张特征表调用 `inputs.dropna()` 时，任一特征缺失都会使该行从结果中删去。下面两个数依次是试删后的行数、原表的行数。

```python
len(inputs.dropna()), len(inputs)
```

```text
(4, 10)
```

删行会少六套房，所以示例保留原来的十行，先填补缺失的房间数。`mean(numeric_only=True)` 分别计算 `NumRooms` 和 `Area` 的均值。`fillna()` 按列名把均值填进对应的空缺。这张表的数值列里只有 `NumRooms` 有空缺，文本列 `RoofType` 的空缺留到下一步编码。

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

看索引 `4` 这套房。它的房间数和屋顶材料原本都缺失。填补后，房间数用七条已有记录的均值 $23/7 \approx 3.285714$ 表示，屋顶材料一格仍是 `NaN`。索引 `1`、`8` 的房间数也填入同一个值。

这三个填充值都落在均值处。只看七条已有记录时，房间数的样本标准差约为 1.11。加上三个填充值后，样本标准差约为 0.91。

### 类别特征<span id="1222-类别特征"></span>

**用三列记录屋顶的三种状态。** `RoofType` 中记录了 `Slate` 和 `Tile`，这里把未记录的情况作为第三种状态。把三种状态的编号 `0`、`1`、`2` 当作同一个数值特征时，编号的顺序和间距会参与计算。独热编码为每种状态各设一列，每行在对应的列填 `1`，其余两列填 `0`。

本例中，`pd.get_dummies` 展开文本列 `RoofType`。`dummy_na=True` 加入 `RoofType_nan`，用来标记屋顶材料未记录的行。`dtype=float` 把指示值存为浮点数 `0.0` 和 `1.0`。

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

再看索引 `4`。这套房的房间数已填成 `3.285714`，屋顶材料原本缺失，所以 `RoofType_Slate`、`RoofType_Tile` 和 `RoofType_nan` 依次是 `0.0`、`0.0`、`1.0`。把三个指示值相加，可以核对每行是否只标出一种状态，合计应为 `1.0`。此时 `inputs` 有十行五列，两列保存房间数和面积，三列记录屋顶状态。

类别很多时，也可以为每种类别学一个嵌入向量（embedding）。[原书 8.4 节的词元嵌入](https://zh.d2l.ai/chapter_recurrent-neural-networks/rnn.html)

## 缩放与转换<span id="123-缩放与转换"></span>

### 标准化<span id="1231-标准化"></span>

**用各列自己的标准差来衡量数值差异。** 前面两套同为 `Slate` 屋顶的房屋相差 2 间房和 1,100 平方英尺。直接用这两列原始数值计算欧氏距离，面积差的平方几乎占据整个平方和。

特征尺度也会影响带权重惩罚的线性模型。特征换单位时，表示同一预测贡献所需的权重随之改变，按权重大小计算的惩罚也可能改变。[原书 2.3 节的线性回归实现](https://zh.d2l.ai/chapter_linear-regression/linear-regression-scratch.html) · [原书第 9 章的优化算法](https://zh.d2l.ai/chapter_optimization/index.html)

对一列做标准化时，先从取值 $x$ 减去本列均值，再除以本列的样本标准差，得到 Z 分数（z-score）。

<span id="eq-pandas-auto-1"></span>

```math
\frac{x - \mu}{\sigma}, \tag{1.2.1}
```

其中 $\mu$ 是该列参与计算的 $n$ 个值的均值，$\sigma = \sqrt{\frac{1}{n-1}\sum_{i=1}^n (x_i - \mu)^2}$ 是样本标准差。`pandas` 的 `std()` 默认用 $n-1$ 作分母。按这个公式做标准化需要至少两个有效值，且 $\sigma > 0$。[方差与贝塞尔校正](06-probability-and-statistics.md#方差与独立变量之和)

下面用填补后的十行演示计算。`NumRooms` 和 `Area` 各自计算均值和标准差，三个屋顶指示列用 `0/1` 表示状态。对参与计算参数的同一批值做标准化，再按相同的 $n-1$ 口径检查，均值约为 $0$，样本标准差约为 $1$。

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

看索引 `6` 这套房。`NumRooms` 原来是 `5`，本列均值约为 `3.2857`，样本标准差约为 `0.9085`，代入得到 $(5 - 3.2857)/0.9085 \approx 1.887$。它的面积是 2,600 平方英尺，用 `Area` 自己的均值和标准差换算后约为 `1.70`。索引 `1`、`4`、`8` 的房间数都填在均值处，减去均值后得到 `0`。

填入的三个房间数都等于原均值。填补前后，均值和各值与均值之差的平方和都相同。分母从 $7-1=6$ 变成 $10-1=9$，样本标准差从约 `1.11` 降到 `0.91`。索引 `6` 的房间数仍然用 $5-\mu$ 作分子，除以较小的标准差后，Z 分数从约 `1.54` 升到 `1.89`。[图 1.2.3](#fig-pandas-imputation-spread)

<figure class="markdown-illustration" id="fig-pandas-imputation-spread">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.3 均值填补前后的房间数分布" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-imputation-spread.svg" width="700" height="212" alt="上排是七个已有房间数，2、3、4 各出现两次，5 出现一次。下排在同一刻度上增加三个约为 3.29 的填补值。样本标准差由 1.11 降为 0.91。"></div>

<p class="markdown-illustration-hint">横向滚动可查看房间数的完整分布。</p>

<figcaption id="fig-pandas-imputation-spread-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.3 均值填补前后的房间数分布。圆点是已有记录，三个菱形是填入的同一个均值。两排共用房间数刻度，右侧是各自的样本标准差。

</figcaption>

</figure>

**做训练评估时，先划分数据，再用训练集拟合预处理参数。** 拟合（fit）指从数据中确定填补值、类别列表和标准化参数。变换（transform）指用这组参数处理数据。用训练集得到的同一组参数，分别变换训练集、验证集和测试集。[图 1.2.4](#fig-pandas-leakage)

以这张表的面积列为例。如果以前八行作训练，面积均值是 1,592.5 平方英尺。如果把后两条测试行也算进去，均值会变成 1,654 平方英尺。这样一来，训练行的换算也受了测试行的影响。这叫数据泄漏（data leakage），可能使测试得分过于乐观。[原书 4.7.2 节的无泄漏预处理](https://zh.d2l.ai/chapter_multilayer-perceptrons/kaggle-house-price.html)

<figure class="markdown-illustration" id="fig-pandas-leakage">

<div class="markdown-illustration-scroll" role="region" aria-label="图 1.2.4 预处理中的拟合和变换" tabindex="0"><img src="/assets/notes/deep-learning/preliminaries-2026/pandas-leakage-split.svg" width="780" height="300" alt="上图把训练行和测试行都用于拟合均值和标准差，下图只用训练行拟合。两种流程的变换步骤都接收两组原始数据和该流程拟合的参数，分别输出标准化的训练行和测试行。"></div>

<p class="markdown-illustration-hint">横向滚动可查看两条流程的完整对照。</p>

<figcaption id="fig-pandas-leakage-caption-0ceaefa1-69ba-4598-a22c-09a6ac19f8ca">

图 1.2.4 拟合和变换使用的数据。上方的全表拟合把测试信息带进参数。下方只用训练行求参数。虚线传递参数，实线传递数据。每种流程中，训练行和测试行共用该流程得到的参数，分别完成标准化。

</figcaption>

</figure>

### 转换为张量<span id="1232-转换为张量"></span>

**先转成 NumPy 数组，再构造 PyTorch 张量。** `to_numpy(dtype='float32')` 为特征表和售价序列各生成一个 `float32` 数组。这里售价 `Price` 原来是 `int64`，它也按指定类型转换。`torch.tensor()` 复制数组的数据来创建张量。[NumPy 数组与张量](01-data-manipulation.md#1142-转换为其他-python-对象)

```python
X = torch.tensor(inputs.to_numpy(dtype='float32'))
y = torch.tensor(targets.to_numpy(dtype='float32'))
X.shape, X.dtype, y.shape, y.dtype
```

```text
(torch.Size([10, 5]), torch.float32, torch.Size([10]), torch.float32)
```

`X` 的形状是 `(10, 5)`，每行有两个标准化数值和三个屋顶状态指示值。`y` 的形状是 `(10,)`，每套房对应一个售价。沿着刚才的索引 `6`，`X[6]` 给出这套房的五个特征，`y[6]` 给出它的售价 `375000`。接下来的线性代数运算就用这种矩阵和向量来表示成批的数据。[线性代数](03-linear-algebra.md)

## 小结<span id="124-小结"></span>

读入 CSV 后，先检查列类型、缺失项和数值范围，再把售价 `Price` 单独取出。房间数的空缺用已有记录的均值填补。对屋顶材料做独热编码，`Slate`、`Tile` 和未记录的情况各占一列。最后分别标准化房间数和面积。

把这十套房的特征和售价分别转成 `float32` 的 NumPy 数组，再用 `torch.tensor()` 构造张量 `X` 和 `y`。`X` 的形状是 `(10, 5)`，每行有标准化后的房间数和面积，以及三个屋顶指示值。`y` 的形状是 `(10,)`，`X` 的每一行和 `y` 中同一位置的售价对应同一套房。若在填补前另加一列特征来记录房间数是否缺失，`X` 的形状就会变为 `(10, 6)`。

做训练评估时，先划分数据。填补值、类别列表和标准化参数都只用训练集确定，再用这组参数分别变换训练集、验证集和测试集。

## 参考资料

- <span id="ref-McKinney.2010"></span>[用 Python 进行统计计算的数据结构（McKinney，2010）](https://proceedings.scipy.org/articles/Majora-92bf1922-00a.pdf#page=1)

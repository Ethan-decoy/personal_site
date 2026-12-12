# 素材来源

本页记录本站资源的出处、署名和关键处理。页面呈现见[设计指南](DESIGN.md)，加载与预热见[图片加载](DESIGN.md#图片加载)。

## 资源接入

资源存放在 [public/assets/](../public/assets/)。添加或替换时核对文件名大小写、实际引用、尺寸与压缩结果，并在对应类别记录来源和处理方式。引用路径省略 `public/`。

| 使用位置 | 仓库中的写法 |
| --- | --- |
| [页面脚本](../src/pages/about-personal.tsx) | 用 `import.meta.env.BASE_URL` 拼接 `assets/…` |
| [HTML 入口](../index.html) | `%BASE_URL%assets/favicon.svg` |
| [样式表](../src/index.css) | `url("/assets/fonts/…")` |
| [笔记图组](notes-integration.md#重点提示与图组) | Markdown 或 HTML 引用 `/assets/notes/…` |

## 课程与教材

各书的版本、署名、许可与本站改动由随附记录维护。同步上游内容时一并核对相应文件。

- [Agents 课程来源与译稿说明](../public/assets/notes/agents/SOURCE.txt)
- [深度学习教材署名与许可](../public/assets/notes/deep-learning/NOTICE-D2L-ZH.txt)

## 笔记字体

笔记与关于页工作面共用 HarmonyOS Sans SC 的原版常规体与粗体。字体文件和许可同放在 `public/assets/fonts/harmonyos-sans-sc/`，文件保留原样。© 2021 Huawei Device Co., Ltd. [OpenHarmony 字体来源](https://github.com/openharmony/utils_system_resources/tree/4d96c1c7158103732b687e9ea47f4454f6df3ea4/fonts) · [字体许可](../public/assets/fonts/harmonyos-sans-sc/LICENSE.txt)

## 笔记题图

[题图目录](../public/assets/notes/bookplates/)按书目录名存放透明 WebP。登记方式见[书架信息](notes-integration.md#书架信息)。

[《Agents》](../public/assets/notes/bookplates/agents.webp)的题图由 OpenAI ImageGen 生成，以引言里的 Shakey 推箱子为题。单色钢笔线勾出架高的摄像头、轮式底盘和接触箱子的触杆。透明 WebP 随书架和总纲的主题墨色显示。[Shakey 馆藏资料](https://www.computerhistory.org/revolution/artifact/289/1229)

[《算法》](../public/assets/notes/bookplates/algorithms.webp)的题图取辗转相除法的矩形分割。将长为 15、宽为 9 的矩形按每轮余下部分的短边切出方块，依次得到一个边长为 9 的方块、一个边长为 6 的方块和两个边长为 3 的方块。最后一轮恰好填满余下的区域，方块边长 3 就是最大公因数。四块方片按算法结果绘制，用透明切缝和三档墨色区分各轮，导出为书架和总纲共用的 WebP 蒙版。[《LeetCode 101》· 公倍数与公因数](https://noworneverev.github.io/leetcode_101/mathematical-solutions/8-2-lcm-gcd/)

[C++](../public/assets/notes/bookplates/cpp.webp) 和 [Python](../public/assets/notes/bookplates/python.webp) 的题图采用各自语言标志的原始轮廓。C++ 的字母和加号用实墨，六边形的三个面以淡墨区分。Python 的双蛇沿用原稿的眼孔和间隙，以两档墨色区分蛇身。每种标志的明暗版本共用一枚透明蒙版。原稿见[标准 C++ 基金会](https://github.com/isocpp/logos/blob/master/cpp_logo.svg)和[Python 软件基金会](https://www.python.org/community/logos/)。

[《计算机视觉》](../public/assets/notes/bookplates/computer-vision.webp)的题图取自 Stanford University Computer Graphics Laboratory 发布的兔子原始距离扫描 `bunny/data/bun000.ply`。以第一个测点为起点，按三维欧氏距离做最远点采样，从 40,256 个实测坐标中选取 850 个，沿扫描坐标系的 Z 轴正交投影。墨点的深浅反映深度和由相邻测点估计的表面朝向。[斯坦福原始数据与署名说明](https://graphics.stanford.edu/data/3Dscanrep/)

[《高等数学》](../public/assets/notes/bookplates/higher-mathematics.webp)的题图是一段居中的正弦曲线，画出一个完整周期。两层阴影共用左端点，标出宽度分别为 $h$ 和 $h/2$ 的积分区间。短箭头表示右端点向左端点靠近。

[《深度学习》](../public/assets/notes/bookplates/deep-learning.webp)的题图取意于[旧稿《引言》](../src/notes/deep-learning/_shelved/zh-v2/01-introduction/01-introduction.md)对表示学习的说明，用两层卷积表现局部线索的逐层组合。两层都使用 `3 × 3` 卷积核，步幅为 1，无填充。左侧加深的九格对应中间特征图的中心一格，中间九格再共同产生右侧的一个输出。这个输出在原输入上的感受野是 `5 × 5`。

[《随笔》](../public/assets/notes/bookplates/essays.webp)的题图是一页略微倾斜的手稿。题字「留心各样的事情，多看看」在逗号后换行，沿用页面底色与主题墨色。[鲁迅《答北斗杂志社问》原文](https://zh.wikisource.org/zh-hans/答北斗雜誌社問)

[《哲学》](../public/assets/notes/bookplates/philosophy.webp)的题图以雅典科学院前的苏格拉底坐像为参考，用单色钢笔线重绘。人物托腮而坐，长袍覆膝，双足和石椅完整入画。从头顶到石座底边约占题图区高度的四分之三，小像等比居中。[参考照片《The Academy of Athens》，Sébastien Bertrand](https://commons.wikimedia.org/wiki/File:The_Academy_of_Athens.jpg) · [照片许可 CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 关于页海报

[海报清单](../src/pages/about-personal.tsx)维护页面引用、尺寸与原图地址。布局和顺序见[关于页](DESIGN.md#关于页)。

| 站内海报 | 来源与处理 |
| --- | --- |
| [Rainbow Six Siege](../public/assets/favorites/games/rainbow-six-siege-key-art.webp) | Ubisoft Montréal 主视觉，原图地址见海报清单 |
| [Rick and Morty](../public/assets/favorites/series-rick-and-morty.webp) | [Adult Swim 官方作品页](https://www.adultswim.com/rick-and-morty)的横向主视觉，压缩为 WebP |
| [Just Because!](../public/assets/favorites/series-just-because.webp) | [官方网站](https://justbecause.jp/)的站台主视觉，压缩为 WebP |
| [Modern Family](../public/assets/favorites/series-modern-family.jpg) | 沿用仓库最初的阶梯群像海报 |

## 项目标志

[QuestBranch 内联标志](../src/pages/projects.tsx)使用浅色深玉绿 `#156146`、深色亮玉绿 `#55e9b0`。两版保持透明背景。颜色来源见[图标导出脚本](https://github.com/Ethan-decoy/QuestBranch/blob/main/scripts/export-app-icon.mjs)。

DSH 使用 [DeepSeek 鲸鱼标志](../public/assets/projects/deepseek-whale.svg)与 `#4D6BFE` 蓝色。[官方标志](https://github.com/deepseek-ai/DeepSeek-V2/blob/main/figures/logo.svg)

Try 使用项目 v1.0.0 的「跃点」标志，本地文件保留原始来源和 MIT 许可。[原标志](https://github.com/Ethan-decoy/Try/blob/v1.0.0/assets/app_icon.svg) · [本站资源](../public/assets/projects/try-app-icon.svg)

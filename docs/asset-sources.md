# 素材来源

记录站点字体、图像的来源与题图的关键处理。使用这些素材的页面约定见[设计指南](DESIGN.md)。

## 笔记字体

笔记随站点分发 HarmonyOS Sans SC 的原版常规体与粗体。字体文件和许可同放在 `public/assets/fonts/harmonyos-sans-sc/`，文件保留原样。© 2021 Huawei Device Co., Ltd. [OpenHarmony 字体来源](https://github.com/openharmony/utils_system_resources/tree/4d96c1c7158103732b687e9ea47f4454f6df3ea4/fonts) · [字体许可](../public/assets/fonts/harmonyos-sans-sc/LICENSE.txt)

## 笔记题图

题图位于 `public/assets/notes/bookplates/`。书架与书籍总纲共用同一份 WebP 资源。

C++ 和 Python 的题图采用各自语言标志的原始轮廓。C++ 的字母和加号用实墨，六边形的三个面以淡墨区分。Python 的双蛇沿用原稿的眼孔和间隙，以两档墨色区分蛇身。每种标志的明暗版本共用一枚透明蒙版。原稿见[标准 C++ 基金会](https://github.com/isocpp/logos/blob/master/cpp_logo.svg)和[Python 软件基金会](https://www.python.org/community/logos/)。

《计算机视觉》的题图取自 Stanford University Computer Graphics Laboratory 发布的兔子原始距离扫描 `bunny/data/bun000.ply`。以第一个测点为起点，按三维欧氏距离做最远点采样，从 40,256 个实测坐标中选取 850 个，沿扫描坐标系的 Z 轴正交投影。墨点的深浅反映深度和由相邻测点估计的表面朝向。[斯坦福原始数据与署名说明](https://graphics.stanford.edu/data/3Dscanrep/)

《高等数学》的题图是一段居中的正弦曲线，画出一个完整周期。两层阴影共用左端点，标出宽度分别为 $h$ 和 $h/2$ 的积分区间。短箭头表示右端点向左端点靠近。[积分基本定理与积分法](../src/notes/higher-mathematics/05-definite-integrals/02-fundamental-theorem-and-integration/_index.md)

《深度学习》的题图用两层卷积表现局部线索的逐层组合。两层都使用 `3 × 3` 卷积核，步幅为 1，无填充。左侧加深的九格对应中间特征图的中心一格，中间九格再共同产生右侧的一个输出。这个输出在原输入上的感受野是 `5 × 5`。[旧稿《引言》中的表示学习](../src/notes/deep-learning/_shelved/zh-v2/01-introduction/01-introduction.md#特点)

《随笔》的题图是一页略微倾斜的手稿。题字「留心各样的事情，多看看」在逗号后换行，沿用页面底色与主题墨色。[鲁迅《答北斗杂志社问》原文](https://zh.wikisource.org/zh-hans/答北斗雜誌社問)

《哲学》的题图以雅典科学院前的苏格拉底坐像为参考，用单色钢笔线重绘。人物托腮而坐，长袍覆膝，双足和石椅完整入画。从头顶到石座底边约占题图区高度的四分之三，小像等比居中。[参考照片《The Academy of Athens》，Sébastien Bertrand](https://commons.wikimedia.org/wiki/File:The_Academy_of_Athens.jpg) · [照片许可 CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 关于页海报

《Rainbow Six Siege》的主视觉署名 Ubisoft Montréal。原图地址与本地压缩图见[当前海报清单](../src/pages/about-personal.tsx)。

Rick and Morty 使用 [Adult Swim 官方作品页](https://www.adultswim.com/rick-and-morty)的横向主视觉，压缩为 `public/assets/favorites/series-rick-and-morty.webp`。Just Because! 使用[官方网站](https://justbecause.jp/)的站台主视觉，压缩为 `public/assets/favorites/series-just-because.webp`。Modern Family 复用仓库最初的阶梯群像海报 `public/assets/favorites/series-modern-family.jpg`。

## 项目标志

QuestBranch 的原标志使用浅色深玉绿 `#156146`、深色亮玉绿 `#55e9b0`。两版保持透明背景。颜色来源见[图标导出脚本](https://github.com/Ethan-decoy/QuestBranch/blob/main/scripts/export-app-icon.mjs)。

DSH 使用 DeepSeek 的原始鲸鱼标志与 `#4D6BFE` 蓝色，本地文件为 `public/assets/projects/deepseek-whale.svg`。[官方标志](https://github.com/deepseek-ai/DeepSeek-V2/blob/main/figures/logo.svg)

Try 使用项目 v1.0.0 的「跃点」标志，本地文件保留原始来源和 MIT 许可。[原标志](https://github.com/Ethan-decoy/Try/blob/v1.0.0/assets/app_icon.svg) · [本站资源](../public/assets/projects/try-app-icon.svg)

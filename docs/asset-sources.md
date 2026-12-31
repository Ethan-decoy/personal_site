# 素材来源

本页记录本站资源的出处、署名和关键处理。页面呈现见[设计指南](DESIGN.md)，加载与预热见[图片加载](DESIGN.md#图片加载)。

## 资源接入

公开素材放在 [public/assets/](../public/assets/)。添加或替换时核对文件名大小写、实际引用、尺寸与压缩结果，在对应类别记录出处和处理方式。引用路径省略 `public/`。

| 使用位置 | 仓库中的写法 |
| --- | --- |
| [页面脚本](../src/pages/about-personal.tsx) | 用 `import.meta.env.BASE_URL` 拼接 `assets/…` |
| [HTML 入口](../index.html) | `%BASE_URL%assets/favicon.svg` |
| [样式表](../src/index.css) | `url("/assets/fonts/…")` |
| [笔记图组](notes-integration.md#图组)与[配套资料](note-templates.md#课程资料) | 图片和资料链接从 `/assets/notes/…` 写起。[阅读器](../src/notes-renderer.tsx)按部署基础路径补齐图片 `src` 和链接 `href` |

### 公开范围与撤下

**放在 `public/` 里的文件会随站点发布，即使没有页面引用。** [Vite 构建](https://vite.dev/guide/assets.html#the-public-directory)会把这些文件复制到 `dist/`。将文章移入 `_drafts/` 只改变[笔记的公开范围](notes-integration.md#公开边界)。仅供内部使用的原图、草稿附件和取材记录留在书稿的 `_sources/` 等内部目录。

撤下或迁移篇目时，按原资源路径反查正文、索引、页面和独立课程资料。仍有公开引用或需要保留外链时，保留可访问地址并记录用途。确认只供内部使用后，将文件移出 `public/`，同步内部引用、来源记录与公开署名。构建后核对原路径和保留的入口。

## 课程与教材

各书的版本、署名、许可与本站改动由随附记录维护。同步上游内容时一并核对相应文件。

- [Agents 课程来源与译稿说明](../public/assets/notes/agents/SOURCE.txt)
- [深度学习教材署名与许可](../public/assets/notes/deep-learning/NOTICE-D2L-ZH.txt)

《深度学习》的 `introduction/`、`linear-networks/` 和 `preliminaries/` 仍在[公开资源目录](../public/assets/notes/deep-learning/)中。站内只查到内部稿引用，是否需要保留原有外链待核实。现行《预备知识》使用 `preliminaries-2026/`。

## 笔记字体

Inter 与 JetBrains Mono 由 [Fontsource 依赖](../package.json)提供，使用的字重见[全站样式](../src/index.css)。

笔记与关于页工作面共用 HarmonyOS Sans SC 的原版常规体与粗体。字体文件和许可同放在 `public/assets/fonts/harmonyos-sans-sc/`，文件保留原样。© 2021 Huawei Device Co., Ltd. [OpenHarmony 字体来源](https://github.com/openharmony/utils_system_resources/tree/4d96c1c7158103732b687e9ea47f4454f6df3ea4/fonts) · [字体许可](../public/assets/fonts/harmonyos-sans-sc/LICENSE.txt)

## 笔记题图

[题图目录](../public/assets/notes/bookplates/)按书目录名存放透明 WebP。登记方式见[书架信息](notes-integration.md#书架信息)。

[《Agents》](../public/assets/notes/bookplates/agents.webp)的题图「掌中城」由 OpenAI ImageGen 生成。单色线描勾出掌心托起的拱桥与穹顶，左侧尚未合拢的线条表现城市正在成形。原图等比缩小至 384 × 256 像素，导出为书架和总纲共用的透明 WebP 蒙版。

[《算法》](../public/assets/notes/bookplates/algorithms.webp)的题图取辗转相除法的矩形分割。将长为 15、宽为 9 的矩形按每轮余下部分的短边切出方块，依次得到一个边长为 9 的方块、一个边长为 6 的方块和两个边长为 3 的方块。最后一轮恰好填满余下的区域，方块边长 3 就是最大公因数。四块方片按算法结果绘制，用透明切缝和三档墨色区分各轮，导出为书架和总纲共用的 WebP 蒙版。[《LeetCode 101》· 公倍数与公因数](https://noworneverev.github.io/leetcode_101/mathematical-solutions/8-2-lcm-gcd/)

[C++](../public/assets/notes/bookplates/cpp.webp) 和 [Python](../public/assets/notes/bookplates/python.webp) 的题图采用各自语言标志的原始轮廓。C++ 的字母和加号用实墨，六边形的三个面以淡墨区分。Python 的双蛇沿用原稿的眼孔和间隙，以两档墨色区分蛇身。每种标志的明暗版本共用一枚透明蒙版。原稿见[标准 C++ 基金会](https://github.com/isocpp/logos/blob/master/cpp_logo.svg)和[Python 软件基金会](https://www.python.org/community/logos/)。

[《计算机视觉》](../public/assets/notes/bookplates/computer-vision.webp)的题图取自 Stanford University Computer Graphics Laboratory 发布的兔子原始距离扫描 `bunny/data/bun000.ply`。以第一个测点为起点，按三维欧氏距离做最远点采样，从 40,256 个实测坐标中选取 850 个，沿扫描坐标系的 Z 轴正交投影。墨点的深浅反映深度和由相邻测点估计的表面朝向。[斯坦福原始数据与署名说明](https://graphics.stanford.edu/data/3Dscanrep/)

[《计算结构》](../public/assets/notes/bookplates/computer-systems.webp)的题图以 [TI SN74LS283 四位二进制全加器](https://www.ti.com/product/SN74LS283)的 16 脚双列直插封装为原型。图中放大了硅片和键合线，用四组纹样示意内部电路。矢量原稿导出为书架和总纲共用的透明 WebP 蒙版。

[《高等数学》](../public/assets/notes/bookplates/higher-mathematics.webp)的题图是一段居中的正弦曲线，画出一个完整周期。两层阴影共用左端点，标出宽度分别为 $h$ 和 $h/2$ 的积分区间。短箭头表示右端点向左端点靠近。

[《深度学习》](../public/assets/notes/bookplates/deep-learning.webp)的题图「潜空间」取意于神经网络从数据中学到的表示。用参数方程绘制的 26 条闭合曲线交织成向左收束的曲面，中央的点按黄金角螺旋排布，以细线相连。矢量原稿导出为书架和总纲共用的透明 WebP 蒙版。

[《随笔》](../public/assets/notes/bookplates/essays.webp)的题图「行笔」用 18 道贝塞尔曲线叠出回转的笔势，收笔处散成墨点。矢量原稿导出为透明 WebP 蒙版，书架和总纲共用，随主题墨色显示。

[《哲学》](../public/assets/notes/bookplates/philosophy.webp)的题图以雅典科学院前的苏格拉底坐像为参考，用单色钢笔线重绘。人物托腮而坐，长袍覆膝，双足和石椅完整入画。从头顶到石座底边约占题图区高度的四分之三，小像等比居中。[参考照片《The Academy of Athens》，Sébastien Bertrand](https://commons.wikimedia.org/wiki/File:The_Academy_of_Athens.jpg) · [照片许可 CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

## 关于页海报

[生活面清单](../src/pages/about-personal.tsx)维护页面引用和影视海报尺寸。游戏海报的显示比例见[轮播组件](../src/pages/game-poster-carousel.tsx)。作品页用于核对出处，原图直链另行标明。布局和顺序见[关于页](DESIGN.md#关于页)。

| 站内海报 | 来源与处理 |
| --- | --- |
| [Rainbow Six Siege](../public/assets/favorites/games/rainbow-six-siege-key-art.webp) | Ubisoft Montréal 主视觉，原图直链见生活面清单的 `GAME_POSTERS` |
| [Rick and Morty](../public/assets/favorites/series-rick-and-morty.webp) | [Adult Swim 官方作品页](https://www.adultswim.com/rick-and-morty)的横向主视觉，压缩为 WebP |
| [Just Because!](../public/assets/favorites/series-just-because.webp) | [官方网站](https://justbecause.jp/)的站台主视觉，压缩为 WebP |
| [Modern Family](../public/assets/favorites/series-modern-family.jpg) | 沿用仓库最初的阶梯群像海报，原始出处待核实 |

### 其他生活面素材

[近况照片](../public/assets/recent/cat-portrait.jpg)、[题字蒙版](../public/assets/mao-style-serve-the-people.png)和[《Home to Mama》封面](../public/assets/favorites/song-home-to-mama-justin-bieber-cody-simpson.jpg)由生活面清单的 `PERSONAL_IMAGE_PATHS` 引用。三者的原始出处待核实。题字使用 PNG 蒙版，由页面着色。

## 项目标志

[QuestBranch 内联标志](../src/pages/projects.tsx)使用浅色深玉绿 `#156146`、深色亮玉绿 `#55e9b0`。两版保持透明背景。颜色来源见[图标导出脚本](https://github.com/Ethan-decoy/QuestBranch/blob/main/scripts/export-app-icon.mjs)。

DSH 使用 [DeepSeek 鲸鱼标志](../public/assets/projects/deepseek-whale.svg)与 `#4D6BFE` 蓝色。[官方标志](https://github.com/deepseek-ai/DeepSeek-V2/blob/main/figures/logo.svg)

Try 使用「跃点」标志。[本站资源](../public/assets/projects/try-app-icon.svg)保留 MIT 许可。原记录指向的 v1.0.0 链接已失效，SVG 图形内容与 [v1.1.1 对应提交中的标志](https://github.com/Ethan-decoy/Try/blob/2725d09c7e23421d114448de543f3f0528c8f9fb/assets/app_icon.svg)一致。

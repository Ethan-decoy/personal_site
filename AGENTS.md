# AGENTS.md

本文件是本仓库的维护事实源，为 Codex 等代码代理提供工作约束。修改架构、脚本、部署路径或主题系统后，应同步更新本文件。

## 项目概述

个人主页（portfolio），技术栈为 TypeScript、React 19、Vite、Tailwind CSS v4、Biome 与 pnpm。

- 生产环境：GitHub Pages
- 自定义域名：`www.ethan-chen.me`（见 `public/CNAME`）
- 生产构建基础路径：`/`
- 应用形态：基于 Hash 的单页应用

## 常用命令

所有命令在仓库根目录执行：

| 命令 | 作用 |
|------|------|
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 类型检查、项目检查脚本与生产构建 |
| `pnpm preview` | 预览生产构建 |
| `pnpm lint` | 使用 Biome 检查并自动修改 `src/` |
| `pnpm format` | 使用 Biome 格式化 `src/` |
| `pnpm install` | 安装依赖 |

本项目没有通用测试框架，但 `scripts/check-*.mjs` 是必须保留的构建检查；`pnpm build` 会运行它们。

## 架构概览

### 应用入口与页面

- `src/main.tsx`：挂载 React 应用。
- `src/App.tsx`：管理当前路由、About 子视图、主题、导航和跨页状态。
- `src/page-modules.ts`：定义页面级懒加载、导航预取和空闲时预加载。
- `src/components.tsx`：共享导航、页脚、章节标题和主题/语言切换控件。

页面分别位于：

- `src/pages/home.tsx` — 首页；包含笑脸刻印、眼睛跟随与眨眼彩蛋。
- `src/pages/about.tsx` — 关于页外壳与工作面。
- `src/pages/about-personal.tsx` — 生活面；包含近来、相信、娱乐及图片轮播。
- `src/pages/projects.tsx` — 项目页；渲染 GitHub 贡献图、工具（QuestBranch 含 DSH 扩展、SessionWeave、Spec Skills、TelegramMediaRecovery）与玩具（Try、slint-math-input）。项目清单在页面模块中显式维护，可选 `contribution` 声明贡献者身份与上游入口；中英文介绍位于 `src/i18n/dict.ts`，卡片网格、铭牌与身份标识样式位于随页面加载的 `src/pages/projects.css`；分区与卡片约定见 `docs/DESIGN.md` 的「工具与玩具」。
- `src/pages/notes.tsx` — 笔记页；包含分类树、搜索、阅读区与滚动进度。
- `src/pages/contact.tsx` — 联系页；包含同步打字效果。

首页同步进入首包，其余主要页面通过 `React.lazy` 分包。新增页面时，应同时检查：

1. `src/themes.ts` 中的 `Section` 类型；
2. `src/App.tsx` 中的 `sections`、页面映射和主题映射；
3. `src/page-modules.ts` 中的加载器与预取逻辑；
4. `src/components.tsx` 中的导航入口。

About 页面有独立的 personal/work 分支，不应机械塞入普通页面映射。

生活面的「在看」由 `src/pages/about-personal.tsx` 中的 `WATCHING_COLLECTIONS` 按观看年份维护，最新年份在前；新增剧集或调整展示时，遵循 `docs/DESIGN.md` 的「在看的年度收纳」约定。

「在玩」轮播由同文件中的 `MAGNETIC_POSTERS` 维护；更新游戏清单时，遵循 `docs/DESIGN.md` 的「在玩海报」约定。

### 路由

路由使用 URL Hash，例如：

- `#home`
- `#about/personal`
- `#about/work`
- `#projects`
- `#notes`
- `#contact`

初始化从 `window.location.hash` 读取；站内导航使用 `history.replaceState`。工作面、生活面和娱乐子索引状态保存在 `App` 中，因此站内切走再返回时不应重置。

### 主题系统

主题色值和类型统一定义在 `src/themes.ts`。普通页面通过 `getTheme` 获取主题，About 通过 `getAboutTheme` 获取生活/工作专用主题。

| 页面 | 主题 | 氛围 |
|------|------|------|
| Home | `sage` | 青瓷纸面 / 松烟夜色 |
| About · Personal | 专用生活主题 | 暖灰生活纸 / 暮色生活页 |
| About · Work | 专用工作主题 | 冷灰工作纸 / 冷钢石墨 |
| Projects | `github` | GitHub 冷白 / 深色工程图版 |
| Notes | `ocean` | 日光工程手稿 / 石墨深海 |
| Contact | `contact` | 雾墨落款 / 夜墨落款 |

页面切换依靠共享排版、导航、页脚和 300ms 全局颜色过渡维持统一性，不应把所有页面强行改成同一种底色。具体视觉决策见 `docs/DESIGN.md`。

## 笔记系统

新建书籍或调整总纲时，先读[全书总纲](docs/notes.md#全书总纲)。

笔记 Markdown 位于 `src/notes/`，公开笔记需要 frontmatter：

- `title`
- `date`
- 可选 `order`
- 目录 `_index.md` 可选 `sidebarAfter`，使用相对 Markdown 路径声明该目录在侧栏中跟随的同级正文
- 目录索引可选 `sidebarGroups: headings`，以二级标题定义分组，可选三级标题定义子分组，列表中的直属子目录 `_index.md` 链接声明归属；同一标题下使用子分组或目录链接中的一种。启用后，每个子目录必须恰好归属一组，目录下只放子目录和索引。侧栏检查按总目录的实际标题验证层级与顺序，不固定分篇数量。

以下划线开头的目录是内部草稿或测试内容，不进入公开目录、搜索索引或生产 JavaScript。

AI 基础学习直接使用[《动手学深度学习》中文站](https://zh.d2l.ai/chapter_introduction/index.html)，本站不再维护独立的 AI 通用教程分类。

笔记加载分为三层：

1. `scripts/notes-manifest-plugin.ts` 从同一份公开笔记清单生成目录元数据、按篇正文加载函数和按需搜索分块。生成与刷新约定见 [笔记系统维护](docs/notes.md)。
2. `src/notes/index.ts` 按目录元数据构造目录树，打开笔记时调用对应的正文加载函数。逻辑分篇保留正文路径，搜索分类与自动展开路径均由实际侧栏树生成。
3. `src/notes-renderer.tsx` 使用 React Markdown、GFM、KaTeX 与语法高亮渲染正文。

笔记页加载反馈复用 `src/components.tsx` 的 `LoadingIndicator`。调整首次进入、正文等待或切换中的提示时，遵循 `docs/DESIGN.md` 的「笔记加载反馈」，保留页面与正文的按需分包。

正文跨篇引用由 `src/use-note-peek.ts` 管理悬停、聚焦与关闭延迟，通过 `src/note-peek.tsx` 按需打开速览；`src/note-excerpt.ts` 在标题 slug 生成后提取小节并隔离预览 ID。修改引用交互或提取规则时，遵循 `docs/DESIGN.md` 的「笔记引用速览」，并保留 `scripts/check-markdown-renderer.mjs` 中的速览检查。

代码固定入口由 `src/code-reference.tsx` 提供，状态在笔记页内跨文章保留，通过笔记路径与代码块序号定位来源；共享上下文独立保存在 `src/code-reference-context.ts`，避免开发热更新重复加载界面模块时丢失入口。`src/code-reference-window.tsx` 与样式按需加载，复用正文的高亮和复制。修改跨篇保留、来源定位、拖动、缩放、收起或窄屏行为时，遵循 `docs/DESIGN.md` 的「代码参考窗」，保留 Markdown 渲染检查中的上下文复用检查。

C++ 正文的概念引用应指向目标小节的实际标题锚点，目录导航和明确的「返回主线」保留全文入口。修改相关链接或标题后，运行 `pnpm check:cpp-links`；该检查使用页面实际渲染的锚点验证公开 C++ 笔记中的站内链接，已纳入构建。

规划 C++ 新章、调整分篇或审阅全书覆盖时，核对 `src/notes/cpp/_guidelines/book-structure.md` 的已有范围、依赖与缺口；正文构造遵循同目录的 `writing-style.md`。

C++ 附章正文放在章内 `deep-dives/`，通过该目录的 `_index.md` 接入（`title: 附章`、`sidebarAfter` 指向关联正文）；章索引用嵌套的 `附章：[标题](deep-dives/...)` 链接声明归属。`pnpm check:sidebar` 核对所有声明的附章归属，以及全部附章目录的实际渲染顺序与缩进。

Python 书页位于 `src/notes/python/`，复用同一笔记系统，以计算机视觉与 PyTorch 为主要应用方向，Agent 为兴趣分支。规划新章或调整分篇时核对 `_guidelines/book-structure.md`；写作与代码示例分别遵循同目录的 `writing-style.md` 和 `coding-style.md`；新增章节、附章或修改导航时按 `authoring.md` 接入。公开总目录只列已有内容，规划与研究留在下划线目录。修改 Python 链接或标题后运行 `pnpm check:python-links`，该检查由 `scripts/check-note-links.mjs` 提供实际渲染锚点校验，并纳入构建。

深度学习内容规划、写作、审阅或维护见 [深度学习内容维护与验证](src/notes/deep-learning/_guidelines/authoring.md)。

高等数学内容写作或审阅见 [高等数学写作规范（试行）](src/notes/higher-mathematics/_guidelines/writing-style.md)。

Markdown 重点提示使用 `> [!TYPE] 可选标题`，在正文中直接展开。提示块语法与 C++ 笔记使用建议见 `src/notes/cpp/_guidelines/markdown-callouts.md`；调整视觉时参照 `docs/DESIGN.md` 的 Markdown 文档排版约定。

教材式图组的容器、图片加载、窄屏与主题传递约定见 `docs/DESIGN.md` 的 Markdown 文档排版。

不要把全部 Markdown 正文重新打入首包。修改目录、搜索或渲染逻辑后，至少运行 `pnpm build`，确保 Markdown、侧栏、性能预算和私有目录泄漏检查全部通过。

## 图片与性能

- 线上静态资源放在 `public/assets/`，代码通过 `import.meta.env.BASE_URL` 构造 URL。
- `src/image-resources.ts` 负责图片请求去重、解码完成判定和网络感知预热。
- About 图片在页面模块加载后按需预取；不要重新把大图作为首页阻塞资源。
- `scripts/check-performance-budget.mjs` 约束首包和最大分包体积。
- `scripts/check-image-resources.mjs` 检查图片缓存、优先级升级、解码和失败重试。

新增图片前应优先压缩为适合网页的尺寸与格式，并确认不会制造重复母版或未引用的 `public` 资源。

## 构建检查

`pnpm build` 当前依次执行：

1. `tsc -b`
2. Markdown 渲染与笔记清单同步检查
3. 笔记链接与锚点检查
4. 笔记侧栏检查
5. 项目页贡献图与图片来源检查
6. Vite 生产构建
7. 性能预算检查
8. 图片资源检查

`tsconfig.tsbuildinfo` 是生成文件，已由 `.gitignore` 排除，不应提交。

## Git 与工作区约束

- 提交格式：`<type>(<scope>): <中文描述>`。
- type 使用 `feat`、`fix`、`chore`、`style`、`refactor` 或 `docs`。
- 一个提交只做一件事，不包含 Codex 签名。
- 提交前、修正不合规提交或准备合并 PR 时，必须读取并遵循 `docs/conventional-commits.md`；提交后检查完整提交信息和文件范围。
- 本次任务创建的未推送提交若不合规，必须修正后再交付；修正信息时保留代码、暂存区及无关工作区改动。已推送或已发布的提交按该文档区分处理。
- 工作区可能存在尚未审阅的笔记、研究草稿或用户修改；除非任务明确要求，不得加入、删除、格式化或提交这些内容。
- 不要因为构建更新了生成文件而覆盖用户改动。

## Issue、PR 与 Release

- 协作流程入口为 `CONTRIBUTING.md`。创建、分诊或关闭 Issue，以及创建或合并 PR 时，遵循 `docs/issues.md`，使用 `.github/ISSUE_TEMPLATE/` 和 `.github/pull_request_template.md`。
- 准备版本、撰写 Release 说明或发布版本时，必须读取 `docs/releases.md`；版本、目标提交、验证结果、兼容性和已知问题都要可追溯。
- `.github/release.yml` 仅配置 GitHub 自动发布说明的 PR 分类；正式说明仍需按发布模板核实、补充。Pages 部署成功与 GitHub Release 发布分别核对。

## CI/CD

`.github/workflows/deploy.yml` 在推送到 `main` 时：

1. 安装依赖；
2. 刷新 GitHub 贡献快照；
3. 以 `BASE_URL=/` 构建；
4. 上传并部署 `dist/` 到 GitHub Pages。

贡献数据刷新失败时，仓库中的最后有效快照仍应可用于构建，避免第三方状态导致页面空白。

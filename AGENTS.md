# AGENTS.md

本文件维护仓库级工作约束与任务入口。全局约束、关键架构边界或规范入口变化时同步更新本文件；实现细节与专题规则在各自事实源维护。

## 项目概述

个人主页（portfolio），技术栈为 TypeScript、React 19、Vite、Tailwind CSS v4、Biome 与 pnpm。

- 生产环境为 GitHub Pages，自定义域名见 [public/CNAME](public/CNAME)，生产构建基础路径为 `/`。
- 应用使用 Hash 路由；部署流程以 [.github/workflows/deploy.yml](.github/workflows/deploy.yml) 为准。

## 常用命令

所有命令在仓库根目录执行：

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 类型检查、项目检查与生产构建 |
| `pnpm preview` | 预览生产构建 |
| `pnpm lint` | 使用 Biome 检查并自动修改 `src/` |
| `pnpm format` | 使用 Biome 格式化 `src/` |

## 工作区与验证

本仓库由站点所有者个人维护。本地提交须经站点所有者明确授权，远端推送由站点所有者人工审批。

- 保留任务之外的源码、笔记、研究草稿和用户修改；不得顺带加入、删除、格式化或提交。构建产物也不得覆盖已有用户改动。
- 执行本地验证前，读取并遵循 [开发与隔离验证约定](docs/maintenance.md#开发与验证)，保护原工作区与正在运行的开发环境。
- 本项目没有通用测试框架，必须保留 `scripts/check-*.mjs` 构建检查；具体编排以 [package.json](package.json) 的 `scripts` 为准。
- 修改笔记目录、搜索、加载或渲染逻辑后，至少运行 `pnpm build`；其他任务按协作与专题规范确定验证范围。
- `tsconfig.tsbuildinfo` 是已忽略的生成文件，不应提交。

## 架构与资源边界

- [src/App.tsx](src/App.tsx) 管理路由、About 子视图和跨页状态。站内导航使用 `history.replaceState`；切走再返回时保留工作面、生活面与娱乐子索引状态。
- 首页同步进入首包，其他主要页面由 [src/page-modules.ts](src/page-modules.ts) 懒加载并按需预取。新增页面时联动检查 `src/themes.ts`、`src/App.tsx`、`src/page-modules.ts` 与 `src/components.tsx`；About 的 personal/work 分支独立处理。
- 页面主题配置在 `src/themes.ts` 维护。普通页面使用 `getTheme`，About 使用 `getAboutTheme`。各页画布与局部配色按设计指南核对。[主题配置](src/themes.ts) · [设计指南](docs/DESIGN.md)
- 笔记 Markdown 位于 `src/notes/`。以下划线开头的目录不进入公开目录、搜索或生产 JavaScript；正文保持按文件加载，避免将全部 Markdown 打入首包。
- 线上静态资源位于 `public/assets/`，通过 `import.meta.env.BASE_URL` 接入。新增图片先压缩为适合网页的尺寸与格式，避免重复母版或未引用的公开资源。
- GitHub 贡献刷新失败时复用当前检出中已有的有效快照。[刷新脚本](scripts/fetch-github-contributions.mjs)

## 按任务读取

开始下列任务前，读取并遵循对应规范。

| 任务 | 规范入口 |
| --- | --- |
| 调整视觉、排版、主题、交互，或更新项目与生活页展示 | [设计指南](docs/DESIGN.md) 的相关章节 |
| 图片加载与预热 | [设计指南 · 图片加载](docs/DESIGN.md#图片加载) |
| 新增或更换题图、海报与标志 | [素材来源](docs/asset-sources.md) |
| 笔记写作、接入与阅读页维护 | [笔记维护入口](docs/notes.md) |
| 提交、推送与站点发布 | [维护与交付](docs/maintenance.md) |

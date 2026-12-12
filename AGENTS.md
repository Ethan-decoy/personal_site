# AGENTS.md

本文件维护仓库级约束、关键架构边界和任务入口。上述内容变化时同步更新本文件。项目概览与首次运行见 [README](README.md)。

## 工作区与验证

- 保留任务之外的源码、笔记、研究草稿和用户改动，不顺带加入、删除、格式化或提交。构建产物不得覆盖已有用户改动。已忽略的 `tsconfig.tsbuildinfo` 不提交。
- 在仓库根目录执行命令。本地验证前先读[开发与验证](docs/maintenance.md#开发与验证)，保护原工作区与正在运行的服务。`pnpm lint` 和 `pnpm format` 都会写入 `src/`。
- 保留 `scripts/check-*.mjs` 构建检查，编排以 [package.json](package.json) 为准。修改笔记目录、搜索、加载或渲染逻辑后至少运行 `pnpm build`。其他改动按维护与专题规范验证。
- 本地提交须经站点所有者明确授权，远端推送由站点所有者人工审批。

## 架构与资源边界

- **全站文字禁用下划线**，包括默认、悬停、键盘聚焦、按下、选中和访问后状态。不得用底边、阴影、渐变或伪元素模拟。改动文字交互时遵循[文字与链接](docs/DESIGN.md#文字与链接)，运行 `pnpm check:link-styles`。
- [App.tsx](src/App.tsx) 管理 Hash 路由、关于页子视图和跨页状态。站内导航用 `history.replaceState`。切走再返回时保留工作面、生活面与娱乐子索引状态。
- 首页同步进入首包，其他主要页面[懒加载并按需预取](src/page-modules.ts)。新增栏目时核对路由、页面模块、[导航](src/components.tsx)和[主题](src/themes.ts)。普通页面用 `getTheme`，关于页的 `personal` 和 `work` 分支用 `getAboutTheme`。
- [笔记](src/notes/)正文按文件加载。下划线开头的目录排除在公开清单、搜索和生产正文之外。`_index.md` 是公开目录的索引，不能用文件名前缀隐藏草稿。
- [静态资源](public/assets/)按 Vite 基础路径引用。脚本用 `import.meta.env.BASE_URL`，HTML 和 CSS 写法见[资源接入](docs/asset-sources.md#资源接入)。新增图片先压缩，避免重复母版与未引用的公开资源。
- 贡献刷新失败时只复用当前检出中与目标用户匹配的有效快照。刷新、回退和页面读取共用[快照校验](src/contribution-snapshot.mjs)。

## 按任务读取

开始下列任务前，读取并遵循对应规范。

| 任务 | 规范入口 |
| --- | --- |
| 调整视觉、排版、主题、交互，或更新项目与生活页展示 | [设计指南](docs/DESIGN.md)的相关章节 |
| 调整图片加载、预热或转场 | [图片加载](docs/DESIGN.md#图片加载) |
| 新增或更换题图、海报、标志或字体 | [素材来源](docs/asset-sources.md) |
| 笔记写作、目录接入或阅读页维护 | [笔记维护入口](docs/notes.md) |
| 刷新贡献数据或排查回退 | [贡献快照](docs/maintenance.md#贡献快照) |
| 提交、推送或发布 | [维护与交付](docs/maintenance.md) |

# Ethan C. 的个人主页

本站展示个人经历、生活近况、开源项目、学习笔记和联系方式。使用 TypeScript、React 19、Vite 和 Tailwind CSS v4，部署到 GitHub Pages。[CNAME](public/CNAME) 记录预期域名，配置与验收见[站点发布](docs/maintenance.md#站点发布)。

## 本地运行

在新检出的仓库根目录执行以下命令，打开 Vite 输出的本地地址。Node.js 和 pnpm 的版本与[部署工作流](.github/workflows/deploy.yml)保持一致。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

已有开发服务、未提交改动或构建产物时，先看[隔离验证](docs/maintenance.md#隔离验证)。生产构建和预览见[开发与验证](docs/maintenance.md#开发与验证)。

## 从哪里开始

| 要做的事 | 实现入口 | 维护依据 |
| --- | --- | --- |
| 改栏目、导航或明暗主题 | [Hash 路由](src/App.tsx) · [页面加载](src/page-modules.ts) · [主题](src/themes.ts) | [全站基线](docs/DESIGN.md#全站基线) |
| 更新个人资料、海报、项目或联系方式 | [页面组件](src/pages/) · [贡献日历](src/pages/contribution-calendar.tsx) | [各页设计](docs/DESIGN.md#其他页面) · [素材来源](docs/asset-sources.md) |
| 写作、整理目录或维护阅读页 | [书稿](src/notes/) · [清单生成](scripts/notes-manifest-plugin.ts) · [笔记索引](src/notes/index.ts) | [笔记维护入口](docs/notes.md) |
| 检查、交付或排查上线问题 | [项目脚本](package.json) · [部署工作流](.github/workflows/deploy.yml) | [维护与交付](docs/maintenance.md) |

工作区保护、提交授权和自动化工具的任务入口见 [AGENTS.md](AGENTS.md)。

# 维护与交付

首次运行见 [README](../README.md#本地运行)。日常维护按[改动范围](#验证范围)选择检查，项目页日历的数据问题见[贡献快照](#贡献快照)。交付时依次核对[本地提交](#本地提交)、[远端推送](#远端推送)和[站点发布](#站点发布)。

## 开发与验证

在对应检出的仓库根目录执行命令。先用 `git status --short --branch` 确认分支和已有改动。构建、启动服务或执行会写入文件的命令前，按[隔离验证](#隔离验证)保护原工作区和已有服务。

### 验证范围

同一改动可能适用多项检查。`pnpm build` 通过后，无需重复运行[构建脚本](../package.json)已包含的检查。

| 改动范围 | 如何验证 |
| --- | --- |
| 维护文档、书稿内部规范或模板 | 核对标题层级、表格、代码围栏、相对路径大小写和锚点。改名、合并或移动后反查旧路径和旧标题，更新引用方。模板链接按复制后的目录核对 |
| [完整书稿示例](note-templates.md#完整书稿示例) | 示例内容、路径或围栏标记变动后，运行 `pnpm check:notes-manifest`。[清单检查](../scripts/check-notes-manifest.mjs)按 `note` 和 `file` 标记在 `dist/` 的临时目录中还原四份文件 |
| `public/` 下的静态素材 | 按[资源接入](asset-sources.md#资源接入)核对来源、文件与实际引用，从使用处打开素材。`pnpm check:images` 只验证[预加载和图片缓存行为](../scripts/check-image-resources.mjs)，不检查实际文件、尺寸或压缩结果 |
| 应用、构建配置或公开笔记 | 运行 `pnpm build`，保留类型检查、项目检查和生产构建。笔记目录、搜索、加载和渲染改动也要构建，专项检查见[笔记接入](notes-integration.md#验证) |
| 页面呈现或交互 | 构建后用 `pnpm preview` 预览 `dist/`。按[设计指南](DESIGN.md)核对受影响的入口、宽窄屏、明暗主题和键盘操作。涉及文字或阅读器时，另查[文字交互验证](#文字交互验证)和[阅读页验证](notes-integration.md#阅读页验证) |

用 `git diff --check` 和 `git diff --cached --check` 分别检查未暂存和已暂存差异中的空白问题。两者都跳过未跟踪文件，用 `git status --short --untracked-files=all` 列出这些文件，逐项核对本次新增内容。

`pnpm lint` 和 `pnpm format` 都会写入整个 `src/`。只检查指定源码时用 `pnpm exec biome check <文件路径>`，省略 `--write`。

### 隔离验证

项目副本、临时工作树和产物默认放在仓库外，避开已有服务的扫描与监听。可能影响已有服务时，先记录服务状态。

| 验证对象 | 副本准备 |
| --- | --- |
| 当前工作区 | 复制当前文件，纳入本次依赖的未跟踪文件，确认已删除的文件没有被带回 |
| 已有提交 | 仅验证时，优先用 `git worktree add --detach <临时路径> <提交>` 检出指定版本。需要在副本中提交时，按[提交范围与验证](#提交范围与验证)建立独立分支 |
| 待提交内容 | 在基准提交上只纳入本次选定的改动，具体方法见[提交范围与验证](#提交范围与验证) |

按[本地运行](../README.md#本地运行)准备依赖，使用独立的输出目录和缓存。共享依赖前确认工具的读写范围，解决可能影响已有服务的冲突后再验证。复现部署问题时，对照[工作流](../.github/workflows/deploy.yml)核对 Node.js、pnpm 版本和依赖安装方式。

结束后只清理本次创建且不再需要的临时资源。工作树中仍有未提交的改动或提交尚待[并入主线](#独立分支并入主线)时，保留工作树和分支。对可能受影响的服务，在原环境复测入口和相关资源，发现故障时恢复服务并重新验证。

### 文字交互验证

新增页面、引入样式库、调整文字交互或 Markdown 渲染后，运行 `pnpm check:link-styles`。[源码检查](../scripts/check-link-styles.mjs)覆盖站点入口、源码和公开资源中的常见下划线写法。

对照[文字与链接](DESIGN.md#文字与链接)，在明暗主题和宽窄屏下核对默认、移入、按住、松开、移出、Tab 聚焦、选中、访问后和触屏点按返回的效果。检查链接本身、内部文字与代码，以及底边、阴影等模拟线条。受影响的独立 HTML 页面单独打开验证。

调整提示框、行内代码或链接样式时，另在开发服务运行期间执行 `pnpm check:callout-appearance`。`pnpm build` 不含这项浏览器检查。样本、服务地址和浏览器设置见[阅读页验证](notes-integration.md#阅读页验证)。

## 贡献快照

`pnpm build` 直接读取[本地快照](../src/data/github-contributions.json)。只验证刷新与回退逻辑时，运行 `node scripts/check-contribution-refresh.mjs`，无需联网或写入快照。[项目页检查](../scripts/check-projects-page.mjs)也会运行这项测试。

### 刷新与回退

运行 `pnpm fetch:contributions` 会请求 GitHub，取得有效数据后覆盖本地快照。[刷新脚本](../scripts/fetch-github-contributions.mjs)读取 `GITHUB_USERNAME`，默认使用 `Ethan-decoy`。配置 `GITHUB_TOKEN` 时先请求 GraphQL，未配置或未取得有效数据时尝试公开资料页。

| 刷新日志 | 结果 |
| --- | --- |
| `Wrote … contributions` | 已写入新快照 |
| `Keeping the existing contribution snapshot` | 获取新数据失败。[回退逻辑](../scripts/refresh-contributions.mjs)只接受当前检出中属于目标用户的有效快照。脚本保留原文件并成功退出 |
| `No usable local snapshot` | 获取新数据失败，原文件缺失、无效或用户不匹配。脚本报错退出 |

### 数据时效

[快照校验](../src/contribution-snapshot.mjs)检查日期连续性和贡献总数，未设置过期时限。排查日历滞后时，先看刷新日志，再从 `pnpm check:projects` 的输出核对用户 `username`、日期范围 `from` 至 `to` 和贡献总数 `totalContributions`。

部署时刷新只影响本次工作流的检出，结果不会自动提交到仓库。发生回退时，构建使用该提交自带的快照，日期可能早于上次上线的版本。

<a name="提交与推送"></a>

## 本地提交

日常在 `main` 上提交。阶段性改动通过验证后，可提醒站点所有者提交。取得[明确授权](../AGENTS.md#工作区与验证)后才能执行本地提交，推送另行审批。

### 提交范围与验证

每笔提交对应一项可独立审阅和回退的变化。先用 `git diff` 和 `git diff --cached` 区分未暂存与已暂存的改动。

1. 只暂存本次改动。原暂存区已有无关改动时，保留原工作区和暂存区，用 `git worktree add -b <独立分支> <临时路径> <基准提交>` 从同一基准另建工作树，在其中准备本次提交。临时分支用 `tmp/<用途>` 命名。
2. 同一文件混有其他改动时，按差异块暂存。直接[给 `git commit` 传入路径](https://git-scm.com/docs/git-commit)会取该文件的工作区内容，可能带入未选中的差异块。
3. 用 `git diff --cached` 复核本次提交的完整差异。留意未跟踪的依赖。例如，只暂存了 `package.json` 中的构建命令，漏掉它调用的新脚本，本地构建仍可能通过，其他人检出后却无法构建。

**已验证的文件与待提交内容一致时，可沿用验证结果。** 两者有差异时，按[验证范围](#验证范围)复查实际交付的内容。检查失败先处理，无法执行时说明原因。

暂存区与本次提交范围完全一致时，可用 `git checkout-index --all --prefix="<空目录的绝对路径>/"` [导出暂存区](https://git-scm.com/docs/git-checkout-index)，保留末尾的 `/`。该副本排除了未暂存改动和未跟踪文件，适合验证构建和预览。Git 操作仍在对应的仓库中执行。

### 提交消息

本库采用 [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)，并约定标题为 `type(scope): 中文描述`，例如 `docs(notes): 补充书稿示例的验证方法`。`scope` 必填，只用小写英文字母、数字或连字符。正文与标题隔一空行，省略生成工具署名和代理的共同作者尾注。

| 类型 | 用途 |
| --- | --- |
| `feat` | 新增功能 |
| `fix` | 修复行为错误 |
| `chore` | 构建、CI、依赖、检查工具与仓库维护 |
| `style` | 仅改变视觉呈现、排版或格式 |
| `refactor` | 保持对外行为的内部重构 |
| `docs` | 文档和笔记内容 |

不兼容变更在 `type(scope)` 后加 `!`，正文说明影响和迁移方式，可附 `BREAKING CHANGE:` 尾注。回退按目的选 `fix` 或 `chore`，正文写明原提交 SHA 和原因。

### 提交与复核

提交前，确认目标分支和已验证的暂存内容。需要精确比对文件内容时，可用 `git write-tree` 记录暂存区的目录树 SHA。

执行 `git commit` 后，用 `git log -1 --format=%B` 和 `git show --stat --oneline HEAD` 核对完整消息与文件范围。若记录了目录树 SHA，再与 `git show -s --format=%T HEAD` 的输出比较。发现偏差时按[修正提交](#修正提交)处理并复核。

### 修正提交

改写限于本次任务创建且尚未共享的提交。先核对目标 SHA、作者、共享和发布状态。已共享的提交保留历史，需要撤销时新增回退提交。

- 只改**最近一笔提交的消息**时，使用 `git commit --amend --only`，不附带路径，保留仍有效的正文和尾注。用 `git show -s --format=%T HEAD` 确认修改前后目录树相同，再核对原暂存区和工作区差异。
- 只改**多笔提交的消息**时，在[干净检出](#隔离验证)中用交互式 rebase 的 `reword` 修正。所有重放的提交都须属于本次修正范围，逐笔核对消息和目录树。
- **调整或拆分提交内容**前，先保存原提交和已有差异，再按[提交范围与验证](#提交范围与验证)逐笔复核。

### 独立分支并入主线

独立分支上的提交不会自动更新 `main`。在独立分支上用 `git rev-parse HEAD` 记录提交 SHA。交付到主线时，在 `main` 所在工作树用 `git log --oneline main..<独立分支>` 核对待合入的提交，并复查原工作区和暂存区差异。

确认只有本次获准的提交、可以快进且不会影响原有改动时，用 `git merge --ff-only <独立分支>` 并入主线。

清理独立工作树和分支前，用 `git merge-base --is-ancestor <本次提交> main` 确认主线已包含目标提交。退出码非零时，保留分支和工作树，说明提交 SHA 与待处理的差异，暂停推送。

<a name="推送"></a>

## 远端推送

远端推送须经站点所有者人工审批。审批覆盖目标远端、分支或标签及全部待推送提交。目标或提交范围变化时重新审批。分支推送须能快进。

推送主线前，先[确认目标提交已并入主线](#独立分支并入主线)。运行 `git fetch origin` 更新远端跟踪引用，再用 `git rev-list --left-right --count main...origin/main` 比较两侧独有的提交数。

| 左列（本地） | 右列（远端） | 处理方式 |
| --- | --- | --- |
| 0 | 0 | 两侧一致，无需推送 |
| 大于 0 | 0 | 可以快进，继续核对待推送的提交 |
| 任意 | 大于 0 | 保留工作区与暂存区，先核对远端变化，整理后重新验证和比较 |

1. 用 `git log --format=fuller --stat origin/main..main` 逐笔核对完整消息和文件范围，确认全部内容已经审定。
2. 确认 `git rev-parse main` 的结果与获批的提交 SHA 一致，再用 `git push --no-follow-tags origin main` 仅推送主线。推送被拒绝时，重新获取远端引用并核对差异。
3. 用 `git ls-remote origin refs/heads/main` 核对远端分支的 SHA。推送到 `main` 会触发[站点发布](#站点发布)，部署结果需另行确认。

## 站点发布

[Pages 工作流](../.github/workflows/deploy.yml)的 `build` 任务按锁文件安装依赖，刷新[贡献快照](#贡献快照)，以 `BASE_URL=/` 构建并上传 `dist/`。`deploy` 任务在构建成功后发布该产物，部署地址见 `github-pages` 环境。

[仓库中的 CNAME](../public/CNAME) 记录预期域名。GitHub Pages 使用自定义 Actions 工作流时会忽略该文件。配置或排查域名时，核对[仓库的 Pages 设置和 DNS 记录](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)。

### 上线验收

1. 按目标提交 SHA 找到工作流运行记录，确认 `build` 和 `deploy` 均已成功。若有重跑，用运行链接和尝试序号区分各次结果，再对照部署记录确认当前线上版本。
2. 打开线上受影响的 Hash 地址并刷新，复测相关笔记链接、交互和静态资源。涉及贡献日历时，对照本次构建日志核对[数据时效](#数据时效)。
3. 记录线上表现、影响范围和必要的后续操作。

### 发布失败与回退

- **构建或部署失败时**，查看失败步骤的日志，核对当前线上版本。临时故障可重试，代码问题修复后重新验证和交付。
- **部署成功后发现回归时**，从部署记录定位最后可用的提交。需要回退时，用新的[本地提交](#本地提交)恢复受影响的内容，经[远端推送](#远端推送)重新发布。按[上线验收](#上线验收)复测并记录恢复结果。

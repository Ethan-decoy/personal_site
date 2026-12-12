# Agents 书稿维护

《Agents》以 Hugging Face Agents Course 为底本。本页说明课程译文的接入与适配要求。

## 规范分工

| 当前任务 | 主要依据 |
| --- | --- |
| 查章目，核对侧栏与页尾 | [全书总纲](../_index.md) · [阅读顺序](../../../../docs/notes-integration.md#阅读顺序) |
| 编写正文和示例 | [通用写作规范](../../../../docs/notes-authoring.md) · [本书写法](writing-style.md) |
| 说明实作条件与评测依据 | [示例与评测](writing-style.md#示例与评测) |
| 查课程版本、译稿、本站改动、署名与许可 | [来源与改动记录](../../../../public/assets/notes/agents/SOURCE.txt) · [Apache License 2.0](../../../../public/assets/notes/agents/LICENSE.txt) |

## 内容接入

按[刊载与迁移](../../../../docs/notes-integration.md#刊载与迁移)更新目录。篇名、章名和章内文件按主题命名。正文用 `order` 表达课内顺序，尤其留意穿插的测验和实作准备。

课内自测沿用源课的选项顺序与判定，按[单题分节示例](../../../../docs/note-templates.md#练习与参考解答)组织题干与解析。原课的 `<Question>` 组件无法直接渲染。需要在课程平台提交的测验保留原入口。接入后用 [`pnpm check:agents-links`](../../../../docs/notes-integration.md#验证) 核对。

## 来源与适配

- 采用选定版本的官方简体中文译文，缺漏按同版英文补齐。保留同步范围内的技术前提、讲解、代码、输出和练习。调整章目时核对这些材料的去向。
- 补写历史、模型能力或接口用法时，引用对应时期或版本的一手资料。
- 课程译文的 `source`、`translation-source`、`license` 和 `changes` 应与实际取材和改动相符。采用版次或适配范围有变化时，更新来源与改动记录。原创和补写内容引用的材料就近标注。

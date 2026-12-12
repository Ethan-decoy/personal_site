---
title: 智能体框架的用途与选择
date: 2026-12-08
order: 1
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/introduction.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/introduction.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。用邮件和晚会两个课程案例对照框架的用途，按任务整理学习入口。
---

# 智能体框架的用途与选择<span id="智能体框架介绍"></span>

假设 Alfred 收到一封邮件。应用要读取邮件、判断类别，再决定是否起草回复。只要步骤和分支已经确定，用几个函数就能把流程写清楚。

换一个任务。用户让 Alfred 筹备晚会，可能要查宾客资料、查天气，或把两项结果放在一起考虑。这时每一步用哪个工具，要看用户的问题和上一步查到的内容。

## 引入框架的条件<span id="何时使用智能体框架"></span>

一组固定的提示和调用可以直接写进程序，执行顺序也容易追踪。等到多个任务都要选择工具、接收返回值或处理调用失败时，再看哪些工作适合交给框架。

以查询天气为例，系统需要做几件相互配合的事。

1. 把可用工具、参数和调用格式写进系统提示，连同问题一起交给语言模型。
2. 从模型的输出里解析工具名和参数。解析器接受的格式要和提示中约定的一致。
3. 调用工具，保存这一轮的请求和结果，供模型下一轮使用。调用失败时，留下错误记录，再根据原因决定是否重试。

这些工作在不同项目里反复出现。框架可以提供模型接口、工具管理、状态保存和错误处理。采用框架之后，仍要知道在何处可以查看工具收到的参数，以及哪一步决定继续还是结束。

## 三种框架的学习入口<span id="智能体框架单元"></span>

下面三条路线分别从行动、资料和流程入手。可以按顺序学习，也可以从眼前的问题进入。

| 课程入口 | 本单元要解决的问题 | 单元作者 |
|------------|----------------|----------------|
| [smolagents](../unit2-smolagents/introduction.md) | 用代码或 JSON 表达工具调用，跟踪一次行动的结果。 | Sergio Paniego - [HF](https://huggingface.co/sergiopaniego) - [X](https://x.com/sergiopaniego) - [Linkedin](https://www.linkedin.com/in/sergio-paniego-blanco) |
| [LlamaIndex](../unit2-llama-index/introduction.md) | 把资料建成索引，再让智能体调用查询工具。 | David Berenstein - [HF](https://huggingface.co/davidberenstein1957) - [X](https://x.com/davidberenstei) - [Linkedin](https://www.linkedin.com/in/davidberenstein) |
| [LangGraph](../unit2-langgraph/introduction.md) | 把邮件分类写成有状态的工作流，按分类结果选择下一步。 | Joffrey THOMAS - [HF](https://huggingface.co/Jofthomas) - [X](https://x.com/Jthmas404) - [Linkedin](https://www.linkedin.com/in/joffrey-thomas) |

框架资料可分别查阅 Hugging Face 的 [smolagents 文档](https://huggingface.co/docs/smolagents/en/index)、[LlamaIndex 项目主页](https://www.llamaindex.ai/)和 [LangGraph 项目主页](https://www.langchain.com/langgraph)。

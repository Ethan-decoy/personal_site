---
title: smolagents 的适用场景
date: 2026-12-08
order: 2
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/smolagents/why_use_smolagents.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/smolagents/why_use_smolagents.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。以同一条天气查询对照 Python 与 JSON 请求，替代原图。
---

# smolagents 的适用场景<span id="为什么选择-smolagents"></span>

要让 Alfred 查询天气，可以由你写好调用顺序，也可以把可用工具交给模型，让它根据上一次的结果决定下一步。选用 [smolagents](https://huggingface.co/docs/smolagents/en/index) 时，先想清楚要把哪些决定交给模型。

## smolagents 的设计思路<span id="什么是-smolagents"></span>

在[思考、行动与观察的循环](../unit1/agent-steps-and-structure.md)里，模型提出行动，程序执行行动，再把结果送回模型。`smolagents` 把这些重复的步骤组织起来。你提供模型和可用的工具，例如搜索网页或生成图片的函数。

### `smolagents` 的关键优势

- **复用执行循环。** 替换搜索工具时，可以沿用已有的任务执行和结果记录逻辑。
- **选择模型。** 可以通过 Hugging Face 的服务或框架支持的其他接口接入模型。
- **用代码组织行动。** 代码智能体可以在一段 Python 里组合多个工具的返回值。
- **复用已有工具。** 可以把 Hugging Face Hub 上的 Gradio Space 接入为工具。

### 框架适合的任务<span id="何时使用-smolagents"></span>

当任务路径比较短，想尽快试验一个模型能否选对工具时，可以用 smolagents 搭建原型。若应用需要严格规定每一条分支，可以对照[邮件分类中的显式路由](../unit2-langgraph/first_graph.md#邮件分类流程)，再决定如何组织流程。

### 用代码或 JSON 表达行动<span id="代码-vs-json-操作"></span>

仍以[纽约天气查询](../unit1/agent-steps-and-structure.md#alfred-查询纽约天气)为例。同一个工具名和城市，可以写成两种请求。下表用简化写法展示差异，具体字段由所用接口约定。

| 表达方式 | 模型给出的内容 | 运行程序的工作 |
| --- | --- | --- |
| Python 代码 | `get_weather(location="New York")` | 在配置好的执行环境里运行调用，取得返回值 |
| JSON 数据 | `{"action":"get_weather","action_input":{"location":"New York"}}` | 读取工具名和参数，再调用相应的函数 |

两行都还没有给出天气。要拿到天气记录，仍然要等工具执行并返回结果。把几个返回值存进变量、合在一起计算时，代码可以直接表达这些关系。只需提出一次调用时，JSON 已能列明工具和参数。[行动与环境交互](../unit1/actions.md#actions-enabling-the-agent-to-engage-with-its-environment)进一步解释了请求怎样交给程序。

### `smolagents` 中的智能体类型

在课程使用的 [MultiStepAgent](https://huggingface.co/docs/smolagents/main/en/reference/agents#smolagents.MultiStepAgent) 中，每轮都可以依据前一轮的结果决定下一步。两种实现的差别在于怎样表达行动。

- [CodeAgent](https://huggingface.co/docs/smolagents/main/en/reference/agents#smolagents.CodeAgent) 用 Python 代码组织工具调用。
- [ToolCallingAgent](https://huggingface.co/docs/smolagents/main/en/reference/agents#smolagents.ToolCallingAgent) 用结构化数据描述工具调用。

这两种智能体都可以使用[自定义工具](tools.md)。课程展示了两种定义方式，用 `@tool` 包装 Python 函数，或实现 `Tool` 的子类。

### `smolagents` 中的模型集成
`smolagents` 支持灵活的 LLM 集成，允许使用符合 [某些标准](https://huggingface.co/docs/smolagents/main/en/reference/models) 的任何可调用模型。该框架提供了多个预定义类以简化模型连接：

- **[TransformersModel](https://huggingface.co/docs/smolagents/main/en/reference/models#smolagents.TransformersModel):** 实现本地 `transformers` 管道以实现无缝集成。
- **[InferenceClientModel](https://huggingface.co/docs/smolagents/main/en/reference/models#smolagents.InferenceClientModel):** 通过 [Hugging Face 的基础设施](https://huggingface.co/docs/api-inference/index) 或越来越多的 [第三方推理提供商](https://huggingface.co/docs/huggingface_hub/main/en/guides/inference#supported-providers-and-tasks) 支持 [无服务器推理](https://huggingface.co/docs/huggingface_hub/main/en/guides/inference) 调用。
- **[LiteLLMModel](https://huggingface.co/docs/smolagents/main/en/reference/models#smolagents.LiteLLMModel):** 利用 [LiteLLM](https://www.litellm.ai/) 实现轻量级模型交互。
- **[OpenAIServerModel](https://huggingface.co/docs/smolagents/main/en/reference/models#smolagents.OpenAIServerModel):** 连接到提供 OpenAI API 接口的任何服务。
- **[AzureOpenAIServerModel](https://huggingface.co/docs/smolagents/main/en/reference/models#smolagents.AzureOpenAIServerModel):** 支持与任何 Azure OpenAI 部署集成。

这种灵活性确保开发人员可以选择最适合其特定用例的模型和服务，并允许轻松进行实验。

现在我们已经了解了何时以及为何使用 smolagents，让我们深入探讨这个强大的库吧！

## 资源

- [smolagents 博客](https://huggingface.co/blog/smolagents) - 关于 smolagents 和代码交互的介绍

---
title: LangGraph 工作流自测
date: 2026-12-08
order: 6
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/langgraph/quiz1.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/langgraph/quiz1.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，按考点分节，将原题选项和解析改为列表与折叠解答，省略课程图片。
---

# LangGraph 工作流自测<span id="测试你对-langgraph-的理解"></span>

邮件分类的工作流中，哪些步骤由程序安排，哪些判断交给模型？可以沿着一封邮件的处理过程作答。

本测验不计分。每题选一项，选好后展开「参考解答」查看理由。需要回顾时，可查阅[状态、节点与边](building_blocks.md)。

## 框架的设计目标<span id="q1-langgraph-的主要目的是什么"></span>

LangGraph 的主要目的是什么？

1. 构建包含 LLM 应用的流程控制的框架
2. 提供与不同 LLM 模型交互接口的库
3. 用于工具调用的 Agent 库

> [!ANSWER]
> **第 1 项符合题意。** LangGraph 专门设计用于帮助构建和管理使用 LLM 应用的流程控制。
>
> - 第 2 项。这更符合 LangChain 的定位，它提供了模型交互的标准接口。LangGraph 专注于流程控制。
> - 第 3 项。虽然 LangGraph 可以与 agent 配合使用，但其主要目的是『流程编排』。

## 流程控制与模型决策<span id="q2-在控制-vs-自由的权衡中langgraph-的定位是什么"></span>

在「控制与自由」的权衡中，LangGraph 的定位是什么？

1. LangGraph 最大化自由，允许 LLM 完全自主决策
2. LangGraph 在保持对执行流程强控制的同时，仍利用 LLM 能力进行决策

> [!ANSWER]
> **第 2 项符合题意。** 当你需要对 agent 执行流程进行控制时，LangGraph 通过结构化工作流提供可预测的行为。
>
> - 第 1 项。实际上 LangGraph 更注重控制而非自由，它为 LLM 工作流提供结构化的框架。

## 状态的作用<span id="q3-state-在-langgraph-中扮演什么角色"></span>

State 在 LangGraph 中扮演什么角色？

1. State 是 LLM 的最新生成结果
2. State 仅用于追踪执行期间的错误
3. State 代表在 agent 应用中流转的信息
4. State 仅在与外部 API 交互时相关

> [!ANSWER]
> **第 3 项符合题意。** State 是 LangGraph 的核心，包含步骤间决策所需的所有信息。你可以定义需要计算的字段，节点可以通过修改这些值来决定流程分支。
>
> - 第 1 项。State 是用户自定义的类，其字段由用户定义，值可以由 LLM 填充。
> - 第 2 项。State 的作用远不止错误追踪，不过该功能确实有用。
> - 第 4 项。State 是所有 LangGraph 应用的基础，不局限于外部 API 的使用场景。

## 条件边的作用<span id="q4-langgraph-中的条件边conditional-edge是什么"></span>

LangGraph 中的条件边（Conditional Edge）是什么？

1. 根据条件评估决定后续执行节点的边
2. 仅在特定条件发生时才会跟随的边
3. 需要用户确认才能继续的边

> [!ANSWER]
> **第 1 项符合题意。** 条件边允许你的图谱基于当前状态做出动态路由决策，实现工作流中的分支逻辑。
>
> - 第 2 项。条件边是根据应用输出控制流程的，而不是基于输入。
> - 第 3 项。条件边基于程序设定的条件，不需要用户交互确认。

## 工作流中的输出校验<span id="q5-langgraph-如何帮助解决-llm-的幻觉问题"></span>

LangGraph 如何帮助解决 LLM 的幻觉问题？

1. 通过限制 LLM 响应完全消除幻觉
2. 提供可验证和校验 LLM 输出的结构化工作流
3. 对幻觉问题没有影响

> [!ANSWER]
> **第 2 项符合题意。** 通过包含验证步骤、校验节点和错误处理路径的结构化工作流，LangGraph 有助于减少幻觉的影响。
>
> - 第 1 项。没有任何框架能完全消除 LLM 的幻觉问题，LangGraph 也不例外。
> - 第 3 项。LangGraph 的结构化方法能有效缓解幻觉问题，但会牺牲一定的响应速度。

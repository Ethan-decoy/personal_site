---
title: LlamaIndex 智能体与工作流自测
date: 2026-12-08
order: 8
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/llama-index/quiz2.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/llama-index/quiz2.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，按考点分节，将原题选项和解析改为列表与折叠解答，省略课程图片。
---

# LlamaIndex 智能体与工作流自测<span id="quiz2"></span><span id="快速自测不计分"></span>

同一个工作流连续运行两次，哪些信息会留到下一轮？这组题涉及工作流、上下文和检索工具的选择。

本测验不计分。每题选一项，选好后展开「参考解答」查看理由。需要回顾时，可查阅[LlamaIndex 中的智能体与上下文](agents.md)。

## AgentWorkflow 的职责<span id="q1-agentworkflow-在-llamaindex-中的主要作用是什么"></span>

AgentWorkflow 在 LlamaIndex 中的主要作用是什么？

1. 运行一个或多个带有工具的智能体
2. 创建没有记忆功能的单一数据查询智能体
3. 自动为智能体构建工具
4. 管理智能体记忆和状态

> [!ANSWER]
> **第 1 项符合题意。** AgentWorkflow 是快速创建包含一个或多个智能体的系统的主要方式。
>
> - 第 2 项。错误，AgentWorkflow 的功能远不止于此，QueryEngine 才是用于简单数据查询的组件。
> - 第 3 项。AgentWorkflow 不负责构建工具，这是开发者的职责。
> - 第 4 项。管理记忆和状态并非 AgentWorkflow 的主要功能。

## 跟踪工作流状态<span id="q2-哪个对象用于跟踪工作流的状态"></span>

哪个对象用于跟踪工作流的状态？

1. State
2. Context
3. WorkflowState
4. Management

> [!ANSWER]
> **第 2 项符合题意。** Context 是用于跟踪工作流状态的正确对象。
>
> - 第 1 项。State 不是用于管理工作流状态的正确对象。
> - 第 3 项。WorkflowState 不是正确对象。
> - 第 4 项。Management 不是有效的工作流状态管理对象。

## 在多轮交互间保留状态<span id="q3-如果希望智能体记住之前的交互应该使用哪个方法"></span>

如果希望智能体记住之前的交互，应该使用哪个方法？

1. run(query_str)
2. chat(query_str, ctx=ctx)
3. interact(query_str)
4. run(query_str, ctx=ctx)

> [!ANSWER]
> **第 4 项符合题意。** 通过传入并维护上下文，我们可以保持状态！
>
> - 第 1 项。.run(query_str) 不会维护对话历史记录。
> - 第 2 项。chat() 不是工作流的有效方法。
> - 第 3 项。interact() 不是智能体交互的有效方法。

## 智能体与检索工具的选择<span id="q4-agentic-rag-的关键特性是什么"></span>

Agentic RAG 的关键特性是什么？

1. 只能使用基于文档的工具在 RAG 工作流中回答问题
2. 像聊天机器人一样无需工具自动回答问题
3. 可以决定使用任何工具（包括 RAG 工具）来回答问题
4. 仅适用于函数调用智能体

> [!ANSWER]
> **第 3 项符合题意。** Agentic RAG 具有使用不同工具回答问题的灵活性。
>
> - 第 1 项。Agentic RAG 可以使用不同的工具，包括基于文档的工具。
> - 第 2 项。Agentic RAG 确实使用工具来回答问题。
> - 第 4 项。Agentic RAG 不局限于函数调用智能体。

---
title: LangGraph 导读
date: 2026-12-08
order: 1
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/langgraph/introduction.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/langgraph/introduction.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。
---

# LangGraph 导读<span id="欢迎来到-langgraph-的世界"></span>

欢迎来到学习旅程的下一站！在本章节中，您将学习如何使用 [`LangGraph`](https://github.com/langchain-ai/langgraph) 框架来构建应用程序，该框架能帮助您组织和编排复杂的 LLM 工作流。

`LangGraph` 是一个通过提供对智能体流程的**控制**工具，帮助您构建**生产就绪**应用程序的框架。

## 模块概览

在本单元中，您将探索：

### [LangGraph 的适用场景](when_to_use_langgraph.md)<span id="1️⃣-什么是-langgraph何时使用它"></span>
### [LangGraph 的构建模块](building_blocks.md)<span id="2️⃣-langgraph-的构建模块"></span>
### [用 LangGraph 构建邮件分类流程](first_graph.md)<span id="3️⃣-邮件分拣管家-alfred"></span>
### [用 LangGraph 构建文档分析智能体](document_analysis_agent.md)<span id="4️⃣-文档分析智能体-alfred"></span>
### [LangGraph 工作流自测](quiz1.md)<span id="5️⃣-随堂测验"></span>

> [!WARNING]
> 本节示例需要访问强大的 LLM/VLM 模型。我们使用 GPT-4o API 运行这些示例，因为该模型与 LangGraph 具有最佳兼容性。

通过本单元的学习，您将掌握构建健壮、有序且生产就绪的应用程序的能力！

需要说明的是，本节只是 LangGraph 的入门介绍，更多高级主题可以通过 LangChain 学院的免费课程学习：[LangGraph 入门指南](https://academy.langchain.com/courses/intro-to-langgraph)

让我们即刻启程！

## 扩展资源

- [LangGraph 智能体](https://langchain-ai.github.io/langgraph/) - LangGraph 智能体示例
- [LangChain 学院](https://academy.langchain.com/courses/intro-to-langgraph) - 来自 LangChain 的完整 LangGraph 课程

---
title: LlamaIndex 组件与工具自测
date: 2026-12-08
order: 5
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/llama-index/quiz1.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/llama-index/quiz1.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，按考点分节，将原题选项和解析改为列表与折叠解答，省略课程图片。
---

# LlamaIndex 组件与工具自测<span id="quiz1"></span><span id="小测验不计分"></span>

这组题从查询引擎讲到工具封装。做题时，留意哪些信息由函数提供，哪些工作由框架完成。

本测验不计分。每题选一项，选好后展开「参考解答」查看理由。需要回顾时，可查阅[在 LlamaIndex 中使用工具](tools.md)。

有关自测与学习的讨论，见[课程中的能力错觉示例](https://www.coursera.org/lecture/learning-how-to-learn/illusions-of-competence-BuFzf)。

## 查询引擎的作用<span id="q1-什么是-queryengine"></span>

什么是 QueryEngine？

1. 仅处理静态文本且不具备检索能力的系统
2. 在 RAG 过程中负责查找和检索相关信息组件
3. 仅存储向量嵌入而不具备搜索功能的工具
4. 仅用于评估响应质量的组件

> [!ANSWER]
> **第 2 项符合题意。** 这准确描述了 QueryEngine 的核心功能。
>
> - 第 1 项。QueryEngine 必须能够检索和处理相关信息。
> - 第 3 项。QueryEngine 的功能不仅限于存储嵌入 - 它需要主动搜索和检索信息。
> - 第 4 项。质量评估不属于 QueryEngine 的主要检索功能。

## 函数工具的用途<span id="q2-functiontools-的作用是什么"></span>

FunctionTools 的作用是什么？

1. 用于处理大量数据存储
2. 将 Python 函数转换为 Agent 可使用的工具
3. 允许 Agent 创建随机函数定义
4. 仅处理文本数据

> [!ANSWER]
> **第 2 项符合题意。** FunctionTools 通过封装 Python 函数使其可供 Agent 使用。
>
> - 第 1 项。FunctionTools 的主要目的不是数据存储。
> - 第 3 项。FunctionTools 有明确的功能封装目的，而非创建随机函数。
> - 第 4 项。FunctionTools 可以处理各种类型的函数，不限于文本处理。

## 工具集的来源<span id="q3-llamaindex-中的-toolspecs-是什么"></span>

LlamaIndex 中的 Toolspecs 是什么？

1. 它们是冗余的组件，不提供实际功能
2. 社区创建的工具集合，用于扩展 Agent 能力
3. 专门用于内存管理
4. 仅支持文本处理

> [!ANSWER]
> **第 2 项符合题意。** Toolspecs 允许社区共享和复用工具。
>
> - 第 1 项。Toolspecs 在 LlamaIndex 生态中具有重要作用。
> - 第 3 项。Toolspecs 的核心是提供工具，而非内存管理。
> - 第 4 项。Toolspecs 可以包含多种类型的工具，不限于文本处理。

## 从函数创建工具的条件<span id="q4-创建工具时需要什么"></span>

在本课用 Python 函数创建工具的例子中，哪些信息需要显式传入？

1. 必须定义函数、名称和描述
2. 仅需名称
3. 仅需描述
4. 仅需函数

> [!ANSWER]
> **第 4 项符合题意。** 名称和描述默认取自所提供函数的名称和文档字符串。
>
> - 第 1 项。虽然这些构成完整工具，但名称和描述可从函数和文档字符串解析。
> - 第 2 项。仍需函数和描述/文档字符串来确保工具文档完整性。
> - 第 3 项。必须包含函数才能使智能体执行具体操作。

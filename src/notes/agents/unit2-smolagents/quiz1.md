---
title: smolagents 框架选型自测
date: 2026-12-08
order: 3
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/smolagents/quiz1.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/smolagents/quiz1.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，按考点分节，将原题选项和解析改为列表与折叠解答，省略课程图片。
---

# smolagents 框架选型自测<span id="quiz1"></span><span id="小测验-不计分"></span>

从选择框架到共享工具，下面五道题分别考察 smolagents 的设计、适用场景和集成方式。

本测验不计分。每题选一项，选好后展开「参考解答」查看理由。需要回顾时，可查阅[smolagents 的适用场景](why_use_smolagents.md)。

## 框架的设计取舍<span id="q1-选择-smolagents-而非其他框架的主要优势之一是什么"></span>

选择 `smolagents` 而非其他框架的主要优势之一是什么？

1. 它使用高度专业化的配置文件和陡峭的学习曲线，确保只有专业开发人员能够使用它
2. 它支持代码优先方法，具有最少的抽象，让智能体通过 Python 函数调用直接交互
3. 它专注于基于 JSON 的操作，消除了智能体编写任何代码的需求
4. 它与单一 LLM 提供商和专用硬件深度集成

> [!ANSWER]
> **第 2 项符合题意。** smolagents 强调直接、以代码为中心的设计，具有最小的抽象。
>
> - 第 1 项。smolagents 设计注重简单性和最小代码复杂性，而不是陡峭的学习曲线。
> - 第 3 项。虽然 smolagents 支持基于 JSON 的工具调用（ToolCallingAgents），但该库强调基于代码的方法，如 CodeAgents。
> - 第 4 项。smolagents 支持多种模型提供商，并且不需要专用硬件。

## 适合使用框架的场景<span id="q2-在哪种情况下你可能最能从使用-smolagents-中受益"></span>

在哪种情况下，你可能最能从使用 smolagents 中受益？

1. 构建大型企业系统，需要数十个微服务和实时数据管道
2. 快速原型设计或实验智能体逻辑，特别是当你的应用相对简单直接时
3. 需要一个只支持基于云的 LLM 并禁止本地推理的框架
4. 需要高级编排、多模态感知和开箱即用的企业级功能的场景

> [!ANSWER]
> **第 2 项符合题意。** smolagents 设计用于简单灵活的智能体创建，无需大量设置开销。
>
> - 第 1 项。虽然可能，但 smolagents 更专注于轻量级、以代码为中心的实验，而不是重型企业基础设施。
> - 第 3 项。smolagents 提供与本地或托管模型的灵活集成，不仅限于基于云的 LLM。
> - 第 4 项。虽然你可以集成高级功能，但 smolagents 本身在核心上是轻量级和简约的。

## 接入不同模型<span id="q3-smolagents-在模型集成方面提供了灵活性哪个陈述最能反映其方法"></span>

smolagents 在模型集成方面提供了灵活性。哪个陈述最能反映其方法？

1. 它只提供一个内置模型，不允许自定义集成
2. 它可以与广泛的 LLM 一起使用，提供预定义的类如 TransformersModel、InferenceClientModel 和 LiteLLMModel
3. 它要求你为每次 LLM 使用实现自己的模型连接器
4. 它只与开源 LLM 集成，不支持商业 API

> [!ANSWER]
> **第 2 项符合题意。** smolagents 通过各种类支持灵活的模型集成。
>
> - 第 1 项。smolagents 支持多种不同的后端和用户定义的模型。
> - 第 3 项。有多种预构建的连接器使 LLM 集成变得简单直接。
> - 第 4 项。smolagents 可以与开源和商业模型 API 集成。

## 行动的表示方式<span id="q4-smolagents-如何处理基于代码的操作和基于-json-的操作之间的争论"></span>

smolagents 如何处理基于代码的操作和基于 JSON 的操作之间的争论？

1. 它只允许所有智能体任务使用基于 JSON 的操作，需要解析器来提取工具调用
2. 它通过 CodeAgent 专注于基于代码的操作，但也通过 ToolCallingAgent 支持基于 JSON 的工具调用
3. 它禁止任何外部函数调用，而是要求所有逻辑完全存在于 LLM 内部
4. 它要求用户在运行智能体之前手动将每个代码片段转换为 JSON 对象

> [!ANSWER]
> **第 2 项符合题意。** smolagents 主要推荐基于代码的操作，但也为喜欢或需要它的用户提供了基于 JSON 的替代方案。
>
> - 第 1 项。ToolCallingAgent 使用基于 JSON 的调用，但 smolagents 也提供主要的 CodeAgent 选项，可以编写 Python 代码。
> - 第 3 项。smolagents 专门设计用于授予 LLM 调用外部工具或代码的能力。
> - 第 4 项。smolagents 可以在 CodeAgent 路径中自动管理代码片段创建，无需手动 JSON 转换。

## 在 Hub 上共享和复用<span id="q5-smolagents-如何与-hugging-face-hub-集成以获得额外优势"></span>

smolagents 如何与 Hugging Face Hub 集成以获得额外优势？

1. 它自动将所有公共模型升级到商业许可层级
2. 它允许你推送和共享智能体或工具，使其他开发者易于发现和重用
3. 它完全禁用本地推理，只强制使用远程模型
4. 它永久存储所有基于代码的智能体，防止任何更新或版本控制

> [!ANSWER]
> **第 2 项符合题意。** smolagents 支持将智能体和工具上传到 HF Hub 供他人重用。
>
> - 第 1 项。Hub 集成不会改变模型或工具的许可层级。
> - 第 3 项。如果用户愿意，仍然可以进行本地推理；推送到 Hub 不会覆盖本地使用。
> - 第 4 项。Hub 仓库支持更新和版本控制，因此你可以随时修改基于代码的智能体。

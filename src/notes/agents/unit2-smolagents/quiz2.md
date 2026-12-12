---
title: smolagents 行动与工具自测
date: 2026-12-08
order: 8
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit2/smolagents/quiz2.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit2/smolagents/quiz2.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，按考点分节，将原题选项和解析改为列表与折叠解答，省略课程图片。
---

# smolagents 行动与工具自测<span id="quiz2"></span><span id="小测验不计分"></span>

先看工具怎样定义，再看智能体怎样提出调用、执行操作并使用结果。

本测验不计分。每题选一项，选好后展开「参考解答」查看理由。需要回顾时，可查阅[代码智能体的执行循环](code_agents.md)。

## 装饰器与工具子类<span id="q1-使用-tool-装饰器创建工具与创建-tool-的子类之间的主要区别是什么"></span>

使用 `@tool` 装饰器创建工具与创建 `Tool` 的子类之间的主要区别是什么？

1. 使用 `@tool` 装饰器是检索类工具的强制要求，而 `Tool` 的子类仅用于文本生成任务
2. 推荐使用 `@tool` 装饰器创建简单的基于函数的工具，而 `Tool` 的子类能为复杂功能或自定义元数据提供更大灵活性
3. `@tool` 只能用于多智能体系统，而创建 `Tool` 的子类适用于单智能体场景
4. 用 `@tool` 装饰函数可以替代文档字符串，而子类工具必须不包含文档字符串

> [!ANSWER]
> **第 2 项符合题意。** 装饰器方法更简单，但子类化允许更定制化的行为。
>
> - 第 1 项。两种方法都适用于任何类型的工具，包括检索类和文本生成类工具。
> - 第 3 项。所有智能体（单或多）都可以使用这两种方法定义工具，没有此类限制。
> - 第 4 项。两种方法都需要清晰的文档字符串。装饰器不会替代它们，子类仍然可以包含文档字符串。

## CodeAgent 的执行循环<span id="q2-codeagent-如何使用-react推理行动方法处理多步骤任务"></span>

CodeAgent 如何使用 ReAct（推理+行动）方法处理多步骤任务？

1. 它将每个步骤传递给多智能体系统中的不同智能体，然后合并结果
2. 它将所有操作存储为 JSON 格式以便解析，然后一次性执行所有操作
3. 它循环执行以下流程：编写内部思考、生成 Python 代码、执行代码并记录结果，直到得出最终答案
4. 它依赖视觉模块验证代码输出后才能继续下一步

> [!ANSWER]
> **第 3 项符合题意。** 这描述了 CodeAgent 使用的 ReAct 模式，包括迭代推理和代码执行。
>
> - 第 1 项。尽管多智能体系统可以分配任务，但 CodeAgent 本身可以使用 ReAct 独立处理多个步骤。
> - 第 2 项。此行为匹配 ToolCallingAgent 的基于 JSON 的方法，而非 CodeAgent。
> - 第 4 项。smolagents 支持视觉能力，但它们不是 CodeAgent 或 ReAct 方法的默认要求。

## 共享工具的用途<span id="q3-在-hugging-face-hub-上共享工具的主要优势是什么"></span>

在 Hugging Face Hub 上共享工具的主要优势是什么？

1. 它会自动将工具与 MultiStepAgent 集成以实现检索增强生成
2. 它允许他人在无需额外设置的情况下发现、重用并将您的工具集成到他们的 smolagents 中
3. 它确保只有 CodeAgent 可以调用该工具，而 ToolCallingAgent 无法调用
4. 它会将您的工具转换为具备完整视觉能力的图像处理函数

> [!ANSWER]
> **第 2 项符合题意。** 在 Hub 上共享使工具可供任何人（包括您自己）快速下载和重用。
>
> - 第 1 项。共享工具不会自动设置检索或多步逻辑，只是使工具可用。
> - 第 3 项。CodeAgent 和 ToolCallingAgent 都可以调用共享工具，没有基于智能体类型的限制。
> - 第 4 项。工具共享不会自动改变工具功能或增加视觉能力。

## 两种智能体的行动格式<span id="q4-toolcallingagent-在执行操作方面与-codeagent-有何不同"></span>

ToolCallingAgent 在执行操作方面与 CodeAgent 有何不同？

1. ToolCallingAgent 仅兼容多智能体系统，而 CodeAgent 可以单独运行
2. ToolCallingAgent 将所有推理委托给单独的检索智能体，然后返回最终答案
3. ToolCallingAgent 输出指定工具调用和参数的 JSON 指令，这些指令会被解析并执行
4. ToolCallingAgent 仅适用于单步任务，在调用一个工具后自动停止

> [!ANSWER]
> **第 3 项符合题意。** ToolCallingAgent 使用 JSON 方法来定义工具调用。
>
> - 第 1 项。两种智能体都可以单独使用或作为多智能体系统的一部分。
> - 第 2 项。ToolCallingAgent 仍然使用主 LLM 进行推理，不完全依赖检索智能体。
> - 第 4 项。ToolCallingAgent 可以像 CodeAgent 一样根据需要执行多个步骤。

## 默认工具箱的用途<span id="q5-smolagents-默认工具箱包含哪些内容为什么要使用它"></span>

本课示例中的 smolagents 默认工具箱有哪些用途？

1. 它提供常用工具集（如 DuckDuckGo 搜索、PythonInterpreterTool 和最终答案工具）用于快速原型开发
2. 它默认仅支持基于视觉的任务（如图像分类或 OCR）
3. 它专门为多智能体系统设计，与单 CodeAgent 不兼容
4. 它添加了基于检索的高级功能，支持来自向量存储的大规模问答

> [!ANSWER]
> **第 1 项符合题意。** 默认工具箱包含这些现成工具，便于在构建智能体时快速集成。
>
> - 第 2 项。尽管 smolagents 可以集成视觉功能，但默认工具箱并非专门面向视觉任务。
> - 第 3 项。默认工具箱适用于任何智能体类型，包括单智能体和多智能体设置。
> - 第 4 项。虽然可以构建检索工具，但默认工具箱不会自动提供高级 RAG 功能。

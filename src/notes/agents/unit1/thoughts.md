---
title: 思考、内部推理与 ReAct 方法
date: 2026-12-08
order: 9
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit1/thoughts.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit1/thoughts.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。
---

# 思考、内部推理与 ReAct 方法

> [!TIP] 智能体如何决定下一步
> 本节介绍 AI 智能体内部的推理与规划过程。智能体借助内部推理分析信息，把复杂问题拆成可处理的步骤，再决定接下来采取什么行动。
>
> 本节也介绍 ReAct。这种提示方法让模型逐步思考，并在推理过程中采取行动。

思考（Thought）指智能体为完成任务而进行的**内部推理与规划**。

智能体使用大语言模型分析提示中给出的信息，可以把这个过程理解为模型处理问题时的内在独白。它根据当前观察判断下一步行动，把复杂任务拆成较小的步骤，回顾先前的尝试，再根据新信息调整计划。

## 常见的思考类型<span id="-常见的思考类型"></span>

| 思考类型 | 示例 |
| --- | --- |
| 规划 | 「我需要把任务分成三步，先收集数据，再分析趋势，最后生成报告。」 |
| 分析 | 「从报错来看，问题可能出在数据库连接参数上。」 |
| 决策 | 「考虑到用户的预算，我应该推荐中档方案。」 |
| 解决问题 | 「要优化这段代码，我应该先做性能分析，找出瓶颈。」 |
| 利用记忆 | 「用户之前说过更喜欢 Python，我会用 Python 给出示例。」 |
| 自我反思 | 「刚才的方法效果不好，我应该换一种策略。」 |
| 确定目标 | 「要完成这项任务，我需要先明确验收标准。」 |
| 确定优先级 | 「应该先修复安全漏洞，再添加新功能。」 |

> 针对函数调用微调过的大语言模型可以省略显式的思考步骤。具体做法见[行动与环境交互](actions.md)。

## 思维链（Chain-of-Thought，CoT）<span id="-思维链chain-of-thoughtcot"></span>

**思维链（CoT）**是一种提示方法，引导模型在给出最终答案前逐步推理。提示常以「让我们一步一步思考」开头。模型可以依靠内部推理完成逻辑或数学题，整个过程只使用当前上下文。

### 思维链示例<span id="-cot-示例"></span>

题目是求 200 的 15%。模型分别算出 200 的 10% 是 20、5% 是 10，最后加得 30。

```
Question: What is 15% of 200?
Thought: Let's think step by step. 10% of 200 is 20, and 5% of 200 is 10, so 15% is 30.
Answer: 30
```

## ReAct 中的推理与行动<span id="️-react推理与行动"></span>

**ReAct** 把推理（Reasoning）和行动（Acting）结合起来。提示引导模型逐步思考，并在推理步骤之间调用工具。智能体可以交替执行下列步骤，处理需要多轮操作的复杂任务。

- 思考（Thought），根据当前信息进行推理。
- 行动（Action），调用所需工具。
- 观察（Observation），读取工具返回的结果。

### ReAct 示例<span id="-react-示例"></span>

模型需要知道巴黎的最新天气。它先发起搜索，读到工具返回的天气信息后，再据此回答。

```
Thought: I need to find the latest weather in Paris.
Action: Search["weather in Paris"]
Observation: It's 18°C and cloudy.
Thought: Now that I know the weather...
Action: Finish["It's 18°C and cloudy in Paris."]
```

原课程图中的（d）展示了 ReAct 的做法。模型收到「让我们一步一步思考」的提示，并在思考步骤之间执行行动。

## ReAct 与思维链的区别<span id="-比较-react-与-cot"></span>

| 特征 | 思维链（CoT） | ReAct |
| --- | --- | --- |
| 逐步推理 | ✅ 支持 | ✅ 支持 |
| 使用外部工具 | ❌ 不调用 | ✅ 通过行动调用，并读取观察结果 |
| 适用任务 | 逻辑、计算和内部推理 | 查找信息、需要根据反馈调整的多步任务 |

> [!TIP] 在训练阶段学习推理
> 课程以 DeepSeek R1 和 OpenAI 的 o1 为例，介绍经过微调后先推理再回答的模型。`<think>` 和 `</think>` 等结构化标记可用于区分推理阶段和最终答案。
>
> CoT 和 ReAct 都通过提示引导模型。这里的做法发生在训练阶段，模型从训练示例中学习推理。

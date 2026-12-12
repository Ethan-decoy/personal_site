---
title: 思考、行动与观察的循环
date: 2026-12-08
order: 8
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit1/agent-steps-and-structure.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit1/agent-steps-and-structure.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。沿用纽约天气例子，用文字补充原图中的循环和系统消息，标明请求、示意结果与最终答复的来源。
---

# 思考、行动与观察的循环<span id="通过思考-行动-观察循环理解-ai-智能体-understanding-ai-agents-through-the-thought-action-observation-cycle"></span>

用户问 Alfred：“今天纽约的天气如何？”模型能写出一句听起来像天气预报的话。要回答今天的情况，Alfred 还需要查到纽约的天气记录。沿着这次查询，可以看清模型、运行程序和工具各做了什么。

## 思考、行动与观察的分工<span id="核心组件-core-components"></span>

- **思考（Thought）**。根据目标和已有信息，决定下一步要做什么。这里需要一份纽约的天气记录。
- **行动（Action）**。模型提出工具名和参数，运行程序据此调用工具。
- **观察（Observation）**。程序把工具返回的数据或错误交给模型，作为下一轮判断的依据。

## 从观察结果到下一步行动<span id="思考-行动-观察循环-the-thought-action-observation-cycle"></span>

可以把这个过程想成一个循环。第一次，模型看到用户的问题和可用工具的说明。第二次，输入里多了刚才的查询结果。只要抓住这次新增的信息，就能解释 Alfred 为什么会换一种做法。

系统消息可以约定 Alfred 的职责、可用工具和停止条件。下面是一段示意。

> 你负责查询天气。用 `get_weather` 查询指定城市。拿到对应城市的天气后，向用户报告结果。缺少城市时，先向用户询问。如果查询失败，说明缺少哪些信息。

如果工具只返回“未找到城市”，Alfred 仍然缺少天气数据。可以核对地名或请用户补充信息。拿到所需数据后就可以答复。实际运行还可能因出错或达到步数上限而结束。

## Alfred 查询纽约天气<span id="阿尔弗雷德天气智能体-alfred-the-weather-agent"></span>

### 确定要查询的信息<span id="思考-thought"></span>

“今天纽约的天气如何？”这句话给出了地点和时间。下面用一组示意数据跟踪调用过程，数值仅用于演示。

### 发出天气查询请求<span id="行动-action"></span>

在本例里，模型用 JSON 表达一次查询请求。`action` 指定工具，`action_input` 给出参数。

 ```
    {
      "action": "get_weather",
      "action_input": {
        "location": "New York"
      }
    }
 ```

到这里，模型已经选定了城市。请求里还没有气温。运行程序接下来才会把 `New York` 传给 `get_weather`。

### 读取工具返回的天气<span id="观察-observation"></span>

假设工具返回“纽约，多云，15 °C，湿度 60%”。运行程序把这条记录加入对话，模型在下一轮才能读到纽约的天气状况、气温和湿度。

### 判断信息是否足够<span id="更新的思考-updated-thought"></span>

用户问的是纽约当天的天气。若返回的是另一座城市的记录，即使温度和湿度齐全，也得重新确认地点。本例的记录对应纽约，已足以回答这次询问。

### 把结果告诉用户<span id="最终行动-final-action"></span>

Alfred 可以这样答复用户。

> 纽约今天多云，气温 15 °C，湿度 60%。

回看最初的 JSON 请求，`New York` 来自用户，15 °C 和 60% 来自工具。这也给了我们一个追查错误的办法。地点错了，先看请求参数。气温和工具返回的数值不一致，再对照最终答复与观察记录。

后面三节分别展开[思考与 ReAct](thoughts.md)、[行动与工具执行](actions.md)和[观察与反馈](observations.md)。

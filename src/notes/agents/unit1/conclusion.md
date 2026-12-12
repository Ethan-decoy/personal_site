---
title: 智能体基础小结
date: 2026-12-08
order: 15
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit1/conclusion.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit1/conclusion.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，用天气查询串联本单元的实作与回读入口，将结尾祝语排作正文，省略课程图片。
---

# 智能体基础小结<span id="conclusion"></span><span id="总结"></span>

回到[纽约天气查询](agent-steps-and-structure.md#alfred-查询纽约天气)。看到回答中的“15 °C”，你能从运行记录里找到这个数最早出现的位置吗？

在[简单智能体的两次尝试](dummy-agent-library.md#简单智能体)中，第一次由模型接着写出天气，第二次由程序调用模拟的 `get_weather`，再把结果交给模型。要确认一次工具调用确实发生过，可以依次查找模型提出的请求、程序执行的函数和追加到对话中的返回值。

再看[用 smolagents 创建的智能体](tutorial.md)，试着在自己的运行记录中找出这三处。接下来的[函数调用微调](../bonus-unit1/fine-tuning.md)会讲怎样训练模型，让它根据用户的请求生成合适的工具调用。

通过[智能体基础测验](final-quiz.md)后，可以[领取单元证书](https://huggingface.co/spaces/agents-course/unit1-certification-app)。课程建议可提交到[课程反馈表](https://docs.google.com/forms/d/e/1FAIpQLSe9VaONn0eglax0uTwi29rIn4tM7H2sYmmybmG5jJNlE5v0xA/viewform?usp=dialog)。

<span id="继续学习保持优秀-">继续学习，保持优秀 🤗</span>

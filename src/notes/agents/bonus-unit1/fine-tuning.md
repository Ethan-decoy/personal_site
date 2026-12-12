---
title: 微调模型以调用函数
date: 2026-12-08
order: 3
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/bonus-unit1/fine-tuning.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/bonus-unit1/fine-tuning.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。用工具请求说明本例的训练目标，合并对模型选择和适配器的重复说明。
---

# 微调模型以调用函数<span id="让我们为函数调用微调模型-lets-fine-tune-your-model-for-function-calling"></span>

用户说“查一下纽约的天气”，模型需要从可用工具中选出 `get_weather`，再把 `New York` 填进地点参数。要让模型学会这样的[函数调用](../unit1/agent-steps-and-structure.md#发出天气查询请求)，训练样本就要让它看到用户的请求、可用的工具和相应的调用方式。

## 选择指令微调模型<span id="我们如何训练模型进行函数调用"></span>

[google/gemma-2-2b](https://huggingface.co/google/gemma-2-2b) 是基础模型。它在大量文本上接受**预训练**，学习预测下一个词元。接到一段对话时，能续写这段文字，还不能保证它会按用户的指令办事。

Gemma 团队在这个基础上做了**指令微调**，得到 [google/gemma-2-2b-it](https://huggingface.co/google/gemma-2-2b-it)。本例从这个版本开始。它已经练习过在对话中遵循指令，这次的训练就可以集中在选择函数、填写参数和按约定格式输出调用上。

训练还可以让模型的回答符合特定偏好，这称为**偏好对齐**。例如，客服场景可能要求模型即使遇到生气的顾客也要礼貌回应。选择模型时，要看它已经接受过哪些训练。

## 低秩适应（LoRA）<span id="lora大语言模型的低秩适应"></span>

本例用**低秩适应（Low-Rank Adaptation，LoRA）**减少需要训练的参数。以 Transformer 中的线性层为例，先固定原有权重，再用两个较小矩阵的乘积表示权重的改变量。这两个矩阵就是要训练的适配器参数。

训练时只更新适配器，可以减少保存梯度和优化器状态所需的内存。训练结束后，可以单独保存、分享适配器。推理时，既可以把适配器和对应的原模型一起加载，也可以先把改变量合并到原权重中。具体计算见 [Hugging Face 的 LoRA 教程](https://huggingface.co/learn/nlp-course/chapter11/4?fw=pt)。

## 为函数调用微调模型

打开[函数调用微调笔记本](https://huggingface.co/agents-course/notebooks/blob/main/bonus-unit1/bonus-unit1.ipynb)查看训练样本与适配器配置，也可以[在 Google Colab 中运行这份笔记本](<https://colab.research.google.com/#fileId=https://huggingface.co/agents-course/notebooks/blob/main/bonus-unit1/bonus-unit1.ipynb>)。

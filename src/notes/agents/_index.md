---
title: Agents
date: 2026-12-08
sidebarGroups: outline
---

# Agents

## 基础

### [引言](unit0/_index.md)

- [智能体的由来与演进](unit0/introduction.md)

### [智能体基础](unit1/_index.md)

- [智能体的组成与行为](unit1/what-are-agents.md)
- [大语言模型的工作原理](unit1/what-are-llms.md)
- [消息与特殊词元](unit1/messages-and-special-tokens.md)
- [智能体的工具](unit1/tools.md)
- [大语言模型、消息与工具自测](unit1/quiz2.md)
- [思考、行动与观察的循环](unit1/agent-steps-and-structure.md)
- [思考、内部推理与 ReAct 方法](unit1/thoughts.md)
- [行动与环境交互](unit1/actions.md)
- [观察与反馈](unit1/observations.md)
- [实作准备](unit1/practice-setup.md)
- [简单智能体库](unit1/dummy-agent-library.md)
- [用 smolagents 创建第一个智能体](unit1/tutorial.md)
- [智能体基础测验](unit1/final-quiz.md)
- [智能体基础小结](unit1/conclusion.md)

## 开发框架

### [框架概览与选型](unit2/_index.md)

- [智能体框架的用途与选择](unit2/introduction.md)

### [smolagents](unit2-smolagents/_index.md)

- [smolagents 简介](unit2-smolagents/introduction.md)
- [smolagents 的适用场景](unit2-smolagents/why_use_smolagents.md)
- [smolagents 框架选型自测](unit2-smolagents/quiz1.md)
- [构建代码智能体](unit2-smolagents/code_agents.md)
- [工具调用智能体与 JSON 指令](unit2-smolagents/tool_calling_agents.md)
- [创建和共享 smolagents 工具](unit2-smolagents/tools.md)
- [用 smolagents 构建检索智能体](unit2-smolagents/retrieval_agents.md)
- [smolagents 行动与工具自测](unit2-smolagents/quiz2.md)
- [多智能体系统](unit2-smolagents/multi_agent_systems.md)
- [视觉与浏览器智能体](unit2-smolagents/vision_agents.md)
- [smolagents 综合测验](unit2-smolagents/final_quiz.md)
- [smolagents 小结](unit2-smolagents/conclusion.md)

### [LlamaIndex](unit2-llama-index/_index.md)

- [LlamaIndex 简介](unit2-llama-index/introduction.md)
- [LlamaHub 简介](unit2-llama-index/llama-hub.md)
- [LlamaIndex 的核心组件](unit2-llama-index/components.md)
- [在 LlamaIndex 中使用工具](unit2-llama-index/tools.md)
- [LlamaIndex 组件与工具自测](unit2-llama-index/quiz1.md)
- [在 LlamaIndex 中使用智能体](unit2-llama-index/agents.md)
- [在 LlamaIndex 中创建智能工作流](unit2-llama-index/workflows.md)
- [LlamaIndex 智能体与工作流自测](unit2-llama-index/quiz2.md)
- [LlamaIndex 小结](unit2-llama-index/conclusion.md)

### [LangGraph](unit2-langgraph/_index.md)

- [LangGraph 导读](unit2-langgraph/introduction.md)
- [LangGraph 的适用场景](unit2-langgraph/when_to_use_langgraph.md)
- [LangGraph 的构建模块](unit2-langgraph/building_blocks.md)
- [用 LangGraph 构建邮件分类流程](unit2-langgraph/first_graph.md)
- [用 LangGraph 构建文档分析智能体](unit2-langgraph/document_analysis_agent.md)
- [LangGraph 工作流自测](unit2-langgraph/quiz1.md)
- [LangGraph 小结](unit2-langgraph/conclusion.md)

## 应用与评测

### [Agentic RAG 实作](unit3-agentic-rag/_index.md)

- [Agentic RAG 晚会用例导读](unit3-agentic-rag/introduction.md)
- [智能体与检索增强生成（Agentic RAG）](unit3-agentic-rag/agentic-rag.md)
- [为宾客信息创建检索工具](unit3-agentic-rag/invitees.md)
- [构建并集成晚会助手工具](unit3-agentic-rag/tools.md)
- [创建你的 Gala 智能体](unit3-agentic-rag/agent.md)
- [Agentic RAG 实作小结](unit3-agentic-rag/conclusion.md)

### [智能体可观测性与评估](bonus-unit2/_index.md)

- [智能体可观测性与评估导读](bonus-unit2/introduction.md)
- [可观测性与评估指标](bonus-unit2/what-is-agent-observability-and-evaluation.md)
- [监控和评估智能体](bonus-unit2/monitoring-and-evaluating-agents-notebook.md)
- [智能体追踪与评估自测](bonus-unit2/quiz.md)

### [GAIA 基准实作](unit4/_index.md)

- [GAIA 项目说明](unit4/introduction.md)
- [GAIA 基准与难度分级](unit4/what-is-gaia.md)
- [提交智能体并查看 GAIA 评测结果](unit4/hands-on.md)
- [GAIA 项目小结](unit4/conclusion.md)
- [延伸阅读与后续学习](unit4/additional-readings.md)

## 专题

### [函数调用微调](bonus-unit1/_index.md)

- [函数调用微调导读](bonus-unit1/introduction.md)
- [函数调用的基本原理](bonus-unit1/what-is-function-calling.md)
- [微调模型以调用函数](bonus-unit1/fine-tuning.md)
- [函数调用微调小结](bonus-unit1/conclusion.md)

### [宝可梦对战智能体](bonus-unit3/_index.md)

- [对战智能体导读](bonus-unit3/introduction.md)
- [大语言模型在游戏中的应用](bonus-unit3/state-of-art.md)
- [从 LLM 到 AI 智能体](bonus-unit3/from-llm-to-agents.md)
- [构建你自己的宝可梦对战智能体](bonus-unit3/building_your_pokemon_agent.md)
- [启动你的宝可梦战斗智能体](bonus-unit3/launching_agent_battle.md)
- [对战智能体小结](bonus-unit3/conclusion.md)

---
title: 实作准备
date: 2026-12-08
order: 11.5
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit0/onboarding.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit0/onboarding.mdx
license: Apache-2.0
changes: 从原课程入门指南整理到第 1 单元，保留账号准备与本地运行示例。
---

# 实作准备

跟做示例需要能读懂 Python 基本语法。需要回顾模型怎样生成文本时，可以翻看[大语言模型的工作原理](what-are-llms.md)。

调用课程里的远程推理服务、向 Hugging Face Hub 上传模型或智能体，或者创建 Space 时，准备一台能联网的电脑和一个 [Hugging Face 账号](https://huggingface.co/join)。

## 用 Ollama 在本地运行

远程推理额度用完时，可以试试在本地用 Ollama 运行模型。

1. 安装Ollama

    请按照<a href="https://ollama.com/download" target="_blank">官方说明</a>安装Ollama

2. 本地拉取模型

    ```bash
    ollama pull qwen2:7b
    ```
   这里拉取的是 [qwen2:7b 模型](https://ollama.com/library/qwen2:7b)。[Ollama 模型列表](https://ollama.com/search)也提供其他选择。

3. 在终端中启动 Ollama

    ``` bash
    ollama serve
    ```

    如果遇到`listen tcp 127.0.0.1:11434: bind: address already in use`错误，你可以使用命令`sudo lsof -i :11434`来识别当前占用该端口的进程ID（PID）。若该进程是`ollama`，则可能是上述安装脚本已启动了ollama服务，因此可以跳过此命令直接使用Ollama。

4. 使用`LiteLLMModel`替代`InferenceClientModel`

   要在`smolagents`中使用`LiteLLMModel`模块，可运行`pip`命令安装该模块。

``` bash
    pip install 'smolagents[litellm]'
```

``` python
    from smolagents import LiteLLMModel

    model = LiteLLMModel(
        model_id="ollama_chat/qwen2:7b",  # Or try other Ollama-supported models
        api_base="http://127.0.0.1:11434",  # Default Ollama local server
        num_ctx=8192,
    )
```

5. 为什么这种方式可行？

- Ollama通过`http://localhost:11434`提供一个与OpenAI兼容的API，用于本地模型服务。
- `LiteLLMModel`设计用于与任何支持OpenAI chat/completion API格式的模型进行通信。
- 这意味着你可以无缝地将`InferenceClientModel`替换为`LiteLLMModel`，无需其他代码改动从而实现即插即用的解决方案。

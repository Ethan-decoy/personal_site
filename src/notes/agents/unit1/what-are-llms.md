---
title: 大语言模型的工作原理
date: 2026-12-08
order: 4
source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/en/unit1/what-are-llms.mdx
translation-source: https://github.com/huggingface/agents-course/blob/cab39fb8dc2e9ea60fa356040c7e8f6e5bbd196a/units/zh-CN/unit1/what-are-llms.mdx
license: Apache-2.0
changes: 采用简体中文译稿，依据同版本英文原文补齐译稿缺漏，适配本站标题、组件与链接，省略课程图片。改写篇名与开头，说明大语言模型在智能体中的输入和输出。重写基本概念，补充可核对的分词示例、模型结构与生成配置。用同一条会议通知解释三种 Transformer 结构，补充 Gemini Embedding 2、gpt-oss 和 Whisper 的架构示例，用 gpt-oss-20b 的聊天模板和生成配置说明消息边界、助手消息起点与停止条件。补写逐词元解码的过程、贪心与束搜索的对照示例及演示步骤。用会议通知和 gpt-oss-20b 的配置讲解注意力与上下文窗口。用同一条通知对照两种问法，说明提示怎样影响回答。用会议通知说明自监督预训练和监督微调各自使用的训练目标，并补写后训练。删去概述本地运行和云端 API 的一节。将篇末的课程链接和运行说明改为知识点小结。用会议查询说明模型如何根据已有信息答复，以及程序如何处理模型提出的工具调用请求。
---

# 大语言模型的工作原理<span id="什么是大语言模型"></span>

上一篇讲到，智能体可以借助模型决定下一步。在本书的例子里，我们主要用**大语言模型（LLM）**做这类判断。用户发来的消息、工具返回的结果，都可以作为模型的输入。模型据此给出答复，或者提出调用工具的请求。

## 大语言模型的基本概念

大语言模型从大量训练数据中学习语言的规律。本书的文本生成示例主要用到**自回归语言模型**。这类模型根据已有的词元序列预测下一个词元，逐步写出答复。 [自回归语言建模](https://huggingface.co/docs/transformers/en/tasks/language_modeling)

### 从文本到词元<span id="文本怎样变成词元"></span>

一段文字送进模型之前，**分词器（tokenizer）**先把它切成一串**词元（token）**，再把每个词元换成词表里的整数编号。词元可以是一个词、词的一部分或者一个标点。空格也可能和相邻文字一起编码。换一套分词规则或词表，同一段文字的切分和编号都可能变。 [子词切分与词元编号](https://huggingface.co/learn/llm-course/chapter2/4#subword-tokenization)

以 GPT-2 的默认分词器为例，`Hello world` 会被编码为 `[15496, 995]`。如果在开头加一个空格，结果会变成 `[18435, 995]`。两次都得到两个词元，多出来的空格和 `Hello` 编在了同一个词元里。 [GPT-2 分词示例及复现代码](https://huggingface.co/docs/transformers/en/model_doc/gpt2#transformers.GPT2Tokenizer)

### Transformer 的三种常见结构

Transformer 处理一个词元时，会通过**注意力机制**参考上下文里的其他词元。原始的 Transformer 由编码器和解码器组成，论文用它做了机器翻译。 [Transformer 的编码器和解码器](https://arxiv.org/abs/1706.03762)

假设我们收到一条通知「会议从周三改到周五下午」。改期后什么时候开会？

- **仅编码器（encoder-only）**读完整条通知，为每个位置算出一组包含上下文信息的数字，称为这个位置的**表示**。例如，「周五」的表示能结合前面的「改到」和后面的「下午」。训练过的分类器可以利用这些表示，标出改期后的时间。编码结果也可以用于搜索。Google 的 **Gemini Embedding 2** 会把整条通知汇成一组数字，程序可以拿它和搜索词的表示比较，找到意思相近的通知。 [Gemini Embedding 2 怎样编码文本](https://arxiv.org/html/2605.27295v1#S3.SS1)
- **仅解码器（decoder-only）**的生成模型把通知和问题一起作为输入，从末尾接着写。它可以逐个生成词元，写出「周五下午」。写到「周五」后，接下来的预测也会参考这部分文字。OpenAI 开放权重的 **gpt-oss** 就采用这种结构，有 `gpt-oss-20b` 和 `gpt-oss-120b` 两种参数规模。 [gpt-oss 的架构与参数规模](https://deploymentsafety.openai.com/gpt-oss)
- **编码器–解码器（encoder–decoder）**先用编码器读取通知和问题。解码器参考编码器给出的表示和已经写出的内容，逐步写出「周五下午」。OpenAI 的 **Whisper** 用这种分工做语音转写。如果这条通知来自录音，编码器处理从录音里提取的特征，解码器根据编码结果写出转写文本。 [Whisper 怎样转写录音](https://openai.com/index/whisper/)

### 特殊词元与停止生成

把前面的会议通知和问题作为一条用户消息交给 `gpt-oss-20b` 时，程序先按模型的**聊天模板**拼出文本，再用分词器把它换成词元编号。下面是设置 `add_generation_prompt=True` 时，分词前的文本末尾。 [gpt-oss-20b 的聊天模板](https://huggingface.co/openai/gpt-oss-20b/blob/main/chat_template.jinja)

```text
<|start|>user<|message|>会议从周三改到周五下午。改期后什么时候开会？<|end|><|start|>assistant
```

`<|start|>user<|message|>` 引出用户的文字，`<|end|>` 标出这条消息的末尾。像 `<|end|>` 这样用来标明消息结构的词元叫作**特殊词元**。模板接上的 `<|start|>assistant` 标出助手消息的开头，模型从这里继续生成。

`gpt-oss-20b` 用 `<|return|>` 标记最终答复已经写完。这样用来结束本轮生成的标记叫作**结束词元（EOS，End of Sequence）**。消息边界和停止词元取决于所用的模板与生成配置，有时也可以用同一个词元。 [gpt-oss 的消息边界和停止标记](https://developers.openai.com/cookbook/articles/openai-harmony#message-format)

在 Transformers 中，`eos_token_id` 可以指定一个或多个停止词元编号。每得到一个新词元，生成程序就检查它的编号。如果命中其中任一编号，或新生成的词元数达到 `max_new_tokens` 设定的上限，程序就结束本轮生成。 [Transformers 的生成配置](https://huggingface.co/docs/transformers/en/main_classes/text_generation#transformers.GenerationConfig)

> [!TIP] 核对 gpt-oss-20b 的消息边界与停止词元
>
> 1. 在分词器配置的 `added_tokens_decoder` 中找到 `<|end|>` 和 `<|return|>`，它们的编号分别是 `200007` 和 `200002`。同一份配置中的 `eos_token` 是 `<|return|>`。 [gpt-oss-20b 的分词器配置](https://huggingface.co/openai/gpt-oss-20b/blob/main/tokenizer_config.json)
> 2. 在生成配置中查 `eos_token_id`，它的值是 `[200002, 199999, 200012]`。对照上一步，沿用这份配置时，新生成的 `<|return|>` 会命中列表中的 `200002`，程序随即结束本轮生成。 [gpt-oss-20b 的生成配置](https://huggingface.co/openai/gpt-oss-20b/blob/main/generation_config.json)

## 理解下一个词元预测

假设模型已经写到「会议改到」。它根据当前词元序列算出上下文的表示，再给词表里的每个词元打分。这组分数描述哪些词元更可能接在这里。生成程序按设定的**解码策略**选词元，把选中的词元接到序列末尾，供模型预测下一步。 [模型输出的词元分数](https://huggingface.co/docs/transformers/en/main_classes/output#transformers.modeling_outputs.CausalLMOutput)

**贪心解码（greedy decoding）**每一步都选当前得分最高的词元。**束搜索（beam search）**会给每条候选续写试接不同的词元，再按整条续写的得分筛选，只留下分数靠前的几条。最多留几条由**束宽**决定。生成结束时，程序在保留下来的候选中选出得分最高的结果。 [贪心解码与束搜索](https://huggingface.co/docs/transformers/en/generation_strategies#basic-decoding-methods)

用一组示意概率看看这两种策略怎么选。假设接在「会议改到」后面的两个候选词元是 A 和 B，下表列出它们各自最可能的第二步。把两步的概率乘起来，就得到这条续写的概率。

| 第一步的候选词元 | 第一步的概率 | 第二步最高的概率 | 两步续写的概率 |
| --- | ---: | ---: | ---: |
| A | 60% | 50% | 60% × 50% = 30% |
| B | 40% | 90% | 40% × 90% = 36% |

贪心解码第一步选 A，写完两步得到概率为 30% 的续写。束宽设为 2 时，A 和 B 都能进入第二步。比较两步的结果后，B 开头的续写以 36% 排在最前。

- 在 SmolLM2 的解码演示里，用预填的 `The Capital of France is` 点击 `Decode`，观察每一步选出的词元怎样接到现有文字的末尾。 [逐词元解码演示](https://agents-course-decoding-visualizer.hf.space/)
- 在 GPT-2 的束搜索演示里用预填的英文提示。把 `Number of steps` 设为 4、`Length penalty` 设为 0、`Number of return sequences` 设为 1。分别把 `Number of beams` 设为 2 和 4，各点一次 `Run`，对照每一轮保留下来的候选。 [束搜索演示](https://agents-course-beam-search-visualizer.hf.space/)

## 注意力机制与上下文窗口

前面的会议通知里有两个时间。「从……改到……」说明「周三」是原定时间，「周五下午」是新的开会时间。在自回归生成中，Transformer 会通过**注意力机制**给当前位置能参考的各个词元分配权重，再按权重汇合它们的信息。汇合后的信息会参与计算下一个词元的分数。 [Transformer 论文中的注意力计算](https://arxiv.org/pdf/1706.03762#page=4)

**上下文窗口（context window）**规定了一次生成可用的词元总量上限。送给模型的对话、工具结果和聊天模板加上的标记，都算作输入。模型已经生成的词元也占用同一个窗口。 [上下文窗口如何计数](https://developers.openai.com/api/docs/guides/conversation-state#managing-the-context-window)

`gpt-oss-20b` 的上下文窗口是 131,072 个词元。模型交替使用全注意力层和滑动注意力层。全注意力层可以直接参考从序列开头到当前位置的词元。滑动注意力层用随当前位置移动的窗口参考最近的一段词元，配置里的 `sliding_window` 为 `128`。 [gpt-oss-20b 的上下文规格](https://developers.openai.com/api/docs/models/gpt-oss-20b) · [注意力层配置](https://huggingface.co/openai/gpt-oss-20b/blob/main/config.json)

## 提示对回答的影响<span id="提示怎样影响回答"></span>

程序把前面的会议通知和问题按聊天模板整理好，再交给模型。模型在开始生成前收到的这份输入，叫作**提示（prompt）**。通知提供事实，问题说明要找哪条信息。 [聊天模板怎样整理消息](https://huggingface.co/docs/transformers/en/chat_templating)

通知写着「会议从周三改到周五下午」。问「原定什么时候开会？」时，从通知里读到的答案是「周三」。问「改期后什么时候开会？」时，答案是「周五下午」。

## 从预训练到后训练<span id="大语言模型是如何训练的"></span>

本书讲到的自回归语言模型，通常先用大量文本做**预训练（pretraining）**。拿「会议从周三改到周五下午」作示意，假设「改到」「周五」「下午」各是一个词元。模型根据读到「改到」为止的词元，给下一个词元打分。训练程序从原文取出紧接着的「周五」作为目标，根据模型给这个词元算出的概率调整参数。

这种由原文本身提供训练答案的方式叫作**自监督学习**。**掩码语言建模**也属于自监督学习。它会遮住原文中的一部分词元，让模型根据其余内容猜回被遮住的词元。 [自监督语言建模的两种目标](https://huggingface.co/learn/llm-course/chapter1/4#transformers-are-language-models)

预训练帮助模型学到词元怎样组合、怎样随上下文变化。模型把这些规律用在训练中未见过的文本上，体现的是**泛化能力**。可以用事先留出的文本检查模型预测下一个词元的表现。 [自回归语言模型的训练与评估](https://huggingface.co/docs/transformers/en/tasks/language_modeling#train)

预训练完成后，可以通过**后训练（post-training）**让模型学会按任务要求作答。**监督微调（SFT）**是其中一种做法。仍用会议通知作示意，训练样本的输入是通知和「改期后什么时候开会？」。事先准备好的目标答复是「周五下午」。训练程序根据模型对目标答复中各个词元的预测调整参数。训练样本也可以把类别、代码或工具调用请求作为目标输出。 [监督微调的训练样本](https://huggingface.co/docs/trl/en/sft_trainer#expected-dataset-type-and-format)

后训练还可以采用**强化学习**，训练程序根据模型生成结果得到的奖励来调整参数。前文用到的 `gpt-oss-20b` 在后训练中采用了监督微调和强化学习，训练内容包括推理和工具使用。 [gpt-oss 的后训练](https://openai.com/index/introducing-gpt-oss/#post-training)

## 大语言模型在智能体中的作用<span id="智能体怎样使用大语言模型"></span>

用户问「项目例会改期后什么时候开？」如果消息附有改期通知，程序会把通知和问题一起交给模型。模型可以据此回答「周五下午」。

假设用户只发来问题，程序把问题和可用的日历查询工具说明一起交给模型。模型可以请求调用日历工具，并把「项目例会」作为查询条件。

程序收到请求后调用日历工具。假设工具返回「周五 15:00」，程序把结果和原问题一起交给模型。模型这时拿到了具体时间，可以回答「周五下午三点」。

## 小结

- **词元**是模型处理文本的单位。分词器把文本切成词元，再换成词表里的编号。
- **Transformer** 的仅编码器模型读取输入并计算表示，仅解码器模型从已有序列继续生成，编码器–解码器模型由编码器读取输入，再由解码器根据编码结果生成输出。
- **提示**是开始生成前交给模型的输入。聊天模板整理对话消息，特殊词元可以标明消息边界和助手答复的起点。
- **自回归生成**时，模型根据已有序列给下一个词元打分，程序按解码策略续写。遇到指定的停止词元或达到长度上限时，程序结束本轮生成。
- **贪心解码**每步选当前得分最高的词元。**束搜索**在每一步保留多条得分靠前的候选续写。
- **注意力机制**让模型参考上下文中的词元。**上下文窗口**限制一次生成可容纳的词元总量，输入和新生成的词元都计入。
- **自监督预训练**从原文取得训练目标。自回归预训练预测下一个词元，掩码语言建模预测被遮住的词元。
- **后训练**可以让模型学会按任务要求作答。监督微调用事先准备好的答复作为目标，强化学习根据生成结果得到的奖励调整参数。
- **智能体中的模型**可以直接生成答复，也可以提出工具调用请求。程序执行调用，再把结果交回模型。

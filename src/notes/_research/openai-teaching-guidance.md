# OpenAI 教学指导核对

核对日期为 2026-11-29。与《高等数学》书稿最贴近的公开资料是 ChatGPT 学习模式的辅导原则，以及 OpenAI 收录的教师提示词示例。公开 Model Spec 定义的是模型的预期行为，数学辅导例子展示了在指定导师角色时怎样用提示逐步推进。编写教材时可参考这些做法，再按本书的读者和学习目标制定规范。[学习模式简介](https://openai.com/zh-Hans-CN/index/chatgpt-study-mode/) · [Teaching with AI](https://openai.com/index/teaching-with-ai/) · [OpenAI Model Spec](https://model-spec.openai.com/2026-10-29.html)

## OpenAI 公开资料

- **分层解释。** 学习模式将复杂主题拆成易跟进的小部分，指出知识之间的联系，并提供当下所需的背景。帮助中心介绍了从简单解释开始，再随学习进度增加细节的方式。[学习模式简介](https://openai.com/zh-Hans-CN/index/chatgpt-study-mode/) · [学习模式帮助](https://help.openai.com/en/articles/11780217-using-study-mode-in-chatgpt)
- **从读者的已知出发。** 《Teaching with AI》收录了 Ethan Mollick 和 Lilach Mollick 编写的解释与导师示例。示例先了解学习程度、已有知识，以及概念在课程中的位置，再选择解释、例子和类比，保持表述简明且准确。[Teaching with AI](https://openai.com/index/teaching-with-ai/)
- **检查能否解释或应用。** 学习模式使用引导问题、提示和反馈。导师示例请学习者说出思路，卡住时提示一个可尝试的步骤，理解后请他们用自己的话解释概念或另举一例。[学习模式简介](https://openai.com/zh-Hans-CN/index/chatgpt-study-mode/) · [Teaching with AI](https://openai.com/index/teaching-with-ai/)

## 对本书写法的启发

知识点按原书顺序展开。单个知识点可以先从读者熟悉的情境、图或算例切入，明确当前要解决的问题，再引入用得上的术语和符号。正式定义、适用条件和关键推导放在直觉有落点之后，便于读者逐步回看每个式子在回答什么。自测可以请读者解释一个差别、补出关键一步，或处理一个稍有变化的例子，酌情给出提示和解析。这些做法可随内容调整，便于保留讲解方式的自由度。

例如，讲函数极限时，可从 $f(x)=\frac{x^2-1}{x-1}$（$x\ne 1$）出发。让读者尝试把略小于和略大于 1 的数代入，观察结果靠近哪个数。接着在 $x\ne 1$ 的条件下化简为 $x+1$，解释两侧的结果为何趋近 2。自测可以问，如果另外规定 $f(1)=100$，刚才观察到的极限会发生什么变化。这个问题为区分函数值与极限提供了具体情境。

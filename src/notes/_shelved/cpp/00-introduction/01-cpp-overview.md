---
title: C++ 语言、标准与实现（C++ Language, Standard, and Implementations）
date: 2026-08-08
order: 1
---

# C++ 语言、标准与实现（C++ Language, Standard, and Implementations）

“C++”首先指由语言标准（language standard）定义的一门编程语言，而不是某个具体开发工具或操作系统。标准规定共同的语言契约，具体实现（implementation）再把这份契约落实到不同平台。

本套笔记以 C++23 为语言基线。理解一段 C++ 代码时，需要区分标准保证、实现选择和工程判断；三者回答的问题不同，不能用其中一个代替另外两个。

## 标准规定共同的语言契约

C++ 标准规定源程序中各种结构的含义，以及执行程序时应当满足的行为要求。对于符合相应条件的程序，实现必须保留这些要求，不能任意改变标准已经确定的含义。

标准还规定了一组可以直接用于程序的可复用设施，称为标准库（standard library），例如文本输入、输出和保存一组数据所需的设施。标准说明这些设施应当怎样使用、具有什么行为；具体实现负责提供满足这些要求的代码。

C++ 会持续演进，因此“符合 C++”还需要说明采用哪个标准版本。某项设施是否已经进入标准，以及应当遵循什么规则，都要按对应版本判断。

## 实现把语言落实到平台

编译器（compiler）负责按照语言规则分析和翻译源程序。C++ 实现通常包含编译器和标准库的具体实现，并与平台提供的其他工具共同工作。GCC、Clang 和 MSVC 是常见的 C++ 编译器家族；它们实现的是同一门语言，而不是三种不同的 C++。

> [!IMPORTANT] 标准与实现的职责
> **标准规定语言与标准库的规则和行为要求，具体实现把这些要求落实为工具与代码。**判断一种写法的含义时，要依据所选版本的标准规则；判断当前工具能否处理它时，还要核对实现的支持情况与选项。

标准不要求不同实现生成相同的机器指令（machine instruction），也就是处理器能够执行的指令。在保留标准要求行为的前提下，实现可以调整内部执行方式；为了改善运行时间或存储开销而进行的这类转换，称为优化（optimization）。

不同实现可以采用不同的内部结构和生成策略，也可以处在不同的标准支持进度。如果当前实现和选项允许标准没有规定的扩展（extension），它接受使用该扩展的代码只说明这一组合允许这种写法，不能推出其他 C++ 实现也必须接受。

## 区分三种结论

假设一个项目要求桌面程序在启动成功后输出 `Hello, C++!` 并换行，便于使用者对照说明核对输出。程序将问候文本和随后的换行字符交给标准库的 `std::cout`。它的输出目标是标准输出（standard output），也就是程序用于常规文本输出的通道，通常连接到终端。

这个例子假定写入成功。完整代码见[编译并运行第一个 C++ 程序](02-choosing-cpp-development-tools.md#写入源文件)。

| 结论层次 | 在这个程序中判断什么 | 判断依据 |
| --- | --- | --- |
| 标准保证 | `std::cout` 将程序指定的字符按顺序写到标准输出，其中包括末尾的换行字符 | C++23 对 `std::cout` 和字符序列输出的规定 |
| 实现选择 | 用哪些机器指令完成输出，构建出的程序文件有多大 | 当前实现、编译选项与目标平台 |
| 工程判断 | 选择 `Hello, C++!` 作为启动提示，并要求末尾换行 | 项目对输出内容的要求及其使用场景 |

两个实现可以生成大小不同的程序文件，同时满足同一套输出规则。把问候语改成 `Welcome!` 后，`std::cout` 仍按同一规则输出程序给出的字符，写出的问候语会与项目约定不同。

> [!IMPORTANT] 标准保证、实现选择与工程判断的依据
> **标准规则约束程序含义，实现落实规则并在允许的范围内选择具体做法，项目再提出任务要求并作出工程选择。**判断某种写法是否能用于其他实现时，要查它所依据的标准规则与使用条件；判断它是否适合当前任务时，还要核对项目要求。

> [!TIP] 按当前编译器和标准库核对特性支持
> 使用某项特性前，先确认编译器版本、启用的语言标准版本，以及实际使用的标准库及其版本。
>
> - 语言特性查编译器的支持表。[GCC](https://gcc.gnu.org/projects/cxx-status.html#cxx23) · [Clang](https://clang.llvm.org/cxx_status.html#cxx23) · [MSVC](https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance)
> - 标准库设施查所用库的支持表。Clang 可以搭配 `libc++` 或 `libstdc++`，按当前配置选择入口。[libc++](https://libcxx.llvm.org/Status/Cxx23.html) · [libstdc++](https://gcc.gnu.org/onlinedocs/libstdc++/manual/status.html#status.iso.2023) · [Microsoft STL](https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance#c-standard-library-features)
>
> 用当前配置对照支持要求。版本或标准选项不满足要求时，可以调整相应的组件或选项，也可以选用当前工具已支持的写法。

## 控制力与抽象能力

C++ 既允许程序表达与存储、硬件和平台边界密切相关的操作，也支持把反复出现的细节集中到可以复用的部件中。通过清楚的使用方式表达功能、把内部细节留在部件之内，是这里所说的抽象（abstraction）。前面的 `std::cout` 就是一个例子。程序指定要写出的字符，与运行环境交互的细节由输出设施处理。

**零额外开销原则（zero-overhead principle）**描述 C++ 设计语言设施和抽象时追求的成本目标。未使用的设施不应让程序承担额外开销。采用抽象时，时间和存储开销不应超过仔细手写同等功能的方案。完成任务本身所需的计算和存储仍然存在。

> [!IMPORTANT] 语言设计目标与具体程序的性能
> **语言设计目标不能代替具体程序的性能证据。**零额外开销原则解释语言与抽象设计所追求的方向，不能单独证明某个问候程序已经高效。程序是否满足项目对运行时间或存储的要求，仍要结合具体实现和运行条件验证。

## 参考资料

- Bjarne Stroustrup，*Foundations of C++*。[设计目标（第 2 页）](https://stroustrup.com/ETAPS12-corrected.pdf#page=2) · [零额外开销原则（第 4 页）](https://stroustrup.com/ETAPS12-corrected.pdf#page=4)
- [C++23 工作草案：实现符合性与抽象机](https://timsong-cpp.github.io/cppwp/n4950/intro.compliance)
- [C++23 工作草案 · `std::cout` 与标准输出](https://timsong-cpp.github.io/cppwp/n4950/narrow.stream.objects#3)
- [C++23 工作草案 · 字符序列输出](https://timsong-cpp.github.io/cppwp/n4950/ostream.inserters.character#4)
- [WG21：C++ 标准版本与公开草案](https://www.open-std.org/jtc1/sc22/wg21/docs/standards)
- [WG21：C++23 最终工作草案 N4950](https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2023/n4950.pdf)

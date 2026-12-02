---
title: 1.1.2 现实世界中的 C++
date: 2026-12-01
order: 2
---

# 1.1.2 现实世界中的 C++

Bjarne Stroustrup 最初编写模拟器时，既要把每台机器的行为写清楚，也要让模拟在可以接受的时间内完成。今天的 C++ 工程团队也面对这两个要求。复杂的程序要能分给许多人维护，每项工作也要用实际可用的时间和内存完成。

## C++ 的工程用途

数据库要在许多请求同时到来时查找和保存数据。编写数据库的人要决定哪些记录先留在内存里，以便很快取用，哪些记录应当写到磁盘上，以便以后还能找到。游戏引擎要不断更新场景、生成画面。画面更新得越频繁，留给每一帧的时间就越短。设备控制程序要按规定的间隔读取设备状态，并在需要时及时发出指令。

编译器（compiler）也是用 C++ 编写的一类工具。上一节的 Cfront 把 C++ 程序翻译成 C。今天的编译器可以把程序转换成处理器能执行的指令。要支持一种新处理器，工程师得为编译器补上翻译规则。这样，许多应用就能用同一套编译工具为新机器构建程序。

在这些工程里，程序员可以用 C++ 把不同的职责写进各自的代码部分，方便团队分工维护。他们也可以决定数据怎样存放、何时复制、怎样交给程序的其他部分。这些决定会影响程序用掉多少内存和时间。

## C++11 与现代 C++

C++ 在 1998 年有了第一份国际标准，给编写程序和实现编译工具提供了共同的依据。2011 年的 C++11 是一次大幅修订，扩充了语言的写法，也增加了标准中规定的常用工具。

比如，数据库可以在处理这一批记录时准备下一批。早期的 C++ 程序常要借助不同操作系统各自提供的办法来安排这类工作。从 C++11 起，开发者可以按标准规定的方式启动另一项工作，并在需要它的结果时等待它完成。同一份程序在不同系统上就可以沿用这套写法。

这次大幅修订通常被视为现代 C++ 的起点。此后的 C++14、C++17、C++20 和 C++23 继续扩充语言及其配套工具。各项目什么时候采用新版本，也取决于它们能够使用的开发工具和软件平台。

## 安全关键软件的工程规范

假设一套控制程序负责监测工业设备的温度。设备过热时，程序要在规定的时间内发出保护指令。如果程序失效可能危及人员或造成严重设备损坏，它就属于**安全关键软件（safety-critical software）**。工程团队既要验证程序能按要求响应，也要事先约定代码怎样编写和检查。

MISRA C++:2023 是面向安全关键系统的编码指南。它以 C++17 为基础，限制容易写错、误读或难以检查的写法。团队可以按照这些规则审查代码，并用工具检查能够自动识别的问题。

AUTOSAR Adaptive Platform 是一套汽车软件平台规范。它规定了车载程序用来调用平台功能的接口（interface）。2024 年版要求这些 C++ 接口兼容 C++14，2025 年版 R25-11 把最低版本提高到 C++17。使用新版平台构建软件，编译工具也得支持相应的 C++ 版本。发布说明指出，平台需要与 MISRA C++:2023 对齐，一些操作系统供应商也在弃用 C++14。2026 年 11 月发布的 R26-11 仍以 C++17 为下限，并在评估是否采用 C++20。

对于这些接口，平台规范要求遵循 MISRA C++:2023，也建议采用通用的 C++ Core Guidelines。规则发生冲突时，先按平台自身的要求，其次按 MISRA C++:2023 的规则处理。

在民用航空，团队可以按 DO-178C 组织机载软件的开发和验证，为适航审定提供依据。

## 标准进展与本书的构建基准

截至 2026 年 12 月 1 日，ISO 最新正式出版的 C++ 标准是 C++23，编号为 ISO/IEC 14882:2024。负责制定 C++ 标准的工作组 WG21 已在 2026 年 11 月完成 C++26 修订稿的技术工作，正准备提交第二轮国际表决。

> [!IMPORTANT] 本书示例默认按 C++23 构建
> 书中讲到 C++17 或 C++20 引入的功能时，示例也沿用 C++23 模式。编译已有工程时，以项目约定的 C++ 版本为准。

第 1.2 章先准备编辑器、终端和编译工具，并在 1.2.3「C++ 版本设置与环境验证」中设置 C++23 模式、检查开发环境。到 1.3.1「第一个 C++ 程序的结构与运行」，再用这套环境构建并运行第一个完整示例。

## 标准与社区资源

想确认某一版 C++ 的正式出版情况，可以查 ISO 的标准记录。想了解一项规则如何形成，可以在 WG21 的文件库中查阅提案。现行标准的讨论在公开邮件列表 std-discussion，新提案可以到 std-proposals 交流。日常编程遇到具体的代码或报错问题，也可以查 Stack Overflow 的 C++ 问答。

## 参考资料

- [C++ 的应用实例](https://www.stroustrup.com/applications.html)
- [编译器怎样生成机器指令](https://llvm.org/docs/GettingStarted.html#overview)
- [C++11 对语言和工具的修订](https://www.stroustrup.com/C++11FAQ.html)
- [MISRA C++:2023 的适用范围](https://misra.org.uk/product/misra-cpp2023/)
- [MISRA 的代码检查与合规要求](https://misra.org.uk/compliance/)
- [AUTOSAR 2024 年的 C++14 要求](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_General.pdf#page=10)
- [AUTOSAR 提高 C++ 版本下限的原因](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf#page=13)
- [AUTOSAR 的 C++ 接口与编码要求](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_RS_General.pdf#page=11)
- [AUTOSAR 2026 年的 C++ 版本要求](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf#page=13)
- [DO-178C 的适航审定用途](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_20-115D.pdf#page=2)
- [ISO 的 C++ 标准出版记录](https://www.iso.org/standard/83626.html)
- [C++26 的 11 月会议报告](https://herbsutter.com/2026/11/21/c26-is-done-again-trip-report-november-2026-iso-c-standards-meeting-buzios-brazil/)
- [WG21 的 C++ 提案与工作文件](https://www.open-std.org/jtc1/sc22/wg21/docs/papers/)
- [C++ 标准讨论邮件列表](https://lists.isocpp.org/mailman/listinfo.cgi/)
- [Stack Overflow 的 C++ 问答](https://stackoverflow.com/questions/tagged/c%2B%2B)

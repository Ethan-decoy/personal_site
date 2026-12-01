---
title: 1.1.2 现实世界中的 C++
date: 2026-12-01
order: 2
---

# 1.1.2 现实世界中的 C++

Bjarne Stroustrup 写模拟器时，希望能用类写清每台机器的行为，也希望程序跑得足够快，能做完他想做的实验。今天，工程师用 C++ 写编译器、数据库、游戏引擎、嵌入式设备的控制程序和高性能计算库，仍然会遇到这两个要求。一套大程序要能分给许多人维护，而一次查询读几遍磁盘、一帧画面能否及时画完，又取决于程序怎样使用机器。

## 编译器、数据库和计算库里的工作

上一节的 Cfront 会把 C++ 翻译成 C。今天用 Clang 和 LLVM 构建程序时，Clang 读懂源代码，检查其中的错误，再把程序交给 LLVM 优化，生成目标处理器能执行的指令。编写这样的**编译器（compiler）**，本身就是一项 C++ 工程。比如要支持一种新处理器，开发者得告诉 LLVM，这种处理器能执行哪些指令，怎样用它们完成程序要求的运算。做完这项工作，使用同一套工具的许多程序就都能为新处理器生成代码。

RocksDB 是一个用 C++ 编写的数据库**存储引擎（storage engine）**。应用可以交给它一个商品编号和对应的价格，以后再用编号来查价。如果同一件商品一天改了三次价，新旧记录可能分布在几个文件里。后台合并这些文件时，可以去掉已经不再需要的旧记录。合并得少，查询可能多翻几个文件。合并得勤，又要反复读写磁盘，和正在进行的查询争用带宽。维护这部分 C++ 代码的工程师，要拿实际的读写负载测一测，才能决定怎样安排合并。

还有一些 C++ 代码藏在别的语言背后。用 Python 训练模型时，可以让 PyTorch 把两个矩阵相乘。它底层的 C++ 计算库 ATen 提供这项运算，并根据矩阵所在的设备，选用适合处理器或显卡的实现。给一种新芯片接入矩阵乘法、减少计算中搬运大批数据的次数，都是计算库开发者的工作。模型作者仍然可以用熟悉的 Python 写下同一次乘法。

## 为什么现代 C++ 常从 C++11 讲起

1998 年，C++ 有了第一份国际标准，也就是 C++98。2011 年发布的 C++11 改变了许多工程代码的写法。拿前面存储引擎的一项工作来说，读取文件的代码准备好一大批记录，接下来要把它们交给负责合并的代码。如果两边都需要独立修改记录，复制一份有它的用途。如果读的一方已经用完了，逐条复制只会让同一批数据在内存里多走一趟。

C++11 为这种交接引入了**移动语义（move semantics）**。例如，标准库的 `std::vector` 把一批记录连续地存在内存里。用移动的方式建立下一个容器时，新容器可以接管这块内存。记录还在原处，负责使用它们并最终释放这块内存的容器换了。这样，“读文件”和“合并记录”可以分开编写，两段代码交接时也能省去逐条复制的开销。

同一版还把线程（thread）以及多个线程怎样共享数据的基本规则写进了标准。比如，可以让一个线程读下一批记录，另一个线程合并上一批，再用标准库提供的工具约定什么时候交接。过去各个平台已经有自己的线程工具，从 C++11 起，这类协作有了一套能跨平台使用的写法。

## 工程里的 C++17 和本书的 C++23

C++11 之后，C++14、C++17、C++20、C++23 相继到来。一个项目要把最低标准提高到哪一版，得看它还要在哪些平台上构建，也得看它用到的库。LLVM 的编码规范把 C++17 定为大多数子项目的共同基准。Qt 6 通常也要求编译器支持 C++17，而要从源码构建其中的 Qt WebEngine 模块，因为它依赖 Chromium，要求就提高到了 C++20。同在一个项目里，构建不同部分就可能需要不同版本。

> [!IMPORTANT] 本书后续示例默认按 C++23 构建
> 从下一章第一次编译程序起，本书使用 C++23。这样，后面写到“读取成功时返回数据，失败时返回原因”时，就可以直接使用 C++23 标准库的 `std::expected`。把示例用到要求兼容 C++17 的项目时，要先核对它依赖的功能从哪一版才有，以及项目所用的编译器和标准库是否已经支持。

## C++26 进展到哪里，去哪里讨论

截至 2026 年 12 月 1 日，ISO 最新出版的 C++ 标准对应 C++23，编号为 ISO/IEC 14882:2024。负责 C++ 标准技术工作的 WG21 已在 11 月的 Búzios 会议上完成 C++26 修订稿的技术工作，准备将它提交第二轮国际表决。这一版已经纳入了编译期反射（compile-time reflection）。例如，一个类记录了图像的宽度和高度。要把它们的名字和值逐项写入文件，程序可以在编译时从类的定义取得这份名单。后来给图像加上颜色模式，同一段写文件的代码也能找到这个新成员。WG21 同时已开始研究 C++29 的提案。

想弄清一段 C++ 代码为什么编译失败，可以带上代码和报错，到 Stack Overflow 的 C++ 标签下提问。若问题是“现行标准对这个行为怎么规定”，可以查阅或加入公开邮件列表 std-discussion。若想讨论“下一版应当怎样改”，对应的是 std-proposals。要追到设计原文，可以到 WG21 的公开文件目录按编号找提案。例如，P2996R13 就是上面那项编译期反射的提案，末尾的 R13 标明修订号。要确认某一版是否已经正式出版，则查 ISO 的标准目录。

## 参考资料

- [Clang 和 LLVM 怎样分工](https://llvm.org/docs/GettingStarted.html#overview)
- [RocksDB 怎样合并数据文件](https://github.com/meta/rocksdb/wiki/RocksDB-Overview#multi-threaded-compactions)
- [PyTorch 的底层计算库 ATen](https://docs.pytorch.org/cppdocs/api/aten/index.html)
- [Stroustrup 讲 C++11 的移动语义](https://www.stroustrup.com/C++11FAQ.html#rval)
- [LLVM 的 C++ 版本约定](https://releases.llvm.org/23.1.0/docs/CodingStandards.html#c-standard-versions)
- [Qt 6 各模块的编译器要求](https://doc.qt.io/qt-6.12/cpp20-overview.html#webengine-and-module-specific-requirements)
- [C++23 怎样用 std::expected 表达结果](https://timsong-cpp.github.io/cppwp/n4950/expected)
- [ISO 的 C++ 标准出版记录](https://www.iso.org/standard/83626.html)
- [C++26 修订稿的 11 月会议报告](https://herbsutter.com/2026/11/21/c26-is-done-again-trip-report-november-2026-iso-c-standards-meeting-buzios-brazil/)
- [WG21 的公开文件目录](https://www.open-std.org/jtc1/sc22/wg21/docs/papers/)
- [C++26 编译期反射提案 P2996R13](https://open-std.org/JTC1/SC22/WG21/docs/papers/2025/p2996r13.html)
- [Stack Overflow 的 C++ 问答](https://stackoverflow.com/questions/tagged/c%2B%2B)
- [讨论现行标准和未来提案的邮件列表](https://lists.isocpp.org/mailman/listinfo.cgi/)

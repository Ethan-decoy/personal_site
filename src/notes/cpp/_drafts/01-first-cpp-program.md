---
title: 1.2.1 编译并运行第一个 C++ 程序
date: 2026-12-01
order: 1
previewAt: 1.2.1
---

# 1.2.1 编译并运行第一个 C++ 程序

`Hello, C++!` 是这个程序要显示的一行文字。我们先把程序保存成一份可编辑的文本，再用上一章选定的 C++23 模式构建。构建产生了另一个文件。启动它以后，终端就会显示问候语。

## 源文件与程序入口

新建一个目录，用文本编辑器将下面的完整程序保存为 `main.cpp`。这份保存 C++ 代码的纯文本叫**源文件（source file）**。`.cpp` 是编译工具用来辨认 C++ 源文件的常用扩展名。保存后核对完整文件名是 `main.cpp`。

```cpp
#include <iostream>

int main() {
    std::cout << "Hello, C++!\n";
    return 0;
}
```

标准库（standard library）是一套由 C++ 标准规定了用法的常用工具。第一行 `#include <iostream>` 让编译工具在处理这份文件时读到 `<iostream>` 头文件（header）提供的信息，认得后面用来输出文字的 `std::cout`。

`main` 是一个函数（function），也是本例的程序入口（entry point）。启动程序后，会执行 `main` 的花括号中的代码。`int` 表示这个函数返回一个整数，空着的 `()` 表示这里无需为 `main` 提供参数。花括号里的两条语句（statement）各以分号结束，在本例中按书写顺序执行。

第一条语句把双引号中的文字交给 `std::cout`，也就是标准库提供的**标准输出（standard output）**通道。这里的 `<<` 把右边的内容送到左边的输出通道，文字末尾的 `\n` 让输出换到下一行。第二条语句 `return 0;` 结束 `main`。从 `main` 返回 `0` 表示程序成功结束。

## 编译工具链与构建命令

启动这个程序前，需要先把 `main.cpp` 中的代码翻译成机器能够执行的指令，再把程序需要的部分合在一起。这里把生成可运行程序的整个过程称为**构建（build）**。编译器、C++ 标准库和完成构建所需的其他工具合起来，通常称为**工具链（toolchain）**。在编辑器里点击构建按钮时，实际处理源文件的也是所配置的工具链。

同一份 `main.cpp` 可以交给不同的编译器。按系统和已有工具选择下面一种即可。先在对应的终端切换到源文件所在目录，可用 `cd "目录路径"`，把引号内的文字换成实际路径。随后查询编译器版本，再执行构建命令。

### GCC

GCC 的 C++ 命令是 `g++`，在 Linux 上广泛使用。可以从系统的软件包管理器安装，例如 Ubuntu 的软件包名是 `g++`。使用支持 C++23 模式的版本，在终端运行下面两行。

```sh
g++ --version
g++ -std=c++23 main.cpp -o hello
```

在 x64 Windows 上，可以安装 MSYS2，按其说明完成更新，再打开 **MSYS2 UCRT64** 终端。用 `pacman -S mingw-w64-ucrt-x86_64-gcc` 安装该环境的 GCC，再运行下面两行。

```sh
g++ --version
g++ -std=c++23 main.cpp -o hello.exe
```

MSYS2 提供安装和使用工具的环境。这里的 MinGW-w64 提供面向 Windows 构建所需的头文件和库，实际处理这份 C++ 源文件的是 GCC。

### Clang

Clang 属于 LLVM 项目，C++ 命令是 `clang++`。在 Linux 上可以从系统的软件包管理器安装 Clang 及配套的 C++ 开发库。例如在 Ubuntu 上可以安装 `clang` 和 `g++` 两个软件包，后一项也会带入 Clang 在此可以使用的标准库开发文件。

```sh
clang++ --version
clang++ -std=c++23 main.cpp -o hello
```

在 Windows 上，可以使用 LLVM-MinGW。把解压后的 `bin` 目录加入 `PATH`，也就是终端查找命令时使用的目录列表，PowerShell 就能找到其中的 `clang++`。

```powershell
clang++ --version
clang++ -std=c++23 main.cpp -o hello.exe
```

在 Windows 项目里也可能见到 `clang-cl`。它仍使用 Clang，接受与 MSVC 风格相近的命令选项。几套工具共存时，以版本输出识别当前终端实际调用的编译器。有的工具链也会提供名为 `g++` 的 Clang 入口。

### Apple Clang

Apple Clang 是 Apple 随 Xcode 和 Command Line Tools 提供的 Clang。可以在 macOS 终端用 `xcode-select --install` 安装 Command Line Tools。安装完成后，用下面两行确认版本并构建程序。编译器需要支持 C++23 模式。

```sh
clang++ --version
clang++ -std=c++23 main.cpp -o hello
```

### MSVC

MSVC 是 Microsoft 的 C++ 工具链，编译命令是 `cl`。在 Visual Studio 或 Build Tools 安装器中选择 `Desktop development with C++`，随后打开 **Developer PowerShell for Visual Studio**。这个终端已为 `cl` 配置了查找头文件和库所需的环境。第一行会显示编译器版本和帮助，第二行构建源文件。

```powershell
cl /?
cl /EHsc /std:c++23 main.cpp /Fe:hello.exe
```

从 MSVC Build Tools 14.52 起，即 `cl` 所显示的 19.52 及以后版本，可以用 `/std:c++23` 选择正式的 C++23 模式。较早版本若支持 `/std:c++23preview`，本例可把第二行中的标准选项换成这个名称。`/EHsc` 是 MSVC 中使用 C++ 标准库时常用的异常处理设置。

### 标准模式与构建结果

`main.cpp` 是输入文件。GCC、Clang 和 Apple Clang 用 `-std=c++23` 选择 C++23 模式，用 `-o` 指定输出文件名。MSVC 的对应选项是 `/std:c++23` 和 `/Fe:`。标准模式指定编译时采用哪一版 C++ 的规则。某项语言或标准库功能是否可用，还要看实际安装的编译器和标准库版本。

如果终端提示找不到命令，先核对工具是否已安装，以及是否打开了对应的终端。如果编译器提示标准选项无效或已被忽略，查一下当前版本的文档，按支持的写法重新构建。若找不到 `<iostream>`，则检查 C++ 标准库的开发文件是否已经安装并可被编译器找到。

构建成功后，当前目录会出现 `hello.exe` 或 `hello`，也就是接下来要启动的**可执行文件（executable file）**。紧接着在 PowerShell 中读取 `$LASTEXITCODE`，或在 Bash、Zsh 中执行 `echo $?`，可以查看编译命令交回的**退出状态（exit status）**。这里的 `0` 表示这一次构建成功。

## 运行程序与查看退出状态

确认本次构建成功后，在 Windows PowerShell 中依次执行下面两行。第一行启动程序，第二行读取刚刚运行的程序的退出状态。

```powershell
.\hello.exe
$LASTEXITCODE
```

在 Linux 或 macOS 上使用 Bash 或 Zsh 时，依次执行这两行。

```sh
./hello
echo $?
```

在 Windows 的 MSYS2 UCRT64 终端中，沿用 Bash 的写法，把第一行换成 `./hello.exe`，第二行仍是 `echo $?`。

命令中的 `.\` 和 `./` 都指向当前目录。在本例的终端里，第一条命令会显示问候语，查询状态的命令会另显示一行 `0`。

```text
Hello, C++!
0
```

第一行来自 `std::cout`，内容由双引号里的文字决定。第二行是刚才那次运行的退出状态，对应 `main` 返回的 `0`。这里读取的是运行命令交回的状态，前面查看构建是否成功时读取的是编译命令交回的状态。

> [!IMPORTANT] 输出与退出状态各有用途
> 输出是程序写给读者或其他程序的数据。退出状态交给启动程序的环境。本例用标准输出显示问候语，用 `return 0;` 报告成功。判断程序显示了什么，查看输出。判断本次运行是否成功，查看退出状态。

## 修改源文件与重新构建

把 `main.cpp` 双引号内的 `Hello, C++!` 改成 `Welcome!`，保留末尾的 `\n`，再保存文件。接下来在同一个终端里，用前面选定的那组命令对照两次运行。

1. **只执行运行命令。** 屏幕上仍然显示 `Hello, C++!`。保存操作改了 `main.cpp`，你刚才启动的可执行文件还保留着上一次构建时的问候语。
2. **重新构建，成功后再运行。** 这次屏幕上显示 `Welcome!`。构建工具读到了更新后的源文件，生成的可执行文件里也就有了新的问候语。

两次运行都以 `0` 报告成功，因为你改动了输出文字，`main` 末尾的 `return 0;` 保持原样。

> [!IMPORTANT] 构建报错后仍可能运行旧程序
> 如果构建失败，上次生成的可执行文件可能仍然存在。先修正错误，确认构建成功，再启动这次生成的文件来检验修改。

## 专用编译工具

这个例子生成的程序在当前电脑上运行。如果程序要在微控制器上控制硬件、把一部分计算交给 GPU，或者放进浏览器里运行，选择工具时就要先看**程序最终在哪里运行**。工程中还会遇到下面这些入口。

| 编译器或工具链 | 常见场合 |
| --- | --- |
| Intel oneAPI DPC++/C++ Compiler | 科学计算和数值软件，可将部分计算交给受支持的加速设备。Linux 常用 `icpx`，Windows 常用 `icx` |
| NVIDIA HPC SDK 的 `nvc++` | 高性能计算，可为多核 CPU 和 NVIDIA GPU 构建程序 |
| CUDA 的 `nvcc` | 构建包含 NVIDIA GPU 代码的程序，并调用受支持的 C++ 编译器处理在 CPU 上执行的部分 |
| Arm GNU Toolchain、Arm Compiler for Embedded | 为 Arm 嵌入式设备构建程序。前者可用 `arm-none-eabi-g++` 为无操作系统的设备生成代码，后者的编译命令是 `armclang` |
| IAR C/C++ Compiler | 随 IAR Embedded Workbench 提供，用于为 Arm、RISC-V 等微控制器编写固件 |
| Android NDK 中的 Clang | 构建在 Android 应用中使用的 C++ 库 |
| Emscripten 的 `em++` | 将 C++ 编译成浏览器可以运行的 WebAssembly |
| IBM Open XL C/C++ for AIX | 为运行 AIX 的 IBM Power 系统构建 C++ 应用 |

实际工程通常会在构建说明中写明目标平台、工具链和支持的版本。接手已有项目时，先按这份说明选择环境。本节的各种命令都从同一个 `main.cpp` 出发。下一节会展开其中共同的两个步骤，说明单个源文件怎样经过编译和链接，成为可以运行的程序。

## 参考资料

- [C++ 程序入口与 main 的返回](https://timsong-cpp.github.io/cppwp/n4950/basic.start.main)
- [标准输出 std::cout](https://timsong-cpp.github.io/cppwp/n4950/narrow.stream.objects#3)
- [GCC 的 C++ 命令](https://gcc.gnu.org/onlinedocs/gcc/Invoking-G_002b_002b.html)
- [GCC 对 C++23 的支持](https://gcc.gnu.org/projects/cxx-status.html#cxx23)
- [MSYS2 的 UCRT64 环境](https://www.msys2.org/docs/environments/)
- [MSYS2 中的 UCRT64 GCC 软件包](https://packages.msys2.org/packages/mingw-w64-ucrt-x86_64-gcc)
- [MinGW-w64 提供的 Windows 开发资源](https://www.mingw-w64.org/)
- [Clang 的 C++23 模式与构建选项](https://clang.llvm.org/docs/CommandGuide/clang.html#options)
- [Clang 的配套编译环境](https://clang.llvm.org/docs/Toolchain.html)
- [LLVM-MinGW 的下载安装](https://github.com/mstorsjo/llvm-mingw)
- [Clang 的 clang-cl 命令](https://clang.llvm.org/docs/UsersManual.html#clang-cl)
- [安装 Apple Command Line Tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools)
- [Xcode 的 C++ 标准模式选项](https://developer.apple.com/documentation/Xcode/build-settings-reference#C++-Language-Dialect)
- [Apple Clang 的 C++ 支持](https://developer.apple.com/xcode/cpp/)
- [从命令行使用 MSVC](https://learn.microsoft.com/en-us/cpp/build/walkthrough-compiling-a-native-cpp-program-on-the-command-line)
- [MSVC 14.52 的 C++23 选项](https://learn.microsoft.com/en-us/cpp/overview/what-s-new-for-msvc?view=msvc-180#whats-new-for-msvc-build-tools-version-1452)
- [PowerShell 怎样读取退出状态](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables?view=powershell-7.5#lastexitcode)
- [Bash 怎样读取退出状态](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
- [Zsh 怎样读取退出状态](https://zsh.sourceforge.io/Doc/Release/Parameters.html#Parameters-Set-By-The-Shell)
- [Intel oneAPI C++ 编译器的命令](https://www.intel.com/content/www/us/en/docs/dpcpp-cpp-compiler/developer-guide-reference/2026-2/invoke-the-compiler.html)
- [NVIDIA HPC SDK 编译器](https://docs.nvidia.com/hpc-sdk/compilers/hpc-compilers-user-guide/)
- [CUDA 的 nvcc 怎样编译程序](https://docs.nvidia.com/cuda/cuda-compiler-driver-nvcc/#the-cuda-compilation-trajectory)
- [Arm GNU Toolchain 的构建目标](https://developer.arm.com/downloads/-/arm-gnu-toolchain-downloads)
- [Arm Compiler for Embedded](https://developer.arm.com/Tools%20and%20Software/Arm%20Compiler%20for%20Embedded)
- [IAR Embedded Workbench 与支持的设备](https://www.iar.com/embedded-development-tools/iar-embedded-workbench)
- [用 Android NDK 中的 Clang 构建](https://developer.android.com/ndk/guides/other_build_systems)
- [Emscripten 怎样构建 C++ 程序](https://emscripten.org/docs/compiling/Building-Projects.html)
- [IBM Open XL C/C++ for AIX](https://www.ibm.com/products/open-xl-cpp-aix-compiler-power)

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

## 编译源文件

本例用 Clang 的 `clang++` 命令。需要在本机准备好支持 C++23 模式的 Clang 及配套的 C++ 标准库和构建工具。在 `main.cpp` 所在目录打开终端。若终端已经开在别处，可以用 `cd "目录路径"` 切换，把引号内的文字换成保存文件的实际位置。

先执行 `clang++ --version`。终端显示版本，说明它可以找到并启动这个工具。如果提示找不到命令，先检查 Clang 的安装及当前终端的配置。

在 Windows PowerShell 中运行这条构建命令。

```powershell
clang++ -std=c++23 main.cpp -o hello.exe
```

在 Linux 或 macOS 的终端中，输出文件可以命名为 `hello`。

```sh
clang++ -std=c++23 main.cpp -o hello
```

`clang++` 会安排把代码翻译成机器能够执行的指令，并把程序需要的部分组合起来，这整个过程称为**构建（build）**。`-std=c++23` 选择按 C++23 的规则处理代码，`main.cpp` 指定输入，`-o` 后面的名字指定输出。构建成功后，当前目录会出现 `hello.exe` 或 `hello`。这个文件就是**可执行文件（executable file）**，随后由运行命令启动。

可以在终端中读取刚执行完的命令交回的**退出状态（exit status）**。紧接构建命令，在 PowerShell 中输入 `$LASTEXITCODE`，在 Bash 或 Zsh 中输入 `echo $?`。此时读到的 `0` 表示这次构建成功。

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

命令中的 `.\` 和 `./` 都指向当前目录。在本例的终端里，第一条命令会显示问候语，查询状态的命令会另显示一行 `0`。

```text
Hello, C++!
0
```

第一行来自 `std::cout`，内容由双引号里的文字决定。第二行是刚才那次运行的退出状态，对应 `main` 返回的 `0`。这里读取的是运行命令交回的状态，前面查看构建是否成功时读取的是编译命令交回的状态。

> [!IMPORTANT] 输出与退出状态各有用途
> 输出是程序写给读者或其他程序的数据。退出状态交给启动程序的环境。本例用标准输出显示问候语，用 `return 0;` 报告成功。判断程序显示了什么，查看输出。判断本次运行是否成功，查看退出状态。

## 修改源文件与重新构建

把双引号内的 `Hello, C++!` 改成 `Welcome!`，保留末尾的 `\n`，再保存文件。此时如果直接执行运行命令，启动的仍是上一次构建生成的文件，所以屏幕上还是原来的问候语。要看到 `Welcome!`，先重新构建，确认成功后再运行。新的运行仍以 `0` 报告成功，因为本次修改的是输出文字。

> [!IMPORTANT] 运行结果对应那一次成功构建
> 运行命令启动的是可执行文件。要检验源文件中的新修改，先保存并完成一次成功的构建，再启动对应的输出文件。如果构建报错，先前生成的可执行文件可能仍然存在，应先修正错误并重新构建。

这一次只用了一条命令，就从 `main.cpp` 得到了可执行文件。下一节会把这条命令完成的工作分开看，说明单个源文件怎样经过编译和链接，成为可以运行的程序。

## 参考资料

- [C++ 程序入口与 main 的返回](https://timsong-cpp.github.io/cppwp/n4950/basic.start.main)
- [标准输出 std::cout](https://timsong-cpp.github.io/cppwp/n4950/narrow.stream.objects#3)
- [Clang 的 C++23 模式与构建选项](https://clang.llvm.org/docs/CommandGuide/clang.html#options)
- [Clang 的配套编译环境](https://clang.llvm.org/docs/Toolchain.html)
- [PowerShell 怎样读取退出状态](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables?view=powershell-7.5#lastexitcode)
- [Bash 怎样读取退出状态](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
- [Zsh 怎样读取退出状态](https://zsh.sourceforge.io/Doc/Release/Parameters.html#Parameters-Set-By-The-Shell)

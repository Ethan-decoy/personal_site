---
title: 1.2.1 编辑器、终端与 IDE
date: 2026-12-02
order: 1
previewAt: 1.2.1
---

# 1.2.1 编辑器、终端与 IDE

文件刚在编辑器里保存，终端里的命令却说找不到它。可以先核对两处位置。编辑器把文件保存到了哪里？终端里的命令从哪个目录查找？后面构建 C++ 程序时，也要用这两个位置来确认交给编译工具的是哪一份文件。

## 编辑器与源文件

**文本编辑器（text editor）**用来编写和保存纯文本。保存下来的 C++ 代码文件称为**源文件（source file）**。本书把第一个程序保存为 `main.cpp`，其中 `.cpp` 是常用的 C++ 源文件扩展名。保存时可以核对完整文件名。例如 `main.cpp.txt` 的扩展名是 `.txt`，它和 `main.cpp` 是两个不同的名字。

Visual Studio Code 可以直接编辑纯文本。装有 C/C++ 扩展时，还能提供代码补全和跳转等编辑辅助。构建程序时，处理源文件的是开发环境中配置的编译工具。工具读取已保存到磁盘的内容，所以修改代码后要先保存，再构建。

先在个人目录下新建一个 `cpp-intro` 文件夹，用编辑器将一行 `C++` 保存为其中的 `ready.txt`。接下来从终端核对这份文件的位置。

## 终端与 Shell

**终端（terminal）**提供输入命令和查看输出的界面。接收并解释命令的程序称为**命令解释器（shell）**。它能切换目录，也能启动其他程序。通常可以在终端里看到这些命令的输出。

Windows Terminal 和 macOS 的 Terminal 都可以打开命令行会话。PowerShell、Bash 和 Zsh 是不同的 Shell。同一项操作在不同 Shell 中可能有不同的写法。照着示例输入前，先确认终端中使用的是哪一种 Shell。

## 当前工作目录

每个 Shell 会话都有一个**当前工作目录（current working directory）**。像 `ready.txt` 这样从当前目录出发指定文件位置的写法，是一种**相对路径（relative path）**。假如终端还停在个人目录，而文件保存在它的子目录 `cpp-intro` 中，就需要先切换到 `cpp-intro`。

以下两组命令都使用 `$HOME` 表示个人目录，双引号把整个路径作为一个参数传给 `cd`，路径中有空格时也可以照常使用。`cd` 用来切换目录。若这一步报错，先核对 `cpp-intro` 是否建在个人目录中。

在 Windows 上使用 PowerShell 时，运行下面三行。

```powershell
cd "$HOME\cpp-intro"
Get-Location
Get-ChildItem -Name
```

在 macOS 或 Linux 上使用 Bash 或 Zsh 时，运行下面三行。

```sh
cd "$HOME/cpp-intro"
pwd
ls
```

两组命令的第二行都会显示当前路径。进入成功后，路径的最后一部分应是 `cpp-intro`。第三行会列出文件名，其中应有 `ready.txt`。如果路径已经对上，就按显示出的完整文件名核对保存结果。看到 `ready.txt.txt` 时，可以回到编辑器检查另存为时填写的名称。

> [!IMPORTANT] 用当前工作目录定位源文件
> 在本书后面的单文件构建命令里，如果只写 `main.cpp` 作为输入，工具会从命令运行时的工作目录读取它。发出命令前，先确认当前目录中有你刚保存的那份 `main.cpp`。

## IDE 与项目构建

**集成开发环境（integrated development environment，IDE）**把编辑、构建、运行和调试放在同一界面中。构建（build）是把源文件及所需的其他部分处理成可运行程序的过程。点击项目的“构建”时，IDE 按当前配置调用工具，并显示这次操作的结果。构建成功后，可以通过运行入口启动所选程序，也可以使用调试器（debugger）暂停程序，察看运行时的状态。

比如，在 IDE 的编辑区打开了练习目录里的 `main.cpp`，而当前项目的文件列表里还有另一份同名文件。点击项目的“构建”，工具会处理项目配置选中的那一份。遇到构建结果与正在编辑的内容对不上时，先确认构建的是哪个项目，再从项目设置和构建输出核对参与构建的文件及所用工具。

Visual Studio 的安装程序可以为 C++ 添加编译和调试工具。Xcode 提供面向 Apple 平台的构建和调试入口。CLion 可以在设置中选择项目所用的编译器和调试器。已有工程通常会写明用哪套工具、怎样打开和构建项目，按项目的说明选择环境即可。

开始本书的单文件示例时，可以用熟悉的编辑器保存文件，再到终端执行命令。用 Visual Studio Code 或带集成终端的 IDE 时，也可以在同一窗口完成这两项操作。下一节讨论收到构建命令以后，C++ 编译器和配套工具各自完成什么工作。

## 参考资料

- [Visual Studio Code 的 C++ 编辑辅助](https://code.visualstudio.com/docs/languages/cpp)
- [Visual Studio Code 的集成终端](https://code.visualstudio.com/docs/terminal/basics)
- [Windows Terminal 支持的 Shell](https://learn.microsoft.com/en-us/windows/terminal/)
- [macOS 的 Terminal 使用手册](https://support.apple.com/guide/terminal/welcome/mac)
- [PowerShell 的当前位置](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_locations)
- [PowerShell 列出文件名](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-childitem#-name)
- [Bash 的目录命令](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html)
- [Visual Studio 安装 C++ 工具](https://learn.microsoft.com/en-us/cpp/build/vscpp-step-0-installation)
- [Xcode 的构建与调试工具](https://developer.apple.com/xcode/)
- [CLion 的编译器与调试器配置](https://www.jetbrains.com/help/clion/how-to-create-toolchain-in-clion.html)

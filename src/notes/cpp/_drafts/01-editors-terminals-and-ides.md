---
title: 1.2.1 编辑器、终端与 IDE
date: 2026-12-02
order: 1
previewAt: 1.2.1
---

# 1.2.1 编辑器、终端与 IDE

从应用菜单里打开计算器时，操作系统会启动已经装好的计算器程序。接着，计算器显示窗口，等你输入数字。也可以在终端里输入一行文字来启动程序。先用这种方式运行一个会把结果写成文字的程序。

## 在终端里运行一个程序

**终端（terminal）**提供输入命令和查看文字输出的界面。先按你使用的系统打开一个终端窗口。

- Windows 用户可以从开始菜单搜索并打开 Windows PowerShell。
- macOS 用户可以用系统搜索打开“终端”。
- Linux 桌面用户可以从应用菜单打开终端。

等窗口出现输入提示，在光标处键入下面一行，再按回车键（Enter 或 Return）。

```text
whoami
```

你输入的 `whoami` 是一条**命令（command）**。紧接着出现的账户名是程序的**输出**。例如，macOS 或 Linux 上可能显示 `lin`，Windows 上可能显示 `laptop\lin`。这里显示的是你自己的账户名，和例子不同也很正常。

在你按下回车键时，终端里的**命令解释器（shell）**根据名字找到 `whoami`，请操作系统启动它。PowerShell、Bash 和 Zsh 都是 Shell。如果看到找不到命令的提示，先核对 `whoami` 的拼写。

等 `whoami` 输出账户名并结束运行，Shell 会再次显示输入提示。这时就能输入下一条命令了。

## 从源文件到可执行文件<span id="让自己写的-c-程序可以运行"></span>

刚才可以直接运行 `whoami`，是因为系统里已经有这个程序。假如我们想自己写一个能显示 `Hello, C++!` 的程序，先用**文本编辑器（text editor）**编写代码，保存为 `main.cpp`。这份保存着 C++ 代码的文本叫**源文件（source file）**。`.cpp` 是常用的 C++ 源文件扩展名。

要得到能启动的程序，还要进行**构建（build）**。构建工具把 `main.cpp` 里的 C++ 代码翻译成机器指令，并生成一个**可执行文件（executable file）**，例如 Windows 上的 `hello.exe`。有了这个文件，就可以通过命令请操作系统启动它。程序运行后，会把问候语写到终端。

> [!IMPORTANT] 修改源代码后，先构建再运行
> 保存 `main.cpp` 会更新源文件。要看到修改后的问候语，先用更新后的源文件完成构建，再启动这次得到的可执行文件。

## 用 IDE 编辑、构建和运行

可以用编辑器保存 `main.cpp`，然后在终端中发出构建和运行命令。Visual Studio Code 支持在编辑窗口内打开集成终端，因此可以在同一个窗口里编辑代码、输入命令和查看结果。

**集成开发环境（integrated development environment，IDE）**提供编辑、构建、运行和调试的入口。例如，在配置好 C++ 工具的 Visual Studio 项目中，保存代码后，可以用项目的构建入口调用构建工具，再从运行入口启动生成的程序。有的 IDE 会在启动前按需构建，把两步接在一起。要观察程序运行到哪里，还可以用调试器（debugger）让它在指定位置暂停。

下一节介绍用来构建 C++ 程序的编译器和配套工具。

## 参考资料

- [从开始菜单打开 Windows PowerShell](https://learn.microsoft.com/en-us/powershell/scripting/windows-powershell/starting-windows-powershell#run-from-the-start-menu)
- [在 macOS 终端执行命令](https://support.apple.com/en-mt/guide/terminal/apdb66b5242-0d18-49fc-9c47-a2498b7c91d5/mac)
- [Windows 的 whoami 命令](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/whoami)
- [GNU 的 whoami 命令](https://www.gnu.org/software/coreutils/manual/html_node/whoami-invocation.html)
- [Visual Studio Code 的集成终端](https://code.visualstudio.com/docs/terminal/basics)
- [Visual Studio 的项目构建与启动设置](https://learn.microsoft.com/en-us/visualstudio/ide/building-and-cleaning-projects-and-solutions-in-visual-studio)

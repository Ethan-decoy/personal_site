---
title: 03 · 线性神经网络
date: 2026-11-27
order: 3
---

# 线性神经网络

在介绍深度神经网络之前，我们需要了解神经网络训练的基础知识。本章我们将介绍神经网络的整个训练过程，包括：定义简单的神经网络架构、数据处理、指定损失函数和如何训练模型。为了更容易学习，我们将从经典算法————*线性*神经网络开始，介绍神经网络的基础知识。经典统计学习技术中的线性回归和softmax回归可以视为线性神经网络，这些知识将为本书其他部分中更复杂的技术奠定基础。

## 阅读顺序

1. [线性回归](01-linear-regression.md)
2. [线性回归的从零开始实现](02-linear-regression-scratch.md)
3. [线性回归的简洁实现](03-linear-regression-concise.md)
4. [Softmax 回归](04-softmax-regression.md)
5. [图像分类数据集](05-image-classification-dataset.md)
6. [Softmax 回归的从零开始实现](06-softmax-regression-scratch.md)
7. [Softmax 回归的简洁实现](07-softmax-regression-concise.md)

本章代码按各节的 Notebook 单元顺序运行。`d2l` 提供数据读取、绘图等辅助函数。示例输出与训练图取自原书构建，所需环境见[原书安装说明](https://zh.d2l.ai/chapter_installation/index.html)。

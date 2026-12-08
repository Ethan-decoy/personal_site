---
title: 深度学习
date: 2026-11-13
sidebarGroups: outline
---

# 深度学习

## <span id="阅读顺序">01</span> · 从任务到参数更新

### [01 · 引言](01-introduction/_index.md)

### [02 · 预备知识](02-preliminaries/_index.md)

### [03 · 线性神经网络](03-linear-networks/_index.md)

## 02 · 隐藏层与图像特征

### 04 · 多层感知机

- <span id="4.1">4.1</span> 隐藏层与激活函数
- <span id="4.2">4.2</span> 多层感知机的从零实现
- <span id="4.3">4.3</span> 多层感知机的框架实现
- <span id="4.4">4.4</span> 模型选择、欠拟合与过拟合
- <span id="4.5">4.5</span> 权重衰减
- <span id="4.6">4.6</span> 暂退法（Dropout）
- <span id="4.7">4.7</span> 前向传播、反向传播与计算图
- <span id="4.8">4.8</span> 初始化与梯度的数值稳定性
- <span id="4.9">4.9</span> 环境变化与分布偏移
- <span id="4.10">4.10</span> 房价预测实战

### 05 · 深度学习计算

- <span id="5.1">5.1</span> 层与模块的组合
- <span id="5.2">5.2</span> 参数注册与共享
- <span id="5.3">5.3</span> 延后初始化
- <span id="5.4">5.4</span> 自定义层
- <span id="5.5">5.5</span> 模型的保存与加载
- <span id="5.6">5.6</span> 模型与张量的设备

### 06 · 卷积神经网络

- <span id="6.1">6.1</span> 局部连接与权重共享
- <span id="6.2">6.2</span> 二维图像卷积
- <span id="6.3">6.3</span> 填充与步幅
- <span id="6.4">6.4</span> 输入与输出通道
- <span id="6.5">6.5</span> 池化层
- <span id="6.6">6.6</span> LeNet 图像分类

### 07 · 现代卷积神经网络

- <span id="7.1">7.1</span> AlexNet 与深层卷积网络
- <span id="7.2">7.2</span> VGG 与重复卷积块
- <span id="7.3">7.3</span> NiN 与通道变换
- <span id="7.4">7.4</span> GoogLeNet 与并行卷积分支
- <span id="7.5">7.5</span> 批量规范化
- <span id="7.6">7.6</span> ResNet 与残差连接
- <span id="7.7">7.7</span> DenseNet 与跨层连接

## 03 · 序列建模与注意力

### 08 · 循环神经网络

- <span id="8.1">8.1</span> 序列预测与时间依赖
- <span id="8.2">8.2</span> 文本切分与词表
- <span id="8.3">8.3</span> 下一词元预测与困惑度
- <span id="8.4">8.4</span> 循环网络与隐藏状态
- <span id="8.5">8.5</span> 循环神经网络的实现
- <span id="8.6">8.6</span> 通过时间反向传播

### 09 · 现代循环神经网络

- <span id="9.1">9.1</span> 门控循环单元（GRU）
- <span id="9.2">9.2</span> 长短期记忆网络（LSTM）
- <span id="9.3">9.3</span> 堆叠与双向循环结构
- <span id="9.4">9.4</span> 机器翻译数据与序列到序列模型
- <span id="9.5">9.5</span> 编码器与解码器的训练和生成
- <span id="9.6">9.6</span> 束搜索

### 10 · 注意力机制

- <span id="10.1">10.1</span> 查询、键与值
- <span id="10.2">10.2</span> 注意力评分与掩码
- <span id="10.3">10.3</span> 注意力与翻译中的对齐
- <span id="10.4">10.4</span> 多头注意力
- <span id="10.5">10.5</span> 自注意力与位置编码
- <span id="10.6">10.6</span> Transformer 编码器与解码器

## 04 · 优化与计算性能

### 11 · 优化算法

- <span id="11.1">11.1</span> 全批量与小批量梯度下降
- <span id="11.2">11.2</span> 动量法
- <span id="11.3">11.3</span> 按坐标缩放的更新方法
- <span id="11.4">11.4</span> Adam 与自适应更新
- <span id="11.5">11.5</span> 学习率调度

### 12 · 计算性能

- <span id="12.1">12.1</span> 设备计算与数据传输
- <span id="12.2">12.2</span> 异步执行与同步计时
- <span id="12.3">12.3</span> 批量大小与显存占用
- <span id="12.4">12.4</span> 多设备并行与通信开销

## 05 · 视觉与语言任务

### 13 · 计算机视觉

- <span id="13.1">13.1</span> 图像增广
- <span id="13.2">13.2</span> 预训练视觉模型的微调
- <span id="13.3">13.3</span> 目标检测的边界框、标注与评价
- <span id="13.4">13.4</span> SSD 与多尺度目标检测
- <span id="13.5">13.5</span> 语义分割与全卷积网络

### 14 · 自然语言处理预训练

- <span id="14.1">14.1</span> 静态词嵌入与 word2vec
- <span id="14.2">14.2</span> 负采样
- <span id="14.3">14.3</span> GloVe 与子词表示
- <span id="14.4">14.4</span> BERT 的上下文表示
- <span id="14.5">14.5</span> BERT 的预训练目标

### 15 · 自然语言处理应用

- <span id="15.1">15.1</span> 文本分类
- <span id="15.2">15.2</span> 自然语言推断
- <span id="15.3">15.3</span> BERT 微调与错例分析

---
title: 基类子对象与公开继承（Base-Class Subobjects and Public Inheritance）
date: 2026-10-05
order: 1
---

# 基类子对象与公开继承（Base-Class Subobjects and Public Inheritance）

普通压力传感器保存原始读数，校准传感器还保存修正量。只需要原始读数时，可以让同一个函数通过基类引用读取这两种对象。

这种访问建立在继承（inheritance）关系上。这里，`pressure_sensor` 是保存原始读数的基类（base class），`calibrated_sensor` 是还能计算修正读数的派生类（derived class）。

## 派生对象包含基类子对象

在 `calibrated_sensor` 的类定义中，`: public pressure_sensor` 声明了公开继承（public inheritance）。每个 `calibrated_sensor` 对象都包含一个 `pressure_sensor` 类型的基类子对象（base class subobject）。派生类自己的成员 `offset` 保存修正量。

构造 `calibrated_sensor` 时，初始化列表里的 `pressure_sensor{value}` 把原始值交给基类构造函数，`offset{adjustment}` 用修正量初始化派生类自己的成员。

下面的完整程序用 `read()` 读取原始值，用 `adjusted_pressure()` 计算修正值。读数与修正量都以千帕为单位。

```cpp
#include <iostream>

class pressure_sensor {
  public:
    explicit pressure_sensor(int value) : stored{value} {}

    int read() const {
        return stored;
    }

  private:
    int stored;
};

class calibrated_sensor : public pressure_sensor {
  public:
    calibrated_sensor(int value, int adjustment) : pressure_sensor{value}, offset{adjustment} {}

    int adjusted_pressure() const {
        return read() + offset;
    }

  private:
    int offset;
};

int read_raw_pressure(const pressure_sensor& sensor) {
    return sensor.read();
}

int main() {
    const pressure_sensor ordinary{210};
    const calibrated_sensor source{220, 10};

    std::cout << read_raw_pressure(ordinary) << '\n'; // 210
    std::cout << read_raw_pressure(source) << '\n';   // 220
    std::cout << source.adjusted_pressure() << '\n';  // 230
}
```

`ordinary` 和 `source` 都是完整对象。`ordinary` 本身就是一个 `pressure_sensor`，它直接包含存放原始读数的 `stored`。`source` 的 `stored` 位于其中的 `pressure_sensor` 子对象里，`offset` 则是 `source` 自己的成员子对象。

> [!IMPORTANT] 基类子对象随派生对象构造和销毁
> 基类的非静态数据成员保存在派生对象内的基类子对象中。构造派生对象时会构造这个子对象，销毁派生对象时也会销毁它。

基类子对象的布局可以与同类型完整对象不同。要确定它位于完整对象的哪些字节，还要核对具体类的布局规则和所用实现。

## 基类引用借用原对象的一部分

调用 `read_raw_pressure(ordinary)` 时，形参 `sensor` 绑定整个 `ordinary`。调用 `read_raw_pressure(source)` 时，同一类型的形参绑定 `source` 中的 `pressure_sensor` 子对象。函数里的 `sensor.read()` 从各自绑定的目标中取得原始读数。

把下面几行接在前面 `main` 的末尾，可以分别通过基类引用和基类指针读取 `source` 的原始值。

```cpp
const pressure_sensor& base{source};
const calibrated_sensor* const derived_address{&source};
const pressure_sensor* const base_address{derived_address};

std::cout << base.read() << '\n';          // 220
std::cout << base_address->read() << '\n'; // 220
```

`derived_address` 指向完整对象 `source`。转换得到的 `base_address` 和 `base` 访问同一个基类子对象。两个指针声明中，类型名前的 `const` 限定所指对象，`*` 后的 `const` 固定指针自身的指向。

下表的三条路径都以 `const` 类型访问对象。

| 访问路径 | 访问的对象 | 本例可调用的读数函数 |
| --- | --- | --- |
| `source` | 完整的 `calibrated_sensor` 对象 | `read()`、`adjusted_pressure()` |
| `base` | `source` 中的基类子对象 | `read()` |
| `base_address` | `source` 中的基类子对象 | `read()` |

若写 `base.adjusted_pressure()`，编译器会按 `base` 所引用的 `const pressure_sensor` 类型查找成员。`adjusted_pressure()` 只在 `calibrated_sensor` 中声明，因此这次调用会编译失败。

> [!IMPORTANT] 基类引用和指针借用原对象中的子对象
> 用已有派生对象绑定基类引用，或把指向它的指针隐式转换为基类指针时，目标基类必须在使用处可访问，且目标子对象必须能唯一确定。得到的引用或指针直接借用原对象中的这个子对象。使用时要保证目标仍然有效。

## 公开继承不取消成员的访问控制

公开继承使 `read()` 也能作为派生类的公开成员访问，因此在 `main` 中可以直接写 `source.read()`。`stored` 的直接访问仍受 `pressure_sensor` 中 `private` 声明的约束。[公开接口与私有表示](../10-class-interfaces-and-encapsulation/03-access-control-and-class-interfaces.md#public-接口与-private-表示)

若在 `calibrated_sensor` 的定义中用下面的写法替换 `adjusted_pressure()`，编译器会在读取私有成员 `stored` 时报告错误。

```cpp
int adjusted_pressure() const {
    return stored + offset; // 错误：stored 是基类的 private 成员
}
```

把本例改写为 `class calibrated_sensor : pressure_sensor` 时，继承默认为 `private`。此时基类在 `main` 中不可访问，`read_raw_pressure(source)` 的形参绑定和接续片段中的引用绑定、指针转换都会编译失败。用 `struct` 定义派生类时，省略继承列表中的访问说明则默认为 `public`。

## 派生构造函数初始化基类部分

`calibrated_sensor` 的初始化列表指定了基类子对象和派生类自己的成员。`stored` 由 `pressure_sensor` 声明，所以 `stored{value}` 写在基类自己的初始化列表里。即使把 `stored` 改成 `public`，将 `stored{value}` 写进派生构造函数的初始化列表也会编译失败。

> [!IMPORTANT] 先构造基类子对象，再初始化派生类成员
> 在本例的派生构造函数中，先构造基类子对象，再按声明顺序初始化派生类自己的数据成员，最后执行构造函数体。即使把 `offset{adjustment}` 写在初始化列表的第一项，基类也会先构造。

若删去 `pressure_sensor{value}`，基类子对象会尝试默认初始化。`pressure_sensor` 没有可用的默认构造函数，因此这份派生构造函数的定义会编译失败。

## 继承关系需要成立的替代语义

`read_raw_pressure` 承诺返回以千帕计的原始读数。`calibrated_sensor` 把原始 `value` 交给基类构造函数来满足这个约定。将初始化项改为 `pressure_sensor{value + adjustment}` 后，程序可以通过编译，`read_raw_pressure(source)` 会读到修正值 `230`，违反调用方依赖的读数约定。

> [!PRACTICE] 按共同接口的约定选择继承
> 需要让不同类型的对象经同一接口使用时，先确认它们都能满足接口对调用条件和返回结果的约定。公开继承可以表达这样的替代关系。若采集器的职责是保存并使用传感器，把传感器作为成员就能直接表达这种拥有关系。[成员组合](../09-structures-and-object-composition/06-object-composition-and-lifetime-relationships.md#以值包含建立成员子对象)

本篇的 `read()` 是普通成员函数，两次调用都执行 `pressure_sensor::read()`。接下来可以看同一个 `read()` 调用怎样按实际对象选择普通或校准版本。[虚函数与覆盖](02-virtual-functions-and-overriding.md#通过基类接口选择实际对象的实现)

## 参考资料

- [C++23 工作草案：派生类与基类子对象](https://timsong-cpp.github.io/cppwp/n4950/class.derived.general)
- [C++23 工作草案：基类和成员的初始化](https://timsong-cpp.github.io/cppwp/n4950/class.base.init)
- [C++23 工作草案：继承的访问控制](https://timsong-cpp.github.io/cppwp/n4950/class.access.base)

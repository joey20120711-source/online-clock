# Online Clock / 在线时钟

**English** · [中文](#中文)

A lightweight desktop clock for **Windows** — no installation, fully portable.

## Download

Grab the latest build from the [Releases](https://github.com/joey20120711-source/online-clock/releases) page (`OnlineClock-v1.0.0-win64-portable.zip`): unzip and double-click `在线时钟.exe`. Requires Windows 10/11.

## Preview

Chinese UI / 中文界面:

![Online Clock - Chinese UI](docs/screenshot-zh.png)

English UI / 英文界面:

![Online Clock - English UI](docs/screenshot-en.png)

## What it does

- Shows the current **digital time and an analog clock face**, together with the date and weekday
- **17 time zones** to choose from: Beijing, Tokyo, Seoul, Singapore, New Delhi, Dubai, Moscow, Paris, London, UTC, New York, Chicago, Denver, Los Angeles, São Paulo, Sydney, Auckland — the digital time, date and the label on the clock face all follow the selected zone
- **6 themes** (Aurora, Ocean, Forest, Sunset, Violet, Graphite)
- Hide / show the digital time
- **Fullscreen** (button or press `F`, `Esc` to exit)
- **Chinese / English** interface, switchable in the top-right corner
- Every preference (language, time zone, theme, digital-time visibility) is **remembered automatically**

## How it's built

- A tiny native **C# (WinForms) host** ([app.cs](app.cs)) embeds a **WebView2** control
- The entire UI is plain **HTML/CSS/JS** in [www/index.html](www/index.html), rendered by the WebView2 (Edge Chromium) engine — so tweaking text, styles or themes is trivial
- Time formatting uses the standard `Intl.DateTimeFormat` API with the selected IANA time zone

## Build (Windows only)

Requirements: .NET Framework 4.x (the `csc.exe` compiler already ships with Windows 10/11). The three WebView2 SDK DLLs are included in this repository (from the Microsoft WebView2 SDK; they can also be replaced from NuGet package `Microsoft.Web.WebView2`).

```
build.cmd
```

produces `OnlineClock.exe`. You may rename the exe freely (e.g. `在线时钟.exe`) — everything keeps working. Keep the exe next to `www\` and the three DLLs.

## Repository layout

| Path | What it is |
|---|---|
| [app.cs](app.cs) | Native window host (WinForms + WebView2), external-link guard, verification mode |
| [www/index.html](www/index.html) | The whole UI: markup, styles, clock logic, i18n, themes, time zones |
| [checks.js](checks.js) | Automated functional checks (run when `CLOCK_VERIFY_FILE` is set) |
| [gen_icon.py](gen_icon.py) | Regenerates `icon.ico` (needs Pillow) |
| [build.cmd](build.cmd) | One-command build |

## License

[MIT](LICENSE). The WebView2 SDK binaries are © Microsoft and are redistributed under the Microsoft WebView2 SDK license.

---

<a name="中文"></a>

## 中文

一款轻量的 **Windows** 桌面时钟 —— 无需安装、绿色便携。

## 下载

从 [Releases](https://github.com/joey20120711-source/online-clock/releases) 页面下载最新构建（`OnlineClock-v1.0.0-win64-portable.zip`）：解压后双击 `在线时钟.exe` 即可。系统要求 Windows 10/11。

## 预览

中文界面 / Chinese UI:

![在线时钟 - 中文界面](docs/screenshot-zh.png)

英文界面 / English UI:

![Online Clock - 英文界面](docs/screenshot-en.png)

## 它是干什么的

- 同时显示**数字时间与模拟表盘**，以及日期和星期
- 支持 **17 个时区**切换：北京、东京、首尔、新加坡、新德里、迪拜、莫斯科、巴黎、伦敦、UTC、纽约、芝加哥、丹佛、洛杉矶、圣保罗、悉尼、奥克兰 —— 数字时间、日期和表盘上的文字都会跟随所选时区联动
- **6 种主题**（极光青、深海蓝、森林绿、日落橙、星云紫、石墨黑）
- 可隐藏 / 显示数字时间
- **全屏显示**（点按钮或按 `F` 键，`Esc` 退出）
- **中文 / English** 双语界面，右上角即可切换
- 语言、时区、主题、数字时间显隐等所有设置**自动记忆**

## 技术构成

- 一个极小的原生 **C#（WinForms）外壳**（[app.cs](app.cs)）内嵌 **WebView2** 控件
- 整个界面就是 [www/index.html](www/index.html) 里的**纯 HTML/CSS/JS**，由 WebView2（Edge Chromium 内核）渲染 —— 想改文字、样式、主题都非常简单
- 时间格式化使用标准 `Intl.DateTimeFormat` API 配合所选 IANA 时区

## 构建（仅限 Windows）

环境要求：.NET Framework 4.x（Windows 10/11 自带 `csc.exe` 编译器）。仓库内已附带三个 WebView2 SDK DLL（来自微软 WebView2 SDK，也可从 NuGet 包 `Microsoft.Web.WebView2` 替换）。

```
build.cmd
```

会生成 `OnlineClock.exe`。可以随意改名（例如 `在线时钟.exe`），功能不受影响。exe 需要与 `www\` 目录和三个 DLL 放在一起。

## 目录结构

| 路径 | 说明 |
|---|---|
| [app.cs](app.cs) | 原生窗口外壳（WinForms + WebView2）、外链拦截、验证模式 |
| [www/index.html](www/index.html) | 完整界面：结构、样式、时钟逻辑、国际化、主题、时区 |
| [checks.js](checks.js) | 自动化功能检查（设置 `CLOCK_VERIFY_FILE` 时执行） |
| [gen_icon.py](gen_icon.py) | 重新生成 `icon.ico`（需要 Pillow） |
| [build.cmd](build.cmd) | 一键构建 |

## 许可证

[MIT](LICENSE)。WebView2 SDK 二进制文件版权归微软所有，按 Microsoft WebView2 SDK 许可证再分发。

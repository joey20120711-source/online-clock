# Online Clock Pro / 在线时钟 Pro

**English** · [中文](#中文)

A lightweight, fully offline desktop clock & productivity suite for **Windows** — no installation, fully portable.

## Promo Video (v2.2.1)

<p align="center">
  <a href="https://github.com/joey20120711-source/online-clock/releases/download/v2.2.1/OnlineClock-Pro-v2.2.1-Promo-1080p60.mp4" title="Watch / Download Full 1080p 60fps Promo Video (with Music)">
    <img src="docs/promo-preview.webp" width="100%" alt="Online Clock Pro v2.2.1 Promo Video Preview" />
  </a>
  <br />
  <sub>
    ▶ <a href="https://github.com/joey20120711-source/online-clock/releases/download/v2.2.1/OnlineClock-Pro-v2.2.1-Promo-1080p60.mp4"><strong>Watch / Download Full 1080p 60fps HD Promo Video with Music (MP4, 57s)</strong></a>
  </sub>
</p>

## Preview (v2.1.0)

![Frosted-Glass Floating Mini Window](docs/preview-mini.png)

| Main Clock (Aurora Dark + Lunar) | Flip Clock (Dawn Light) |
|---|---|
| ![Main Clock](docs/preview-main.png) | ![Flip Clock](docs/preview-flip.png) |

| World Clock & Time Offset Slider | Pomodoro Focus Timer |
|---|---|
| ![World Clock](docs/preview-world.png) | ![Pomodoro Focus](docs/preview-pomodoro.png) |

## Download

Grab the latest build from the [Releases](https://github.com/joey20120711-source/online-clock/releases) page (`OnlineClock-v2.1.0-win64-portable.zip`): unzip and double-click `在线时钟.exe`. Requires Windows 10/11.

## What's New in v2.1.0

- **Transparent Frosted-Glass Floating Mini Window (`M` shortcut)**: One-click topbar toggle smoothly morphing (`cubic-bezier(0.22, 1, 0.36, 1)`) between the full window and a compact translucent frosted-glass pill (`backdrop-filter: blur(22px) saturate(170%)`). Supports pointer dragging with boundary clamping, saved position, opacity cycling (`36% / 56% / 78%`), auto/dark/light glass tint, live countdown/pomodoro indicator badge, browser `documentPictureInPicture` pop-out, and **native Windows OS window morph** (`native-host-src/` with Win11 DWM rounded corners, transparent WebView2 background, always-on-top, and tray menu toggle).

## What's New in v2.0.0 (Plans A + B + C + D)

- **Display Modes & Polish (A/C)**: Hybrid (Analog + Digital), **Flip Clock**, and **Minimal Big Digits**; **12/24h toggle**, **show/hide seconds**, **smooth sweep vs. tick second hand**; **Traditional Chinese (`zh-TW`)**, **Simplified Chinese (`zh-CN`)**, and **English (`en`)**; brightness dimmer and **OLED burn-in pixel-shift** guard.
- **8 Themes**: 6 dark (Aurora, Ocean, Forest, Sunset, Violet, Graphite) + 2 light (Dawn, Warm Paper) with theme-synced glow and `<select>` dropdowns.
- **World Clock & Lunar Calendar (C)**: Customizable pinned cities across **19 time zones** (including Hong Kong & Taipei) with day/night indicators, relative time difference, cross-day badges, an interactive **meeting-time offset slider**, and offline **Chinese lunar calendar & 24 solar terms** (1900–2100).
- **Productivity Timer Suite (B)**:
  - **Alarms**: multiple alarms, repeat weekdays, custom labels, 5-minute snooze, and 4 offline Web Audio API chime presets.
  - **Countdown Timer**: quick presets (1/5/10/25/45 min) + custom duration and circular progress ring.
  - **Stopwatch**: millisecond precision, lap records, one-click copy.
  - **Pomodoro**: customizable focus/break cycles, daily completed session counter, and focus fullscreen mode.
- **Performance & Bug Fixes (A)**: Cached once-per-second timezone offset calculation (instead of calling `Intl.DateTimeFormat.formatToParts` every frame), `document.hidden` throttling, dynamic subtitle/footer tied to active timezone and language, narrow-window (`<720px`) timezone selector fix, and keyboard shortcut input-focus guard.
- **Native Desktop Host Source (D)**: Added [native-host-src/](native-host-src/) (`.NET 8 WinForms + WebView2`) implementing always-on-top, frameless draggable overlay, system tray minimization, window bounds persistence, launch-on-startup, and a bidirectional JS↔C# bridge.

## Build (Windows only)

### Original host (`app.cs`, .NET Framework 4.x)
```bat
build.cmd
```
Produces `OnlineClock.exe` (keep it next to `www\` and the three WebView2 DLLs).

### Enhanced native host (`native-host-src/`, .NET 8 SDK)
```powershell
cd native-host-src
dotnet build -c Release
```
See [native-host-src/README.md](native-host-src/README.md) for details.

## Repository layout

| Path | What it is |
|---|---|
| [www/](www/) | Modular frontend UI (`index.html`, `css/styles.css`, `js/*.js`) — no ES module CORS issues |
| [native-host-src/](native-host-src/) | .NET 8 WinForms + WebView2 host source with tray, always-on-top, frameless overlay & autostart |
| [app.cs](app.cs) | Original lightweight WinForms + WebView2 host |
| [升級說明.md](升級說明.md) | Detailed Traditional Chinese v2.0.0 upgrade notes |
| [docs/](docs/) | Preview screenshots & promo animation for v2.2.1 / v2.1.0 / v2.0.0 |
| [gen_icon.py](gen_icon.py) | Regenerates `icon.ico` (needs Pillow) |
| [build.cmd](build.cmd) | One-command build for the original `app.cs` host |

## License

[MIT](LICENSE). The WebView2 SDK binaries are © Microsoft and are redistributed under the Microsoft WebView2 SDK license.

---

<a name="中文"></a>

## 中文

一款轻量、完全离线的 **Windows** 桌面时钟与效率工具 —— 无需安装、绿色便携。

## 宣传视频（v2.2.1）

<p align="center">
  <a href="https://github.com/joey20120711-source/online-clock/releases/download/v2.2.1/OnlineClock-Pro-v2.2.1-Promo-1080p60.mp4" title="观看 / 下载 1080p 60fps 完整有声宣传片 (MP4)">
    <img src="docs/promo-preview.webp" width="100%" alt="在线时钟 Pro v2.2.1 宣传视频预览" />
  </a>
  <br />
  <sub>
    ▶ <a href="https://github.com/joey20120711-source/online-clock/releases/download/v2.2.1/OnlineClock-Pro-v2.2.1-Promo-1080p60.mp4"><strong>点击观看 / 下载 1080p 60fps 完整有声宣传片（MP4，57 秒）</strong></a>
  </sub>
</p>

## 界面预览（v2.1.0）

![透明磨砂玻璃浮窗模式](docs/preview-mini.png)

| 主时钟（极光青 + 农历） | 翻页钟模式（晨曦白浅色） |
|---|---|
| ![主时钟预览](docs/preview-main.png) | ![翻页钟预览](docs/preview-flip.png) |

| 世界时钟与时差模拟滑块 | 番茄钟专注 |
|---|---|
| ![世界时钟预览](docs/preview-world.png) | ![番茄钟预览](docs/preview-pomodoro.png) |

## 下载

从 [Releases](https://github.com/joey20120711-source/online-clock/releases) 页面下载最新构建（`OnlineClock-v2.1.0-win64-portable.zip`）：解压后双击 `在线时钟.exe` 即可。系统要求 Windows 10/11。

## v2.1.0 升级亮点

- **透明磨砂玻璃浮窗模式（快捷键 `M`）**：顶栏新增浮窗按钮，支持顺滑弹簧过渡动画（`cubic-bezier(0.22, 1, 0.36, 1)`）缩为紧凑半透明毛玻璃浮窗（`backdrop-filter: blur(22px) saturate(170%)`）。支持鼠标/触控拖拽、边缘吸附与位置记忆、透明度循环（`36% / 56% / 78%`）、深浅玻璃色调切换、倒计时/番茄钟微型进度胶囊、浏览器 `documentPictureInPicture` 独立置顶窗口，以及**原生 Windows 宿主动画缩放透明置顶浮窗**（含 Win11 圆角与托盘菜单开关）。

## v2.0.0 升级亮点（方案 A + B + C + D 全功能）

- **外观与显示模式**：支持 **数字 + 表盘** / **翻页钟（Flip Clock）** / **极简大数字**；**12/24 小时制**、**秒数显隐**、**平滑扫秒 / 跳秒**；**繁體中文 / 简体中文 / English** 三语切换；画面亮度滑块与 **OLED 防烧屏微移**。
- **8 套主题**：极光青、深海蓝、森林绿、日落橙、星云紫、石墨黑 + 浅色系 **晨曦白**、**纸感米**，光晕与下拉菜单自动跟随主题配色。
- **世界时钟与农历**：支持 **19 个时区**（新增香港、台北）自定义置顶，实时显示昼夜状态、时差、跨日标记与**会议时差模拟滑块**；内置纯离线 **1900–2100 农历与二十四节气**计算。
- **离线效率工具组**：多组**闹钟**（重复星期、标签、贪睡、4 种 Web Audio 柔和提示音）、**倒计时器**（快捷预设 + 环形进度）、**秒表**（毫秒精度、计次、一键复制）、**番茄钟**（自定义周期、今日统计、专注全屏）。
- **Bug 修复与性能优化**：修复副标题与页尾写死北京时间、窄窗口（`<720px`）隐藏时区下拉、快捷方式误触发等问题；时区偏移改为每秒缓存并支持后台降频。
- **原生桌面宿主源码（方案 D）**：新增 [native-host-src/](native-host-src/)（`.NET 8 WinForms + WebView2`），支持窗口置顶、无边框悬浮拖拽、系统托盘常驻、记忆窗口位置大小与开机自启动。详细说明见 [升級說明.md](升級說明.md)。

## 构建（仅限 Windows）

- **原有外壳**（.NET Framework 4.x）：运行 `build.cmd` 即可生成 `OnlineClock.exe`。
- **增强原生宿主**（.NET 8 SDK）：在 `native-host-src/` 目录下执行 `dotnet build -c Release`。

## 许可证

[MIT](LICENSE)。WebView2 SDK 二进制文件版权归微软所有，按 Microsoft WebView2 SDK 许可证再分发。

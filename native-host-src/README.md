# 原生 Windows 桌面宿主原始碼（方案 D）

本目錄提供完整的 **.NET 8 WinForms + WebView2** 桌面宿主專案，內建與新版 `www/` 前端的雙向橋接（`window.chrome.webview.postMessage`）。

## 新增原生功能

- **視窗永遠置頂**（Always on top）
- **無邊框懸浮模式**（Frameless overlay，拖曳頂部工具列即可移動視窗）
- **縮小至系統匣（Tray）**，點擊關閉按鈕會自動常駐於系統匣，右鍵選單可切換顯示／隱藏、置頂、無邊框、開機啟動、結束
- **記住視窗位置、大小與最大化狀態**（保存在 `%LOCALAPPDATA%\ClockApp\host-settings.json`）
- **開機自動啟動**（寫入目前使用者 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`）

## 建置方式（於 Windows 執行）

1. 安裝 **.NET 8 SDK**（或使用 Visual Studio 2022 開啟 `OnlineClock.csproj`）。
2. 在本目錄開啟終端機執行：

```powershell
dotnet build -c Release
```

3. 將產出的執行檔與 DLL（位於 `bin\Release\net8.0-windows\`）連同上層的 `www\` 資料夾放在同一個目錄，即可取代原本的 `在线时钟.exe`。

> **說明**：在未重新編譯前，上層附帶的原始 `在线时钟.exe` 仍可直接啟動並完整使用方案 A + B + C 的所有功能；前端會自動偵測宿主是否支援原生控制項，若未連線則自動隱藏原生區塊。

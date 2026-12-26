@echo off
setlocal
echo Building Online Clock Pro (Native .NET 8 Desktop Host)...
where dotnet >nul 2>nul
if errorlevel 1 (
    echo [ERROR] .NET 8 SDK not found. Please install from https://dotnet.microsoft.com/download/dotnet/8.0
    exit /b 1
)
dotnet publish native-host-src\OnlineClock.csproj -c Release -r win-x64 --self-contained false -o dist\win-x64
if errorlevel 1 (
    echo [ERROR] Publish failed.
    exit /b 1
)
xcopy /E /I /Y www dist\win-x64\www >nul
echo.
echo [OK] Build complete: dist\win-x64\
echo Double-click dist\win-x64\在线时钟.exe to launch with true desktop frosted-glass floating window!
pause

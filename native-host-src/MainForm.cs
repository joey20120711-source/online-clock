using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace OnlineClock;

public sealed class MainForm : Form
{
    private const string RunKeyPath = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string AppRunName = "OnlineClockPro";
    private const int WM_NCLBUTTONDOWN = 0xA1;
    private const int HTCAPTION = 0x2;

    [DllImport("user32.dll")]
    private static extern bool ReleaseCapture();

    [DllImport("user32.dll")]
    private static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

    private readonly AppSettings _settings;
    private readonly WebView2 _webView;
    private readonly NotifyIcon _trayIcon;
    private readonly ToolStripMenuItem _topMenuItem;
    private readonly ToolStripMenuItem _framelessMenuItem;
    private readonly ToolStripMenuItem _startupMenuItem;
    private bool _exiting;

    public MainForm()
    {
        _settings = AppSettings.Load();

        Text = "在線時鐘 Pro";
        MinimumSize = new Size(360, 480);
        Size = new Size(Math.Max(360, _settings.Width), Math.Max(480, _settings.Height));
        if (_settings.X >= 0 && _settings.Y >= 0)
        {
            StartPosition = FormStartPosition.Manual;
            Location = new Point(_settings.X, _settings.Y);
        }
        else
        {
            StartPosition = FormStartPosition.CenterScreen;
        }
        if (_settings.Maximized) WindowState = FormWindowState.Maximized;
        TopMost = _settings.AlwaysOnTop;
        ApplyWindowChrome(_settings.Frameless);

        _webView = new WebView2 { Dock = DockStyle.Fill };
        Controls.Add(_webView);

        _topMenuItem = new ToolStripMenuItem("視窗永遠置頂", null, (_, _) => ToggleAlwaysOnTop())
        {
            Checked = _settings.AlwaysOnTop
        };
        _framelessMenuItem = new ToolStripMenuItem("無邊框懸浮模式", null, (_, _) => ToggleFrameless())
        {
            Checked = _settings.Frameless
        };
        _startupMenuItem = new ToolStripMenuItem("開機自動啟動", null, (_, _) => ToggleStartup())
        {
            Checked = _settings.LaunchOnStartup
        };

        var menu = new ContextMenuStrip();
        menu.Items.Add("顯示 / 隱藏", null, (_, _) => ToggleVisibility());
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(_topMenuItem);
        menu.Items.Add(_framelessMenuItem);
        menu.Items.Add(_startupMenuItem);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("結束", null, (_, _) =>
        {
            _exiting = true;
            Close();
        });

        _trayIcon = new NotifyIcon
        {
            Text = "在線時鐘 Pro",
            Icon = SystemIcons.Application,
            ContextMenuStrip = menu,
            Visible = true
        };
        _trayIcon.DoubleClick += (_, _) => ToggleVisibility();

        Load += async (_, _) => await InitializeWebViewAsync();
        FormClosing += OnFormClosing;
        Resize += (_, _) => SaveBoundsIfNormal();
        Move += (_, _) => SaveBoundsIfNormal();
    }

    private async Task InitializeWebViewAsync()
    {
        var userDataDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "ClockApp", "WebView2Data");
        Directory.CreateDirectory(userDataDir);

        var env = await CoreWebView2Environment.CreateAsync(null, userDataDir);
        await _webView.EnsureCoreWebView2Async(env);

        var wwwDir = Path.Combine(AppContext.BaseDirectory, "www");
        if (!Directory.Exists(wwwDir))
        {
            MessageBox.Show($"找不到網頁目錄：{wwwDir}", "在線時鐘 Pro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }

        _webView.CoreWebView2.SetVirtualHostNameToFolderMapping(
            "clock.local", wwwDir, CoreWebView2HostResourceAccessKind.Allow);

        _webView.CoreWebView2.WebMessageReceived += OnWebMessageReceived;
        _webView.CoreWebView2.NavigationCompleted += (_, _) => PushHostState();
        _webView.CoreWebView2.Navigate("https://clock.local/index.html");
    }

    private void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        try
        {
            using var doc = JsonDocument.Parse(e.WebMessageAsJson);
            if (!doc.RootElement.TryGetProperty("type", out var typeProp)) return;
            var type = typeProp.GetString();
            var value = doc.RootElement.TryGetProperty("value", out var valProp) && valProp.ValueKind == JsonValueKind.True;

            switch (type)
            {
                case "getState":
                    PushHostState();
                    break;
                case "setAlwaysOnTop":
                    SetAlwaysOnTop(value);
                    break;
                case "setFrameless":
                    SetFrameless(value);
                    break;
                case "setLaunchOnStartup":
                    SetStartup(value);
                    break;
                case "minimizeToTray":
                    Hide();
                    break;
                case "startDrag":
                    if (_settings.Frameless)
                    {
                        ReleaseCapture();
                        SendMessage(Handle, WM_NCLBUTTONDOWN, HTCAPTION, 0);
                    }
                    break;
            }
        }
        catch { }
    }

    private void PushHostState()
    {
        if (_webView.CoreWebView2 == null) return;
        var payload = JsonSerializer.Serialize(new
        {
            type = "hostState",
            alwaysOnTop = _settings.AlwaysOnTop,
            frameless = _settings.Frameless,
            launchOnStartup = _settings.LaunchOnStartup
        });
        _webView.CoreWebView2.PostWebMessageAsJson(payload);
    }

    private void ApplyWindowChrome(bool frameless)
    {
        FormBorderStyle = frameless ? FormBorderStyle.None : FormBorderStyle.Sizable;
        BackColor = frameless ? Color.FromArgb(6, 19, 38) : SystemColors.Window;
    }

    private void ToggleAlwaysOnTop() => SetAlwaysOnTop(!_settings.AlwaysOnTop);
    private void SetAlwaysOnTop(bool enabled)
    {
        _settings.AlwaysOnTop = enabled;
        TopMost = enabled;
        _topMenuItem.Checked = enabled;
        _settings.Save();
        PushHostState();
    }

    private void ToggleFrameless() => SetFrameless(!_settings.Frameless);
    private void SetFrameless(bool enabled)
    {
        _settings.Frameless = enabled;
        ApplyWindowChrome(enabled);
        _framelessMenuItem.Checked = enabled;
        _settings.Save();
        PushHostState();
    }

    private void ToggleStartup() => SetStartup(!_settings.LaunchOnStartup);
    private void SetStartup(bool enabled)
    {
        _settings.LaunchOnStartup = enabled;
        _startupMenuItem.Checked = enabled;
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKeyPath, writable: true);
            if (key != null)
            {
                if (enabled)
                    key.SetValue(AppRunName, $"\"{Application.ExecutablePath}\"");
                else
                    key.DeleteValue(AppRunName, throwOnMissingValue: false);
            }
        }
        catch { }
        _settings.Save();
        PushHostState();
    }

    private void ToggleVisibility()
    {
        if (Visible)
        {
            Hide();
        }
        else
        {
            Show();
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate();
        }
    }

    private void SaveBoundsIfNormal()
    {
        if (WindowState == FormWindowState.Normal)
        {
            _settings.X = Location.X;
            _settings.Y = Location.Y;
            _settings.Width = Size.Width;
            _settings.Height = Size.Height;
            _settings.Maximized = false;
        }
        else if (WindowState == FormWindowState.Maximized)
        {
            _settings.Maximized = true;
        }
    }

    private void OnFormClosing(object? sender, FormClosingEventArgs e)
    {
        SaveBoundsIfNormal();
        _settings.Save();
        if (!_exiting && e.CloseReason == CloseReason.UserClosing)
        {
            e.Cancel = true;
            Hide();
            return;
        }
        _trayIcon.Visible = false;
        _trayIcon.Dispose();
    }
}

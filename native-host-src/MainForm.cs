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
    private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
    private const int DWMWCP_ROUND = 2;
    private const int MiniWidth = 296;
    private const int MiniHeight = 112;

    [DllImport("user32.dll")]
    private static extern bool ReleaseCapture();

    [DllImport("user32.dll")]
    private static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

    [DllImport("dwmapi.dll", PreserveSig = true)]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    private readonly AppSettings _settings;
    private readonly WebView2 _webView;
    private readonly NotifyIcon _trayIcon;
    private readonly ToolStripMenuItem _miniMenuItem;
    private readonly ToolStripMenuItem _topMenuItem;
    private readonly ToolStripMenuItem _framelessMenuItem;
    private readonly ToolStripMenuItem _startupMenuItem;
    private System.Windows.Forms.Timer? _animTimer;
    private Rectangle _normalBounds;
    private bool _exiting;
    private bool _isAnimating;

    public MainForm()
    {
        _settings = AppSettings.Load();

        Text = "在線時鐘 Pro";
        MinimumSize = new Size(240, 88);
        _normalBounds = new Rectangle(
            _settings.X >= 0 ? _settings.X : 120,
            _settings.Y >= 0 ? _settings.Y : 80,
            Math.Max(360, _settings.Width),
            Math.Max(480, _settings.Height));

        Size = _normalBounds.Size;
        if (_settings.X >= 0 && _settings.Y >= 0)
        {
            StartPosition = FormStartPosition.Manual;
            Location = _normalBounds.Location;
        }
        else
        {
            StartPosition = FormStartPosition.CenterScreen;
        }

        if (_settings.Maximized && !_settings.MiniMode)
        {
            WindowState = FormWindowState.Maximized;
        }

        TopMost = _settings.AlwaysOnTop || _settings.MiniMode;
        ApplyWindowChrome(_settings.Frameless || _settings.MiniMode, _settings.MiniMode);

        _webView = new WebView2
        {
            Dock = DockStyle.Fill,
            DefaultBackgroundColor = Color.Transparent
        };
        Controls.Add(_webView);

        _miniMenuItem = new ToolStripMenuItem("小浮窗模式 (Mini Float)", null, (_, _) => ToggleMiniMode())
        {
            Checked = _settings.MiniMode
        };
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
        menu.Items.Add(_miniMenuItem);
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

        Load += async (_, _) =>
        {
            TryEnableRoundedCorners();
            await InitializeWebViewAsync();
            if (_settings.MiniMode)
            {
                var target = GetMiniTargetBounds();
                Bounds = target;
            }
        };
        FormClosing += OnFormClosing;
        Resize += (_, _) => SaveBoundsIfNormal();
        Move += (_, _) => SaveBoundsIfNormal();
    }

    private void TryEnableRoundedCorners()
    {
        try
        {
            int pref = DWMWCP_ROUND;
            DwmSetWindowAttribute(Handle, DWMWA_WINDOW_CORNER_PREFERENCE, ref pref, sizeof(int));
        }
        catch
        {
            // Safe fallback on Windows 10 or systems without DWM corner attribute
        }
    }

    private Rectangle GetMiniTargetBounds()
    {
        var wa = Screen.FromControl(this).WorkingArea;
        int x = _settings.MiniX >= wa.Left && _settings.MiniX <= wa.Right - MiniWidth
            ? _settings.MiniX
            : wa.Right - MiniWidth - 28;
        int y = _settings.MiniY >= wa.Top && _settings.MiniY <= wa.Bottom - MiniHeight
            ? _settings.MiniY
            : wa.Top + 28;
        return new Rectangle(x, y, MiniWidth, MiniHeight);
    }

    private void AnimateToBounds(Rectangle target, double targetOpacity, Action? onDone = null)
    {
        _animTimer?.Stop();
        _animTimer?.Dispose();
        _isAnimating = true;

        var startBounds = Bounds;
        double startOpacity = Opacity;
        const int totalSteps = 14;
        int step = 0;

        _animTimer = new System.Windows.Forms.Timer { Interval = 16 };
        _animTimer.Tick += (_, _) =>
        {
            step++;
            double t = Math.Min(1.0, (double)step / totalSteps);
            // Smooth cubic-out easing matching CSS cubic-bezier(0.22, 1, 0.36, 1)
            double ease = 1.0 - Math.Pow(1.0 - t, 3.0);

            int x = (int)Math.Round(startBounds.X + (target.X - startBounds.X) * ease);
            int y = (int)Math.Round(startBounds.Y + (target.Y - startBounds.Y) * ease);
            int w = (int)Math.Round(startBounds.Width + (target.Width - startBounds.Width) * ease);
            int h = (int)Math.Round(startBounds.Height + (target.Height - startBounds.Height) * ease);

            Bounds = new Rectangle(x, y, w, h);
            Opacity = startOpacity + (targetOpacity - startOpacity) * ease;

            if (step >= totalSteps)
            {
                _animTimer?.Stop();
                _animTimer?.Dispose();
                _animTimer = null;
                Bounds = target;
                Opacity = targetOpacity;
                _isAnimating = false;
                onDone?.Invoke();
            }
        };
        _animTimer.Start();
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
                case "setMiniMode":
                    SetMiniMode(value);
                    break;
                case "toggleMiniMode":
                    ToggleMiniMode();
                    break;
                case "minimizeToTray":
                    Hide();
                    break;
                case "startDrag":
                    if (_settings.Frameless || _settings.MiniMode)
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
            launchOnStartup = _settings.LaunchOnStartup,
            miniMode = _settings.MiniMode
        });
        _webView.CoreWebView2.PostWebMessageAsJson(payload);
    }

    private void ApplyWindowChrome(bool frameless, bool transparentGlass)
    {
        FormBorderStyle = frameless ? FormBorderStyle.None : FormBorderStyle.Sizable;
        if (transparentGlass)
        {
            BackColor = Color.Magenta;
            TransparencyKey = Color.Magenta;
        }
        else
        {
            TransparencyKey = Color.Empty;
            BackColor = frameless ? Color.FromArgb(6, 19, 38) : SystemColors.Window;
        }
        TryEnableRoundedCorners();
    }

    private void ToggleMiniMode() => SetMiniMode(!_settings.MiniMode);

    private void SetMiniMode(bool enabled)
    {
        if (_settings.MiniMode == enabled) return;

        if (enabled)
        {
            if (WindowState == FormWindowState.Maximized) WindowState = FormWindowState.Normal;
            _normalBounds = Bounds;
            _settings.X = _normalBounds.X;
            _settings.Y = _normalBounds.Y;
            _settings.Width = _normalBounds.Width;
            _settings.Height = _normalBounds.Height;

            _settings.MiniMode = true;
            _miniMenuItem.Checked = true;
            TopMost = true;
            MinimumSize = new Size(240, 88);
            ApplyWindowChrome(true, true);
            AnimateToBounds(GetMiniTargetBounds(), 0.96);
        }
        else
        {
            _settings.MiniX = Location.X;
            _settings.MiniY = Location.Y;
            _settings.MiniMode = false;
            _miniMenuItem.Checked = false;
            TopMost = _settings.AlwaysOnTop;
            ApplyWindowChrome(_settings.Frameless, false);

            var target = new Rectangle(
                Math.Max(0, _normalBounds.X),
                Math.Max(0, _normalBounds.Y),
                Math.Max(360, _normalBounds.Width),
                Math.Max(480, _normalBounds.Height));
            AnimateToBounds(target, 1.0, () =>
            {
                MinimumSize = new Size(360, 480);
            });
        }

        _settings.Save();
        PushHostState();
    }

    private void ToggleAlwaysOnTop() => SetAlwaysOnTop(!_settings.AlwaysOnTop);
    private void SetAlwaysOnTop(bool enabled)
    {
        _settings.AlwaysOnTop = enabled;
        TopMost = enabled || _settings.MiniMode;
        _topMenuItem.Checked = enabled;
        _settings.Save();
        PushHostState();
    }

    private void ToggleFrameless() => SetFrameless(!_settings.Frameless);
    private void SetFrameless(bool enabled)
    {
        _settings.Frameless = enabled;
        if (!_settings.MiniMode)
        {
            ApplyWindowChrome(enabled, false);
        }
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
        if (_isAnimating) return;
        if (_settings.MiniMode)
        {
            _settings.MiniX = Location.X;
            _settings.MiniY = Location.Y;
            return;
        }
        if (WindowState == FormWindowState.Normal)
        {
            _normalBounds = Bounds;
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
        _animTimer?.Dispose();
        _trayIcon.Visible = false;
        _trayIcon.Dispose();
    }
}

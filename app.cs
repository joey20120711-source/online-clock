using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ClockApp
{
    internal static class Program
    {
        private static readonly string VerifyFile = Environment.GetEnvironmentVariable("CLOCK_VERIFY_FILE");
        private static readonly string ShotPath = Environment.GetEnvironmentVariable("CLOCK_SHOT_PATH");
        private static Form _form;
        private static WebView2 _wv;
        private static string _indexUri;

        [STAThread]
        private static void Main()
        {
            bool createdNew;
            using (Mutex mutex = new Mutex(true, "ClockAppSingleInstance", out createdNew))
            {
                if (!createdNew)
                {
                    Environment.Exit(0);
                    return;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                _form = new Form();
                _form.Text = "在线时钟";
                _form.Size = new Size(1180, 830);
                _form.MinimumSize = new Size(400, 620);
                _form.BackColor = Color.FromArgb(6, 19, 38);
                try { _form.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

                if (!string.IsNullOrEmpty(VerifyFile))
                {
                    _form.StartPosition = FormStartPosition.Manual;
                    _form.Location = new Point(-2000, -2000);
                }
                else
                {
                    _form.StartPosition = FormStartPosition.CenterScreen;
                }

                _wv = new WebView2();
                _wv.Dock = DockStyle.Fill;
                _form.Controls.Add(_wv);

                _form.Shown += OnShown;
                Application.Run(_form);
            }
        }

        private static async void OnShown(object sender, EventArgs e)
        {
            try
            {
                // 优先用户数据目录；失败（如只读环境）则回退到 exe 同目录，保持便携
                string dataDir = null;
                try
                {
                    dataDir = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "ClockApp");
                    Directory.CreateDirectory(dataDir);
                }
                catch
                {
                    dataDir = null;
                }
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, dataDir);
                await _wv.EnsureCoreWebView2Async(env);

                _indexUri = new Uri(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "www", "index.html")).AbsoluteUri;

                _wv.CoreWebView2.NewWindowRequested += OnNewWindow;
                _wv.CoreWebView2.NavigationStarting += OnNavigationStarting;
                _wv.CoreWebView2.DocumentTitleChanged += OnDocumentTitleChanged;
                _wv.NavigationCompleted += OnNavigationCompleted;

                _wv.Source = new Uri(_indexUri);
            }
            catch (Exception ex)
            {
                Fail(ex);
            }
        }

        private static void OnNewWindow(object sender, CoreWebView2NewWindowRequestedEventArgs e)
        {
            e.Handled = true;
            if (e.Uri.StartsWith("http", StringComparison.OrdinalIgnoreCase))
            {
                Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true });
            }
        }

        private static void OnNavigationStarting(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (!e.Uri.StartsWith("file://", StringComparison.OrdinalIgnoreCase))
            {
                e.Cancel = true;
                if (e.Uri.StartsWith("http", StringComparison.OrdinalIgnoreCase))
                {
                    Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true });
                }
            }
        }

        private static void OnDocumentTitleChanged(object sender, object e)
        {
            try
            {
                if (!string.IsNullOrEmpty(_wv.CoreWebView2.DocumentTitle))
                {
                    _form.Text = _wv.CoreWebView2.DocumentTitle;
                }
            }
            catch { }
        }

        private static async void OnNavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (_wv.Source == null || _wv.Source.AbsoluteUri != _indexUri) return;
            if (string.IsNullOrEmpty(VerifyFile)) return;
            try
            {
                await Task.Delay(1200);
                await RunVerification();
            }
            catch (Exception ex)
            {
                Fail(ex);
            }
        }

        private static async Task RunVerification()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string js = File.ReadAllText(Path.Combine(baseDir, "checks.js"));
            await _wv.CoreWebView2.ExecuteScriptAsync(js);
            string json = await _wv.CoreWebView2.ExecuteScriptAsync("window.__clockChecks.step1()");

            JavaScriptSerializer ser = new JavaScriptSerializer();
            Dictionary<string, object> page = ser.DeserializeObject(json) as Dictionary<string, object>;

            await Task.Delay(1600);
            string json2 = await _wv.CoreWebView2.ExecuteScriptAsync("window.__clockChecks.step2()");
            Dictionary<string, object> page2 = ser.DeserializeObject(json2) as Dictionary<string, object>;
            foreach (KeyValuePair<string, object> pair in page2)
            {
                page[pair.Key] = pair.Value;
            }

            await Task.Delay(900);
            string json3 = await _wv.CoreWebView2.ExecuteScriptAsync("window.__clockChecks.step3()");
            Dictionary<string, object> page3 = ser.DeserializeObject(json3) as Dictionary<string, object>;
            foreach (KeyValuePair<string, object> pair in page3)
            {
                page[pair.Key] = pair.Value;
            }

            Dictionary<string, object> result = new Dictionary<string, object>();
            result["ok"] = false;
            result["checks"] = null;
            result["timestamp"] = DateTime.Now.ToString("yyyy-MM-ddTHH:mm:sszzz");

            try
            {
                Dictionary<string, bool> checks = ComputeChecks(page, ser);
                result["checks"] = checks;
                result["page"] = page;
                bool ok = true;
                foreach (KeyValuePair<string, bool> pair in checks)
                {
                    if (!pair.Value) { ok = false; break; }
                }
                result["ok"] = ok;

                if (!string.IsNullOrEmpty(ShotPath))
                {
                    try
                    {
                        using (FileStream fs = File.Create(ShotPath))
                        {
                            await _wv.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, fs);
                        }
                        result["screenshotSaved"] = true;
                    }
                    catch { result["screenshotSaved"] = false; }
                }

                File.WriteAllText(VerifyFile, ser.Serialize(result));
                Finish(ok);
            }
            catch (Exception ex)
            {
                result["error"] = ex.ToString();
                File.WriteAllText(VerifyFile, ser.Serialize(result));
                Finish(false);
            }
        }

        private static Dictionary<string, bool> ComputeChecks(Dictionary<string, object> page, JavaScriptSerializer ser)
        {
            Dictionary<string, bool> c = new Dictionary<string, bool>();
            string digital = Str(page, "digital");
            string seconds = Str(page, "seconds");
            string date = Str(page, "date");
            string weekday = Str(page, "weekday");
            string hourTransform = Str(page, "hourTransform");
            string bodyBg = Str(page, "bodyBgStart");
            string theme = Str(page, "theme");
            string footer = Str(page, "footer");

            c["digitalTimeFormat"] = Regex.IsMatch(digital, @"^([01]\d|2[0-3]):[0-5]\d$");
            c["secondsFormat"] = Regex.IsMatch(seconds, @"^[0-5]\d$");

            TimeZoneInfo tz = TimeZoneInfo.FindSystemTimeZoneById("China Standard Time");
            DateTime bj = TimeZoneInfo.ConvertTime(DateTime.UtcNow, tz);
            int pageMin = 0;
            bool parsed = false;
            string[] parts = digital.Split(':');
            if (parts.Length == 2)
            {
                int h = 0, m = 0;
                if (int.TryParse(parts[0], out h) && int.TryParse(parts[1], out m))
                {
                    pageMin = h * 60 + m;
                    parsed = true;
                }
            }
            int bjMin = bj.Hour * 60 + bj.Minute;
            c["beijingTimeMatches"] = parsed && Math.Abs(pageMin - bjMin) <= 1;

            c["dateRenders"] = date.IndexOf("正在获取", StringComparison.Ordinal) < 0 && Regex.IsMatch(date, @"\d{4}");
            c["weekdayRenders"] = weekday != "星期" && weekday.StartsWith("星期", StringComparison.Ordinal);
            c["clockFaceBuilt"] = Int(page, "marks") == 60 && Int(page, "numbers") == 12;
            c["themeOptionsBuilt"] = Int(page, "swatches") == 6;
            c["handsMoving"] = hourTransform.IndexOf("rotate", StringComparison.OrdinalIgnoreCase) >= 0;
            c["styled"] = bodyBg.IndexOf("gradient", StringComparison.OrdinalIgnoreCase) >= 0;
            c["themePanel"] = Bool(page, "themePanelOpens") && Bool(page, "themePanelCloses");
            c["themeSwitch"] = Bool(page, "themeSwitches");
            c["toggleDigital"] = Bool(page, "digitalHides") && Bool(page, "digitalShows");
            c["footerYear"] = Regex.IsMatch(footer, @"^20\d{2}$");
            object[] remotes = page.ContainsKey("remoteScripts") && page["remoteScripts"] != null
                ? ser.ConvertToType<object[]>(page["remoteScripts"])
                : new object[0];
            c["noRemoteScripts"] = remotes.Length == 0;
            c["defaultTheme"] = theme == "aurora";
            c["langSelectExists"] = Bool(page, "langSelectExists");
            c["langDefaultZh"] = Str(page, "initialLang") == "zh" && Str(page, "brandTitleZh") == "在线时钟";
            c["langSwitchToEn"] = Str(page, "brandTitleEn") == "Online Clock"
                && Str(page, "storedLang") == "en"
                && Str(page, "enThemeNames") == "Aurora"
                && Str(page, "titleEn").IndexOf("Online Clock", StringComparison.Ordinal) >= 0;
            c["langSwitchBack"] = Str(page, "brandTitleBack") == "在线时钟";
            c["tzSelectExists"] = Bool(page, "tzSelectExists");
            c["tzDefault"] = Str(page, "initialTz") == "Asia/Shanghai" && Str(page, "initialTzMeta") == "Asia/Shanghai";
            TimeZoneInfo nyTz = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
            DateTime ny = TimeZoneInfo.ConvertTime(DateTime.UtcNow, nyTz);
            bool nyMatch = false;
            string[] nyParts = Str(page, "nyDigital").Split(':');
            if (nyParts.Length == 2)
            {
                int nyH = 0, nyM = 0;
                if (int.TryParse(nyParts[0], out nyH) && int.TryParse(nyParts[1], out nyM))
                {
                    nyMatch = Math.Abs((nyH * 60 + nyM) - (ny.Hour * 60 + ny.Minute)) <= 1;
                }
            }
            c["tzSwitchToNy"] = nyMatch
                && Str(page, "nyMeta") == "America/New_York"
                && Str(page, "nyLabel") == "\"NEW YORK\""
                && Str(page, "storedTz") == "America/New_York";
            c["tzSwitchBack"] = Str(page, "backMeta") == "Asia/Shanghai" && Str(page, "backLabel") == "\"BEIJING\"";
            return c;
        }

        private static string Str(Dictionary<string, object> d, string key)
        {
            return d.ContainsKey(key) && d[key] != null ? Convert.ToString(d[key]) : "";
        }

        private static int Int(Dictionary<string, object> d, string key)
        {
            int v = 0;
            if (d.ContainsKey(key) && d[key] != null) int.TryParse(Convert.ToString(d[key]), out v);
            return v;
        }

        private static bool Bool(Dictionary<string, object> d, string key)
        {
            bool v = false;
            if (d.ContainsKey(key) && d[key] != null) bool.TryParse(Convert.ToString(d[key]), out v);
            return v;
        }

        private static void Finish(bool ok)
        {
            try { _form.Close(); } catch { }
            Environment.Exit(ok ? 0 : 1);
        }

        private static void Fail(Exception ex)
        {
            if (!string.IsNullOrEmpty(VerifyFile))
            {
                try
                {
                    Dictionary<string, object> result = new Dictionary<string, object>();
                    result["ok"] = false;
                    result["error"] = ex.ToString();
                    result["timestamp"] = DateTime.Now.ToString("yyyy-MM-ddTHH:mm:sszzz");
                    File.WriteAllText(VerifyFile, new JavaScriptSerializer().Serialize(result));
                }
                catch { }
                Environment.Exit(1);
            }
            else
            {
                MessageBox.Show("启动失败：" + ex.Message, "在线时钟", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Environment.Exit(1);
            }
        }
    }
}

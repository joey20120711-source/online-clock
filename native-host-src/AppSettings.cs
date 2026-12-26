using System.Text.Json;

namespace OnlineClock;

public sealed class AppSettings
{
    public int X { get; set; } = -1;
    public int Y { get; set; } = -1;
    public int Width { get; set; } = 1120;
    public int Height { get; set; } = 780;
    public bool Maximized { get; set; }
    public bool AlwaysOnTop { get; set; }
    public bool Frameless { get; set; }
    public bool LaunchOnStartup { get; set; }
    public bool MiniMode { get; set; }
    public int MiniX { get; set; } = -1;
    public int MiniY { get; set; } = -1;

    private static string SettingsPath =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "ClockApp", "host-settings.json");

    public static AppSettings Load()
    {
        try
        {
            if (File.Exists(SettingsPath))
            {
                var json = File.ReadAllText(SettingsPath);
                return JsonSerializer.Deserialize<AppSettings>(json) ?? new AppSettings();
            }
        }
        catch { }
        return new AppSettings();
    }

    public void Save()
    {
        try
        {
            var dir = Path.GetDirectoryName(SettingsPath)!;
            Directory.CreateDirectory(dir);
            File.WriteAllText(SettingsPath, JsonSerializer.Serialize(this, new JsonSerializerOptions { WriteIndented = true }));
        }
        catch { }
    }
}

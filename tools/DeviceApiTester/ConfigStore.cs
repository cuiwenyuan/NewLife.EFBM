using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace EFBM.DeviceApiTester;

/// <summary>配置落盘：AppSecret 用 Windows DPAPI（当前用户）加密，其他字段明文。</summary>
public static class ConfigStore
{
    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    private sealed class ConfigFile
    {
        public String BaseUrl { get; set; } = "";
        public String AppKey { get; set; } = "";
        public String EncryptedSecret { get; set; } = "";
        public String AppKeyHeader { get; set; } = "";
        public String AppSecretHeader { get; set; } = "";
        public Int32 TimeoutSeconds { get; set; } = 10;
        public Boolean IncludeCredentialInCurl { get; set; }
        public String LogDirectory { get; set; } = "";
    }

    public static String ConfigPath => Path.Combine(DataRoot, "config.json");

    public static String DataRoot =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "EFBM", "DeviceApiTester");

    public static String DefaultLogDirectory => Path.Combine(DataRoot, "logs");

    public static AppConfig Load()
    {
        var config = new AppConfig { LogDirectory = DefaultLogDirectory };
        if (!File.Exists(ConfigPath)) return config;

        try
        {
            var file = JsonSerializer.Deserialize<ConfigFile>(File.ReadAllText(ConfigPath)) ?? new ConfigFile();
            config.BaseUrl = Value(file.BaseUrl, config.BaseUrl);
            config.AppKey = file.AppKey ?? "";
            config.AppSecret = Decrypt(file.EncryptedSecret);
            config.AppKeyHeader = Value(file.AppKeyHeader, config.AppKeyHeader);
            config.AppSecretHeader = Value(file.AppSecretHeader, config.AppSecretHeader);
            config.TimeoutSeconds = file.TimeoutSeconds > 0 ? file.TimeoutSeconds : 10;
            config.IncludeCredentialInCurl = file.IncludeCredentialInCurl;
            config.LogDirectory = Value(file.LogDirectory, DefaultLogDirectory);
        }
        catch (Exception ex)
        {
            // 配置损坏不应阻止工具启动；用户界面会看到空配置并提示。
            System.Diagnostics.Debug.WriteLine($"读取配置失败：{ex.Message}");
        }
        return config;
    }

    public static void Save(AppConfig config)
    {
        Directory.CreateDirectory(DataRoot);
        var file = new ConfigFile
        {
            BaseUrl = config.BaseUrl ?? "",
            AppKey = config.AppKey ?? "",
            EncryptedSecret = Encrypt(config.AppSecret ?? ""),
            AppKeyHeader = Value(config.AppKeyHeader, "X-App-Key"),
            AppSecretHeader = Value(config.AppSecretHeader, "X-App-Secret"),
            TimeoutSeconds = config.TimeoutSeconds > 0 ? config.TimeoutSeconds : 10,
            IncludeCredentialInCurl = config.IncludeCredentialInCurl,
            LogDirectory = Value(config.LogDirectory, DefaultLogDirectory)
        };
        File.WriteAllText(ConfigPath, JsonSerializer.Serialize(file, JsonOptions), Encoding.UTF8);
    }

    private static String Value(String value, String fallback) => String.IsNullOrWhiteSpace(value) ? fallback : value.Trim();

    private static String Encrypt(String plain)
    {
        if (String.IsNullOrEmpty(plain)) return "";
        var bytes = ProtectedData.Protect(Encoding.UTF8.GetBytes(plain), null, DataProtectionScope.CurrentUser);
        return Convert.ToBase64String(bytes);
    }

    private static String Decrypt(String cipher)
    {
        if (String.IsNullOrEmpty(cipher)) return "";
        try
        {
            var bytes = ProtectedData.Unprotect(Convert.FromBase64String(cipher), null, DataProtectionScope.CurrentUser);
            return Encoding.UTF8.GetString(bytes);
        }
        catch
        {
            return "";
        }
    }
}

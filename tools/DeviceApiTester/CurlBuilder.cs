using System.Text;

namespace EFBM.DeviceApiTester;

/// <summary>生成可复制的 cURL 命令（bash 语法；Windows 下可粘贴到 Git Bash / WSL）。</summary>
public static class CurlBuilder
{
    /// <param name="includeCredential">false 时凭据脱敏，true 时带真实凭据（需用户显式确认）。</param>
    public static String Build(PreparedRequest request, AppConfig config, Boolean includeCredential)
    {
        var secretHeader = String.IsNullOrWhiteSpace(config.AppSecretHeader) ? "X-App-Secret" : config.AppSecretHeader.Trim();
        var keyHeader = String.IsNullOrWhiteSpace(config.AppKeyHeader) ? "X-App-Key" : config.AppKeyHeader.Trim();

        var sb = new StringBuilder();
        sb.Append("curl.exe -X ").Append(request.Method).Append(' ').Append(Quote(request.Url));
        if (config.TimeoutSeconds > 0) sb.Append(" --max-time ").Append(config.TimeoutSeconds);

        foreach (var header in request.Headers)
        {
            var value = header.Value;
            if (!includeCredential)
            {
                if (header.Key.Equals(secretHeader, StringComparison.OrdinalIgnoreCase)) value = "****";
                else if (header.Key.Equals(keyHeader, StringComparison.OrdinalIgnoreCase)) value = MaskKey(value);
            }
            sb.Append(" \\\n  -H ").Append(Quote($"{header.Key}: {value}"));
        }

        if (request.Body.Length > 0) sb.Append(" \\\n  --data-raw ").Append(Quote(request.Body));
        return sb.ToString();
    }

    /// <summary>与项目后台一致的脱敏规则：保留前 4 位与后 2 位。</summary>
    private static String MaskKey(String value)
    {
        if (String.IsNullOrEmpty(value)) return "";
        return value.Length <= 6 ? "****" : value[..4] + "****" + value[^2..];
    }

    private static String Quote(String value) => "'" + (value ?? "").Replace("'", "'\"'\"'") + "'";
}

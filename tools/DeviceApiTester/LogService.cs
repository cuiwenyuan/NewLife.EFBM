using System.Text;

namespace EFBM.DeviceApiTester;

/// <summary>完整调用日志：本地按天落盘，界面同步展示；密钥一律脱敏。</summary>
public static class LogService
{
    private static readonly UTF8Encoding Utf8 = new(false);

    public static String Write(EndpointDefinition endpoint, PreparedRequest request, RequestResult result, String curl)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"===== {DateTime.Now:yyyy-MM-dd HH:mm:ss.fff zzz} | {endpoint.Id} {endpoint.Method} {endpoint.Title} =====");
        sb.AppendLine($"URL    : {result.Url}");
        sb.AppendLine($"Method : {result.Method}");
        sb.AppendLine("Headers:");
        sb.AppendLine(request.HeaderPreview);
        sb.AppendLine("Request Body:");
        sb.AppendLine(request.Body.Length == 0 ? "（无请求体）" : request.Body);
        sb.AppendLine($"Result : HTTP {result.StatusCode} {result.StatusText} | {result.ElapsedMs} ms | {(result.IsSuccess ? "成功" : "失败")}");
        if (result.Error.Length > 0) sb.AppendLine($"Error  : {result.Error}");
        sb.AppendLine("Response Body:");
        sb.AppendLine(result.Body.Length == 0 ? "（空响应）" : result.Body);
        sb.AppendLine("cURL（脱敏）:");
        sb.AppendLine(curl);
        sb.AppendLine();

        var text = sb.ToString();
        try
        {
            var dir = ConfigStore.DefaultLogDirectory;
            Directory.CreateDirectory(dir);
            File.AppendAllText(Path.Combine(dir, $"device-api-{DateTime.Now:yyyyMMdd}.log"), text, Utf8);
        }
        catch (Exception ex)
        {
            text += $"[日志落盘失败] {ex.Message}{Environment.NewLine}";
        }
        return text;
    }
}

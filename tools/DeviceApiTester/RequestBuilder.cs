using System.Text;

namespace EFBM.DeviceApiTester;

/// <summary>待发送的 HTTP 请求：URL / 头 / Body 都已确定，界面、执行器、cURL 共用。</summary>
public sealed class PreparedRequest
{
    public String Url { get; set; } = "";
    public String Method { get; set; } = "GET";
    public String Body { get; set; } = "";
    public Dictionary<String, String> Headers { get; } = new(StringComparer.OrdinalIgnoreCase);

    /// <summary>日志展示用：密钥脱敏。</summary>
    public String HeaderPreview { get; set; } = "";
}

public static class RequestBuilder
{
    public static PreparedRequest Prepare(
        EndpointDefinition endpoint,
        String baseUrl,
        IDictionary<String, String> parameterValues,
        String body,
        AppConfig config)
    {
        var path = endpoint.PathTemplate;
        foreach (var param in endpoint.Params.Where(p => p.Location.Equals("Path", StringComparison.OrdinalIgnoreCase)))
        {
            var value = GetValue(parameterValues, param);
            path = path.Replace($"{{{param.Name}}}", Uri.EscapeDataString(value));
        }

        var query = new List<String>();
        foreach (var param in endpoint.Params.Where(p => p.Location.Equals("Query", StringComparison.OrdinalIgnoreCase)))
        {
            var value = GetValue(parameterValues, param);
            if (value.Length == 0 && param.Required.Contains('否')) continue; // 可选且为空：不发送
            query.Add($"{Uri.EscapeDataString(param.Name)}={Uri.EscapeDataString(value)}");
        }
        if (query.Count > 0) path += "?" + String.Join("&", query);

        var request = new PreparedRequest
        {
            Url = (baseUrl ?? "").TrimEnd('/') + path,
            Method = endpoint.Method.ToUpperInvariant(),
            Body = requestHasBody(endpoint.Method) ? (body ?? "") : ""
        };

        var keyHeader = ValueOrDefault(config.AppKeyHeader, "X-App-Key");
        var secretHeader = ValueOrDefault(config.AppSecretHeader, "X-App-Secret");
        request.Headers[keyHeader] = config.AppKey ?? "";
        request.Headers[secretHeader] = config.AppSecret ?? "";
        request.Headers["Accept"] = "application/json";
        request.Headers["User-Agent"] = "EFBM-DeviceApiTester";
        if (request.Body.Length > 0) request.Headers["Content-Type"] = "application/json; charset=utf-8";

        var preview = new StringBuilder();
        foreach (var header in request.Headers)
        {
            var value = header.Key.Equals(secretHeader, StringComparison.OrdinalIgnoreCase) && valueIsNotEmpty(header.Value)
                ? "****"
                : header.Value;
            preview.AppendLine($"{header.Key}: {value}");
        }
        request.HeaderPreview = preview.ToString().TrimEnd();
        return request;
    }

    private static Boolean requestHasBody(String method) =>
        method.Equals("POST", StringComparison.OrdinalIgnoreCase) ||
        method.Equals("PUT", StringComparison.OrdinalIgnoreCase) ||
        method.Equals("PATCH", StringComparison.OrdinalIgnoreCase);

    private static String GetValue(IDictionary<String, String> values, EndpointParam param)
    {
        // 同名参数可能同时出现在 Body 与 Query（如 faultId），优先按「位置|名称」取值。
        var compositeKey = $"{param.Location}|{param.Name}";
        if (values.TryGetValue(compositeKey, out var value) && value is not null) return value;
        if (values.TryGetValue(param.Name, out value) && value is not null) return value;
        return param.Example ?? "";
    }

    private static Boolean valueIsNotEmpty(String value) => !String.IsNullOrEmpty(value);

    private static String ValueOrDefault(String value, String fallback) =>
        String.IsNullOrWhiteSpace(value) ? fallback : value.Trim();
}

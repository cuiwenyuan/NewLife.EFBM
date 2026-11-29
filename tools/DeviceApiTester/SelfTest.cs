namespace EFBM.DeviceApiTester;

/// <summary>无界面自检，便于发版时在 Linux 上验证目录、URL 编码与 cURL 脱敏。</summary>
public static class SelfTest
{
    public static void Run()
    {
        var endpoints = EndpointCatalog.Load();
        Check(endpoints.Count == 21, $"接口数应为 21，实际 {endpoints.Count}");
        Check(endpoints.All(e => e.Id.Length > 0 && e.Method.Length > 0 && e.Path.Length > 0 && e.Title.Length > 0),
            "接口目录反序列化失败：ID / 方法 / 路径 / 标题不能为空（检查 PropertyNameCaseInsensitive）");
        Check(endpoints.Select(e => $"{e.Method} {e.PathTemplate}").Distinct().Count() == 21, "方法+路径存在重复");

        var config = new AppConfig
        {
            BaseUrl = "http://127.0.0.1:10123",
            AppKey = "app-fbox-a01",
            AppSecret = "super-secret-value"
        };
        var endpoint = endpoints.First(e => e.Id == "5.2");
        var values = new Dictionary<String, String> { ["Query|name"] = endpoint.Params[0].Example };
        var request = RequestBuilder.Prepare(endpoint, config.BaseUrl, values, "", config);
        Check(request.Url.Contains("name=%E6%A0%87%E5%87%86%E7%9B%92-A"), $"中文 Query 未编码：{request.Url}");

        var masked = CurlBuilder.Build(request, config, false);
        Check(!masked.Contains(config.AppSecret), "脱敏 cURL 不得包含真实 AppSecret");
        Check(masked.Contains("****"), "脱敏 cURL 应包含脱敏标记");
        var full = CurlBuilder.Build(request, config, true);
        Check(full.Contains(config.AppSecret), "含凭据 cURL 应包含真实 AppSecret");

        Console.WriteLine($"SELFTEST OK：{endpoints.Count} 个接口，URL 编码与 cURL 脱敏均通过");
    }

    private static void Check(Boolean condition, String message)
    {
        if (!condition) throw new InvalidOperationException($"SELFTEST FAIL：{message}");
    }
}

using System.Reflection;
using System.Text.Json;

namespace EFBM.DeviceApiTester;

/// <summary>从内嵌 endpoints.json 读取接口目录，避免界面代码写死 21 个接口。</summary>
public static class EndpointCatalog
{
    private const String ResourceName = "EFBM.DeviceApiTester.endpoints.json";

    public static List<EndpointDefinition> Load()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException($"缺少内嵌接口目录：{ResourceName}");
        using var reader = new StreamReader(stream);
        // endpoints.json 由脚本生成，键名为小写；必须忽略大小写，否则只保留 Method 默认值 GET。
        var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        var list = JsonSerializer.Deserialize<List<EndpointDefinition>>(reader.ReadToEnd(), options)
            ?? throw new InvalidOperationException("接口目录为空");
        return list;
    }
}

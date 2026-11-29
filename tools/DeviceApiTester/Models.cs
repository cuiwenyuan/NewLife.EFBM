using System.Text.Json.Serialization;

namespace EFBM.DeviceApiTester;

/// <summary>设备接口文档 V1.2 §4~§8 的一个方法-路径组合。</summary>
public sealed class EndpointDefinition
{
    public String Id { get; set; } = "";
    public String Group { get; set; } = "";
    public String Title { get; set; } = "";
    public String Method { get; set; } = "GET";

    /// <summary>文档原始路径（可能带示例 Query）；构造 URL 时只用问号前的部分。</summary>
    public String Path { get; set; } = "";
    public String Summary { get; set; } = "";
    public List<EndpointParam> Params { get; set; } = [];
    public String BodyExample { get; set; } = "";

    [JsonIgnore]
    public String PathTemplate => Path.Split('?')[0];

    [JsonIgnore]
    public String NodeText => $"{Id}  {Method}  {Title}";
}

/// <summary>接口参数；Example 来自文档示例或路径中的示例值。</summary>
public sealed class EndpointParam
{
    public String Location { get; set; } = "";
    public String Name { get; set; } = "";
    public String Type { get; set; } = "";
    public String Required { get; set; } = "";
    public String Default { get; set; } = "";
    public String Description { get; set; } = "";
    public String Example { get; set; } = "";
}

/// <summary>本地配置；仅 AppSecret 以 DPAPI 加密落盘，其他字段明文。</summary>
public sealed class AppConfig
{
    public String BaseUrl { get; set; } = "http://192.168.1.100:10123";
    public String AppKey { get; set; } = "";
    public String AppSecret { get; set; } = "";

    /// <summary>与 EFBM 服务端 EfbmOptions 的默认头名一致，可覆盖。</summary>
    public String AppKeyHeader { get; set; } = "X-App-Key";
    public String AppSecretHeader { get; set; } = "X-App-Secret";

    public Int32 TimeoutSeconds { get; set; } = 10;

    /// <summary>cURL 是否包含真实凭据；默认关闭，避免随手复制外泄。</summary>
    public Boolean IncludeCredentialInCurl { get; set; }

    public String LogDirectory { get; set; } = "";
}

/// <summary>一次调用的完整结果，供界面与日志共用。</summary>
public sealed class RequestResult
{
    public String Url { get; set; } = "";
    public String Method { get; set; } = "";
    public Int32 StatusCode { get; set; }
    public String StatusText { get; set; } = "";
    public String Body { get; set; } = "";
    public String Error { get; set; } = "";
    public Int64 ElapsedMs { get; set; }
    public String RequestBody { get; set; } = "";
    public String HeaderPreview { get; set; } = "";

    public Boolean IsSuccess => Error.Length == 0 && StatusCode >= 200 && StatusCode < 300;
}

using System.Text;
using EFBM.CubeSkin;
using Microsoft.Extensions.FileProviders;

namespace EFBM.Tests;

/// <summary>虚拟目录支持：首页注入运行时 baseUrl，其余资源原样转发。</summary>
/// <remarks>
/// 症状：IIS 把站点挂在 /efbm 时，index.html 里的 /assets/* 与接口地址都打到域名根，页面白屏。
/// 机制：服务端 UsePathBase 剥离前缀，本装饰器给首页注入 window._CUBE_CONFIG_.request.baseUrl，
/// 官方前端据此补前缀。两条用例分别钉住「注入」与「空值不干扰」两个方向。
/// </remarks>
public sealed class PathBaseFileProviderTests
{
    /// <summary>模拟皮肤嵌入式资源的最小文件提供者。</summary>
    private sealed class FakeProvider : IFileProvider
    {
        private const String IndexHtml =
            "<!doctype html><html><head><link rel=\"icon\" href=\"/favicon.ico\" />" +
            "<script type=\"module\" src=\"/assets/index-abc.js\"></script>" +
            "<link rel=\"stylesheet\" href=\"/assets/index-abc.css\">" +
            "<title>t</title></head><body><div id=\"app\"></div></body></html>";

        public IFileInfo GetFileInfo(String subpath) => String.Equals(subpath?.TrimStart('/'), "index.html", StringComparison.OrdinalIgnoreCase)
            ? new FakeFileInfo(IndexHtml)
            : new NotFoundFileInfo(subpath);

        public Microsoft.Extensions.FileProviders.IDirectoryContents GetDirectoryContents(String subpath) =>
            NotFoundDirectoryContents.Singleton;

        public Microsoft.Extensions.Primitives.IChangeToken Watch(String filter) => NullChangeToken.Singleton;

        private sealed class FakeFileInfo : IFileInfo
        {
            private readonly String _html;
            public FakeFileInfo(String html) => _html = html;
            public Boolean Exists => true;
            public String Name => "index.html";
            public String PhysicalPath => null;
            public Int64 Length => Encoding.UTF8.GetByteCount(_html);
            public DateTimeOffset LastModified => DateTimeOffset.UtcNow;
            public Boolean IsDirectory => false;
            public Stream CreateReadStream() => new MemoryStream(Encoding.UTF8.GetBytes(_html));
        }
    }

    [Fact(DisplayName = "虚拟目录_首页注入baseUrl且位于head内")]
    public void Index_InjectedWithBaseUrl()
    {
        var provider = new PathBaseFileProvider(new FakeProvider(), "/efbm/");
        var info = provider.GetFileInfo("index.html");
        Assert.True(info.Exists);

        using var reader = new StreamReader(info.CreateReadStream());
        var html = reader.ReadToEnd();

        Assert.Contains("baseUrl:\"/efbm\"", html);
        Assert.True(html.IndexOf("baseUrl", StringComparison.Ordinal) < html.IndexOf("</head>", StringComparison.Ordinal));

        // 构建期的绝对资源引用必须补上前缀，否则 IIS 虚拟目录下浏览器按域名根请求会 404
        Assert.Contains("src=\"/efbm/assets/index-abc.js\"", html);
        Assert.Contains("href=\"/efbm/assets/index-abc.css\"", html);
        Assert.Contains("href=\"/efbm/favicon.ico\"", html);

        // 静态文件中间件会拿 Length 设置 Content-Length，必须等于注入后的真实字节数
        Assert.Equal(Encoding.UTF8.GetByteCount(html), info.Length);
    }

    [Fact(DisplayName = "虚拟目录_带前导斜杠的首页也注入")]
    public void Index_LeadingSlash_Injected()
    {
        // MapFallbackToFile 实际传入的是 /index.html，钉住这条真实路径
        var provider = new PathBaseFileProvider(new FakeProvider(), "/efbm");
        var html = ReadAll(provider.GetFileInfo("/index.html"));
        Assert.Contains("baseUrl:\"/efbm\"", html);
    }

    [Fact(DisplayName = "虚拟目录_非首页资源原样返回")]
    public void NonIndex_Passthrough()
    {
        var provider = new PathBaseFileProvider(new FakeProvider(), "/efbm");
        Assert.False(provider.GetFileInfo("assets/app.js").Exists);
    }

    [Fact(DisplayName = "根目录部署_空PathBase不注入脚本")]
    public void EmptyPathBase_NoInjection()
    {
        var provider = new PathBaseFileProvider(new FakeProvider(), "");
        var html = ReadAll(provider.GetFileInfo("index.html"));
        Assert.DoesNotContain("_CUBE_CONFIG_", html);
    }

    [Fact(DisplayName = "虚拟目录_斜杠归一化避免双斜杠")]
    public void PathBase_Normalized()
    {
        var provider = new PathBaseFileProvider(new FakeProvider(), "efbm/");
        var html = ReadAll(provider.GetFileInfo("index.html"));
        Assert.Contains("baseUrl:\"/efbm\"", html);
        Assert.DoesNotContain("//efbm", html);
    }

    private static String ReadAll(IFileInfo info)
    {
        using var reader = new StreamReader(info.CreateReadStream());
        return reader.ReadToEnd();
    }
}

using System.Reflection;
using EFBM.CubeSkin;
using NewLife.Cube.Extensions;

namespace EFBM.Tests;

/// <summary>EFBM 前端皮肤嵌入资源：钉住跨平台命名口径，防止 CI（Linux）构建出白屏包。</summary>
/// <remarks>
/// 症状：index.html 正常返回，但 /assets/*.js 全部 404，服务器日志无异常。
/// 根因是 %(RecursiveDir) 在 Linux 上返回正斜杠，而 CubeEmbeddedFileProvider 按点号查资源名。
/// 本测试同时校验资源名本身与官方提供者的 URL 解析，Windows / Linux 构建都必须通过。
/// </remarks>
public sealed class EfbmSkinResourceTests
{
    private const String Prefix = "EFBM.CubeSkin.wwwroot.";
    private static Assembly SkinAssembly => typeof(EfbmSkinService).Assembly;

    [Fact(DisplayName = "前端资源名_不含路径分隔符且含首页")]
    public void ResourceNames_NoSeparators()
    {
        var names = SkinAssembly.GetManifestResourceNames();
        Assert.NotEmpty(names);
        Assert.Contains(Prefix + "index.html", names);

        var bad = names.Where(e => e.Contains('/') || e.Contains('\\')).ToArray();
        Assert.Empty(bad);
    }

    [Fact(DisplayName = "前端资源名_按URL能被官方提供者解析")]
    public void Provider_ResolvesAssetsByUrl()
    {
        var provider = new CubeEmbeddedFileProvider(SkinAssembly, "EFBM.CubeSkin.wwwroot");
        Assert.True(provider.GetFileInfo("index.html").Exists);

        var asset = SkinAssembly.GetManifestResourceNames()
            .FirstOrDefault(e => e.StartsWith(Prefix + "assets.", StringComparison.Ordinal)
                                 && e.EndsWith(".js", StringComparison.Ordinal));
        Assert.NotNull(asset);

        // 资源名形如 assets.index-xxxx.js，第一段是目录，余下是带扩展名的文件名
        var tail = asset![Prefix.Length..];
        var dot = tail.IndexOf('.');
        Assert.True(dot > 0);
        var url = "/" + tail[..dot] + "/" + tail[(dot + 1)..];
        Assert.True(provider.GetFileInfo(url).Exists);
    }
}

using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.FileProviders;
using NewLife.Cube;
using NewLife.Cube.Extensions;

namespace EFBM.CubeSkin;

/// <summary>EFBM 自建前端皮肤服务。</summary>
/// <remarks>
/// 魔方的后台前端是可替换的「皮肤」：实现 <see cref="ICubeSkin"/> 并交出前端编译产物即可接管 SPA。
/// 官方自带的 <c>NewLife.Cube.Vue</c>（Vue3+Element Plus）与 <c>NewLife.Cube.MUI</c>（React+MUI）是同一套机制的包，
/// 本包就是第三个皮肤：前端工程在 <c>web/</c>，构建产物 <c>web/dist</c> 编译时嵌入程序集。
/// 现场仍然只有一个包、一个进程、一次部署，没有任何独立的静态站点。
/// </remarks>
public static class EfbmSkinService
{
    /// <summary>皮肤标识，与设置项 <c>CubeSetting.SpaSkin</c> 取值一致。</summary>
    public const String SkinName = "EFBM";

    /// <summary>站点挂载路径（如 <c>/efbm</c>），由宿主启动时从配置注入，供首页注入运行时 baseUrl。</summary>
    /// <remarks>
    /// <see cref="ICubeSkin.CreateFileProvider"/> 无参数，皮肤实例由魔方反射创建、拿不到 DI 容器，
    /// 因此在宿主装配阶段写入静态属性。空值表示域名根部署，不注入任何脚本。
    /// </remarks>
    public static String PathBase { get; set; } = "";

    /// <summary>使用 EFBM 自建前端皮肤。</summary>
    /// <remarks><c>UseCube</c> 会自动发现皮肤包，本方法用于强制指定，避免与官方 Vue 皮肤共存时选错。</remarks>
    /// <param name="app">应用实例。</param>
    /// <param name="env">宿主环境。</param>
    /// <returns>原应用实例，便于链式调用。</returns>
    public static WebApplication UseEfbmSkin(this WebApplication app, IWebHostEnvironment env) => app.UseCubeSkin(env, SkinName);
}

/// <summary>EFBM 前端皮肤。由魔方自动发现，多个皮肤包共存时可通过设置项 <c>SpaSkin</c> 切换。</summary>
internal sealed class EfbmSkin : ICubeSkin
{
    /// <summary>皮肤标识。</summary>
    public String Name => EfbmSkinService.SkinName;

    /// <summary>显示名称。</summary>
    public String DisplayName => "电动折盒机自建前端";

    /// <summary>创建静态资源文件提供者。前端编译产物编译时嵌入程序集，无需物理文件。</summary>
    /// <returns></returns>
    public IFileProvider CreateFileProvider()
    {
        // 皮肤资源仍在程序集里；仅当配置了挂载路径时包一层装饰器给首页注入 baseUrl。
        // 装饰器创建一次即被魔方缓存，宿主需在 UseCube 之前设置 PathBase。
        var embedded = new CubeEmbeddedFileProvider(typeof(EfbmSkin).Assembly, "EFBM.CubeSkin.wwwroot");
        var pathBase = EfbmSkinService.PathBase;
        return String.IsNullOrWhiteSpace(pathBase) ? embedded : new PathBaseFileProvider(embedded, pathBase);
    }
}

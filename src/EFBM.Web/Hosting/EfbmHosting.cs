using EFBM.Core;
using EFBM.CubeSkin;
using NewLife.Cube;
using NewLife.Log;

namespace EFBM.Web.Hosting;

/// <summary>Cube 宿主装配扩展：把「注册服务」与「挂载中间件」两段固定动作收敛到可测试、可注释的入口。</summary>
/// <remarks>
/// 提取原因：宿主装配原先直接写在 <c>Program.cs</c> 顶级语句里，而顶级语句不是 <c>public</c> API，
/// 无法用 XML 文档注释描述装配约束（顺序、依赖、副作用）。搬进静态类后，每条约束都写在方法上，
/// 后续调整中间件顺序时有据可依，也不会再出现「注释只能贴在调用行尾」的情况。
///
/// 两段动作的调用位置仍有语义，不可随意提前或延后：
/// <list type="bullet">
/// <item><see cref="AddEfbmCube"/> 必须在 <c>builder.Build()</c> 之前调用，且早于其它依赖控制器扫描的注册。</item>
/// <item><see cref="UseEfbmCube"/> 必须在 <c>UseRouting</c> / <c>UseAuthentication</c> / <c>UseAuthorization</c>
/// 之后调用——魔方的 <c>UseCube</c> 内部一次性完成路由与端点映射，排在它之后的中间件不会执行。</item>
/// </list>
/// </remarks>
public static class EfbmHosting
{
    /// <summary>注册魔方宿主所需的 MVC 组件与控制器扫描。</summary>
    /// <param name="services">服务集合。</param>
    /// <returns>原服务集合，便于链式调用。</returns>
    /// <remarks>
    /// <c>AddControllersWithViews</c> 必须在 <c>AddCube</c> 之前：魔方在此之上追加自己的
    /// 视图引擎、模型绑定器与过滤器提供器，顺序颠倒会导致后台页面渲染时找不到视图定位器。
    /// 本方法只做注册，不连接数据库、不扫描控制器——真正的控制器扫描发生在 <see cref="UseEfbmCube"/>。
    /// </remarks>
    public static IServiceCollection AddEfbmCube(this IServiceCollection services)
    {
        services.AddControllersWithViews();
        // WebAPI 版的 UseCube 内部走星尘管道（UseStardust），且大量服务注入 ITracer，
        // 不注册会抛「No service for type 'NewLife.Log.ITracer'」。MVC 版没这要求，
        // 本项目精简模板时去掉了星尘注册，切 WebAPI 后必须补回。
        services.AddStardust();
        services.AddCube();                 // 权限、菜单、实体控制器扫描

        return services;
    }

    /// <summary>挂载魔方中间件、扫描控制器并映射后台端点。</summary>
    /// <param name="app">应用实例。</param>
    /// <returns>原应用实例，便于链式调用。</returns>
    /// <remarks>
    /// 调用前必须已完成三件事，否则后台页面会出现「端点带授权元数据却没有授权中间件」的 500：
    /// <list type="number">
    /// <item><c>UseRouting</c>：让魔方复用同一条路由管道（它检测 <c>__EndpointRouteBuilder</c> 后不再重复注册）。</item>
    /// <item><c>UseAuthentication</c>：还原登录用户，供 <c>EntityAuthorize</c> 授权过滤器判定身份。</item>
    /// <item><c>UseAuthorization</c>：在端点执行前完成权限判定。</item>
    /// </list>
    /// 副作用：<c>UseCube</c> 会扫描 <c>Areas</c> 下的控制器并按「命名空间 + 类型名后缀」生成菜单，
    /// 因此业务菜单的迁移（<c>EfbmMenuMigrator.Migrate</c>）必须在本方法之前执行，误生成的抽象基类菜单
    /// 需在本方法之后清理（<c>EfbmMenuMigrator.RemovePhantomMenus</c>）。
    /// </remarks>
    public static WebApplication UseEfbmCube(this WebApplication app)
    {
        // 虚拟目录（IIS 子应用 / Nginx 子路径）：UsePathBase 已在 Program.cs 的 UseStaticFiles 之前注册，
        // 这里只负责把归一化后的前缀交给皮肤，让它在首页注入 baseUrl——两端配套，缺一个都会白屏或接口 404。
        // 必须在 UseCube 之前设置：魔方注册皮肤时会创建并缓存 provider。
        var pathBase = app.Configuration[$"{EfbmOptions.SectionName}:{nameof(EfbmOptions.PathBase)}"];
        if (!String.IsNullOrWhiteSpace(pathBase))
            EfbmSkinService.PathBase = "/" + pathBase.Trim().Trim('/');

        app.UseCube(app.Environment);

        // 前端皮肤：留空 = 官方 Vue 皮肤；设为 EFBM = 本项目自建前端（见 src/EFBM.CubeSkin）。
        // 做成配置开关而不是写死，是为了让「官方皮肤 / 自建皮肤」可以随时对照与回滚——
        // 自建前端尚未覆盖魔方自带的系统管理页面，现场需要时可临时切回官方皮肤。
        var spaSkin = app.Configuration["EFBM:SpaSkin"];
        if (String.Equals(spaSkin, EfbmSkinService.SkinName, StringComparison.OrdinalIgnoreCase))
            app.UseEfbmSkin(app.Environment);
        else if (!String.IsNullOrWhiteSpace(spaSkin))
            app.UseCubeSkin(app.Environment, spaSkin);

        return app;
    }
}

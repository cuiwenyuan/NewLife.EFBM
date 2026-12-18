using System.Net;
using System.Reflection;
using System.Security.Claims;
using EFBM.Core;
using EFBM.Web.Controllers;
using EFBM.Web.Models;
using EFBM.Web.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>统一查询 API 的控制器层测试：路由、来源 IP 白名单、查询密钥与后台登录 fallback。</summary>
/// <remarks>
/// 数据层语义由 <see cref="QueryApiServiceTests"/> 覆盖；这里只验「谁能调」和「端点是否都在」，
/// 因为鉴权接错线的后果是生产数据裸露或整个查询接口不可用，与查询算法无关。
/// 直接构造 ControllerContext 调 action，不启 Web 主机；未配密钥时 ManageProvider.User 为 null，
/// 断言 503 与提示文案——这正是防止裸奔的关键分支。
/// </remarks>
[Collection("sqlite")]
public sealed class QueryControllerTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-query-controller");

    public QueryControllerTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        DAL.Create("EFBM").CheckTables();
    }

    private static QueryController Create(EfbmOptions options, String remoteIp = "127.0.0.1", String queryKey = null,
        String forwardedFor = null)
    {
        var controller = new QueryController(new QueryApiService(), options);
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse(remoteIp);
        if (queryKey != null) context.Request.Headers[options.QueryApiKeyHeader] = queryKey;
        if (forwardedFor != null) context.Request.Headers["X-Forwarded-For"] = forwardedFor;
        controller.ControllerContext = new ControllerContext { HttpContext = context };
        return controller;
    }

    private static ApiResponse Body(ObjectResult result) => Assert.IsType<ApiResponse>(result.Value);

    [Fact(DisplayName = "查询接口_未配密钥且无登录态_拒绝503且提示配置")]
    public async Task NoKeyAnonymous_IsRejectedWith503()
    {
        var result = await Create(new EfbmOptions { RedisEnabled = false }).GetDevices(null, null, null, null, null);

        Assert.Equal(503, result.StatusCode);
        Assert.Equal(503, Body(result).Code);
        Assert.Contains("QueryApiKey", Body(result).Message);
    }

    [Fact(DisplayName = "查询接口_未配密钥但已认证后台主体_放行返回200")]
    public async Task NoKeyButAuthenticatedUser_IsAllowed()
    {
        var controller = Create(new EfbmOptions { RedisEnabled = false });
        // 该端点标了 AllowAnonymous，授权过滤器不执行；登录态需靠已认证主体自行判定
        controller.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Name, "admin")], "Test"));

        var result = await controller.GetDevices(null, null, null, null, null);

        Assert.Equal(200, result.StatusCode);
        Assert.Equal(0, Body(result).Code);
    }

    [Fact(DisplayName = "查询接口_配密钥且正确_返回成功响应")]
    public async Task CorrectKey_ReturnsOk()
    {
        var options = new EfbmOptions { RedisEnabled = false, QueryApiKey = "a-long-enough-query-key-2026" };

        var result = await Create(options, queryKey: options.QueryApiKey).GetDevices(null, null, null, null, null);

        Assert.Equal(200, result.StatusCode);
        Assert.Equal(0, Body(result).Code);
        Assert.Equal("ok", Body(result).Message);
    }

    [Fact(DisplayName = "查询接口_密钥缺失或错误_返回401且不泄漏密钥")]
    public async Task WrongOrMissingKey_IsRejectedWith401()
    {
        var options = new EfbmOptions { RedisEnabled = false, QueryApiKey = "a-long-enough-query-key-2026" };

        var missing = await Create(options).GetDevices(null, null, null, null, null);
        var wrong = await Create(options, queryKey: "a-long-enough-query-key-2027").GetDevices(null, null, null, null, null);

        Assert.Equal(401, missing.StatusCode);
        Assert.Equal(401, wrong.StatusCode);
        Assert.DoesNotContain(options.QueryApiKey, Body(wrong).Message);
    }

    [Fact(DisplayName = "查询接口_来源IP不在白名单_先于密钥校验返回403")]
    public async Task SourceIpDenied_IsRejectedWith403()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = false,
            QueryApiKey = "a-long-enough-query-key-2026",
            AllowedIps = "10.0.0.0/8",
        };

        var result = await Create(options, remoteIp: "192.168.1.10", queryKey: options.QueryApiKey)
            .GetDevices(null, null, null, null, null);

        Assert.Equal(403, result.StatusCode);
        Assert.Contains("白名单", Body(result).Message);
    }

    [Fact(DisplayName = "查询接口_可信反代取XForwardedFor最右可信跳判定白名单")]
    public async Task TrustedProxy_UsesLastForwardedIp()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = false,
            QueryApiKey = "a-long-enough-query-key-2026",
            AllowedIps = "10.0.0.0/8",
            TrustForwardedHeaders = true,
        };

        // 最右侧 10.1.2.3 是可信代理追加的真实来源；左侧 192.168.1.1 是客户端伪造段
        var allowed = await Create(options, remoteIp: "127.0.0.1", queryKey: options.QueryApiKey, forwardedFor: "192.168.1.1, 10.1.2.3")
            .GetDevices(null, null, null, null, null);
        // 客户端伪造一个白名单内地址放左侧、真实来源放右侧：必须按最右侧拒绝，不能被绕过
        var spoofed = await Create(options, remoteIp: "127.0.0.1", queryKey: options.QueryApiKey, forwardedFor: "10.1.2.3, 192.168.1.1")
            .GetDevices(null, null, null, null, null);

        Assert.Equal(200, allowed.StatusCode);
        Assert.Equal(403, spoofed.StatusCode);
    }

    [Fact(DisplayName = "查询接口_不可信反代忽略伪造XForwardedFor_按RemoteIp判定")]
    public async Task UntrustedProxy_IgnoresSpoofedForwardedFor()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = false,
            QueryApiKey = "a-long-enough-query-key-2026",
            AllowedIps = "127.0.0.1",
            TrustForwardedHeaders = false,
        };

        var result = await Create(options, remoteIp: "127.0.0.1", queryKey: options.QueryApiKey, forwardedFor: "10.1.2.3")
            .GetDevices(null, null, null, null, null);

        Assert.Equal(200, result.StatusCode);
    }

    [Fact(DisplayName = "查询接口_单设备与单工单不存在_返回404")]
    public async Task MissingEntity_Returns404()
    {
        var options = new EfbmOptions { RedisEnabled = false, QueryApiKey = "a-long-enough-query-key-2026" };

        var device = await Create(options, queryKey: options.QueryApiKey).GetDevice("FBOX-NOT-EXISTS");
        var order = await Create(options, queryKey: options.QueryApiKey).GetOrder("WO-NOT-EXISTS");

        Assert.Equal(404, device.StatusCode);
        Assert.Equal(404, order.StatusCode);
        Assert.Contains("不存在", Body(device).Message);
    }

    [Fact(DisplayName = "查询接口_八个只读端点路由齐全")]
    public void AllEightEndpoints_AreRouted()
    {
        var templates = typeof(QueryController).GetMethods(BindingFlags.Public | BindingFlags.Instance)
            .Select(m => m.GetCustomAttribute<HttpGetAttribute>()?.Template)
            .Where(t => t != null)
            .OrderBy(t => t)
            .ToArray();

        Assert.Equal(
            ["devices", "devices/{deviceId}", "faults", "orders", "orders/{orderId}", "output", "production", "stream"],
            templates);
    }
}

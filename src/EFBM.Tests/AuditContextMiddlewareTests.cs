using System.Net;
using EFBM.Data.Audit;
using EFBM.Web.Security;
using Microsoft.AspNetCore.Http;
using XCode.Membership;

namespace EFBM.Tests;

/// <summary>HTTP 入口审计上下文测试：登录用户、匿名回落、IP 归一化、作用域释放、伪造转发头忽略。</summary>
/// <remarks>
/// 用 <see cref="DefaultHttpContext"/> 跑真实中间件，不启 Web 主机。登录用户通过注入的访问器提供，
/// 不碰 ManageProvider 的全局状态，避免污染其它并行测试类。
/// </remarks>
public sealed class AuditContextMiddlewareTests
{
    /// <summary>跑一次中间件，捕获管道内看到的审计身份。</summary>
    /// <param name="context">HTTP 上下文。</param>
    /// <param name="user">当前登录用户；null 表示匿名。</param>
    private static async Task<AuditUser> CaptureAsync(HttpContext context, IUser user = null)
    {
        AuditUser seen = null!;
        var middleware = new AuditContextMiddleware(_ =>
        {
            seen = AuditContext.Current;
            return Task.CompletedTask;
        }, () => user);
        await middleware.InvokeAsync(context);
        return seen;
    }

    [Fact(DisplayName = "审计中间件_登录用户_写入编号名称与来源IP")]
    public async Task Invoke_WithLoginUser_PushesUserAndIp()
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("192.168.1.10");

        var seen = await CaptureAsync(context, new User { Id = 42, Name = "运维乙" });

        Assert.NotNull(seen);
        Assert.Equal(42, seen.UserId);
        Assert.Equal("运维乙", seen.UserName);
        Assert.Equal("192.168.1.10", seen.IP);
    }

    [Fact(DisplayName = "审计中间件_匿名请求_回落system身份")]
    public async Task Invoke_Anonymous_FallsBackToSystem()
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.9");

        var seen = await CaptureAsync(context);

        Assert.NotNull(seen);
        Assert.Equal(0, seen.UserId);
        Assert.Equal("system", seen.UserName);
        Assert.Equal(String.Empty, seen.IP);
    }

    [Fact(DisplayName = "审计中间件_令牌非法_回落system身份且不抛异常")]
    public async Task Invoke_InvalidToken_FallsBackToSystem()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers.Authorization = "Bearer not-a-jwt";

        var seen = await CaptureAsync(context);

        Assert.NotNull(seen);
        Assert.Equal(0, seen.UserId);
        Assert.Equal("system", seen.UserName);
    }

    [Theory(DisplayName = "审计中间件_来源IP归一化_回环与映射地址")]
    [InlineData("::1", "127.0.0.1")]
    [InlineData("::ffff:192.168.1.10", "192.168.1.10")]
    [InlineData("192.168.31.150", "192.168.31.150")]
    public async Task Invoke_NormalizesRemoteIp(String raw, String expected)
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse(raw);

        var seen = await CaptureAsync(context, new User { Id = 1, Name = "甲" });

        Assert.NotNull(seen);
        Assert.Equal(expected, seen.IP);
    }

    [Fact(DisplayName = "审计中间件_无RemoteIp_写空串而不是null")]
    public async Task Invoke_WithoutRemoteIp_WritesEmptyString()
    {
        var seen = await CaptureAsync(new DefaultHttpContext(), new User { Id = 1, Name = "甲" });

        Assert.NotNull(seen);
        Assert.Equal(String.Empty, seen.IP);
    }

    [Fact(DisplayName = "审计中间件_忽略伪造的XForwardedFor_只信RemoteIp")]
    public async Task Invoke_IgnoresSpoofedForwardedFor()
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.2");
        context.Request.Headers["X-Forwarded-For"] = "1.2.3.4";

        var seen = await CaptureAsync(context, new User { Id = 1, Name = "甲" });

        Assert.NotNull(seen);
        Assert.Equal("10.0.0.2", seen.IP);
    }

    [Fact(DisplayName = "审计中间件_管道结束后还原外层审计身份")]
    public async Task Invoke_RestoresOuterScopeAfterPipeline()
    {
        using var outer = AuditContext.Push(new AuditUser(9, "外层任务", "172.16.0.1"));

        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.3");
        _ = await CaptureAsync(context);

        var after = AuditContext.Current;
        Assert.Equal(9, after.UserId);
        Assert.Equal("外层任务", after.UserName);
        Assert.Equal("172.16.0.1", after.IP);
    }
}

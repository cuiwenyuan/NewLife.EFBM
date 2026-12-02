using EFBM.Data.Audit;
using XCode.Membership;

namespace EFBM.Web.Security;

/// <summary>请求入口把当前登录用户与来源 IP 压入审计上下文，管道结束后还原。</summary>
/// <remarks>
/// 注册位置：UseAuthentication / UseAuthorization 之后、UseCube 之前——此时魔方已还原登录用户，
/// 后台实体页的每次增删改都能从 AuditContext.Current 取到真实操作人。
/// 设备上报 /api/events 没有登录用户，这里回落 system；消费链路在处理报文时另行压入 device:设备号，
/// 这样审计列记录的是真正的「设备来源」而不是把它们误记成 system。
/// 必须在 await _next 之后才释放作用域，否则管道还没跑上下文就被清掉了。
/// IP 只取 Connection.RemoteIpAddress 并归一化：不读 X-Forwarded-For 原始头（未启用转发头时可伪造），
/// 反代部署由 Program.cs 的 ForwardedHeaders 把 RemoteIpAddress 改成真实客户端地址。
/// </remarks>
public sealed class AuditContextMiddleware
{
    private readonly RequestDelegate _next;
    private readonly Func<IUser> _userAccessor;

    /// <summary>构造中间件，登录用户取魔方的 ManageProvider.User。</summary>
    /// <param name="next">后续管道。</param>
    public AuditContextMiddleware(RequestDelegate next) : this(next, () => ManageProvider.User) { }

    /// <summary>构造中间件，可注入登录用户取值方式（测试用，生产由 DI 选单参构造）。</summary>
    /// <param name="next">后续管道。</param>
    /// <param name="userAccessor">当前登录用户访问器；返回 null 表示匿名。</param>
    public AuditContextMiddleware(RequestDelegate next, Func<IUser> userAccessor)
    {
        _next = next ?? throw new ArgumentNullException(nameof(next));
        _userAccessor = userAccessor ?? throw new ArgumentNullException(nameof(userAccessor));
    }

    /// <summary>压入操作人并执行后续管道。</summary>
    /// <param name="context">HTTP 上下文。</param>
    /// <returns>异步任务。</returns>
    public async Task InvokeAsync(HttpContext context)
    {
        var user = _userAccessor();
        var auditUser = user == null
            ? AuditUser.System
            : new AuditUser(user.Id, user.Name, ResolveClientIp(context));

        using var scope = AuditContext.Push(auditUser);
        await _next(context);
    }

    /// <summary>取客户端 IP 并归一化。</summary>
    /// <param name="context">HTTP 上下文。</param>
    /// <returns>留痕用 IP。</returns>
    private static String ResolveClientIp(HttpContext context)
    {
        var ip = context.Connection.RemoteIpAddress;
        if (ip == null) return String.Empty;
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
        return AuditUser.NormalizeIp(ip.ToString());
    }
}

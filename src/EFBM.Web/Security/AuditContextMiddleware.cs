using EFBM.Data.Audit;
using NewLife.Cube;
using XCode.Membership;

namespace EFBM.Web.Security;

/// <summary>请求入口把当前登录用户与来源 IP 压入审计上下文，管道结束后还原。</summary>
/// <remarks>
/// 注册位置：UseAuthentication / UseAuthorization 之后、UseCube 之前。
///
/// <para>WebAPI 版魔方的登录态<b>不由认证中间件还原</b>，而是在授权过滤器
/// （<c>EntityAuthorizeAttribute</c> → <c>ManagerProviderHelper.TryLogin</c>）里解析 JWT 并写进
/// <c>HttpContext.Items["CurrentUser"]</c>。本中间件排在过滤器之前，读 <see cref="ManageProvider.User"/>
/// 永远是 null——切到 WebAPI 版后实测：后台每一次写操作，业务表的 CreateUser / UpdateUser 全被记成 system、
/// IP 全为空，审计链等于断掉（MVC 版没有这个窗口，因为 RunTimeMiddleware 早于一切先还原了用户）。
/// 所以这里必须自己按令牌解析一次用户，口径与魔方 RunTimeMiddleware 完全一致：
/// <c>LoadToken</c> 取 Bearer / Cookie 令牌 → <c>ManagerProviderHelper.LoadUser</c> 验签并查用户。</para>
///
/// <para>刻意<b>不写</b> <c>HttpContext.Items["CurrentUser"]</c>：那是授权过滤器的责任，
/// 顺手写进去会绕过租户校验（魔方源码对此有明确注释）。这里只取用户编号与名称给审计列用。</para>
///
/// 设备上报 /api/events 不带令牌，这里回落 system；消费链路在处理报文时另行压入 device:设备号，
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
        IUser user = _userAccessor();
        user ??= ResolveTokenUser(context);

        var auditUser = user == null
            ? AuditUser.System
            : new AuditUser(user.Id, user.Name, ResolveClientIp(context));

        using var scope = AuditContext.Push(auditUser);
        await _next(context);
    }

    /// <summary>没有会话登录态时，按请求携带的 JWT 解析操作人。</summary>
    /// <param name="context">HTTP 上下文。</param>
    /// <returns>已验签的登录用户；无令牌或令牌非法时返回 null。</returns>
    /// <remarks>
    /// 与魔方 RunTimeMiddleware 的解析方式逐字一致（同一个 <c>LoadUser</c>，同样的异常吞掉逻辑），
    /// 避免两处对「什么算已登录」判定不一致。
    /// 令牌非法或过期时返回 null 而不是抛：后续授权过滤器会给出 401，这里只是让审计先回落 system，
    /// 不该因为一个过期令牌把整个请求打成 500。
    /// </remarks>
    internal static IUser ResolveTokenUser(HttpContext context)
    {
        try
        {
            var token = context.LoadToken();
            if (String.IsNullOrEmpty(token)) return null;

            var (user, _) = ManagerProviderHelper.LoadUser(ManageProvider.Provider, token);
            return user as IUser;
        }
        catch (Exception)
        {
            return null;
        }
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

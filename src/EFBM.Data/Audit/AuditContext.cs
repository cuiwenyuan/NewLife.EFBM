namespace EFBM.Data.Audit;

/// <summary>当前操作人上下文，用 AsyncLocal 在异步链路中传递。</summary>
/// <remarks>
/// 不在控制器 / 服务层手动赋值：Web 侧由中间件在请求入口压入、结束还原；
/// 消费链路在处理单条报文时压入 device:设备号。无上下文时 Current 回落 System，绝不抛异常。
/// </remarks>
public static class AuditContext
{
    private static readonly AsyncLocal<AuditUser> _current = new();

    /// <summary>当前操作人；未设置时回落系统身份。</summary>
    public static AuditUser Current => _current.Value ?? AuditUser.System;

    /// <summary>压入操作人并返回可还原作用域。</summary>
    /// <param name="user">操作人；null 时按系统身份处理。</param>
    /// <returns>释放时还原上一个操作人的作用域。</returns>
    public static IDisposable Push(AuditUser user)
    {
        var previous = _current.Value;
        _current.Value = user ?? AuditUser.System;
        return new Scope(previous);
    }

    /// <summary>压入设备身份作用域。</summary>
    /// <param name="deviceId">设备编号。</param>
    /// <param name="ip">来源 IP，可为空。</param>
    /// <returns>释放时还原上一个操作人的作用域。</returns>
    public static IDisposable PushDevice(String deviceId, String ip) => Push(AuditUser.ForDevice(deviceId, ip));

    private sealed class Scope : IDisposable
    {
        private readonly AuditUser _previous;

        public Scope(AuditUser previous) => _previous = previous;

        public void Dispose() => _current.Value = _previous;
    }
}

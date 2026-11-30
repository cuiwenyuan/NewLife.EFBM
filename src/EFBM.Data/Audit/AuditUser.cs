namespace EFBM.Data.Audit;

/// <summary>审计操作人快照：用户编号、显示名与来源 IP。</summary>
/// <remarks>
/// 身份三场景：魔方后台登录用户、设备报文消费（device:设备号）、无上下文任务（system）。
/// IP 取不到写空串而不是 null——审计列是 NOT NULL，null 会让整条 INSERT 失败。
/// </remarks>
public sealed class AuditUser
{
    /// <summary>系统身份：后台任务 / 无 HTTP 上下文时的回落值。</summary>
    public static readonly AuditUser System = new(0, "system", String.Empty);

    /// <summary>用户编号。0 表示系统、匿名或设备写入。</summary>
    public Int64 UserId { get; }

    /// <summary>用户显示名。冗余存储，保留操作当时的名称。</summary>
    public String UserName { get; }

    /// <summary>来源 IP，取不到为空串；超长截断到 50（列宽）。</summary>
    public String IP { get; }

    /// <summary>创建操作人快照。</summary>
    /// <param name="userId">用户编号。</param>
    /// <param name="userName">用户显示名；空值回落 system。</param>
    /// <param name="ip">来源 IP；null 回落空串，超长截断 50。</param>
    public AuditUser(Int64 userId, String userName, String ip)
    {
        UserId = userId;
        UserName = String.IsNullOrWhiteSpace(userName) ? "system" : userName;
        IP = NormalizeIp(ip);
    }

    /// <summary>以设备号构造身份，显示名形如 device:FBOX-A01。</summary>
    /// <param name="deviceId">设备编号。</param>
    /// <param name="ip">来源 IP，可为空。</param>
    /// <returns>设备身份快照。</returns>
    public static AuditUser ForDevice(String deviceId, String ip)
        => new(0, $"device:{deviceId}", ip);

    /// <summary>归一化 IP：IPv6 回环映射为 IPv4，超长截断。</summary>
    /// <param name="ip">原始 IP。</param>
    /// <returns>留痕用 IP，最长 50 字符。</returns>
    public static String NormalizeIp(String ip)
    {
        if (String.IsNullOrWhiteSpace(ip)) return String.Empty;
        if (String.Equals(ip, "::1", StringComparison.Ordinal)) return "127.0.0.1";
        if (ip.StartsWith("::ffff:", StringComparison.OrdinalIgnoreCase)) ip = ip[7..];
        return ip.Length > 50 ? ip[..50] : ip;
    }
}

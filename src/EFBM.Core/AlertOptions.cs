namespace EFBM.Core;

/// <summary>告警阈值配置（OPS-8a），对应 <c>EFBM:Alerts</c> 配置节。</summary>
/// <remarks>
/// 为什么只做「阈值 + 结构化日志」而不是内置通知通道：现场的通知方式差异很大（企微 / 钉钉 / 飞书 /
/// 邮件 / 短信 / 云监控），内置任意一种都意味着其余几种要改代码才能用。这里把<b>判定</b>与<b>格式化</b>
/// 收在本进程，输出固定格式的单行日志，由现场既有的日志采集（Loki / ELK / 云监控）做匹配与路由；
/// 没有采集的环境，<c>grep "[ALERT]"</c> 也能用。
///
/// <b>阈值设为 0 表示关闭该项</b>，而不是「阈值为 0，永远告警」——后者会让所有部署一启动就刷屏。
/// </remarks>
public class AlertOptions
{
    /// <summary>配置节名（相对 <c>EFBM</c> 根节点）。</summary>
    public const String SectionName = "Alerts";

    /// <summary>是否启用告警判定；关闭后不采样、不输出任何告警日志。</summary>
    public Boolean Enabled { get; set; } = true;

    /// <summary>采样间隔（秒）。默认 60 秒，与 ConsumeRate 的观察粒度一致。</summary>
    public Int32 CheckIntervalSeconds { get; set; } = 60;

    /// <summary>同一告警的重复抑制窗口（秒）。默认 300 秒，避免一个持续故障把日志刷满。</summary>
    /// <remarks>
    /// 抑制只作用于「采样型」告警（lag / pel / 内存 / 僵尸组）。事件型（死信 / 401·403·503）
    /// 每次发生都是独立事件，不做抑制——否则会漏掉真实数据。
    /// </remarks>
    public Int32 RepeatSuppressSeconds { get; set; } = 300;

    /// <summary>全部组积压合计阈值（条）；超过即告警。<c>0</c> 关闭该项。默认 10000。</summary>
    public Int64 LagThreshold { get; set; } = 10000;

    /// <summary>单组未确认消息（PEL 深度）阈值；超过即告警。<c>0</c> 关闭该项。默认 1000。</summary>
    public Int64 PendingThreshold { get; set; } = 1000;

    /// <summary>Redis 已用内存阈值（MB）；超过即告警。<c>0</c> 关闭该项。默认 512。</summary>
    public Int64 RedisMemoryThresholdMB { get; set; } = 512;

    /// <summary>是否在出现僵尸组（有积压但无消费者 / 消费者全部空闲）时告警。</summary>
    public Boolean AlertOnZombie { get; set; } = true;

    /// <summary>是否在 Redis 不可用（连接失败 / 未启用共享流）时告警。</summary>
    public Boolean AlertOnRedisDown { get; set; } = true;

    /// <summary>是否在写入死信时告警。死信意味着报文重试超限仍未落库，属必须人工介入的异常。</summary>
    public Boolean AlertOnDeadLetter { get; set; } = true;

    /// <summary>是否在设备请求被 401 / 403 / 503 拒绝时告警。</summary>
    /// <remarks>
    /// 为什么要告警：设备<b>不会重发</b>被拒绝的报文。401 通常是凭据配错、403 是 IP 白名单或 HMAC 签名不符、
    /// 503 是队列与本地兜底同时失效——每一种都意味着数据正在永久丢失，必须在日志里显式留下告警级别。
    /// 400（报文非法）不在此列：它由设备侧格式问题引起，原文已留日志供人工补录，不算系统故障。
    /// </remarks>
    public Boolean AlertOnReject { get; set; } = true;

    /// <summary>启动自检：阈值与间隔不得为负，间隔必须为正。</summary>
    /// <exception cref="InvalidOperationException">配置非法时抛出。</exception>
    public void ValidateOrThrow()
    {
        if (CheckIntervalSeconds <= 0)
            throw new InvalidOperationException("告警采样间隔必须为正数（EFBM:Alerts:CheckIntervalSeconds>0）");
        if (RepeatSuppressSeconds < 0)
            throw new InvalidOperationException("告警重复抑制窗口不得为负数（EFBM:Alerts:RepeatSuppressSeconds>=0）");
        if (LagThreshold < 0)
            throw new InvalidOperationException("积压告警阈值不得为负数（EFBM:Alerts:LagThreshold>=0，0 表示关闭）");
        if (PendingThreshold < 0)
            throw new InvalidOperationException("PEL 告警阈值不得为负数（EFBM:Alerts:PendingThreshold>=0，0 表示关闭）");
        if (RedisMemoryThresholdMB < 0)
            throw new InvalidOperationException("Redis 内存告警阈值不得为负数（EFBM:Alerts:RedisMemoryThresholdMB>=0，0 表示关闭）");
    }
}

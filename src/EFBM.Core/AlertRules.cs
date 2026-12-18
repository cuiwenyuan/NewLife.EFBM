using System.Globalization;

namespace EFBM.Core;

/// <summary>告警级别。</summary>
public enum AlertLevel
{
    /// <summary>需要关注，但服务仍在正常工作（积压增长、内存偏高）。</summary>
    Warning,

    /// <summary>数据正在丢失或系统已不可用，必须立即处理。</summary>
    Critical,
}

/// <summary>一条告警。</summary>
/// <remarks>
/// <see cref="Key"/> 是重复抑制的依据：同一 <see cref="Code"/> 加同一 <see cref="Detail"/>
/// 视为同一个持续故障，在抑制窗口内只输出一次。不同消费组各自一条，互不抑制。
/// </remarks>
public sealed class AlertItem
{
    /// <summary>告警码（稳定的机器可读标识，日志采集按它配规则）。</summary>
    public String Code { get; init; }

    /// <summary>级别。</summary>
    public AlertLevel Level { get; init; }

    /// <summary>面向人的一句话说明。</summary>
    public String Message { get; init; }

    /// <summary>上下文（组名、当前值等），会拼进日志的 <c>detail</c> 字段。</summary>
    public String Detail { get; init; }

    /// <summary>去重键。</summary>
    public String Key => $"{Code}|{Detail}";

    /// <summary>级别名（日志用）。</summary>
    public String LevelName => Level == AlertLevel.Critical ? "critical" : "warn";
}

/// <summary>告警判定规则：把指标快照与阈值比对成告警列表（OPS-8a）。</summary>
/// <remarks>
/// 放在 Core 里且做成纯函数，是因为阈值判断最容易写反（把「大于」写成「大于等于」、把 0 当成有效阈值），
/// 而这类错误在人工点页面时几乎发现不了——只有当阈值真的被触发才暴露。纯函数可以直接用单测覆盖边界。
/// </remarks>
public static class AlertRules
{
    /// <summary>告警码：Redis 不可用。</summary>
    public const String CodeRedisDown = "redis_down";

    /// <summary>告警码：积压超过阈值。</summary>
    public const String CodeLag = "lag";

    /// <summary>告警码：单组 PEL 过深。</summary>
    public const String CodePending = "pel";

    /// <summary>告警码：Redis 内存超过阈值。</summary>
    public const String CodeRedisMemory = "redis_memory";

    /// <summary>告警码：僵尸组（有积压但无人消费）。</summary>
    public const String CodeZombie = "zombie";

    /// <summary>告警码：写入死信。</summary>
    public const String CodeDeadLetter = "dead_letter";

    /// <summary>告警码：设备请求被拒绝（401 / 403 / 503）。</summary>
    public const String CodeReject = "reject";

    /// <summary>按阈值评估一份指标快照。</summary>
    /// <param name="metrics">指标快照；为 <c>null</c> 时返回空列表。</param>
    /// <param name="options">阈值配置；为 <c>null</c> 时用默认值。</param>
    /// <returns>告警列表，按严重程度排序（Critical 在前）。</returns>
    public static IReadOnlyList<AlertItem> Evaluate(QueueMetrics metrics, AlertOptions options)
    {
        var list = new List<AlertItem>();
        if (metrics == null) return list;

        options ??= new AlertOptions();

        // 纯日志模式（RedisEnabled=false）是合法部署，不是故障，不告警；否则每个只用文本日志的环境
        // 都会每轮采样刷一条「共享流未启用」，把真正的告警淹掉
        if (!metrics.Enabled) return list;

        if (!metrics.Connected)
        {
            if (options.AlertOnRedisDown)
                list.Add(new AlertItem
                {
                    Code = CodeRedisDown,
                    Level = AlertLevel.Critical,
                    Message = "Redis 不可用，上报已降级到本地兜底",
                    Detail = $"stream={metrics.StreamKey} error={Trim(metrics.Error)}",
                });

            return list;
        }

        // 积压总量
        if (options.LagThreshold > 0 && metrics.TotalLag > options.LagThreshold)
        {
            var slowest = metrics.Groups.OrderByDescending(e => e.Lag).FirstOrDefault();
            list.Add(new AlertItem
            {
                Code = CodeLag,
                Level = AlertLevel.Warning,
                Message = $"消费积压超过阈值：{metrics.TotalLag} 条（阈值 {options.LagThreshold}）",
                Detail = $"total_lag={metrics.TotalLag} threshold={options.LagThreshold} slowest={slowest?.Name}",
            });
        }

        // 单组 PEL：逐组判断，组之间互不抑制
        if (options.PendingThreshold > 0)
        {
            foreach (var group in metrics.Groups)
            {
                if (group.Pending <= options.PendingThreshold) continue;

                list.Add(new AlertItem
                {
                    Code = CodePending,
                    Level = AlertLevel.Warning,
                    Message = $"消费组 {group.Name} 的未确认消息过深：{group.Pending} 条（阈值 {options.PendingThreshold}）",
                    Detail = $"group={group.Name} pending={group.Pending} threshold={options.PendingThreshold}",
                });
            }
        }

        // Redis 内存
        if (options.RedisMemoryThresholdMB > 0)
        {
            var bytes = ParseMemoryBytes(metrics.UsedMemory);
            if (bytes.HasValue && bytes.Value > options.RedisMemoryThresholdMB * 1024L * 1024L)
            {
                list.Add(new AlertItem
                {
                    Code = CodeRedisMemory,
                    Level = AlertLevel.Warning,
                    Message = $"Redis 内存超过阈值：{metrics.UsedMemory}（阈值 {options.RedisMemoryThresholdMB}MB）",
                    Detail = $"used={metrics.UsedMemory} threshold_mb={options.RedisMemoryThresholdMB}",
                });
            }
        }

        // 僵尸组
        if (options.AlertOnZombie)
        {
            foreach (var group in metrics.Groups)
            {
                if (!group.IsZombie) continue;

                list.Add(new AlertItem
                {
                    Code = CodeZombie,
                    Level = AlertLevel.Warning,
                    Message = $"消费组 {group.Name} 疑似僵尸：{group.Advice}",
                    Detail = $"group={group.Name} lag={group.LagText} consumers={group.Consumers}",
                });
            }
        }

        return list
            .OrderByDescending(e => e.Level)
            .ThenBy(e => e.Code, StringComparer.Ordinal)
            .ToList();
    }

    /// <summary>构造死信告警（事件型，写入死信时调用）。</summary>
    /// <param name="groupId">消费组。</param>
    /// <param name="eventKey">幂等键。</param>
    /// <param name="retry">已重试次数。</param>
    /// <param name="reason">失败原因。</param>
    /// <returns>告警项。</returns>
    public static AlertItem DeadLetter(String groupId, String eventKey, Int32 retry, String reason) => new()
    {
        Code = CodeDeadLetter,
        Level = AlertLevel.Critical,
        Message = $"报文进入死信：重试 {retry} 次仍未落库",
        Detail = $"group={groupId} event_key={eventKey} retry={retry} reason={Trim(reason)}",
    };

    /// <summary>构造请求被拒告警（事件型，400 / 401 / 403 / 503 时调用）。</summary>
    /// <param name="statusCode">HTTP 状态码。</param>
    /// <param name="reason">判定原因。</param>
    /// <param name="deviceId">设备编号（可能为空）。</param>
    /// <returns>告警项。</returns>
    /// <remarks>
    /// 所有 4xx/5xx 拒绝都是 Critical：设备失败不重发，被拒即这条数据永久丢失（401/403 同样丢数据），
    /// 不能因为状态码不是 5xx 就降成 Warning 混在积压通知里。
    /// </remarks>
    public static AlertItem Reject(Int32 statusCode, String reason, String deviceId) => new()
    {
        Code = CodeReject,
        Level = statusCode >= 400 ? AlertLevel.Critical : AlertLevel.Warning,
        Message = $"设备请求被拒绝：HTTP {statusCode}，设备不会重发",
        Detail = $"status={statusCode} device={deviceId} reason={Trim(reason)}",
    };

    /// <summary>把 Redis 的 <c>used_memory_human</c>（如 <c>894.43K</c> / <c>1.2M</c>）解析为字节数。</summary>
    /// <param name="text">人类可读的内存文本。</param>
    /// <returns>字节数；无法解析时返回 <c>null</c>（调用方应跳过该判断，而不是当成 0 报警）。</returns>
    /// <remarks>
    /// 为什么不用固定乘法表去猜：Redis 用的单位是 1024 进制但显示为 K/M/G，且小数位数不固定；
    /// 解析失败时返回 <c>null</c> 让调用方跳过，比「当成 0」安全——后者会导致内存告警永远不触发。
    /// </remarks>
    public static Int64? ParseMemoryBytes(String text)
    {
        if (String.IsNullOrWhiteSpace(text)) return null;

        var value = text.Trim();
        var unit = Char.ToUpperInvariant(value[^1]);
        var multiplier = unit switch
        {
            'B' => 1L,
            'K' => 1024L,
            'M' => 1024L * 1024L,
            'G' => 1024L * 1024L * 1024L,
            _ => 0L,
        };

        var number = multiplier > 0 ? value[..^1] : value;
        if (multiplier == 0) multiplier = 1L;

        if (!Double.TryParse(number, NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed)) return null;
        if (parsed < 0) return null;

        return (Int64)(parsed * multiplier);
    }

    /// <summary>把告警格式化为单行结构化日志（key=value，便于日志采集正则匹配）。</summary>
    /// <param name="item">告警项。</param>
    /// <returns>形如 <c>[ALERT] level=warn code=lag total_lag=12000 threshold=10000</c> 的一行。</returns>
    /// <remarks>
    /// 格式刻意保持「固定前缀 + 空格分隔的 key=value」：前缀让 <c>grep "[ALERT]"</c> 一条命令就能捞出全部告警，
    /// key=value 让采集端用一条正则就能提取字段，不需要解析 JSON（日志采集往往在异常路径上工作，
    /// 越简单的格式越不容易因为半行日志而解析失败）。
    /// </remarks>
    public static String Format(AlertItem item)
    {
        if (item == null) return String.Empty;

        // 消息里可能有换行（异常堆栈），压成一行，否则一条告警会变成多行日志
        var message = (item.Message ?? String.Empty).Replace('\r', ' ').Replace('\n', ' ');
        var detail = (item.Detail ?? String.Empty).Replace('\r', ' ').Replace('\n', ' ');

        return $"[ALERT] level={item.LevelName} code={item.Code} message={message} {detail}";
    }

    /// <summary>截断过长的原因文本，避免单行日志被异常堆栈撑到几 KB。</summary>
    private static String Trim(String value)
    {
        if (String.IsNullOrEmpty(value)) return "-";
        return value.Length <= 200 ? value : value[..200] + "...";
    }
}

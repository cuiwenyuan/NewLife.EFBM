using EFBM.Core;
using EFBM.Web.Services;

namespace EFBM.Tests;

/// <summary>告警阈值判定、格式化与重复抑制（OPS-8a）：纯函数与可注入时钟，不碰 Redis。</summary>
/// <remarks>
/// 阈值判断是本项目最容易写反的一类逻辑：把「超过」写成「超过等于」会让阈值形同虚设，
/// 把 0 当成有效阈值会让所有部署一启动就刷屏。这些边界在这里逐条钉死，
/// 而不是等到现场被告警淹没或一条都没收到才发现。
/// </remarks>
public class AlertRulesTests
{
    private static QueueGroupMetric Group(String name, Int64 lag, Int64 pending, Int32 consumers = 2, Int64? idle = 1)
        => new()
        {
            Name = name,
            Consumers = consumers,
            ActiveConsumers = consumers,
            Pending = pending,
            Lag = lag,
            MaxConsumerIdleSeconds = idle,
        };

    private static QueueMetrics Metrics(params QueueGroupMetric[] groups) => new()
    {
        Enabled = true,
        Connected = true,
        StreamKey = EfbmDefaults.StreamKey,
        UsedMemory = "64.00M",
        Groups = groups,
    };

    [Fact(DisplayName = "告警判定_指标为空返回空列表")]
    public void Evaluate_NullMetrics()
    {
        Assert.Empty(AlertRules.Evaluate(null, new AlertOptions()));
    }

    [Fact(DisplayName = "告警判定_纯日志模式不告警")]
    public void Evaluate_LogOnlyModeIsNotAlert()
    {
        // RedisEnabled=false 是合法部署，不是故障；告警会让只用文本日志的环境每轮刷一条
        var metrics = new QueueMetrics { Enabled = false, Connected = false, Error = "disabled" };

        Assert.Empty(AlertRules.Evaluate(metrics, new AlertOptions()));
    }

    [Fact(DisplayName = "告警判定_Redis 连接失败为 Critical 且只报一条")]
    public void Evaluate_RedisDown()
    {
        var metrics = new QueueMetrics
        {
            Enabled = true,
            Connected = false,
            Error = "Connection refused",
            StreamKey = EfbmDefaults.StreamKey,
        };

        var items = AlertRules.Evaluate(metrics, new AlertOptions { LagThreshold = 1 });

        var item = Assert.Single(items);
        Assert.Equal(AlertRules.CodeRedisDown, item.Code);
        Assert.Equal(AlertLevel.Critical, item.Level);
        Assert.Contains("Connection refused", item.Detail);
    }

    [Fact(DisplayName = "告警判定_关闭 Redis 告警后不输出")]
    public void Evaluate_RedisDownDisabled()
    {
        var metrics = new QueueMetrics { Enabled = true, Connected = false, Error = "x" };

        Assert.Empty(AlertRules.Evaluate(metrics, new AlertOptions { AlertOnRedisDown = false }));
    }

    [Fact(DisplayName = "告警判定_积压恰好等于阈值不告警")]
    public void Evaluate_LagAtThreshold()
    {
        // 边界：阈值是「超过」，等于不算，否则配 10000 时 10000 条就报，与直觉相悖
        var metrics = Metrics(Group("persist", 10000, 0));

        Assert.Empty(AlertRules.Evaluate(metrics, new AlertOptions { LagThreshold = 10000 }));
    }

    [Fact(DisplayName = "告警判定_积压超过阈值告警并指出最慢组")]
    public void Evaluate_LagExceeded()
    {
        var metrics = Metrics(Group("persist", 100, 0), Group("efbm-mes", 12000, 0));

        var item = Assert.Single(AlertRules.Evaluate(metrics, new AlertOptions { LagThreshold = 10000 }));

        Assert.Equal(AlertRules.CodeLag, item.Code);
        Assert.Contains("12100", item.Message);
        Assert.Contains("efbm-mes", item.Detail);
    }

    [Fact(DisplayName = "告警判定_阈值为 0 表示关闭该项")]
    public void Evaluate_ZeroThresholdDisables()
    {
        var metrics = Metrics(Group("persist", 999999, 999999));

        Assert.Empty(AlertRules.Evaluate(metrics, new AlertOptions { LagThreshold = 0, PendingThreshold = 0 }));
    }

    [Fact(DisplayName = "告警判定_PEL 按组逐条告警互不抑制")]
    public void Evaluate_PendingPerGroup()
    {
        var metrics = Metrics(Group("persist", 0, 2000), Group("efbm-mes", 0, 3000));

        var items = AlertRules.Evaluate(metrics, new AlertOptions { PendingThreshold = 1000 });

        Assert.Equal(2, items.Count);
        Assert.All(items, e => Assert.Equal(AlertRules.CodePending, e.Code));
        Assert.Contains(items, e => e.Detail.Contains("group=persist"));
        Assert.Contains(items, e => e.Detail.Contains("group=efbm-mes"));
    }

    [Fact(DisplayName = "告警判定_Redis 内存超过阈值告警")]
    public void Evaluate_RedisMemory()
    {
        var metrics = Metrics(Group("persist", 0, 0));
        var withBigMemory = new QueueMetrics
        {
            Enabled = true,
            Connected = true,
            UsedMemory = "1.50G",
            Groups = metrics.Groups,
        };

        var item = Assert.Single(AlertRules.Evaluate(withBigMemory, new AlertOptions { RedisMemoryThresholdMB = 512 }));

        Assert.Equal(AlertRules.CodeRedisMemory, item.Code);
    }

    [Fact(DisplayName = "告警判定_内存文本无法解析时跳过而不是当成 0")]
    public void Evaluate_MemoryUnparsable()
    {
        // 解析失败返回 null 时若当成 0，内存告警就永远不会触发——这比不告警更危险
        var metrics = new QueueMetrics { Enabled = true, Connected = true, UsedMemory = "??", Groups = [] };

        Assert.Empty(AlertRules.Evaluate(metrics, new AlertOptions { RedisMemoryThresholdMB = 1 }));
    }

    [Fact(DisplayName = "告警判定_僵尸组按组告警")]
    public void Evaluate_Zombie()
    {
        var metrics = Metrics(Group("efbm-mes", 500, 0, consumers: 0, idle: null));
        QueueMetricsAnalyzer.Annotate(metrics);

        var item = Assert.Single(AlertRules.Evaluate(metrics, new AlertOptions()));

        Assert.Equal(AlertRules.CodeZombie, item.Code);
        Assert.Contains("efbm-mes", item.Detail);
    }

    [Fact(DisplayName = "告警判定_同级别按告警码稳定排序")]
    public void Evaluate_SortedByCode()
    {
        // 采样型的 Critical 只有 Redis 不可用一种，且它会短路返回，所以这里只能验证同级别排序。
        // 排序的意义在于让日志顺序稳定：同样的故障每轮输出顺序一致，采集端的去重与对比才可靠
        var metrics = Metrics(Group("efbm-mes", 500, 5000, consumers: 0, idle: null));
        QueueMetricsAnalyzer.Annotate(metrics);

        var items = AlertRules.Evaluate(metrics, new AlertOptions { LagThreshold = 100, PendingThreshold = 1000 });

        Assert.Equal([AlertRules.CodeLag, AlertRules.CodePending, AlertRules.CodeZombie], items.Select(e => e.Code));
        Assert.All(items, e => Assert.Equal(AlertLevel.Warning, e.Level));
    }

    [Theory(DisplayName = "告警判定_内存文本按 1024 进制解析")]
    [InlineData("512B", 512L)]
    [InlineData("1.00K", 1024L)]
    [InlineData("1.00M", 1048576L)]
    [InlineData("1.00G", 1073741824L)]
    [InlineData("894.43K", 915896L)]
    [InlineData("123", 123L)]
    public void ParseMemoryBytes(String text, Int64 expected)
    {
        Assert.Equal(expected, AlertRules.ParseMemoryBytes(text));
    }

    [Theory(DisplayName = "告警判定_非法内存文本返回空")]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("abc")]
    [InlineData("12X")]
    public void ParseMemoryBytes_Invalid(String text)
    {
        Assert.Null(AlertRules.ParseMemoryBytes(text));
    }

    [Fact(DisplayName = "告警格式化_固定前缀与 key=value 且压成一行")]
    public void Format_SingleLine()
    {
        var item = new AlertItem
        {
            Code = AlertRules.CodeLag,
            Level = AlertLevel.Warning,
            Message = "积压\n超过阈值",
            Detail = "total_lag=12000",
        };

        var line = AlertRules.Format(item);

        Assert.StartsWith("[ALERT] level=warn code=lag ", line);
        Assert.DoesNotContain('\n', line);
        Assert.DoesNotContain('\r', line);
        Assert.Contains("total_lag=12000", line);
    }

    [Fact(DisplayName = "告警格式化_长原因截断到 200 字符")]
    public void Format_TrimLongReason()
    {
        var reason = new String('x', 500);
        var item = AlertRules.Reject(401, reason, "FBOX-1");

        var line = AlertRules.Format(item);

        Assert.Contains("...", line);
        Assert.True(line.Length < 400);
    }

    [Fact(DisplayName = "告警构造_死信为 Critical 并带幂等键")]
    public void DeadLetter_IsCritical()
    {
        var item = AlertRules.DeadLetter("efbm-persist", "D1|box|100", 5, "Timeout");

        Assert.Equal(AlertRules.CodeDeadLetter, item.Code);
        Assert.Equal(AlertLevel.Critical, item.Level);
        Assert.Contains("D1|box|100", item.Detail);
    }

    [Theory(DisplayName = "告警构造_请求被拒4xx与5xx均为 Critical")]
    [InlineData(400, AlertLevel.Critical)]
    [InlineData(401, AlertLevel.Critical)]
    [InlineData(403, AlertLevel.Critical)]
    [InlineData(503, AlertLevel.Critical)]
    public void Reject_Level(Int32 status, AlertLevel expected)
    {
        Assert.Equal(expected, AlertRules.Reject(status, "reason", "D1").Level);
    }

    [Fact(DisplayName = "告警抑制_窗口内同一告警只输出一次")]
    public void Throttle_SuppressWithinWindow()
    {
        var throttle = new AlertThrottle(300);
        var item = AlertRules.DeadLetter("g", "k", 5, "e");
        var now = new DateTime(2026, 11, 30, 12, 0, 0);

        Assert.Single(throttle.Filter([item], now));
        Assert.Empty(throttle.Filter([item], now.AddSeconds(299)));
        Assert.Single(throttle.Filter([item], now.AddSeconds(301)));
    }

    [Fact(DisplayName = "告警抑制_不同组各自独立")]
    public void Throttle_IndependentPerKey()
    {
        var throttle = new AlertThrottle(300);
        var now = new DateTime(2026, 11, 30, 12, 0, 0);

        Assert.Single(throttle.Filter([AlertRules.DeadLetter("a", "k", 1, "e")], now));
        Assert.Single(throttle.Filter([AlertRules.DeadLetter("b", "k", 1, "e")], now));
    }

    [Fact(DisplayName = "告警抑制_窗口为 0 时不过滤")]
    public void Throttle_ZeroWindow()
    {
        var throttle = new AlertThrottle(0);
        var item = AlertRules.DeadLetter("g", "k", 1, "e");
        var now = DateTime.Now;

        Assert.Single(throttle.Filter([item], now));
        Assert.Single(throttle.Filter([item], now));
    }

    [Fact(DisplayName = "告警抑制_重置后立刻可再输出")]
    public void Throttle_Reset()
    {
        var throttle = new AlertThrottle(300);
        var item = AlertRules.DeadLetter("g", "k", 1, "e");
        var now = DateTime.Now;

        throttle.Filter([item], now);
        throttle.Reset();

        Assert.Single(throttle.Filter([item], now));
    }

    [Fact(DisplayName = "告警配置_非法阈值在启动自检时被拒绝")]
    public void Options_Validate()
    {
        Assert.Throws<InvalidOperationException>(() => new AlertOptions { CheckIntervalSeconds = 0 }.ValidateOrThrow());
        Assert.Throws<InvalidOperationException>(() => new AlertOptions { LagThreshold = -1 }.ValidateOrThrow());
        Assert.Throws<InvalidOperationException>(() => new AlertOptions { RepeatSuppressSeconds = -1 }.ValidateOrThrow());

        // 阈值 0 合法：表示关闭该项
        new AlertOptions { LagThreshold = 0, PendingThreshold = 0, RedisMemoryThresholdMB = 0 }.ValidateOrThrow();
    }
}

using System.Text.Json;
using EFBM.Core;
using EFBM.Web.Consumers;
using EFBM.Web.Controllers;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>/health 六项依赖探测的判定测试：逐项健康 / 降级结论与配置摘要。</summary>
/// <remarks>
/// 控制器只依赖接口，数据库探测走真实 SQLite（与其余集成测试同属 sqlite collection 串行）。
/// 用 JSON 读返回值而不是反射匿名类型字段：字段名就是运维与监控看到的契约，改了必须测试报错。
/// 数据库与兜底探测有 5 秒静态缓存，本类只验证「正常库」路径，故障注入放在可注入的依赖上。
/// </remarks>
[Collection("sqlite")]
public sealed class HealthControllerTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-health");

    public HealthControllerTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        DAL.Create("EFBM").CheckTables();
    }

    private sealed class FakeQueue : IEventQueue, IEventQueueProbe
    {
        public QueueStatus Status { get; set; } = new() { Enabled = true, Connected = true, Length = 10 };

        public Task<String> AddAsync(StreamMessage message, CancellationToken cancellationToken = default) => Task.FromResult("1-0");
        public Task<IReadOnlyList<QueueMessage>> TakeAsync(String group, String consumer, Int32 count, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<QueueMessage>>([]);
        public Task AckAsync(String group, String streamId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<QueueStatus> GetStatusAsync(CancellationToken cancellationToken = default) => Task.FromResult(Status);
    }

    private sealed class FakeRequestLog : IRequestLogProbe
    {
        public RequestLogStatus Status { get; set; } = new() { Enabled = true, Written = 5, Failed = 0 };
        public RequestLogStatus GetStatus() => Status;
    }

    private sealed class FakeMetrics : IQueueMetricsProbe
    {
        public QueueMetrics Metrics { get; set; } = new() { Connected = true, RedisRole = "master" };
        public Task<QueueMetrics> GetMetricsAsync(CancellationToken cancellationToken = default) => Task.FromResult(Metrics);
    }

    private static HealthController Create(EfbmOptions options, FakeQueue queue = null, FakeRequestLog log = null,
        PersistConsumerState consumer = null, FakeMetrics probe = null)
        => new(options, queue ?? new FakeQueue(), log ?? new FakeRequestLog(), consumer, probe);

    private static async Task<JsonElement> Snapshot(HealthController controller)
    {
        var result = await controller.Get(CancellationToken.None);
        using var doc = JsonDocument.Parse(JsonSerializer.Serialize(result));
        return doc.RootElement.Clone();
    }

    private static String[] Names(JsonElement root)
        => root.GetProperty("checks").EnumerateArray().Select(e => e.GetProperty("Name").GetString()).ToArray();

    private static Boolean Ok(JsonElement root, String name)
        => root.GetProperty("checks").EnumerateArray()
            .First(e => String.Equals(e.GetProperty("Name").GetString(), name)).GetProperty("Ok").GetBoolean();

    [Fact(DisplayName = "健康检查_纯日志模式_只检查数据库与请求日志且整体ok")]
    public async Task LogOnly_ReportsOnlyDatabaseAndRequestLog()
    {
        var options = new EfbmOptions { RedisEnabled = false };
        var queue = new FakeQueue { Status = new QueueStatus { Enabled = false, Connected = false } };

        var root = await Snapshot(Create(options, queue));

        Assert.Equal("ok", root.GetProperty("status").GetString());
        Assert.Equal(new[] { "database", "request-log" }, Names(root));
        Assert.True(Ok(root, "database"));
        Assert.True(Ok(root, "request-log"));
    }

    [Fact(DisplayName = "健康检查_Redis断连_标记degraded并保留错误摘要")]
    public async Task RedisDown_IsDegradedWithError()
    {
        var options = new EfbmOptions { RedisEnabled = true };
        var queue = new FakeQueue { Status = new QueueStatus { Enabled = true, Connected = false, Error = "connection refused" } };

        var root = await Snapshot(Create(options, queue));

        Assert.Equal("degraded", root.GetProperty("status").GetString());
        Assert.Contains("redis", Names(root));
        Assert.False(Ok(root, "redis"));
        Assert.Equal("connection refused", root.GetProperty("redis").GetProperty("error").GetString());
    }

    [Fact(DisplayName = "健康检查_连到从节点_单独报redis-role降级")]
    public async Task RedisSlave_IsDegraded()
    {
        var options = new EfbmOptions { RedisEnabled = true };
        var probe = new FakeMetrics { Metrics = new QueueMetrics { Connected = true, RedisRole = "slave" } };

        var root = await Snapshot(Create(options, probe: probe));

        Assert.Contains("redis-role", Names(root));
        Assert.False(Ok(root, "redis-role"));
        Assert.Contains("从节点", root.GetProperty("checks").EnumerateArray()
            .First(e => e.GetProperty("Name").GetString() == "redis-role").GetProperty("Message").GetString());
    }

    [Fact(DisplayName = "健康检查_落库消费者未运行_上报仍200但该项正确降级")]
    public async Task ConsumerStopped_IsDegraded()
    {
        var options = new EfbmOptions { RedisEnabled = true };
        var consumer = new PersistConsumerState();

        var root = await Snapshot(Create(options, consumer: consumer));

        Assert.False(Ok(root, "consumer"));
        Assert.Contains("未运行", root.GetProperty("checks").EnumerateArray()
            .First(e => e.GetProperty("Name").GetString() == "consumer").GetProperty("Message").GetString());
    }

    [Fact(DisplayName = "健康检查_消费者超10分钟未取数_判停摆")]
    public async Task ConsumerStalled_IsDegraded()
    {
        var options = new EfbmOptions { RedisEnabled = true };
        var consumer = new PersistConsumerState();
        consumer.Start();
        consumer.MarkTake(1);
        typeof(PersistConsumerState).GetProperty(nameof(PersistConsumerState.LastTakeAt))!
            .SetValue(consumer, DateTime.UtcNow.AddSeconds(-(HealthController.ConsumerStallSeconds + 1)));

        var probe = new FakeMetrics { Metrics = new QueueMetrics { Connected = true, RedisRole = "master", Length = 10 } };

        var root = await Snapshot(Create(options, consumer: consumer, probe: probe));

        Assert.True(root.GetProperty("consumer").GetProperty("stalled").GetBoolean());
        Assert.False(Ok(root, "consumer"));
    }

    [Fact(DisplayName = "健康检查_存在僵尸消费组_groups降级")]
    public async Task ZombieGroup_IsDegraded()
    {
        var options = new EfbmOptions { RedisEnabled = true };
        var probe = new FakeMetrics
        {
            Metrics = new QueueMetrics
            {
                Connected = true,
                RedisRole = "master",
                Groups = [new QueueGroupMetric { Name = "zombie-group", IsZombie = true }],
            },
        };

        var root = await Snapshot(Create(options, probe: probe));

        Assert.Contains("groups", Names(root));
        Assert.False(Ok(root, "groups"));
        Assert.True(root.GetProperty("groups").EnumerateArray().First().GetProperty("isZombie").GetBoolean());
    }

    [Fact(DisplayName = "健康检查_请求日志写失败_标记degraded并带出错误")]
    public async Task RequestLogFailed_IsDegraded()
    {
        var log = new FakeRequestLog { Status = new RequestLogStatus { Enabled = true, Written = 1, Failed = 2, LastError = "disk full" } };

        var root = await Snapshot(Create(new EfbmOptions { RedisEnabled = false }, log: log));

        Assert.False(Ok(root, "request-log"));
        Assert.Contains("disk full", root.GetProperty("checks").EnumerateArray()
            .First(e => e.GetProperty("Name").GetString() == "request-log").GetProperty("Message").GetString());
    }

    [Fact(DisplayName = "健康检查_配置摘要_暴露查询密钥与安全开关状态")]
    public async Task ConfigSummary_ReflectsOptions()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = false,
            QueryApiKey = "a-query-key",
            HmacEnabled = true,
            AllowedIps = "10.0.0.0/8",
            Deployment = "intranet",
        };

        var root = await Snapshot(Create(options));

        Assert.True(root.GetProperty("queryApiEnabled").GetBoolean());
        Assert.True(root.GetProperty("hmacEnabled").GetBoolean());
        Assert.Equal(1, root.GetProperty("allowedIps").GetInt32());
        Assert.Equal("intranet", root.GetProperty("deployment").GetString());
        Assert.Equal("net10.0", root.GetProperty("framework").GetString());
    }
}

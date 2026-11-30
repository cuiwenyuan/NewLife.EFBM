using System.Text.Json;
using EFBM.Core;
using EFBM.Data.Entities;
using EFBM.Web.Consumers;
using EFBM.Web.Consumers.Handlers;
using EFBM.Web.Services;
using Microsoft.Extensions.DependencyInjection;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>回灌链路审计身份测试：验证 <c>--replay</c> 落库也带 device:设备号，与 Redis 消费链路一致。</summary>
/// <remarks>
/// 用真实 SQLite + 真实落库服务 + 真实日志文件，走 <see cref="LogReplayRunner.RunAsync"/> 全链路；
/// 与 <see cref="PersistPipelineTests"/> 同属 sqlite collection 串行，避免 DAL.AddConnStr 互相覆盖。
/// </remarks>
[Collection("sqlite")]
public sealed class LogReplayAuditTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-replay-audit");

    public LogReplayAuditTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        DAL.Create("EFBM").CheckTables();
    }

    /// <summary>构造带一个成功上报行的日志文件。</summary>
    private static String WriteLog(String deviceId, String ip)
    {
        var dir = Path.Combine(Path.GetTempPath(), "efbm-replay-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        var file = Path.Combine(dir, "api-20261130.log");

        var raw = "{\"event\":\"ORDER_COMPLETED\",\"deviceId\":\"" + deviceId +
                  "\",\"timestamp\":\"2026-11-30T18:55:00+08:00\"," +
                  "\"data\":{\"orderId\":\"WO-REPLAY-AUDIT\",\"boxId\":\"BOX-001\"," +
                  "\"planQty\":1,\"completedQty\":1}}";
        var line = new
        {
            ts = "2026-11-30T10:55:00Z",
            status = 200,
            raw,
            messageId = "replay-audit-" + deviceId,
            ip,
        };
        File.WriteAllText(file, JsonSerializer.Serialize(line) + Environment.NewLine);
        return file;
    }

    private static ServiceProvider BuildProvider()
    {
        var options = new EfbmOptions { DeviceAutoRegister = true };
        var handlers = new IEventHandler[]
        {
            new OrderStartedHandler(), new OrderProgressHandler(), new OrderCompletedHandler(),
            new DeviceStatusChangedHandler(), new FaultOccurredHandler(), new FaultClearedHandler(),
            new UnknownEventHandler(),
        };
        var persist = new EventPersistService(options,
            new EventRawStore(), new DeadLetterStore(), new DeviceRegistry(options),
            new EventHandlerRegistry(handlers));

        return new ServiceCollection().AddSingleton(persist).BuildServiceProvider();
    }

    [Fact(DisplayName = "回灌_设备报文_审计身份写device前缀与来源IP")]
    public async Task Replay_WritesDeviceAuditIdentity()
    {
        var deviceId = "FBOX-REPLAY-AUDIT";
        var file = WriteLog(deviceId, "10.0.0.9");
        using var provider = BuildProvider();

        await LogReplayRunner.RunAsync(provider, file);

        var raw = DeviceEventRaw.FindAll(DeviceEventRaw._.MessageId == "replay-audit-" + deviceId).FirstOrDefault();
        Assert.NotNull(raw);
        Assert.Equal("device:" + deviceId, raw.CreateUserName);
        Assert.Equal("device:" + deviceId, raw.UpdateUserName);
        Assert.Equal("10.0.0.9", raw.CreateIP);
        Assert.True(raw.CreateTime > DateTime.MinValue);
        Assert.True(raw.UpdateTime > DateTime.MinValue);

        Directory.Delete(Path.GetDirectoryName(file)!, true);
    }
}

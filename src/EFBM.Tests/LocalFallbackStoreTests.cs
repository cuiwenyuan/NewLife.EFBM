using EFBM.Core;
using EFBM.Data.Entities;
using EFBM.Web.Services;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>本地兜底暂存（SQLite）：限条读取、回灌标记与重试计数直写。</summary>
/// <remarks>只针对 <see cref="LocalFallbackStore"/> 的持久化行为，队列降级编排由接收链路测试覆盖。</remarks>
[Collection("sqlite")]
public sealed class LocalFallbackStoreTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-local-fallback");

    private readonly LocalFallbackStore _store = new();

    /// <summary>独立 SQLite 文件并清空兜底表，避免用例之间互相干扰。</summary>
    public LocalFallbackStoreTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        DAL.Create("EFBM").CheckTables();
        DAL.Create("EFBM").Execute("Delete From LocalQueueFallback");
    }

    private static StreamMessage Message(String messageId) => new()
    {
        MessageId = messageId,
        EventKey = Guid.NewGuid().ToString("N"),
        Event = EventNames.OrderCompleted,
        DeviceId = "FBOX-LF-01",
        Timestamp = "2026-12-01T10:00:00+08:00",
        RawJson = "{\"event\":\"ORDER_COMPLETED\",\"deviceId\":\"FBOX-LF-01\"}",
        ReceivedAt = DateTime.UtcNow,
        SourceIp = "127.0.0.1",
    };

    [Fact(DisplayName = "本地兜底_取待回灌按主键升序限条_不全表载入")]
    public async Task TakePending_ReturnsFirstCountInOrder()
    {
        await _store.SaveAsync(Message("lf-1"));
        await _store.SaveAsync(Message("lf-2"));
        await _store.SaveAsync(Message("lf-3"));

        var page = await _store.TakePendingAsync(2);

        Assert.Equal(2, page.Count);
        Assert.Equal("lf-1", page[0].MessageId);
        Assert.Equal("lf-2", page[1].MessageId);
        Assert.Equal(0, page[0].RetryCount);
    }

    [Fact(DisplayName = "本地兜底_重试计数原子自增_回灌标记只改时间列")]
    public async Task MarkRetryAndRequeued_UpdateWithoutLosingOtherColumns()
    {
        await _store.SaveAsync(Message("lf-r1"));
        await _store.SaveAsync(Message("lf-r2"));
        var page = await _store.TakePendingAsync(10);
        var first = page[0];

        await _store.MarkRetryAsync(first.Id, "boom-1");
        await _store.MarkRetryAsync(first.Id, "boom-2");

        var afterRetry = LocalQueueFallback.Find(LocalQueueFallback._.Id == first.Id);
        Assert.Equal(2, afterRetry.RetryCount);
        Assert.Equal(EfbmDefaults.UnrequeuedAt, afterRetry.RequeuedAt);

        await _store.MarkRequeuedAsync(first.Id);
        var afterRequeued = LocalQueueFallback.Find(LocalQueueFallback._.Id == first.Id);
        Assert.NotEqual(EfbmDefaults.UnrequeuedAt, afterRequeued.RequeuedAt);
        Assert.Equal(2, afterRequeued.RetryCount);

        var remaining = await _store.TakePendingAsync(10);
        var only = Assert.Single(remaining);
        Assert.Equal("lf-r2", only.MessageId);
    }
}

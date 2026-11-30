using EFBM.Core;
using EFBM.Web.Queue;
using NewLife.Caching;

namespace EFBM.Tests;

/// <summary>外部消费组透传（FLD-3b）：设备新增字段不经服务端改代码，也要原样到所有组手上。</summary>
/// <remarks>
/// 共享流的核心承诺是「一次 <c>XADD</c>、每个组各拿一份全量」，其中最关键的一条是
/// <see cref="StreamMessage.RawJson"/> 必须与设备原始报文逐字一致——接收层不认识的新字段，
/// 只能靠这一段原样带给外部系统（MES / IQC 等）。如果某天为了「规范化」把 RawJson 重排或裁剪，
/// 内部落库可能毫无反应，外部组却会静默缺字段，这类回归只有真实 Redis + 真实外部组才能发现。
/// </remarks>
public sealed class ExternalGroupPassthroughTests
{
    private const String ExternalGroup = "efbm-mes-test";

    private static (RedisEventQueue Queue, EfbmOptions Options) CreateQueue(String key, String group)
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            RedisServer = RedisProbe.Server,
            StreamKey = key,
            PersistGroup = group,
        };

        return (new RedisEventQueue(options), options);
    }

    private static String NewKey() => $"efbm:test:{Guid.NewGuid():N}";

    private static void RemoveKey(String key)
    {
        try
        {
            using var redis = new FullRedis(RedisProbe.Server, null, 0);
            redis.Remove(key);
        }
        catch (Exception)
        {
            // 清理失败不影响结论
        }
    }

    /// <summary>构造一条「设备侧新增了接收端不认识的字段」的报文。</summary>
    private static StreamMessage CreateMessageWithNewField()
    {
        const String raw = "{\"event\":\"ORDER_COMPLETED\",\"deviceId\":\"FBOX-EXT-01\",\"timestamp\":\"2026-11-30T21:30:00+08:00\"," +
                           "\"data\":{\"orderId\":\"WO-EXT-1\",\"completedQty\":12,\"newSensorValue\":\"0.87\",\"nest\":{\"deep\":[1,2,3]}}}";

        return new StreamMessage
        {
            MessageId = Guid.NewGuid().ToString("D"),
            EventKey = Guid.NewGuid().ToString("N"),
            Event = EventNames.OrderCompleted,
            DeviceId = "FBOX-EXT-01",
            Timestamp = "2026-11-30T21:30:00+08:00",
            RawJson = raw,
            ReceivedAt = DateTime.UtcNow,
            SourceIp = "10.0.0.8",
        };
    }

    [RedisFact(DisplayName = "外部组_新字段逐字透传_EventKey与原文一致")]
    public async Task ExternalGroup_ReceivesNewFieldsVerbatim()
    {
        var key = NewKey();
        var (persistQueue, options) = CreateQueue(key, EfbmDefaults.PersistGroup);
        var (externalQueue, _) = CreateQueue(key, ExternalGroup);

        try
        {
            var message = CreateMessageWithNewField();
            await persistQueue.AddAsync(message);

            var taken = await externalQueue.TakeAsync(ExternalGroup, "mes-consumer", 10);

            var received = Assert.Single(taken).Message;

            // 外部系统靠这三样对齐：幂等键、原文、来源
            Assert.Equal(message.EventKey, received.EventKey);
            Assert.Equal(message.MessageId, received.MessageId);
            Assert.Equal(message.RawJson, received.RawJson, StringComparer.Ordinal);

            // 显式钉住「接收端不认识的新字段」确实在外部组手上，而不是被反序列化丢掉
            Assert.Contains("newSensorValue", received.RawJson, StringComparison.Ordinal);
            Assert.Contains("\"nest\":{\"deep\":[1,2,3]}", received.RawJson, StringComparison.Ordinal);
            Assert.Equal(message.SourceIp, received.SourceIp);
        }
        finally
        {
            persistQueue.Dispose();
            externalQueue.Dispose();
            RemoveKey(key);
        }
    }

    [RedisFact(DisplayName = "外部组_确认自己的消息_不影响落库组未确认")]
    public async Task ExternalGroup_Ack_DoesNotTouchPersistPel()
    {
        var key = NewKey();
        var (persistQueue, options) = CreateQueue(key, EfbmDefaults.PersistGroup);
        var (externalQueue, _) = CreateQueue(key, ExternalGroup);

        try
        {
            var message = CreateMessageWithNewField();
            await persistQueue.AddAsync(message);

            // 落库组读走但不确认：模拟「正在处理」
            var persistTaken = await persistQueue.TakeAsync(options.PersistGroup, "efbm-consumer", 10);
            Assert.Single(persistTaken);

            // 外部组读完立刻确认（外部系统处理完就 Ack，速度与落库组无关）
            var externalTaken = await externalQueue.TakeAsync(ExternalGroup, "mes-consumer", 10);
            foreach (var item in externalTaken) await externalQueue.AckAsync(ExternalGroup, item.StreamId);

            // 落库组的未确认消息必须还在：否则一次外部快速确认就会让内部丢数据
            var metrics = await persistQueue.GetMetricsAsync();
            var group = metrics.Groups.Single(g => g.Name == options.PersistGroup);
            Assert.Equal(1, group.Pending);

            // 外部组确认后自己的 PEL 清空
            var externalGroupMetrics = metrics.Groups.Single(g => g.Name == ExternalGroup);
            Assert.Equal(0, externalGroupMetrics.Pending);
        }
        finally
        {
            persistQueue.Dispose();
            externalQueue.Dispose();
            RemoveKey(key);
        }
    }
}

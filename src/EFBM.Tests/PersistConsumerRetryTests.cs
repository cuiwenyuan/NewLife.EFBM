using System.Diagnostics;
using System.Text.Json;
using EFBM.Core;
using EFBM.Web.Consumers;
using EFBM.Web.Consumers.Handlers;

namespace EFBM.Tests;

/// <summary>消费失败退避：瞬时故障不能毫秒级烧完重试次数直接进死信。</summary>
/// <remarks>
/// 缺陷回归：失败消息不 Ack 留在 PEL，而 <c>TakeAsync</c> 立刻从 PEL 返回它，
/// 中间没有任何等待，<c>ConsumerMaxRetry=5</c> 会在毫秒内耗尽。
/// 本组用「总是失败的原始报文存储 + 反复返回同一条消息的假队列」驱动真实
/// <see cref="PersistConsumerService"/>，验证重试间隔按指数退避拉开、超限后仍先写死信再确认。
/// </remarks>
public sealed class PersistConsumerRetryTests
{
    /// <summary>记录每次插入尝试时间并总是失败的原始报文存储。</summary>
    private sealed class FailingRawStore : IRawEventStore
    {
        private readonly Object _lock = new();

        public List<DateTime> Attempts { get; } = [];

        public Task<RawEventRecord> FindByEventKeyAsync(String eventKey, CancellationToken cancellationToken = default) =>
            Task.FromResult<RawEventRecord>(null);

        public Task<RawEventRecord> InsertAsync(RawEventRecord record, CancellationToken cancellationToken = default)
        {
            lock (_lock) Attempts.Add(DateTime.UtcNow);
            throw new InvalidOperationException("db down");
        }

        public Task MarkPersistedAsync(Int64 id, CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task MarkDeadAsync(Int64 id, CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task IncrementRepeatAsync(Int64 id, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    /// <summary>重投同一条未确认消息的假队列，确认后返回空。</summary>
    private sealed class RequeueQueue : IEventQueue
    {
        private readonly QueueMessage _message;
        private volatile Boolean _acked;

        public RequeueQueue(QueueMessage message) => _message = message;

        public List<String> Acked { get; } = [];

        public Task<String> AddAsync(StreamMessage message, CancellationToken cancellationToken = default) =>
            Task.FromResult("1-0");

        public Task<IReadOnlyList<QueueMessage>> TakeAsync(String group, String consumer, Int32 count, CancellationToken cancellationToken = default)
        {
            IReadOnlyList<QueueMessage> list = _acked ? Array.Empty<QueueMessage>() : new[] { _message };
            return Task.FromResult(list);
        }

        public Task AckAsync(String group, String streamId, CancellationToken cancellationToken = default)
        {
            _acked = true;
            Acked.Add(streamId);
            return Task.CompletedTask;
        }
    }

    /// <summary>轮询等待条件成立，超时返回 <c>false</c>。</summary>
    private static async Task<Boolean> WaitUntilAsync(Func<Boolean> predicate, Int32 timeoutMs = 5000)
    {
        var watch = Stopwatch.StartNew();
        while (watch.ElapsedMilliseconds < timeoutMs)
        {
            if (predicate()) return true;
            await Task.Delay(20);
        }

        return predicate();
    }

    [Fact(DisplayName = "消费退避_失败按指数退避重投_超限后先死信再确认")]
    public async Task FailedMessage_BacksOffBeforeRetry_ThenDeadLetters()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            BatchIntervalMs = 10,
            ConsumerMaxRetry = 3,
            ConsumerRetryBaseDelayMs = 60,
            PersistClaimIdleSeconds = 0,
        };

        var raw = new FailingRawStore();
        var dead = new FakeDeadLetterStore();
        var message = PersistServiceFactory.Message(EventNames.OrderStarted, "FBOX-RETRY", "2026-12-01T10:00:00+08:00",
            "\"orderId\":\"WO-R\",\"boxId\":\"BOX-R\"");
        var queue = new RequeueQueue(new QueueMessage { StreamId = "1-0", Message = message });

        var persist = PersistServiceFactory.Build(raw, dead, new FakeDeviceRegistry(), new UnknownEventHandler());
        var state = new PersistConsumerState();
        var service = new PersistConsumerService(options, queue, persist, state);

        try
        {
            await service.StartAsync(CancellationToken.None);

            Assert.True(await WaitUntilAsync(() => dead.Saved.Count > 0 && queue.Acked.Count > 0), "超限后应先写死信再确认消息");

            Assert.Equal(3, raw.Attempts.Count);
            var saved = Assert.Single(dead.Saved);
            Assert.Equal(3, saved.RetryCount);
            Assert.Equal("1-0", queue.Acked[0]);

            // 退避 60ms + 120ms：两次间隔合计至少 150ms（修复前是毫秒级连续重试）
            var elapsed = raw.Attempts[2] - raw.Attempts[0];
            Assert.True(elapsed.TotalMilliseconds >= 150, $"重试间隔过短，疑似未退避：{elapsed.TotalMilliseconds:F0}ms");

            // 三次失败都在同一消息上：failed 记 3 次，retrying 仅首次 +1 且转入死信后抵消为 0
            var snapshot = JsonSerializer.SerializeToNode(state.Snapshot())!;
            Assert.Equal(3, snapshot["failed"]!.GetValue<Int64>());
            Assert.Equal(0, snapshot["retrying"]!.GetValue<Int64>());
            Assert.Equal(1, snapshot["deadLettered"]!.GetValue<Int64>());
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }

    [Fact(DisplayName = "消费指标_同一消息反复失败只首次计入在途重试_结束后归零")]
    public void State_RetryingCountsOnlyFirstFailureOfEachMessage()
    {
        var state = new PersistConsumerState();

        state.MarkFailed("streamId=1 retry=1", true);
        state.MarkFailed("streamId=1 retry=2", false);
        state.MarkFailed("streamId=1 retry=3", false);
        var during = JsonSerializer.SerializeToNode(state.Snapshot())!;
        Assert.Equal(3, during["failed"]!.GetValue<Int64>());
        Assert.Equal(1, during["retrying"]!.GetValue<Int64>());

        state.MarkRetryResolved();
        var after = JsonSerializer.SerializeToNode(state.Snapshot())!;
        Assert.Equal(0, after["retrying"]!.GetValue<Int64>());
    }
}

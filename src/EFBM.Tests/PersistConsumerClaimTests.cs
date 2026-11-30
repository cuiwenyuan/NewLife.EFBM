using System.Diagnostics;
using EFBM.Core;
using EFBM.Web.Consumers;
using EFBM.Web.Consumers.Handlers;
using EFBM.Web.Services;

namespace EFBM.Tests;

/// <summary>消费服务的 PEL 接管编排（P2）：队列层语义已在 Redis 集成测试覆盖，这里只钉住「服务怎么用」。</summary>
/// <remarks>
/// 队列层（<see cref="RedisStreamIntegrationTests"/>）证明了 <c>ClaimStaleAsync</c> 能抢回遗留消息；
/// 但「进程启动后有没有真的去抢」「阈值和批量是不是按配置传」「关掉接管会不会变成空转」
/// 都在 <see cref="PersistConsumerService"/> 里，属于配置与编排错误的高发区，且不会报错、只会静默不接管。
///
/// 这些用例用不落库的假队列：假队列永远返回空批次，<see cref="EventPersistService"/> 不会被调用，
/// 因此不需要数据库，也不会污染 sqlite collection。
/// </remarks>
public sealed class PersistConsumerClaimTests
{
    /// <summary>记录接管调用，并可控制抛错 / 返回值。</summary>
    private sealed class ClaimRecordingQueue : IEventQueue, IPelClaimer
    {
        private readonly Object _lock = new();

        public List<(String Group, String Consumer, Int32 MinIdleMs, Int32 Count)> Claims { get; } = [];

        public Int32 TakeCalls;

        public Int32 ClaimResult { get; set; }

        public Exception ClaimError { get; set; }

        public IReadOnlyList<(String Group, String Consumer, Int32 MinIdleMs, Int32 Count)> Snapshot()
        {
            lock (_lock) return Claims.ToArray();
        }

        public Task<String> AddAsync(StreamMessage message, CancellationToken cancellationToken = default) =>
            Task.FromResult("0-0");

        public Task<IReadOnlyList<QueueMessage>> TakeAsync(String group, String consumer, Int32 count, CancellationToken cancellationToken = default)
        {
            Interlocked.Increment(ref TakeCalls);
            return Task.FromResult<IReadOnlyList<QueueMessage>>(Array.Empty<QueueMessage>());
        }

        public Task AckAsync(String group, String streamId, CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task<Int32> ClaimStaleAsync(String group, String consumer, Int32 minIdleMs, Int32 count, CancellationToken cancellationToken = default)
        {
            lock (_lock) Claims.Add((group, consumer, minIdleMs, count));

            if (ClaimError != null) throw ClaimError;

            return Task.FromResult(ClaimResult);
        }
    }

    /// <summary>构造一个只跑循环、不落库的消费者。</summary>
    private static PersistConsumerService CreateService(EfbmOptions options, IEventQueue queue, out PersistConsumerState state)
    {
        var handlers = new IEventHandler[]
        {
            new OrderStartedHandler(),
            new OrderProgressHandler(),
            new OrderCompletedHandler(),
            new DeviceStatusChangedHandler(),
            new FaultOccurredHandler(),
            new FaultClearedHandler(),
            new UnknownEventHandler(),
        };

        var persist = new EventPersistService(options,
            new EventRawStore(), new DeadLetterStore(), new DeviceRegistry(options),
            new EventHandlerRegistry(handlers));

        state = new PersistConsumerState();

        return new PersistConsumerService(options, queue, persist, state);
    }

    /// <summary>轮询等待条件成立；超时返回 <c>false</c>，避免固定 sleep 造成的偶发失败。</summary>
    private static async Task<Boolean> WaitUntilAsync(Func<Boolean> predicate, Int32 timeoutMs = 3000)
    {
        var watch = Stopwatch.StartNew();
        while (watch.ElapsedMilliseconds < timeoutMs)
        {
            if (predicate()) return true;
            await Task.Delay(20);
        }

        return predicate();
    }

    [Fact(DisplayName = "消费接管_启动即接管_阈值与批量按配置传递")]
    public async Task Startup_ClaimsWithConfiguredIdleAndBatch()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            BatchIntervalMs = 20,
            PersistClaimIdleSeconds = 300,
            PersistClaimIntervalSeconds = 300,
            PersistClaimBatchSize = 128,
        };
        var queue = new ClaimRecordingQueue { ClaimResult = 2 };
        var service = CreateService(options, queue, out _);

        try
        {
            await service.StartAsync(CancellationToken.None);

            Assert.True(await WaitUntilAsync(() => queue.Snapshot().Count > 0), "消费者启动后应先执行一次 PEL 接管");

            var claim = queue.Snapshot()[0];
            Assert.Equal(options.PersistGroup, claim.Group);
            Assert.Equal(300_000, claim.MinIdleMs);
            Assert.Equal(128, claim.Count);
            // 消费者名必须是「主机名@进程号」：进程重启换名正是需要接管的原因，名字里必须带进程号
            Assert.Equal($"{Environment.MachineName}@{Environment.ProcessId}", claim.Consumer);
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }

    [Fact(DisplayName = "消费接管_空闲阈值0_视为关闭_一次都不调用")]
    public async Task IdleZero_DisablesClaim()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            BatchIntervalMs = 20,
            PersistClaimIntervalSeconds = 1,
            PersistClaimIdleSeconds = 0,
        };
        var queue = new ClaimRecordingQueue();
        var service = CreateService(options, queue, out _);

        try
        {
            await service.StartAsync(CancellationToken.None);

            // 接管间隔 1 秒，跑满两轮的时间窗口，确认一次都没调用
            Assert.True(await WaitUntilAsync(() => Volatile.Read(ref queue.TakeCalls) >= 3), "主循环应在跑");
            Assert.Empty(queue.Snapshot());
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }

    [Fact(DisplayName = "消费接管_队列不支持接管_静默跳过不影响消费")]
    public async Task QueueWithoutClaimer_KeepsConsuming()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            BatchIntervalMs = 20,
            PersistClaimIdleSeconds = 300,
        };
        // 普通假队列不实现 IPelClaimer，模拟别的队列实现
        var queue = new FakeEventQueue();
        var service = CreateService(options, queue, out _);

        try
        {
            await service.StartAsync(CancellationToken.None);
            await Task.Delay(300);

            // 没有接管能力时不抛异常，主循环照常取消息（在飞）
            Assert.True(await WaitUntilAsync(() => Volatile.Read(ref queue.TakeCalls) >= 2), "不支持接管时应继续正常取消息");
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }

    [Fact(DisplayName = "消费接管_接管抛异常_只记日志_主循环继续")]
    public async Task ClaimFailure_DoesNotStopLoop()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = true,
            BatchIntervalMs = 20,
            PersistClaimIdleSeconds = 300,
        };
        var queue = new ClaimRecordingQueue { ClaimError = new InvalidOperationException("xclaim failed") };
        var service = CreateService(options, queue, out _);

        try
        {
            await service.StartAsync(CancellationToken.None);

            Assert.True(await WaitUntilAsync(() => queue.Snapshot().Count > 0), "应尝试过接管");
            var afterFirstClaim = Volatile.Read(ref queue.TakeCalls);

            // 接管失败不能把循环打死：后续还要继续取消息
            Assert.True(await WaitUntilAsync(() => Volatile.Read(ref queue.TakeCalls) > afterFirstClaim), "接管失败后主循环应继续");
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }

    [Fact(DisplayName = "消费接管_纯日志模式_不启动循环也不接管")]
    public async Task RedisDisabled_DoesNothing()
    {
        var options = new EfbmOptions
        {
            RedisEnabled = false,
            BatchIntervalMs = 20,
            PersistClaimIdleSeconds = 300,
        };
        var queue = new ClaimRecordingQueue();
        var service = CreateService(options, queue, out var state);

        try
        {
            await service.StartAsync(CancellationToken.None);
            await Task.Delay(200);

            Assert.Empty(queue.Snapshot());
            Assert.Equal(0, Volatile.Read(ref queue.TakeCalls));
            Assert.False(state.Running);
        }
        finally
        {
            await service.StopAsync(CancellationToken.None);
            service.Dispose();
        }
    }
}

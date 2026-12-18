using System.Collections.Concurrent;
using EFBM.Core;
using EFBM.Data.Audit;
using NewLife.Log;

namespace EFBM.Web.Consumers;

/// <summary>落库组消费者：取消息 → 逐条编排落库 → 显式 <c>XACK</c>（FR-5、FR-12、FR-22）。</summary>
/// <remarks>
/// <b>不使用框架自动 Ack 的消费循环</b>（<c>TakeMessagesAsync</c> 的 <c>RetryAck()</c> 会把
/// 超过 MaxRetry 的消息静默丢弃）：成功路径在编排层全部置位后才 Ack；
/// 失败不 Ack，消息留在 PEL，下一轮 <c>TakeAsync</c> 先读 PEL 让其重投；
/// 进程内重试计数达到 <c>ConsumerMaxRetry</c> 后<b>先写死信表再 Ack</b>——绝不静默丢弃。
///
/// 循环异常（Redis 断连等）退避 5 秒后整轮重来，消费者进程常驻（IHostedService 由宿主守护）。
/// 纯日志模式（<c>RedisEnabled=false</c>）不启动本服务，改用 <c>--replay</c> 工具补录。
/// </remarks>
public sealed class PersistConsumerService : BackgroundService
{
    private readonly EfbmOptions _options;
    private readonly IEventQueue _queue;
    private readonly EventPersistService _persist;
    private readonly PersistConsumerState _state;
    private readonly String _consumerName;
    private readonly ConcurrentDictionary<String, Int32> _retries = new();

    // 失败消息的下次可重试时间（UTC）：只由消费主循环读写，不加锁。
    // 退避期间消息仍留在 PEL，但本轮不重复处理，并让队列补读新消息，避免旧失败消息把新消息饿死。
    private readonly Dictionary<String, DateTime> _retryAfter = new(StringComparer.Ordinal);

    /// <summary>构造落库消费者。</summary>
    /// <param name="options">EFBM 配置节。</param>
    /// <param name="queue">共享上报流。</param>
    /// <param name="persist">消费落库编排。</param>
    /// <param name="state">运行指标探针。</param>
    public PersistConsumerService(EfbmOptions options, IEventQueue queue, EventPersistService persist, PersistConsumerState state)
    {
        _options = options ?? throw new ArgumentNullException(nameof(options));
        _queue = queue ?? throw new ArgumentNullException(nameof(queue));
        _persist = persist ?? throw new ArgumentNullException(nameof(persist));
        _state = state ?? throw new ArgumentNullException(nameof(state));
        _consumerName = $"{Environment.MachineName}@{Environment.ProcessId}";
    }

    /// <summary>消费主循环。</summary>
    /// <param name="stoppingToken">停机令牌。</param>
    /// <returns>异步任务。</returns>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.RedisEnabled)
        {
            XTrace.WriteLine("落库消费者未启动：Redis 未启用（纯日志模式），数据在文本日志，可用 --replay 工具补录");
            return;
        }

        _state.Start();
        XTrace.WriteLine("落库消费者启动：group={0} consumer={1} batchSize={2} maxRetry={3}",
            _options.PersistGroup, _consumerName, _options.BatchSize, _options.ConsumerMaxRetry);

        // 先接管上一轮进程遗留的未确认消息：消费者名含进程号，重启即换名，
        // 旧消息不接管就永远不会被任何人读到（只挂在 XPENDING 里）
        var nextClaim = DateTime.MinValue;

        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                if (DateTime.UtcNow >= nextClaim)
                {
                    nextClaim = DateTime.UtcNow.AddSeconds(Math.Max(1, _options.PersistClaimIntervalSeconds));
                    await ClaimStaleAsync(stoppingToken).ConfigureAwait(false);
                }

                IReadOnlyList<QueueMessage> messages;
                try
                {
                    // 先读 PEL 再读新消息：未确认消息优先重投（TakeAsync 内部实现）
                    messages = await _queue.TakeAsync(_options.PersistGroup, _consumerName, _options.BatchSize, stoppingToken).ConfigureAwait(false);
                }
                catch (OperationCanceledException) { break; }
                catch (Exception ex)
                {
                    // Redis 断连等整轮失败：退避后重来，期间上报仍 200（走本地兜底）
                    _state.MarkFailed($"{ex.GetType().Name}: {ex.Message}");
                    XTrace.WriteLine("消费者取消息失败，5 秒后重试: {0}", _state.LastError);
                    await DelayAsync(5000, stoppingToken).ConfigureAwait(false);
                    continue;
                }

                if (messages.Count == 0)
                {
                    await DelayAsync(_options.BatchIntervalMs, stoppingToken).ConfigureAwait(false);
                    continue;
                }

                // 过滤仍在退避期的消息：它们留在 PEL 不确认，但本轮不重复处理，避免瞬时故障在毫秒内烧完重试次数
                var now = DateTime.UtcNow;
                var due = new List<QueueMessage>(messages.Count);
                DateTime? earliest = null;
                foreach (var message in messages)
                {
                    if (_retryAfter.TryGetValue(message.StreamId, out var after) && after > now)
                    {
                        if (earliest == null || after < earliest) earliest = after;
                        continue;
                    }

                    due.Add(message);
                }

                if (due.Count == 0)
                {
                    // 本轮取到的全是退避中的消息：最多等 1 秒再取，既不空转也不让新消息被长退避拖住
                    var waitMs = earliest.HasValue ? (Int32)Math.Ceiling((earliest.Value - now).TotalMilliseconds) : _options.BatchIntervalMs;
                    if (waitMs > 1000) waitMs = 1000;
                    await DelayAsync(waitMs, stoppingToken).ConfigureAwait(false);
                    continue;
                }

                _state.MarkTake(due.Count);

                foreach (var message in due)
                {
                    if (stoppingToken.IsCancellationRequested) break;
                    await HandleOneAsync(message, stoppingToken).ConfigureAwait(false);
                }
            }
        }
        finally
        {
            _state.Stop();
            XTrace.WriteLine("落库消费者停止");
        }
    }

    /// <summary>接管其他消费者遗留的未确认消息；队列不支持接管时静默跳过。</summary>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>异步任务；失败只记日志，不影响消费主循环。</returns>
    private async Task ClaimStaleAsync(CancellationToken cancellationToken)
    {
        if (_options.PersistClaimIdleSeconds <= 0) return;
        if (_queue is not IPelClaimer claimer) return;

        try
        {
            var count = await claimer.ClaimStaleAsync(_options.PersistGroup, _consumerName,
                _options.PersistClaimIdleSeconds * 1000, _options.PersistClaimBatchSize, cancellationToken).ConfigureAwait(false);
            if (count > 0)
                XTrace.WriteLine("接管其他消费者遗留未确认消息 {0} 条（空闲超过 {1}s）group={2} consumer={3}",
                    count, _options.PersistClaimIdleSeconds, _options.PersistGroup, _consumerName);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            // 接管失败不影响正常消费：下一轮再试
            XTrace.WriteLine("接管遗留未确认消息失败（下一轮重试）：{0}: {1}", ex.GetType().Name, ex.Message);
        }
    }

    /// <summary>处理单条消息：成功 Ack；失败计重试；超限先入死信再 Ack。</summary>
    private async Task HandleOneAsync(QueueMessage message, CancellationToken cancellationToken)
    {
        // 审计身份：设备报文落库没有登录用户，压入 device:设备号（含来源 IP），
        // 作用域覆盖落库 + 死信写入整条链路，使每张表的 Create/Update 审计列都记录真实设备来源。
        var envelope = message.Message;
        using var auditScope = AuditContext.PushDevice(envelope?.DeviceId, envelope?.SourceIp);

        try
        {
            var outcome = await _persist.PersistAsync(message.Message, message.StreamId, cancellationToken).ConfigureAwait(false);
            if (outcome != PersistOutcome.Failed)
            {
                // 处理完成（含重复 / 死信）才确认；Failed 永远走不到这里（异常上抛）
                await _queue.AckAsync(_options.PersistGroup, message.StreamId, cancellationToken).ConfigureAwait(false);
                // 仅当该消息此前进过重试（_retries 里有记录）才抵消重试计数，避免 retrying 被错误递减为负
                if (_retries.TryRemove(message.StreamId, out _)) _state.MarkRetryResolved();
                _retryAfter.Remove(message.StreamId);
                _state.MarkAck();
                _state.MarkPersisted(outcome);
            }
        }
        catch (Exception ex)
        {
            var count = _retries.AddOrUpdate(message.StreamId, 1, (_, old) => old + 1);
            var error = $"{ex.GetType().Name}: {ex.Message}";
            _state.MarkFailed($"streamId={message.StreamId} retry={count} {error}", count == 1);

            if (count < _options.ConsumerMaxRetry)
            {
                // 不 Ack：留在 PEL，按指数退避后再重投（避免毫秒级连续失败直接把瞬时故障烧成死信）
                var delayMs = RetryDelayMs(count);
                _retryAfter[message.StreamId] = DateTime.UtcNow.AddMilliseconds(delayMs);
                XTrace.WriteLine("消费失败待重投 streamId={0} retry={1}/{2} backoff={3}ms: {4}",
                    message.StreamId, count, _options.ConsumerMaxRetry, delayMs, error);
                return;
            }

            try
            {
                // 超限：先写死信表（含完整消息体，可人工重放），成功后才确认；绝不静默丢弃
                await _persist.DeadLetterAsync(message.Message, message.StreamId, count, error, cancellationToken).ConfigureAwait(false);
                await _queue.AckAsync(_options.PersistGroup, message.StreamId, cancellationToken).ConfigureAwait(false);
                if (_retries.TryRemove(message.StreamId, out _)) _state.MarkRetryResolved();
                _retryAfter.Remove(message.StreamId);
                _state.MarkAck();
                _state.MarkPersisted(PersistOutcome.DeadLettered);

                // 结构化告警行供日志采集；下面那行带 streamId，便于人工到 Redis / 死信表定位具体消息
                if (_options.Alerts?.AlertOnDeadLetter != false)
                {
                    var alert = AlertRules.DeadLetter(_options.PersistGroup, message.Message?.EventKey, count, error);
                    XTrace.WriteLine(AlertRules.Format(alert));
                }
                XTrace.WriteLine("高优告警：消息重试 {0} 次失败，已转入死信表 streamId={1} eventKey={2}",
                    count, message.StreamId, message.Message?.EventKey);
            }
            catch (Exception deadLetterEx)
            {
                // 死信写不进去：不确认，按退避继续尝试（重试计数继续上涨但不再 Ack，直到死信成功）
                _retryAfter[message.StreamId] = DateTime.UtcNow.AddMilliseconds(RetryDelayMs(count));
                XTrace.WriteLine("死信写入失败，消息保持未确认 streamId={0}: {1}: {2}",
                    message.StreamId, deadLetterEx.GetType().Name, deadLetterEx.Message);
            }
        }
    }

    /// <summary>按重试次数计算指数退避毫秒数（base、2×base、4×base……上限 30 秒）。</summary>
    /// <param name="retryCount">第几次失败，从 1 开始。</param>
    /// <returns>下次重试前需等待的毫秒数。</returns>
    private Int32 RetryDelayMs(Int32 retryCount)
    {
        var baseMs = _options.ConsumerRetryBaseDelayMs;
        if (baseMs <= 0) return 1;
        var shift = Math.Min(Math.Max(0, retryCount - 1), 6);
        var ms = (Int64)baseMs << shift;
        return (Int32)Math.Min(ms, 30_000);
    }

    /// <summary>可取消的延迟；停机时立刻醒来。</summary>
    private static Task DelayAsync(Int32 milliseconds, CancellationToken cancellationToken) =>
        Task.Delay(Math.Max(1, milliseconds), cancellationToken);
}

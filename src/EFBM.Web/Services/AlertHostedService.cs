using EFBM.Core;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using NewLife.Log;

namespace EFBM.Web.Services;

/// <summary>告警采样任务：周期性读取队列指标，按阈值输出结构化告警日志（OPS-8a）。</summary>
/// <remarks>
/// 自门控：<c>EFBM:Alerts:Enabled=false</c> 时不启动循环，也不连接 Redis。
/// 采样失败只记调试日志并继续下一轮——告警任务本身绝不能因为 Redis 抖动而退出，
/// 否则「Redis 挂掉」这个最需要告警的场景恰好没有告警。
///
/// 只输出日志，不发送通知：路由与投递交给现场既有的日志采集。格式见 <see cref="AlertRules.Format"/>，
/// 固定前缀 <c>[ALERT]</c> 便于 <c>grep</c> 与采集端配规则。
/// </remarks>
public sealed class AlertHostedService : IHostedService
{
    private readonly IQueueMetricsProbe _probe;
    private readonly AlertOptions _alerts;
    private readonly ILogger<AlertHostedService> _logger;
    private readonly AlertThrottle _throttle;

    private PeriodicTimer _timer;
    private CancellationTokenSource _cts;

    /// <summary>构造告警采样任务。</summary>
    /// <param name="probe">队列指标探测。</param>
    /// <param name="options">全局配置。</param>
    /// <param name="logger">日志。</param>
    public AlertHostedService(IQueueMetricsProbe probe, EfbmOptions options, ILogger<AlertHostedService> logger)
    {
        _probe = probe ?? throw new ArgumentNullException(nameof(probe));
        _alerts = (options ?? throw new ArgumentNullException(nameof(options))).Alerts ?? new AlertOptions();
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _throttle = new AlertThrottle(_alerts.RepeatSuppressSeconds);
    }

    /// <summary>按需启动采样循环。</summary>
    /// <param name="cancellationToken">宿主停止令牌。</param>
    public Task StartAsync(CancellationToken cancellationToken)
    {
        if (!_alerts.Enabled)
        {
            _logger.LogInformation("告警采样未启动：EFBM:Alerts:Enabled=false");
            return Task.CompletedTask;
        }

        _cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        _timer = new PeriodicTimer(TimeSpan.FromSeconds(_alerts.CheckIntervalSeconds));
        _ = RunLoopAsync(_cts.Token);

        _logger.LogInformation(
            "告警采样已启动：间隔 {Interval}s，阈值 lag={Lag} / pel={Pel} / redis_mem={Mem}MB，抑制 {Suppress}s",
            _alerts.CheckIntervalSeconds, _alerts.LagThreshold, _alerts.PendingThreshold,
            _alerts.RedisMemoryThresholdMB, _alerts.RepeatSuppressSeconds);

        return Task.CompletedTask;
    }

    /// <summary>停止采样循环。</summary>
    /// <param name="cancellationToken">宿主停止令牌。</param>
    public Task StopAsync(CancellationToken cancellationToken)
    {
        _cts?.Cancel();
        _timer?.Dispose();
        return Task.CompletedTask;
    }

    private async Task RunLoopAsync(CancellationToken ct)
    {
        try
        {
            while (await _timer.WaitForNextTickAsync(ct))
            {
                try
                {
                    var metrics = await _probe.GetMetricsAsync(ct);

                    // 僵尸组标记依赖 Annotate。探测实现已调用过，这里再调一次是幂等的：
                    // 告警判定不应依赖某个探测实现恰好做了后处理
                    QueueMetricsAnalyzer.Annotate(metrics);

                    var items = AlertRules.Evaluate(metrics, _alerts);
                    foreach (var item in _throttle.Filter(items, DateTime.Now))
                        XTrace.WriteLine(AlertRules.Format(item));
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception ex)
                {
                    // 探测失败不中断循环：下一轮继续，避免因一次 Redis 抖动永久失去告警能力
                    _logger.LogDebug(ex, "告警采样失败，下一轮重试");
                }
            }
        }
        catch (OperationCanceledException)
        {
            // 正常停机
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "告警采样循环异常，已退出");
        }
    }
}

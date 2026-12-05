using System.ComponentModel;
using EFBM.Core;
using EFBM.Data.Entities;
using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>消费组监控：Stream 长度、各组 lag / PEL / 消费者、最慢组与僵尸组、裁剪水位。</summary>
/// <remarks>
/// 只读页面（<c>Detail</c> 权限），所有数据来自 <c>XINFO</c> / <c>XPENDING</c>，不建组、不确认、不裁剪。
/// Redis 不可用时页面照常打开并显示错误摘要——运维最先要知道的就是「连不上」这件事。
///
/// WebAPI 版的 Cube 没有 MVC 视图引擎，页面改为独立静态页
/// （<c>wwwroot/admin/queue-monitor.html</c>），每 10 秒调 <see cref="Snapshot"/> 原地刷新，
/// 与 SPA 共用 <c>localStorage</c> 里的 Bearer 令牌。
/// </remarks>
[EfbmArea]
[Menu(101, true, Icon = "fa-tachometer")]
[DisplayName("消费组监控")]
[Description("共享上报流的长度、各组积压与未确认消息、消费者空闲情况、最慢组与僵尸组、安全裁剪水位。")]
public class QueueMonitorController : EfbmAdminController
{
    private readonly IQueueMetricsProbe _probe;
    private readonly EfbmOptions _options;

    /// <summary>构造监控页控制器。</summary>
    /// <param name="probe">队列指标探测。</param>
    /// <param name="options">EFBM 配置节。</param>
    public QueueMonitorController(IQueueMetricsProbe probe, EfbmOptions options)
    {
        _probe = probe ?? throw new ArgumentNullException(nameof(probe));
        _options = options ?? throw new ArgumentNullException(nameof(options));
    }

    /// <summary>监控页入口：跳到静态页。</summary>
    /// <returns>重定向到 <c>/admin/queue-monitor.html</c>。</returns>
    [EntityAuthorize(PermissionFlags.Detail)]
    public ActionResult Index() => Redirect("/admin/queue-monitor.html");

    /// <summary>指标快照（页面自动刷新用）。</summary>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns><c>{code,message,data}</c> 结构的 JSON，字段显式小写。</returns>
    /// <remarks>
    /// 字段名手工写成小写而不是依赖序列化器的命名策略：静态页直接用 <c>data.groups</c> 访问，
    /// Cube 调整 JsonOptions 后前端不会静默取到 <c>undefined</c>。
    /// 消费组登记信息一并返回，省掉页面再发一次请求，也让「未登记」提示与指标在同一时刻对齐。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    public async Task<ActionResult> Snapshot(CancellationToken cancellationToken)
    {
        var (metrics, registry, unregistered) = await LoadAsync(cancellationToken);

        var groups = metrics.Groups.Select(e =>
        {
            // 归属信息来自「消费组登记」表；未登记的组不会有责任人，出问题找不到人
            registry.TryGetValue(e.Name, out var entry);

            return new
            {
                name = e.Name,
                consumers = e.Consumers,
                activeConsumers = e.ActiveConsumers,
                pending = e.Pending,
                pendingMinId = e.PendingMinId,
                lag = e.Lag,
                lagCapped = e.LagCapped,
                lagText = e.LagText,
                idleText = e.IdleText,
                maxConsumerIdleSeconds = e.MaxConsumerIdleSeconds,
                lastDeliveredId = e.LastDeliveredId,
                isPersistGroup = e.IsPersistGroup,
                isSlowest = e.IsSlowest,
                isZombie = e.IsZombie,
                advice = e.Advice,
                systemName = entry?.SystemName,
                owner = entry?.Owner,
                registered = entry != null,
                registeredEnabled = entry?.Enabled ?? true,
            };
        }).ToList();

        var trim = metrics.Trim ?? new TrimSnapshot();

        return Json(0, "ok", new
        {
            enabled = metrics.Enabled,
            connected = metrics.Connected,
            error = metrics.Error,
            streamKey = metrics.StreamKey,
            persistGroup = metrics.PersistGroup,
            length = metrics.Length,
            firstId = metrics.FirstId,
            lastId = metrics.LastId,
            lastGenerated = Format(metrics.LastGenerated),
            redisVersion = metrics.RedisVersion,
            usedMemory = metrics.UsedMemory,
            redisRole = metrics.RedisRole,
            connectedClients = metrics.ConnectedClients,
            publishRate = metrics.PublishRate,
            sampledAt = metrics.SampledAt.ToString("yyyy-MM-dd HH:mm:ss"),
            totalLag = metrics.TotalLag,
            totalPending = metrics.TotalPending,
            hasZombie = metrics.HasZombie,
            unregistered,
            safeTrim = new
            {
                enabled = _options.SafeTrimEnabled,
                intervalSeconds = _options.SafeTrimIntervalSeconds,
                minRetentionDays = _options.SafeTrimMinRetentionDays,
            },
            trim = new
            {
                enabled = trim.Enabled,
                lastRun = Format(trim.LastRun),
                watermarkId = trim.WatermarkId,
                trimmed = trim.Trimmed,
                message = trim.Message,
            },
            groups,
        });
    }

    /// <summary>取指标、回写已登记组的「最后出现时间」并读取登记表。</summary>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>指标、登记表、未登记组名。</returns>
    /// <remarks>
    /// 回写只在页面被打开或刷新时发生（10 秒一次），且实体内部限制每分钟最多写一次，
    /// 不会把「看一眼监控」变成持续写库。未登记的组不自动建记录，只在页面上提示。
    /// </remarks>
    private async Task<(QueueMetrics Metrics, Dictionary<String, ConsumerGroup> Registry, String[] Unregistered)> LoadAsync(CancellationToken cancellationToken)
    {
        var metrics = await _probe.GetMetricsAsync(cancellationToken).ConfigureAwait(false);
        var unregistered = Array.Empty<String>();

        try
        {
            unregistered = ConsumerGroup.TouchSeen(metrics.Groups.Select(e => e.Name)) ?? Array.Empty<String>();
        }
        catch (Exception ex)
        {
            // 登记表读不出来不能影响监控本身
            NewLife.Log.XTrace.WriteLine("回写消费组最后出现时间失败：{0}: {1}", ex.GetType().Name, ex.Message);
        }

        Dictionary<String, ConsumerGroup> registry;
        try
        {
            registry = ConsumerGroup.FindAll().ToDictionary(e => e.Name, StringComparer.Ordinal);
        }
        catch (Exception ex)
        {
            NewLife.Log.XTrace.WriteLine("读取消费组登记表失败：{0}: {1}", ex.GetType().Name, ex.Message);
            registry = new Dictionary<String, ConsumerGroup>(StringComparer.Ordinal);
        }

        return (metrics, registry, unregistered);
    }

    /// <summary>时间格式化：未赋值的 <see cref="DateTime.MinValue"/> 返回空串，由前端显示「—」。</summary>
    private static String Format(DateTime time) => time > DateTime.MinValue ? time.ToString("yyyy-MM-dd HH:mm:ss") : null;
}

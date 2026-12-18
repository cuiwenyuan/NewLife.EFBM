using EFBM.Core;
using EFBM.Data.Entities;
using EFBM.Web.Consumers.Handlers;
using EFBM.Web.Services;
using XCode;

namespace EFBM.Web.Consumers.Handlers;

/// <summary>设备状态切换：写状态流水 + 更新设备当前状态原值（FR-10）。</summary>
/// <remarks>
/// <c>StatusRaw</c> 原值存储，不做枚举校验；展示层用 <c>StatusDict</c> 映射，未命中原样显示。
/// 未知状态照常落库（解析层已打 W104 告警）。
/// </remarks>
public sealed class DeviceStatusChangedHandler : IEventHandler
{
    /// <summary>本处理器负责的事件名。</summary>
    public String Event => EventNames.DeviceStatusChanged;

    /// <summary>处理状态切换事件。</summary>
    /// <param name="envelope">上报信封。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>异步任务。</returns>
    public Task HandleAsync(EventEnvelope envelope, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var data = HandlerData.ParseData(envelope);
        var status = HandlerData.GetString(data, "status");
        var eventKey = envelope.EventKey;

        // 状态流水：EventKey 唯一索引兜底幂等（重投直接命中唯一键，不再先读整行）
        if (!String.IsNullOrEmpty(eventKey))
        {
            try
            {
                new DeviceStatusLog
                {
                    EventKey = eventKey,
                    MessageId = envelope.MessageId,
                    DeviceId = envelope.DeviceId,
                    StatusRaw = status,
                    EventTime = envelope.EventTimeUtc == DateTime.MinValue ? DateTime.UtcNow : envelope.EventTimeUtc,
                    ExtJson = envelope.ExtJson,
                    ParseVersion = envelope.ParseVersion,
                }.Insert();
            }
            catch (Exception ex) when (EntitySql.IsDuplicateKey(ex))
            {
                // 同一 EventKey 已落库：幂等跳过，不重复写流水
            }
        }

        // 设备当前状态原值更新（设备记录由编排层统一登记 / 推进 LastReportTime）；
        // 原子条件更新，多实例并发不丢更新，状态未变化时不写库
        if (!String.IsNullOrEmpty(envelope.DeviceId))
        {
            EntitySql.Execute(
                "Update Device Set StatusRaw=@s Where DeviceId=@id And COALESCE(StatusRaw,'') <> COALESCE(@s,'')",
                ("s", status), ("id", envelope.DeviceId));
        }

        return Task.CompletedTask;
    }
}

/// <summary>故障发生：新增故障记录（需求说明 §3.3、FR-9）。</summary>
/// <remarks>EventKey 查重：重投 / 中断恢复不会重复报同一故障。</remarks>
public sealed class FaultOccurredHandler : IEventHandler
{
    /// <summary>本处理器负责的事件名。</summary>
    public String Event => EventNames.FaultOccurred;

    /// <summary>处理故障发生事件。</summary>
    /// <param name="envelope">上报信封。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>异步任务。</returns>
    public Task HandleAsync(EventEnvelope envelope, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var eventKey = envelope.EventKey;
        if (String.IsNullOrEmpty(eventKey)) return Task.CompletedTask;

        // EventKey 唯一索引兜底幂等：重投直接命中唯一键，不再先读整行
        var data = HandlerData.ParseData(envelope);
        try
        {
            new FaultRecord
            {
                EventKey = eventKey,
                DeviceId = envelope.DeviceId,
                Message = HandlerData.GetString(data, "message"),
                OccurredAt = envelope.EventTimeUtc == DateTime.MinValue ? DateTime.UtcNow : envelope.EventTimeUtc,
                ClearedAt = EfbmDefaults.UnrequeuedAt,
                Status = 0,
                ExtJson = envelope.ExtJson,
                ParseVersion = envelope.ParseVersion,
            }.Insert();
        }
        catch (Exception ex) when (EntitySql.IsDuplicateKey(ex))
        {
            // 同一 EventKey 已落库：幂等跳过
        }

        return Task.CompletedTask;
    }
}

/// <summary>故障清除：关闭最近一条未清除且不晚于清除时间的故障（需求说明 §3.3、FR-9）。</summary>
/// <remarks>
/// 没有 data，只按 <c>deviceId</c> 找 <c>OccurredAt</c> 最新且未清除的故障关闭，且只关闭
/// <c>OccurredAt &lt;= 清除事件时间</c> 的故障（乱序到达时不会把之后才发生的故障关掉）。
/// 找不到可关闭的故障时<b>宽容跳过</b>（清除先于发生到达、或已手动关闭），只记告警日志，
/// 绝不抛异常让消息卡在 PEL。幂等：已由本 EventKey 关闭过的故障不再改写。
/// </remarks>
public sealed class FaultClearedHandler : IEventHandler
{
    /// <summary>本处理器负责的事件名。</summary>
    public String Event => EventNames.FaultCleared;

    /// <summary>处理故障清除事件。</summary>
    /// <param name="envelope">上报信封。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>异步任务。</returns>
    public Task HandleAsync(EventEnvelope envelope, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var eventKey = envelope.EventKey;
        var eventTime = envelope.EventTimeUtc == DateTime.MinValue ? DateTime.UtcNow : envelope.EventTimeUtc;

        // 幂等：同一条清除事件只能关一次（PEL 重投 / 人工重放时不能再去关下一条故障）
        if (!String.IsNullOrEmpty(eventKey)
            && FaultRecord.FindCount(FaultRecord._.ClearEventKey == eventKey, null, null, 0, 1) > 0)
        {
            return Task.CompletedTask;
        }

        // 只关闭发生时间不晚于清除时间的未清除故障：乱序到达时不能误关未来的故障
        var fault = FaultRecord
            .FindAll(
                FaultRecord._.DeviceId == envelope.DeviceId & FaultRecord._.Status == 0 & FaultRecord._.OccurredAt <= eventTime,
                FaultRecord._.OccurredAt.Desc(), null, 0, 1)
            .FirstOrDefault();

        if (fault == null)
        {
            NewLife.Log.XTrace.WriteLine("故障清除无未清除记录可关闭 deviceId={0} eventKey={1} eventTime={2:yyyy-MM-dd HH:mm:ss}（清除先到、乱序或已关闭，跳过）",
                envelope.DeviceId, eventKey, eventTime);
            return Task.CompletedTask;
        }

        // 条件更新：只有仍是未清除状态才关闭，避免多实例并发把已恢复 / 已关闭的故障改回
        var affected = EntitySql.Execute(
            "Update FaultRecord Set ClearedAt=@t, ClearEventKey=@k, Status=1 Where Id=@id And Status=0",
            ("t", eventTime), ("k", eventKey ?? String.Empty), ("id", fault.Id));
        if (affected == 0)
        {
            NewLife.Log.XTrace.WriteLine("故障清除目标已被其他实例关闭 id={0} eventKey={1}（跳过）", fault.Id, eventKey);
        }

        return Task.CompletedTask;
    }
}

/// <summary>未知事件兜底：只存原始报文（由编排层统一落 <c>DeviceEventRaw</c>），不写聚合表。</summary>
/// <remarks>
/// FR-26：未知事件必须原样落库；补上正式 handler 后可从 <c>RawJson</c> 重放解析。
/// </remarks>
public sealed class UnknownEventHandler : IEventHandler
{
    /// <summary>兜底注册键，命中所有未登记事件。</summary>
    public String Event => IEventHandler.UnknownEventName;

    /// <summary>空实现：原始报文已由编排层保证留存。</summary>
    /// <param name="envelope">上报信封。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>异步任务。</returns>
    public Task HandleAsync(EventEnvelope envelope, CancellationToken cancellationToken = default) => Task.CompletedTask;
}

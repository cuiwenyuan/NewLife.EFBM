using System.Collections.Concurrent;
using EFBM.Core;

namespace EFBM.Web.Services;

/// <summary>告警重复抑制：同一持续故障在窗口内只输出一次（OPS-8a）。</summary>
/// <remarks>
/// 为什么需要：lag / PEL / 内存这类指标是<b>状态</b>而不是<b>事件</b>，故障持续期间每轮采样都会命中。
/// 不抑制的话，一次 Redis 内存偏高就会每分钟一条，把日志刷满、把采集端的告警通道打到限流。
/// 抑制按 <see cref="AlertItem.Key"/>（码 + 上下文）分组，因此「A 组 PEL 过深」不会抑制「B 组 PEL 过深」。
///
/// 单独成类而不是塞进后台任务里，是为了能脱离计时器直接测：注入 <c>now</c> 即可验证窗口边界。
/// </remarks>
public sealed class AlertThrottle
{
    private readonly ConcurrentDictionary<String, DateTime> _last = new(StringComparer.Ordinal);
    private readonly Int32 _suppressSeconds;

    /// <summary>构造抑制器。</summary>
    /// <param name="suppressSeconds">抑制窗口（秒）；<c>0</c> 表示不抑制。</param>
    public AlertThrottle(Int32 suppressSeconds) => _suppressSeconds = Math.Max(0, suppressSeconds);

    /// <summary>过滤出本轮应当输出的告警，并记录输出时间。</summary>
    /// <param name="items">本轮评估出的告警。</param>
    /// <param name="now">当前时间（由调用方给出，便于测试）。</param>
    /// <returns>需要输出的告警。</returns>
    public IReadOnlyList<AlertItem> Filter(IEnumerable<AlertItem> items, DateTime now)
    {
        var result = new List<AlertItem>();
        if (items == null) return result;

        foreach (var item in items)
        {
            if (item == null) continue;

            var key = item.Key;

            if (_suppressSeconds > 0 && _last.TryGetValue(key, out var last)
                && (now - last).TotalSeconds < _suppressSeconds)
                continue;

            _last[key] = now;
            result.Add(item);
        }

        // 顺手清理早已过窗的键：告警码 + 组名的组合是有上限的，但不清理会让长期运行的进程
        // 在外部组频繁增删时慢慢堆积无用的时间戳
        if (_suppressSeconds > 0 && _last.Count > 64)
        {
            var expire = now.AddSeconds(-_suppressSeconds);
            foreach (var pair in _last)
            {
                if (pair.Value < expire) _last.TryRemove(pair.Key, out _);
            }
        }

        return result;
    }

    /// <summary>清空抑制记录；故障恢复后调用，让下一次复发立刻可见。</summary>
    public void Reset() => _last.Clear();
}

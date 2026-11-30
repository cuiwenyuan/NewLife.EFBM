using EFBM.Data.Audit;

namespace EFBM.Data.Entities;

/// <summary>本地兜底队列 的审计钩子：插入 / 更新时统一填充审计字段。</summary>
/// <remarks>独立 partial 文件，xcode 重新生成 .cs 时不会覆盖。日志表同为一次写入型，也纳入统一口径。</remarks>
public partial class LocalQueueFallback
{
    /// <summary>插入前填充审计字段。</summary>
    /// <returns>影响行数。</returns>
    protected override Int32 OnInsert()
    {
        AuditStamp.Fill(this, true);
        return base.OnInsert();
    }

    /// <summary>更新前刷新更新侧审计字段，创建侧保持不变。</summary>
    /// <returns>影响行数。</returns>
    protected override Int32 OnUpdate()
    {
        AuditStamp.Fill(this, false);
        return base.OnUpdate();
    }
}

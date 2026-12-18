namespace EFBM.Core;

/// <summary>时间入参归一化工具：对外时间入参统一按 UTC 解释，与库内 UTC 列直接比较。</summary>
/// <remarks>
/// 约定：接口（查询 / 导出 / 重放 / 回填）传入的时间即 UTC。
/// 带 <see cref="DateTimeKind.Local"/> 的值是模型绑定已按服务器时区转换过的时间，需转回 UTC；
/// 无时区（<see cref="DateTimeKind.Unspecified"/>）的值按 UTC 原样解释，兼容直接传
/// <c>yyyy-MM-ddTHH:mm:ss</c> 的调用方。
/// </remarks>
public static class EfbmTime
{
    /// <summary>把时间入参归一化为 UTC。</summary>
    /// <param name="value">时间入参。</param>
    /// <returns>UTC 时间。</returns>
    public static DateTime EnsureUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };

    /// <summary>把可空时间入参归一化为 UTC。</summary>
    /// <param name="value">时间入参，可为 <c>null</c>。</param>
    /// <returns>UTC 时间；入参为空时返回 <c>null</c>。</returns>
    public static DateTime? EnsureUtc(DateTime? value) => value.HasValue ? EnsureUtc(value.Value) : null;
}

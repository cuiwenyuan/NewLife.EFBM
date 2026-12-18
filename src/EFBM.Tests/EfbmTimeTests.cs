using EFBM.Core;

namespace EFBM.Tests;

/// <summary>时间入参归一化（<see cref="EfbmTime"/>）：接口时间统一按 UTC 解释。</summary>
public class EfbmTimeTests
{
    [Fact(DisplayName = "时间归一化_UTC原样返回")]
    public void Utc_IsUnchanged()
    {
        var value = new DateTime(2026, 12, 16, 9, 30, 0, DateTimeKind.Utc);

        var result = EfbmTime.EnsureUtc(value);

        Assert.Equal(value, result);
        Assert.Equal(DateTimeKind.Utc, result.Kind);
    }

    [Fact(DisplayName = "时间归一化_无时区按UTC解释")]
    public void Unspecified_IsTreatedAsUtc()
    {
        var value = new DateTime(2026, 12, 16, 9, 30, 0, DateTimeKind.Unspecified);

        var result = EfbmTime.EnsureUtc(value);

        Assert.Equal(value, result);
        Assert.Equal(DateTimeKind.Utc, result.Kind);
    }

    [Fact(DisplayName = "时间归一化_本地时间转换为UTC")]
    public void Local_IsConvertedToUtc()
    {
        var value = new DateTime(2026, 12, 16, 9, 30, 0, DateTimeKind.Local);

        var result = EfbmTime.EnsureUtc(value);

        Assert.Equal(value.ToUniversalTime(), result);
        Assert.Equal(DateTimeKind.Utc, result.Kind);
    }

    [Fact(DisplayName = "时间归一化_可空值空值保持为空")]
    public void Nullable_KeepsNull()
    {
        Assert.Null(EfbmTime.EnsureUtc((DateTime?)null));

        var value = new DateTime(2026, 12, 16, 9, 30, 0, DateTimeKind.Unspecified);
        var result = EfbmTime.EnsureUtc((DateTime?)value);
        Assert.Equal(value, result);
        Assert.Equal(DateTimeKind.Utc, result.Value.Kind);
    }
}

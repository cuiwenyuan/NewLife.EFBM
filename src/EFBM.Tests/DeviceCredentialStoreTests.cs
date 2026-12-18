using System.Reflection;
using EFBM.Core;
using EFBM.Data.Entities;
using EFBM.Web.Areas.Efbm.Controllers;
using EFBM.Web.Services;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>凭据缓存失效（真实 SQLite）：后台保存 / 删除凭据后，接收链路必须立即看到新状态。</summary>
/// <remarks>
/// 缺陷回归：接收链路用进程内 TTL 缓存 + XCode 实体缓存读取凭据，但后台保存 / 删除后
/// 从未调用 <see cref="DeviceCredentialStore.Invalidate"/> / <see cref="DeviceCredentialStore.Clear"/>，
/// 导致停用 / 重置 / 新发凭据最多滞后一个 TTL（默认 60 秒）。
/// 与其它 sqlite 测试同属一个 collection 串行执行；每个用例用唯一 AppKey / DeviceId 隔离。
/// </remarks>
[Collection("sqlite")]
public sealed class DeviceCredentialStoreTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-cred");

    private readonly DeviceCredentialStore _store = new(new EfbmOptions { CredentialCacheSeconds = 60 });

    /// <summary>独立 SQLite 文件；显式建表绕开 XCode 的进程级表结构缓存。</summary>
    public DeviceCredentialStoreTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;

        DAL.Create("EFBM").CheckTables();
    }

    private static String NewKey(String prefix)
    {
        var raw = $"{prefix}-{Guid.NewGuid():N}";
        return raw[..(prefix.Length + 9)];
    }

    [Fact(DisplayName = "凭据缓存_停用后清缓存_立即返回停用状态")]
    public async Task Clear_AfterDisable_RefreshesFromDatabase()
    {
        var appKey = NewKey("ck");
        var deviceId = "FBOX-D-" + Guid.NewGuid().ToString("N")[..8];
        new AppCredential { AppKey = appKey, AppSecret = "s1", DeviceId = deviceId, Enabled = true }.Insert();

        var first = await _store.FindByAppKeyAsync(appKey);
        Assert.NotNull(first);
        Assert.True(first.Enabled);

        // 另一条实体路径停用（模拟后台保存），随后清缓存
        var entity = AppCredential.FindByAppKey(appKey);
        Assert.NotNull(entity);
        entity.Enabled = false;
        entity.Update();
        _store.Clear();

        var second = await _store.FindByAppKeyAsync(appKey);
        Assert.NotNull(second);
        Assert.False(second.Enabled);
    }

    [Fact(DisplayName = "凭据缓存_不存在的AppKey也缓存_新增后清缓存立即可查")]
    public async Task NegativeCache_InvalidatedAfterInsert()
    {
        var appKey = NewKey("neg");
        var deviceId = "FBOX-N-" + Guid.NewGuid().ToString("N")[..8];

        // 第一次查询空结果也会进缓存
        Assert.Null(await _store.FindByAppKeyAsync(appKey));

        new AppCredential { AppKey = appKey, AppSecret = "s2", DeviceId = deviceId, Enabled = true }.Insert();

        // TTL 内仍命中空结果缓存，证明缓存确实生效
        Assert.Null(await _store.FindByAppKeyAsync(appKey));

        _store.Invalidate(appKey);

        var found = await _store.FindByAppKeyAsync(appKey);
        Assert.NotNull(found);
        Assert.Equal(deviceId, found.DeviceId);
        Assert.Equal("s2", found.AppSecret);
    }

    [Fact(DisplayName = "凭据管理_后台新增修改删除钩子均已重写")]
    public void AppCredentialController_OverridesMutationHooks()
    {
        // 钩子内部要调 base.OnInsert/OnUpdate/OnDelete，依赖 MVC 请求上下文无法在单测里直接执行；
        // 这里钉住「三个钩子确实被本项目控制器重写过」，防止日后被删回默认实现导致缓存永不失效。
        foreach (var name in new[] { "OnInsert", "OnUpdate", "OnDelete" })
        {
            var method = typeof(AppCredentialController).GetMethod(name, BindingFlags.Instance | BindingFlags.NonPublic);
            Assert.NotNull(method);
            Assert.Equal(typeof(AppCredentialController), method.DeclaringType);
        }
    }
}

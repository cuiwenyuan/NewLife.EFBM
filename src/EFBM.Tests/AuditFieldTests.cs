using EFBM.Core;
using EFBM.Data.Audit;
using EFBM.Data.Entities;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>业务表审计字段规范落地测试：填充 / 更新 / 无上下文 / device 身份 / 全表接入 / IP 归一化。</summary>
/// <remarks>
/// 用真实 SQLite 走实体 OnInsert / OnUpdate 钩子，验证审计列真的落库而不只是内存值。
/// 与 <see cref="PersistPipelineTests"/> 同属 sqlite collection：DAL.AddConnStr 覆盖同名连接，必须串行。
/// </remarks>
[Collection("sqlite")]
public sealed class AuditFieldTests
{
    private static readonly String _dbFile = TempSqlite.CreatePath("efbm-audit");

    public AuditFieldTests()
    {
        DAL.AddConnStr("EFBM", ConnectionStringTuning.Normalize($"Data Source={_dbFile};Provider=SQLite"), null, "SQLite");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        DAL.Create("EFBM").CheckTables();
    }

    [Fact(DisplayName = "审计_插入时_创建与更新四列同值且非空")]
    public void Insert_FillsCreateAndUpdateSameValues()
    {
        using var _ = AuditContext.Push(new AuditUser(7, "运维甲", "192.168.1.10"));

        var device = new Device { DeviceId = $"AUDIT-{Guid.NewGuid():N}", Name = "测试" };
        device.Insert();

        Assert.Equal(7, device.CreateUserId);
        Assert.Equal("运维甲", device.CreateUserName);
        Assert.Equal("192.168.1.10", device.CreateIP);
        Assert.NotEqual(default, device.CreateTime);
        Assert.Equal(device.CreateUserId, device.UpdateUserId);
        Assert.Equal(device.CreateUserName, device.UpdateUserName);
        Assert.Equal(device.CreateTime, device.UpdateTime);
        Assert.Equal(device.CreateIP, device.UpdateIP);
    }

    [Fact(DisplayName = "审计_更新时_创建侧不变且更新侧刷新")]
    public async Task Update_KeepsCreateSide_RefreshesUpdateSide()
    {
        var deviceId = $"AUDIT-U-{Guid.NewGuid():N}";
        Device device;
        using (AuditContext.Push(new AuditUser(1, "创建人", "10.0.0.1")))
        {
            device = new Device { DeviceId = deviceId, Name = "原名" };
            device.Insert();
        }

        var createdTime = device.CreateTime;
        var createdUser = device.CreateUserName;
        await Task.Delay(5);

        using (AuditContext.Push(new AuditUser(2, "修改人", "10.0.0.2")))
        {
            device.Name = "改名";
            device.Update();
        }

        var found = Device.Find(Device._.DeviceId == deviceId);
        Assert.NotNull(found);
        Assert.Equal(createdTime, found.CreateTime);
        Assert.Equal(createdUser, found.CreateUserName);
        Assert.Equal(1, found.CreateUserId);
        Assert.Equal("10.0.0.1", found.CreateIP);
        Assert.Equal(2, found.UpdateUserId);
        Assert.Equal("修改人", found.UpdateUserName);
        Assert.Equal("10.0.0.2", found.UpdateIP);
    }

    [Fact(DisplayName = "审计_无上下文_回落system身份")]
    public void NoContext_FallsBackToSystem()
    {
        var device = new Device { DeviceId = $"AUDIT-S-{Guid.NewGuid():N}", Name = "系统写入" };
        device.Insert();

        Assert.Equal(0, device.CreateUserId);
        Assert.Equal("system", device.CreateUserName);
        Assert.Equal(String.Empty, device.CreateIP);
    }

    [Fact(DisplayName = "审计_device身份_写入device前缀与来源IP")]
    public void DeviceIdentity_RecordsDevicePrefix()
    {
        using var _ = AuditContext.PushDevice("FBOX-A01", "::1");

        var device = new Device { DeviceId = $"AUDIT-D-{Guid.NewGuid():N}", Name = "设备写入" };
        device.Insert();

        Assert.Equal("device:FBOX-A01", device.CreateUserName);
        Assert.Equal("127.0.0.1", device.CreateIP);
    }

    [Fact(DisplayName = "审计_插入时显式赋值_不被覆盖")]
    public void Insert_RespectsExplicitValues()
    {
        using var _ = AuditContext.Push(new AuditUser(9, "上下文用户", "1.1.1.1"));

        var explicitTime = new DateTime(2020, 1, 2, 3, 4, 5);
        var device = new Device
        {
            DeviceId = $"AUDIT-E-{Guid.NewGuid():N}",
            Name = "显式值",
            CreateUserName = "导入用户",
            CreateTime = explicitTime,
        };
        device.Insert();

        Assert.Equal("导入用户", device.CreateUserName);
        Assert.Equal(explicitTime, device.CreateTime);
    }

    [Fact(DisplayName = "审计_全部12张业务表_均重写OnInsert与OnUpdate")]
    public void AllEntities_OverrideAuditHooks()
    {
        var entityTypes = typeof(Device).Assembly.GetTypes()
            .Where(t => !t.IsAbstract && !t.IsInterface && typeof(IEntity).IsAssignableFrom(t))
            .ToArray();

        Assert.Equal(12, entityTypes.Length);

        foreach (var type in entityTypes)
        {
            var onInsert = type.GetMethod("OnInsert", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
            var onUpdate = type.GetMethod("OnUpdate", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
            Assert.NotNull(onInsert);
            Assert.NotNull(onUpdate);
            Assert.Equal(typeof(Int32), onInsert.ReturnType);
            Assert.Equal(typeof(Int32), onUpdate.ReturnType);
        }
    }

    [Theory(DisplayName = "审计_IP归一化_回环与映射地址")]
    [InlineData("::1", "127.0.0.1")]
    [InlineData("::ffff:192.168.1.5", "192.168.1.5")]
    [InlineData("10.0.0.9", "10.0.0.9")]
    [InlineData(null, "")]
    [InlineData("", "")]
    public void NormalizeIp_VariousForms(String raw, String expected)
        => Assert.Equal(expected, AuditUser.NormalizeIp(raw));
}

using System.Data;
using EFBM.Core;
using EFBM.Data.Entities;
using EFBM.Web.Services;
using XCode;
using XCode.DataAccessLayer;

namespace EFBM.Tests;

/// <summary>本机 MySQL 可用性探测：不可用时把集成测试标记为跳过，而不是让整个测试套件变红。</summary>
/// <remarks>
/// 本机 MySQL 8 默认 3306、root 无密码（开发约定），efbm 账号只有业务库权限。
/// 可用环境变量 EFBM_TEST_MYSQL_ADMIN / EFBM_TEST_MYSQL_APP 覆盖，便于 CI service 容器接入。
/// </remarks>
internal static class MySqlProbe
{
    /// <summary>建库 / 删库用的管理连接串。</summary>
    public static String AdminConn => Environment.GetEnvironmentVariable("EFBM_TEST_MYSQL_ADMIN")
        ?? "Server=127.0.0.1;Port=3306;Database=mysql;Uid=root;Pwd=;Provider=MySql";

    /// <summary>业务连接串模板，{0} 为临时库名。</summary>
    public static String AppConnTemplate => Environment.GetEnvironmentVariable("EFBM_TEST_MYSQL_APP")
        ?? "Server=127.0.0.1;Port=3306;Database={0};Uid=efbm;Pwd=Efbm@2026dev;Provider=MySql";

    private static readonly Lazy<Boolean> _available = new(Detect);

    public static Boolean Available => _available.Value;

    /// <summary>探测失败的原因。跳过时带进 Skip 说明，避免「为什么跳过」只能靠猜。</summary>
    public static String LastError { get; private set; }

    private static Boolean Detect()
    {
        try
        {
            DAL.AddConnStr("EFBM_MySqlProbe", AdminConn, null, "MySql");
            return DAL.Create("EFBM_MySqlProbe").ExecuteScalar<Int32>("SELECT 1", CommandType.Text, null) == 1;
        }
        catch (Exception ex)
        {
            LastError = ex.GetBaseException().Message;
            return false;
        }
    }
}

/// <summary>需要真实 MySQL 的测试：没有 MySQL 时自动跳过并说明原因。</summary>
public sealed class MySqlFactAttribute : FactAttribute
{
    public MySqlFactAttribute()
    {
        if (!MySqlProbe.Available)
            Skip = $"本机没有可用的 MySQL（默认 127.0.0.1:3306），跳过该集成测试：{MySqlProbe.LastError ?? "未知原因"}";
    }
}

/// <summary>MySQL 方言矩阵（TST-2a）：空库自动建表、审计默认值、缺列自动补齐。</summary>
/// <remarks>
/// 每个用例建独立临时库、结束即删，不碰现有开发库。与 sqlite collection 串行共用 "EFBM" 连接名，
/// 避免 DAL.AddConnStr 在并行测试间互相覆盖。补列用例用 DAL.SetTables 强制重检，绕开进程级表结构缓存。
/// </remarks>
[Collection("sqlite")]
public sealed class MySqlIntegrationTests : IDisposable
{
    private readonly String _db = $"efbm_mysqltest_{Guid.NewGuid():N}"[..28];
    private readonly DAL _dal;

    public MySqlIntegrationTests()
    {
        var admin = DAL.Create("EFBM_MySqlProbe");
        // CI 的 MySQL service 只有 root，没有预置 efbm；测试自己幂等建账号，本机已存在也不受影响
        admin.Execute("CREATE USER IF NOT EXISTS 'efbm'@'localhost' IDENTIFIED BY 'Efbm@2026dev'");
        admin.Execute("CREATE USER IF NOT EXISTS 'efbm'@'%' IDENTIFIED BY 'Efbm@2026dev'");
        admin.Execute($"CREATE DATABASE `{_db}` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci");
        admin.Execute($"GRANT ALL ON `{_db}`.* TO 'efbm'@'localhost'");
        admin.Execute($"GRANT ALL ON `{_db}`.* TO 'efbm'@'%'");

        DAL.AddConnStr("EFBM", String.Format(MySqlProbe.AppConnTemplate, _db), null, "MySql");
        XCodeSetting.Current.Migration = Migration.On;
        XCodeSetting.Current.ShowSQL = false;
        _dal = DAL.Create("EFBM");

        // XCode 的建表是**异步**的：CheckTables 只把任务排进队列就返回，紧接着执行 SQL 会撞
        // 「Table 'efbm_mysqltest_xxx.device' doesn't exist」。Windows 本机因为够快没暴露，
        // Linux runner 上 3 个用例必现。与 Program.cs 同一套做法：先逐个触发实体反向工程
        // （实体静态构造未触发时 InitConnection 拿到的是空清单，一张表都不建），再轮询到表可查。
        InitEntities();
        _dal.CheckTables();
        WaitTables(12, TimeSpan.FromSeconds(30));
    }

    /// <summary>主动触发 12 个实体的反向工程。</summary>
    private static void InitEntities()
    {
        foreach (var type in typeof(Device).Assembly.GetTypes())
        {
            if (type.IsAbstract || type.IsInterface || !typeof(IEntity).IsAssignableFrom(type)) continue;

            EntityFactory.InitEntity(type);
        }
    }

    /// <summary>轮询 information_schema 直到期望的表数真正可查。</summary>
    /// <param name="expected">期望表数。</param>
    /// <param name="timeout">最长等待时间。</param>
    private void WaitTables(Int32 expected, TimeSpan timeout)
    {
        var deadline = DateTime.UtcNow + timeout;
        while (DateTime.UtcNow < deadline)
        {
            if (TableCount() >= expected) return;
            Thread.Sleep(200);
        }

        throw new InvalidOperationException($"MySQL 建表超时：{_db} 在 {timeout.TotalSeconds} 秒内只建出 {TableCount()} / {expected} 张表");
    }

    /// <summary>当前库里已有的表数。</summary>
    private Int64 TableCount() => _dal.ExecuteScalar<Int64>(
        $"SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='{_db}'", CommandType.Text, null);

    public void Dispose()
    {
        try
        {
            DAL.Create("EFBM_MySqlProbe").Execute($"DROP DATABASE IF EXISTS `{_db}`");
        }
        catch (Exception)
        {
            // 清理失败不掩盖测试结论；残留临时库由运维按 efbm_mysqltest_ 前缀识别
        }
    }

    private Int64 Count(String where)
        => _dal.ExecuteScalar<Int64>($"SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='{_db}' AND {where}",
            CommandType.Text, null);

    /// <summary>设备表物理名。</summary>
    /// <remarks>
    /// 必须从实体元数据取，不能写死小写：Model.xml 里是 <c>Device</c>（PascalCase），
    /// Windows 的 MySQL <c>lower_case_table_names=1</c> 会把表落成小写，所以本机写
    /// <c>device</c> 也能跑；Linux 默认 <c>=0</c>，表就叫 <c>Device</c>，小写引用直接报
    /// 「Table doesn't exist」——这是 CI 上一挂三个用例的真正原因。
    /// </remarks>
    private static String DeviceTable => Device.Meta.Table.DataTable.TableName;

    /// <summary>原始报文表物理名，同样取自实体元数据。</summary>
    private static String RawTable => DeviceEventRaw.Meta.Table.DataTable.TableName;

    [MySqlFact(DisplayName = "MySQL矩阵_空库自动建表_十二表主键与审计字段齐全")]
    public void AutoCreate_AllTablesWithIdentityAndAuditColumns()
    {
        var tables = _dal.ExecuteScalar<Int64>(
            $"SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='{_db}'", CommandType.Text, null);
        Assert.Equal(12, tables);

        Assert.Equal(12, Count("COLUMN_NAME='Id' AND EXTRA LIKE '%auto_increment%'"));

        // 每表 12 个非主键规范列（Enable/SortCode/Deleted + 9 个创建/更新审计列）
        Assert.Equal(12 * 12, Count("COLUMN_NAME IN ('Enable','Enabled','SortCode','Deleted','CreateUserId','CreateUserName','CreateTime','CreateIP','UpdateUserId','UpdateUserName','UpdateTime','UpdateIP')"));

        Assert.Equal(12, Count("COLUMN_NAME='Id' AND COLUMN_TYPE='bigint' AND IS_NULLABLE='NO'"));
    }

    [MySqlFact(DisplayName = "MySQL矩阵_裸SQL插入时_数据库默认值与NOT NULL约束生效")]
    public void RawInsert_UsesDatabaseDefaults()
    {
        // 用裸 SQL 验证数据库第二道防线；实体插入时 XCode 会显式写 bool 默认 false，
        // 不会落到 Enable 的数据库默认 true，这是 XCode 行为而非 DDL 缺陷。
        var deviceId = $"MYSQL-{Guid.NewGuid():N}"[..20];
        _dal.Execute($"INSERT INTO {DeviceTable} (DeviceId,Name,CreateTime,UpdateTime) VALUES ('{deviceId}','矩阵测试',NOW(),NOW())");

        var row = _dal.ExecuteScalar<String>(
            $"SELECT CONCAT(Enable,'|',Deleted,'|',SortCode,'|',CreateUserName,'|',CreateIP) FROM {DeviceTable} WHERE DeviceId='{deviceId}'",
            CommandType.Text, null);

        Assert.StartsWith("1|0|0|system|", row);
    }

    [MySqlFact(DisplayName = "MySQL矩阵_字段回填_补进ExtJson且不改原始报文")]
    public async Task Backfill_MergesFromRawWithoutTouchingRawJson()
    {
        var tag = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
        var eventName = "ORDER_COMPLETED_" + tag;

        new FieldDict
        {
            Event = eventName,
            FieldName = "boxType",
            DisplayName = "盒型",
            JsonType = "String",
            Solidified = true,
        }.Insert();

        var dataJson = "{\"boxType\":\"A7\",\"operator\":\"不登记\"}";
        var time = DateTime.Now;
        var raw = new DeviceEventRaw
        {
            EventKey = Guid.NewGuid().ToString("N"),
            MessageId = Guid.NewGuid().ToString("D"),
            StreamId = "1-0",
            Event = eventName,
            DeviceId = "FBOX-MySQL-" + tag,
            EventTimeRaw = time.ToString("yyyy-MM-ddTHH:mm:sszzz"),
            EventTime = time,
            RawJson = "{\"event\":\"" + eventName + "\",\"data\":" + dataJson + "}",
            DataJson = dataJson,
            ExtJson = "{}",
            ParseVersion = EfbmDefaults.ParseVersion,
            SourceIp = "127.0.0.1",
            ReceivedAt = time,
            ProcessStatus = RawProcessStatus.Persisted,
            PersistedAt = time,
        };
        raw.Insert();

        var result = await new FieldBackfillService().BackfillAsync(new BackfillRequest { Event = eventName }, "mysql-matrix");

        Assert.True(result.Success);
        Assert.Equal(1, result.Updated);

        // 直查库绕开 XCode 进程级实体缓存（各测试库 Id 都从 1 开始，FindById 会串档）
        var ext = _dal.ExecuteScalar<String>($"SELECT ExtJson FROM {RawTable} WHERE Id={raw.Id}", CommandType.Text, null);
        var rawJson = _dal.ExecuteScalar<String>($"SELECT RawJson FROM {RawTable} WHERE Id={raw.Id}", CommandType.Text, null);

        Assert.Contains("boxType", ext);
        Assert.Contains("A7", ext);
        Assert.DoesNotContain("operator", ext);
        Assert.Equal(raw.RawJson, rawJson);
    }

    [MySqlFact(DisplayName = "MySQL矩阵_缺列时_强制重检自动补齐规范字段")]
    public void MissingColumn_IsAddedBySetTables()
    {
        _dal.Execute($"ALTER TABLE {DeviceTable} DROP COLUMN SortCode");
        Assert.Equal(0, Count($"TABLE_NAME='{DeviceTable}' AND COLUMN_NAME='SortCode'"));

        _dal.SetTables(Device.Meta.Table.DataTable);

        Assert.Equal(1, Count($"TABLE_NAME='{DeviceTable}' AND COLUMN_NAME='SortCode'"));
    }
}

using System.Xml.Linq;

namespace EFBM.Tests;

/// <summary>XCode 模型文件的结构测试：保证 12 张实体、连接名、唯一索引与扩展字段不被误删。</summary>
public class ModelXmlTests
{
    private static readonly XNamespace Ns = "https://newlifex.com/Model202509.xsd";
    private static readonly XDocument Doc = XDocument.Load(RepoPaths.Find("src/EFBM.Data/Model.xml"));

    private static XElement Table(String name) =>
        Doc.Descendants(Ns + "Table").First(e => (String)e.Attribute("Name") == name);

    private static String[] Columns(String table) =>
        Table(table).Descendants(Ns + "Column").Select(e => (String)e.Attribute("Name")).ToArray();

    private static String[] UniqueIndexes(String table) =>
        Table(table).Descendants(Ns + "Index")
            .Where(e => String.Equals((String)e.Attribute("Unique"), "True", StringComparison.OrdinalIgnoreCase))
            .Select(e => (String)e.Attribute("Columns")).ToArray();

    [Fact(DisplayName = "模型_恰含十二张表")]
    public void Model_HasExactlyTwelveTables()
    {
        var names = Doc.Descendants(Ns + "Table").Select(e => (String)e.Attribute("Name")).ToArray();

        Assert.Equal(12, names.Length);
        Assert.Equal(new[]
        {
            "Device", "AppCredential", "DeviceEventRaw", "ProductionRecord", "WorkOrder",
            "DeviceStatusLog", "FaultRecord", "DeadLetter", "LocalQueueFallback", "StatusDict", "FieldDict",
            "ConsumerGroup",
        }, names);
    }

    [Fact(DisplayName = "模型_选项使用EFBM连接与实体命名空间")]
    public void Option_UsesEfbmConnectionAndEntityNamespace()
    {
        var option = Doc.Root.Element(Ns + "Option");

        Assert.Equal("EFBM", (String)option.Element(Ns + "ConnName"));
        Assert.Equal("EFBM.Data.Entities", (String)option.Element(Ns + "Namespace"));
        Assert.Equal(@".\Entities\", (String)option.Element(Ns + "Output"));
    }

    [Theory(DisplayName = "模型_必需唯一索引_全部声明")]
    [InlineData("Device", "DeviceId")]
    [InlineData("AppCredential", "AppKey")]
    [InlineData("DeviceEventRaw", "EventKey")]
    [InlineData("ProductionRecord", "EventKey")]
    [InlineData("WorkOrder", "OrderId")]
    [InlineData("StatusDict", "StatusCode")]
    [InlineData("ConsumerGroup", "Name")]
    public void RequiredUniqueIndexes_AreDeclared(String table, String column)
    {
        Assert.Contains(column, UniqueIndexes(table));
    }

    [Fact(DisplayName = "模型_凭据与设备一对一")]
    public void AppCredential_BindsOneDevice()
    {
        Assert.Contains("DeviceId", UniqueIndexes("AppCredential"));
    }

    [Fact(DisplayName = "模型_全部业务表主键统一Int64自增Id")]
    public void AllTables_PrimaryKey_IsIdentityInt64Id()
    {
        // 审计字段规范要求主键铁律：全部业务表统一自增整数 Id。
        foreach (var table in Doc.Descendants(Ns + "Table"))
        {
            var id = table.Descendants(Ns + "Column").First(e => (String)e.Attribute("Name") == "Id");
            Assert.Equal("Int64", (String)id.Attribute("DataType"));
            Assert.Equal("True", (String)id.Attribute("Identity"));
            Assert.Equal("True", (String)id.Attribute("PrimaryKey"));
            Assert.Null((String)id.Attribute("DataScale"));
        }
    }

    [Fact(DisplayName = "模型_全部业务表齐备13个规范字段")]
    public void AllTables_HaveAuditColumns()
    {
        var required = new[]
        {
            "Id", "Enable", "SortCode", "Deleted", "Enabled",
            "CreateUserId", "CreateUserName", "CreateTime", "CreateIP",
            "UpdateUserId", "UpdateUserName", "UpdateTime", "UpdateIP",
        };

        foreach (var table in Doc.Descendants(Ns + "Table"))
        {
            var columns = table.Descendants(Ns + "Column").Select(e => (String)e.Attribute("Name")).ToArray();
            foreach (var column in required)
                Assert.Contains(column, columns);
        }
    }

    [Fact(DisplayName = "模型_原始报文_保留全文与人工处理字段")]
    public void RawTable_KeepsFullTextAndManualHandlingFields()
    {
        var columns = Columns("DeviceEventRaw");

        foreach (var name in new[] { "RawJson", "DataJson", "ExtJson", "UnknownFields", "ParseVersion", "ParseWarning", "StreamId", "RepeatCount", "HandleStatus", "HandleRemark", "HandleBy", "HandleAt" })
            Assert.Contains(name, columns);
    }

    [Fact(DisplayName = "模型_聚合表_带ExtJson与ParseVersion")]
    public void AggregateTables_CarryExtJsonAndParseVersion()
    {
        foreach (var table in new[] { "ProductionRecord", "WorkOrder", "DeviceStatusLog", "FaultRecord" })
        {
            var columns = Columns(table);
            Assert.Contains("ExtJson", columns);
            Assert.Contains("ParseVersion", columns);
        }
    }
}

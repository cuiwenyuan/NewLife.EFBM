using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Runtime.Serialization;
using System.Web.Script.Serialization;
using System.Xml.Serialization;
using NewLife;
using NewLife.Data;
using XCode;
using XCode.Cache;
using XCode.Configuration;
using XCode.DataAccessLayer;

namespace EFBM.Data.Entities;

/// <summary>逐件完成明细</summary>
[Serializable]
[DataObject]
[Description("逐件完成明细")]
[BindIndex("IU_ProductionRecord_EventKey", true, "EventKey")]
[BindIndex("IX_ProductionRecord_OrderId_EventTime", false, "OrderId,EventTime")]
[BindIndex("IX_ProductionRecord_DeviceId_EventTime", false, "DeviceId,EventTime")]
[BindTable("ProductionRecord", Description = "逐件完成明细", ConnName = "EFBM", DbType = DatabaseType.None)]
public partial class ProductionRecord
{
    #region 属性
    private Int64 _Id;
    /// <summary>编号</summary>
    [DisplayName("编号")]
    [Description("编号")]
    [DataObjectField(true, true, false, 0)]
    [BindColumn("Id", "编号", "")]
    public Int64 Id { get => _Id; set { if (OnPropertyChanging("Id", value)) { _Id = value; OnPropertyChanged("Id"); } } }

    private String _EventKey;
    /// <summary>幂等键。分片内唯一</summary>
    [DisplayName("幂等键")]
    [Description("幂等键。分片内唯一")]
    [DataObjectField(false, false, true, 64)]
    [BindColumn("EventKey", "幂等键。分片内唯一", "", Master = true)]
    public String EventKey { get => _EventKey; set { if (OnPropertyChanging("EventKey", value)) { _EventKey = value; OnPropertyChanged("EventKey"); } } }

    private String _MessageId;
    /// <summary>消息追踪 ID</summary>
    [DisplayName("消息追踪ID")]
    [Description("消息追踪 ID")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("MessageId", "消息追踪 ID", "")]
    public String MessageId { get => _MessageId; set { if (OnPropertyChanging("MessageId", value)) { _MessageId = value; OnPropertyChanged("MessageId"); } } }

    private String _OrderId;
    /// <summary>工单号</summary>
    [DisplayName("工单号")]
    [Description("工单号")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("OrderId", "工单号", "")]
    public String OrderId { get => _OrderId; set { if (OnPropertyChanging("OrderId", value)) { _OrderId = value; OnPropertyChanged("OrderId"); } } }

    private String _BoxId;
    /// <summary>盒型或盒号原值，不推断语义</summary>
    [DisplayName("盒型或盒号原值")]
    [Description("盒型或盒号原值，不推断语义")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("BoxId", "盒型或盒号原值，不推断语义", "")]
    public String BoxId { get => _BoxId; set { if (OnPropertyChanging("BoxId", value)) { _BoxId = value; OnPropertyChanged("BoxId"); } } }

    private String _DeviceId;
    /// <summary>设备编号</summary>
    [DisplayName("设备编号")]
    [Description("设备编号")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("DeviceId", "设备编号", "")]
    public String DeviceId { get => _DeviceId; set { if (OnPropertyChanging("DeviceId", value)) { _DeviceId = value; OnPropertyChanged("DeviceId"); } } }

    private Boolean _IsPiece;
    /// <summary>是否逐件完成事件</summary>
    [DisplayName("是否逐件完成事件")]
    [Description("是否逐件完成事件")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("IsPiece", "是否逐件完成事件", "")]
    public Boolean IsPiece { get => _IsPiece; set { if (OnPropertyChanging("IsPiece", value)) { _IsPiece = value; OnPropertyChanged("IsPiece"); } } }

    private Int32 _PlanQty;
    /// <summary>计划数量</summary>
    [DisplayName("计划数量")]
    [Description("计划数量")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("PlanQty", "计划数量", "")]
    public Int32 PlanQty { get => _PlanQty; set { if (OnPropertyChanging("PlanQty", value)) { _PlanQty = value; OnPropertyChanged("PlanQty"); } } }

    private Int32 _CompletedQty;
    /// <summary>累计完成数。按取大收敛</summary>
    [DisplayName("累计完成数")]
    [Description("累计完成数。按取大收敛")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("CompletedQty", "累计完成数。按取大收敛", "")]
    public Int32 CompletedQty { get => _CompletedQty; set { if (OnPropertyChanging("CompletedQty", value)) { _CompletedQty = value; OnPropertyChanged("CompletedQty"); } } }

    private DateTime _EventTime;
    /// <summary>设备侧事件时间 UTC</summary>
    [DisplayName("设备侧事件时间UTC")]
    [Description("设备侧事件时间 UTC")]
    [DataObjectField(false, false, true, 0)]
    [BindColumn("EventTime", "设备侧事件时间 UTC", "")]
    public DateTime EventTime { get => _EventTime; set { if (OnPropertyChanging("EventTime", value)) { _EventTime = value; OnPropertyChanged("EventTime"); } } }

    private String _ExtJson;
    /// <summary>扩展字段 JSON</summary>
    [DisplayName("扩展字段JSON")]
    [Description("扩展字段 JSON")]
    [DataObjectField(false, false, true, -1)]
    [BindColumn("ExtJson", "扩展字段 JSON", "")]
    public String ExtJson { get => _ExtJson; set { if (OnPropertyChanging("ExtJson", value)) { _ExtJson = value; OnPropertyChanged("ExtJson"); } } }

    private String _ParseVersion;
    /// <summary>解析版本</summary>
    [DisplayName("解析版本")]
    [Description("解析版本")]
    [DataObjectField(false, false, true, 20)]
    [BindColumn("ParseVersion", "解析版本", "")]
    public String ParseVersion { get => _ParseVersion; set { if (OnPropertyChanging("ParseVersion", value)) { _ParseVersion = value; OnPropertyChanged("ParseVersion"); } } }

    private Boolean _Enable;
    /// <summary>启用。业务启停标志，独立于Enabled</summary>
    [DisplayName("启用")]
    [Description("启用。业务启停标志，独立于Enabled")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("Enable", "启用。业务启停标志，独立于Enabled", "", DefaultValue = "true")]
    public Boolean Enable { get => _Enable; set { if (OnPropertyChanging("Enable", value)) { _Enable = value; OnPropertyChanged("Enable"); } } }

    private Boolean _Enabled;
    /// <summary>是否启用。框架兼容字段，独立于Enable</summary>
    [DisplayName("是否启用")]
    [Description("是否启用。框架兼容字段，独立于Enable")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("Enabled", "是否启用。框架兼容字段，独立于Enable", "", DefaultValue = "true")]
    public Boolean Enabled { get => _Enabled; set { if (OnPropertyChanging("Enabled", value)) { _Enabled = value; OnPropertyChanged("Enabled"); } } }

    private Int64 _SortCode;
    /// <summary>排序编号</summary>
    [DisplayName("排序编号")]
    [Description("排序编号")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("SortCode", "排序编号", "", DefaultValue = "0")]
    public Int64 SortCode { get => _SortCode; set { if (OnPropertyChanging("SortCode", value)) { _SortCode = value; OnPropertyChanged("SortCode"); } } }

    private Byte _Deleted;
    /// <summary>是否删除</summary>
    [DisplayName("是否删除")]
    [Description("是否删除")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("Deleted", "是否删除", "", DefaultValue = "0")]
    public Byte Deleted { get => _Deleted; set { if (OnPropertyChanging("Deleted", value)) { _Deleted = value; OnPropertyChanged("Deleted"); } } }

    private Int64 _CreateUserId;
    /// <summary>创建用户编号。0表示系统或匿名写入</summary>
    [DisplayName("创建用户编号")]
    [Description("创建用户编号。0表示系统或匿名写入")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("CreateUserId", "创建用户编号。0表示系统或匿名写入", "", DefaultValue = "0")]
    public Int64 CreateUserId { get => _CreateUserId; set { if (OnPropertyChanging("CreateUserId", value)) { _CreateUserId = value; OnPropertyChanged("CreateUserId"); } } }

    private String _CreateUserName;
    /// <summary>创建用户名称。冗余存储，保留当时操作人名称</summary>
    [DisplayName("创建用户名称")]
    [Description("创建用户名称。冗余存储，保留当时操作人名称")]
    [DataObjectField(false, false, false, 50)]
    [BindColumn("CreateUserName", "创建用户名称。冗余存储，保留当时操作人名称", "", DefaultValue = "'system'")]
    public String CreateUserName { get => _CreateUserName; set { if (OnPropertyChanging("CreateUserName", value)) { _CreateUserName = value; OnPropertyChanged("CreateUserName"); } } }

    private DateTime _CreateTime;
    /// <summary>创建时间。由审计层显式填充</summary>
    [Category("扩展")]
    [DisplayName("创建时间")]
    [Description("创建时间。由审计层显式填充")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("CreateTime", "创建时间。由审计层显式填充", "")]
    public DateTime CreateTime { get => _CreateTime; set { if (OnPropertyChanging("CreateTime", value)) { _CreateTime = value; OnPropertyChanged("CreateTime"); } } }

    private String _CreateIP;
    /// <summary>创建地址</summary>
    [Category("扩展")]
    [DisplayName("创建地址")]
    [Description("创建地址")]
    [DataObjectField(false, false, false, 50)]
    [BindColumn("CreateIP", "创建地址", "", DefaultValue = "''")]
    public String CreateIP { get => _CreateIP; set { if (OnPropertyChanging("CreateIP", value)) { _CreateIP = value; OnPropertyChanged("CreateIP"); } } }

    private Int64 _UpdateUserId;
    /// <summary>更新用户编号</summary>
    [DisplayName("更新用户编号")]
    [Description("更新用户编号")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("UpdateUserId", "更新用户编号", "", DefaultValue = "0")]
    public Int64 UpdateUserId { get => _UpdateUserId; set { if (OnPropertyChanging("UpdateUserId", value)) { _UpdateUserId = value; OnPropertyChanged("UpdateUserId"); } } }

    private String _UpdateUserName;
    /// <summary>更新用户名称</summary>
    [DisplayName("更新用户名称")]
    [Description("更新用户名称")]
    [DataObjectField(false, false, false, 50)]
    [BindColumn("UpdateUserName", "更新用户名称", "", DefaultValue = "'system'")]
    public String UpdateUserName { get => _UpdateUserName; set { if (OnPropertyChanging("UpdateUserName", value)) { _UpdateUserName = value; OnPropertyChanged("UpdateUserName"); } } }

    private DateTime _UpdateTime;
    /// <summary>更新时间。由审计层显式填充</summary>
    [Category("扩展")]
    [DisplayName("更新时间")]
    [Description("更新时间。由审计层显式填充")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("UpdateTime", "更新时间。由审计层显式填充", "")]
    public DateTime UpdateTime { get => _UpdateTime; set { if (OnPropertyChanging("UpdateTime", value)) { _UpdateTime = value; OnPropertyChanged("UpdateTime"); } } }

    private String _UpdateIP;
    /// <summary>更新地址</summary>
    [Category("扩展")]
    [DisplayName("更新地址")]
    [Description("更新地址")]
    [DataObjectField(false, false, false, 50)]
    [BindColumn("UpdateIP", "更新地址", "", DefaultValue = "''")]
    public String UpdateIP { get => _UpdateIP; set { if (OnPropertyChanging("UpdateIP", value)) { _UpdateIP = value; OnPropertyChanged("UpdateIP"); } } }
    #endregion

    #region 获取/设置 字段值
    /// <summary>获取/设置 字段值</summary>
    /// <param name="name">字段名</param>
    /// <returns></returns>
    public override Object this[String name]
    {
        get => name switch
        {
            "Id" => _Id,
            "EventKey" => _EventKey,
            "MessageId" => _MessageId,
            "OrderId" => _OrderId,
            "BoxId" => _BoxId,
            "DeviceId" => _DeviceId,
            "IsPiece" => _IsPiece,
            "PlanQty" => _PlanQty,
            "CompletedQty" => _CompletedQty,
            "EventTime" => _EventTime,
            "ExtJson" => _ExtJson,
            "ParseVersion" => _ParseVersion,
            "Enable" => _Enable,
            "Enabled" => _Enabled,
            "SortCode" => _SortCode,
            "Deleted" => _Deleted,
            "CreateUserId" => _CreateUserId,
            "CreateUserName" => _CreateUserName,
            "CreateTime" => _CreateTime,
            "CreateIP" => _CreateIP,
            "UpdateUserId" => _UpdateUserId,
            "UpdateUserName" => _UpdateUserName,
            "UpdateTime" => _UpdateTime,
            "UpdateIP" => _UpdateIP,
            _ => base[name]
        };
        set
        {
            switch (name)
            {
                case "Id": _Id = value.ToLong(); break;
                case "EventKey": _EventKey = Convert.ToString(value); break;
                case "MessageId": _MessageId = Convert.ToString(value); break;
                case "OrderId": _OrderId = Convert.ToString(value); break;
                case "BoxId": _BoxId = Convert.ToString(value); break;
                case "DeviceId": _DeviceId = Convert.ToString(value); break;
                case "IsPiece": _IsPiece = value.ToBoolean(); break;
                case "PlanQty": _PlanQty = value.ToInt(); break;
                case "CompletedQty": _CompletedQty = value.ToInt(); break;
                case "EventTime": _EventTime = value.ToDateTime(); break;
                case "ExtJson": _ExtJson = Convert.ToString(value); break;
                case "ParseVersion": _ParseVersion = Convert.ToString(value); break;
                case "Enable": _Enable = value.ToBoolean(); break;
                case "Enabled": _Enabled = value.ToBoolean(); break;
                case "SortCode": _SortCode = value.ToLong(); break;
                case "Deleted": _Deleted = Convert.ToByte(value); break;
                case "CreateUserId": _CreateUserId = value.ToLong(); break;
                case "CreateUserName": _CreateUserName = Convert.ToString(value); break;
                case "CreateTime": _CreateTime = value.ToDateTime(); break;
                case "CreateIP": _CreateIP = Convert.ToString(value); break;
                case "UpdateUserId": _UpdateUserId = value.ToLong(); break;
                case "UpdateUserName": _UpdateUserName = Convert.ToString(value); break;
                case "UpdateTime": _UpdateTime = value.ToDateTime(); break;
                case "UpdateIP": _UpdateIP = Convert.ToString(value); break;
                default: base[name] = value; break;
            }
        }
    }
    #endregion

    #region 关联映射
    #endregion

    #region 扩展查询
    /// <summary>根据编号查找</summary>
    /// <param name="id">编号</param>
    /// <returns>实体对象</returns>
    public static ProductionRecord FindById(Int64 id)
    {
        if (id < 0) return null;

        // 实体缓存
        if (Meta.Session.Count < 1000) return Meta.Cache.Find(e => e.Id == id);

        // 单对象缓存
        return Meta.SingleCache[id];

        //return Find(_.Id == id);
    }

    /// <summary>根据幂等键查找</summary>
    /// <param name="eventKey">幂等键</param>
    /// <returns>实体对象</returns>
    public static ProductionRecord FindByEventKey(String eventKey)
    {
        if (eventKey.IsNullOrEmpty()) return null;

        // 实体缓存
        if (Meta.Session.Count < 1000) return Meta.Cache.Find(e => e.EventKey.EqualIgnoreCase(eventKey));

        // 单对象缓存
        return Meta.SingleCache.GetItemWithSlaveKey(eventKey) as ProductionRecord;

        //return Find(_.EventKey == eventKey);
    }
    #endregion

    #region 高级查询
    /// <summary>高级查询</summary>
    /// <param name="orderId">工单号</param>
    /// <param name="deviceId">设备编号</param>
    /// <param name="isPiece">是否逐件完成事件</param>
    /// <param name="enabled">是否启用。框架兼容字段，独立于Enable</param>
    /// <param name="enable">启用。业务启停标志，独立于Enabled</param>
    /// <param name="start">设备侧事件时间UTC开始</param>
    /// <param name="end">设备侧事件时间UTC结束</param>
    /// <param name="key">关键字</param>
    /// <param name="page">分页参数信息。可携带统计和数据权限扩展查询等信息</param>
    /// <returns>实体列表</returns>
    public static IList<ProductionRecord> Search(String orderId, String deviceId, Boolean? isPiece, Boolean? enabled, Boolean? enable, DateTime start, DateTime end, String key, PageParameter page)
    {
        var exp = new WhereExpression();

        if (!orderId.IsNullOrEmpty()) exp &= _.OrderId == orderId;
        if (!deviceId.IsNullOrEmpty()) exp &= _.DeviceId == deviceId;
        if (isPiece != null) exp &= _.IsPiece == isPiece;
        if (enabled != null) exp &= _.Enabled == enabled;
        if (enable != null) exp &= _.Enable == enable;
        exp &= _.EventTime.Between(start, end);
        if (!key.IsNullOrEmpty()) exp &= SearchWhereByKeys(key);

        return FindAll(exp, page);
    }
    #endregion

    #region 字段名
    /// <summary>取得逐件完成明细字段信息的快捷方式</summary>
    public partial class _
    {
        /// <summary>编号</summary>
        public static readonly Field Id = FindByName("Id");

        /// <summary>幂等键。分片内唯一</summary>
        public static readonly Field EventKey = FindByName("EventKey");

        /// <summary>消息追踪 ID</summary>
        public static readonly Field MessageId = FindByName("MessageId");

        /// <summary>工单号</summary>
        public static readonly Field OrderId = FindByName("OrderId");

        /// <summary>盒型或盒号原值，不推断语义</summary>
        public static readonly Field BoxId = FindByName("BoxId");

        /// <summary>设备编号</summary>
        public static readonly Field DeviceId = FindByName("DeviceId");

        /// <summary>是否逐件完成事件</summary>
        public static readonly Field IsPiece = FindByName("IsPiece");

        /// <summary>计划数量</summary>
        public static readonly Field PlanQty = FindByName("PlanQty");

        /// <summary>累计完成数。按取大收敛</summary>
        public static readonly Field CompletedQty = FindByName("CompletedQty");

        /// <summary>设备侧事件时间 UTC</summary>
        public static readonly Field EventTime = FindByName("EventTime");

        /// <summary>扩展字段 JSON</summary>
        public static readonly Field ExtJson = FindByName("ExtJson");

        /// <summary>解析版本</summary>
        public static readonly Field ParseVersion = FindByName("ParseVersion");

        /// <summary>启用。业务启停标志，独立于Enabled</summary>
        public static readonly Field Enable = FindByName("Enable");

        /// <summary>是否启用。框架兼容字段，独立于Enable</summary>
        public static readonly Field Enabled = FindByName("Enabled");

        /// <summary>排序编号</summary>
        public static readonly Field SortCode = FindByName("SortCode");

        /// <summary>是否删除</summary>
        public static readonly Field Deleted = FindByName("Deleted");

        /// <summary>创建用户编号。0表示系统或匿名写入</summary>
        public static readonly Field CreateUserId = FindByName("CreateUserId");

        /// <summary>创建用户名称。冗余存储，保留当时操作人名称</summary>
        public static readonly Field CreateUserName = FindByName("CreateUserName");

        /// <summary>创建时间。由审计层显式填充</summary>
        public static readonly Field CreateTime = FindByName("CreateTime");

        /// <summary>创建地址</summary>
        public static readonly Field CreateIP = FindByName("CreateIP");

        /// <summary>更新用户编号</summary>
        public static readonly Field UpdateUserId = FindByName("UpdateUserId");

        /// <summary>更新用户名称</summary>
        public static readonly Field UpdateUserName = FindByName("UpdateUserName");

        /// <summary>更新时间。由审计层显式填充</summary>
        public static readonly Field UpdateTime = FindByName("UpdateTime");

        /// <summary>更新地址</summary>
        public static readonly Field UpdateIP = FindByName("UpdateIP");

        static Field FindByName(String name) => Meta.Table.FindByName(name);
    }

    /// <summary>取得逐件完成明细字段名称的快捷方式</summary>
    public partial class __
    {
        /// <summary>编号</summary>
        public const String Id = "Id";

        /// <summary>幂等键。分片内唯一</summary>
        public const String EventKey = "EventKey";

        /// <summary>消息追踪 ID</summary>
        public const String MessageId = "MessageId";

        /// <summary>工单号</summary>
        public const String OrderId = "OrderId";

        /// <summary>盒型或盒号原值，不推断语义</summary>
        public const String BoxId = "BoxId";

        /// <summary>设备编号</summary>
        public const String DeviceId = "DeviceId";

        /// <summary>是否逐件完成事件</summary>
        public const String IsPiece = "IsPiece";

        /// <summary>计划数量</summary>
        public const String PlanQty = "PlanQty";

        /// <summary>累计完成数。按取大收敛</summary>
        public const String CompletedQty = "CompletedQty";

        /// <summary>设备侧事件时间 UTC</summary>
        public const String EventTime = "EventTime";

        /// <summary>扩展字段 JSON</summary>
        public const String ExtJson = "ExtJson";

        /// <summary>解析版本</summary>
        public const String ParseVersion = "ParseVersion";

        /// <summary>启用。业务启停标志，独立于Enabled</summary>
        public const String Enable = "Enable";

        /// <summary>是否启用。框架兼容字段，独立于Enable</summary>
        public const String Enabled = "Enabled";

        /// <summary>排序编号</summary>
        public const String SortCode = "SortCode";

        /// <summary>是否删除</summary>
        public const String Deleted = "Deleted";

        /// <summary>创建用户编号。0表示系统或匿名写入</summary>
        public const String CreateUserId = "CreateUserId";

        /// <summary>创建用户名称。冗余存储，保留当时操作人名称</summary>
        public const String CreateUserName = "CreateUserName";

        /// <summary>创建时间。由审计层显式填充</summary>
        public const String CreateTime = "CreateTime";

        /// <summary>创建地址</summary>
        public const String CreateIP = "CreateIP";

        /// <summary>更新用户编号</summary>
        public const String UpdateUserId = "UpdateUserId";

        /// <summary>更新用户名称</summary>
        public const String UpdateUserName = "UpdateUserName";

        /// <summary>更新时间。由审计层显式填充</summary>
        public const String UpdateTime = "UpdateTime";

        /// <summary>更新地址</summary>
        public const String UpdateIP = "UpdateIP";
    }
    #endregion
}

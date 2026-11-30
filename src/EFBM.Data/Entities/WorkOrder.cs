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

/// <summary>工单</summary>
[Serializable]
[DataObject]
[Description("工单")]
[BindIndex("IU_WorkOrder_OrderId", true, "OrderId")]
[BindIndex("IX_WorkOrder_DeviceId_StartedAt", false, "DeviceId,StartedAt")]
[BindIndex("IX_WorkOrder_Status", false, "Status")]
[BindTable("WorkOrder", Description = "工单", ConnName = "EFBM", DbType = DatabaseType.None)]
public partial class WorkOrder
{
    #region 属性
    private Int64 _Id;
    /// <summary>编号</summary>
    [DisplayName("编号")]
    [Description("编号")]
    [DataObjectField(true, true, false, 0)]
    [BindColumn("Id", "编号", "")]
    public Int64 Id { get => _Id; set { if (OnPropertyChanging("Id", value)) { _Id = value; OnPropertyChanged("Id"); } } }

    private String _OrderId;
    /// <summary>工单号</summary>
    [DisplayName("工单号")]
    [Description("工单号")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("OrderId", "工单号", "", Master = true)]
    public String OrderId { get => _OrderId; set { if (OnPropertyChanging("OrderId", value)) { _OrderId = value; OnPropertyChanged("OrderId"); } } }

    private String _BoxId;
    /// <summary>盒型或盒号原值</summary>
    [DisplayName("盒型或盒号原值")]
    [Description("盒型或盒号原值")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("BoxId", "盒型或盒号原值", "")]
    public String BoxId { get => _BoxId; set { if (OnPropertyChanging("BoxId", value)) { _BoxId = value; OnPropertyChanged("BoxId"); } } }

    private String _DeviceId;
    /// <summary>设备编号</summary>
    [DisplayName("设备编号")]
    [Description("设备编号")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("DeviceId", "设备编号", "")]
    public String DeviceId { get => _DeviceId; set { if (OnPropertyChanging("DeviceId", value)) { _DeviceId = value; OnPropertyChanged("DeviceId"); } } }

    private Int32 _PlanQty;
    /// <summary>计划数量</summary>
    [DisplayName("计划数量")]
    [Description("计划数量")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("PlanQty", "计划数量", "")]
    public Int32 PlanQty { get => _PlanQty; set { if (OnPropertyChanging("PlanQty", value)) { _PlanQty = value; OnPropertyChanged("PlanQty"); } } }

    private Int32 _CompletedQty;
    /// <summary>累计完成数。禁止旧值覆盖新值</summary>
    [DisplayName("累计完成数")]
    [Description("累计完成数。禁止旧值覆盖新值")]
    [DataObjectField(false, false, false, 0)]
    [BindColumn("CompletedQty", "累计完成数。禁止旧值覆盖新值", "")]
    public Int32 CompletedQty { get => _CompletedQty; set { if (OnPropertyChanging("CompletedQty", value)) { _CompletedQty = value; OnPropertyChanged("CompletedQty"); } } }

    private String _Status;
    /// <summary>派生状态。进行中/已完成</summary>
    [DisplayName("派生状态")]
    [Description("派生状态。进行中/已完成")]
    [DataObjectField(false, false, true, 50)]
    [BindColumn("Status", "派生状态。进行中/已完成", "")]
    public String Status { get => _Status; set { if (OnPropertyChanging("Status", value)) { _Status = value; OnPropertyChanged("Status"); } } }

    private DateTime _StartedAt;
    /// <summary>开工时间 UTC</summary>
    [DisplayName("开工时间UTC")]
    [Description("开工时间 UTC")]
    [DataObjectField(false, false, true, 0)]
    [BindColumn("StartedAt", "开工时间 UTC", "")]
    public DateTime StartedAt { get => _StartedAt; set { if (OnPropertyChanging("StartedAt", value)) { _StartedAt = value; OnPropertyChanged("StartedAt"); } } }

    private DateTime _LastReportAt;
    /// <summary>最后上报时间 UTC</summary>
    [DisplayName("最后上报时间UTC")]
    [Description("最后上报时间 UTC")]
    [DataObjectField(false, false, true, 0)]
    [BindColumn("LastReportAt", "最后上报时间 UTC", "")]
    public DateTime LastReportAt { get => _LastReportAt; set { if (OnPropertyChanging("LastReportAt", value)) { _LastReportAt = value; OnPropertyChanged("LastReportAt"); } } }

    private DateTime _CompletedAt;
    /// <summary>派生完成时间 UTC</summary>
    [DisplayName("派生完成时间UTC")]
    [Description("派生完成时间 UTC")]
    [DataObjectField(false, false, true, 0)]
    [BindColumn("CompletedAt", "派生完成时间 UTC", "")]
    public DateTime CompletedAt { get => _CompletedAt; set { if (OnPropertyChanging("CompletedAt", value)) { _CompletedAt = value; OnPropertyChanged("CompletedAt"); } } }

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
            "OrderId" => _OrderId,
            "BoxId" => _BoxId,
            "DeviceId" => _DeviceId,
            "PlanQty" => _PlanQty,
            "CompletedQty" => _CompletedQty,
            "Status" => _Status,
            "StartedAt" => _StartedAt,
            "LastReportAt" => _LastReportAt,
            "CompletedAt" => _CompletedAt,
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
                case "OrderId": _OrderId = Convert.ToString(value); break;
                case "BoxId": _BoxId = Convert.ToString(value); break;
                case "DeviceId": _DeviceId = Convert.ToString(value); break;
                case "PlanQty": _PlanQty = value.ToInt(); break;
                case "CompletedQty": _CompletedQty = value.ToInt(); break;
                case "Status": _Status = Convert.ToString(value); break;
                case "StartedAt": _StartedAt = value.ToDateTime(); break;
                case "LastReportAt": _LastReportAt = value.ToDateTime(); break;
                case "CompletedAt": _CompletedAt = value.ToDateTime(); break;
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
    public static WorkOrder FindById(Int64 id)
    {
        if (id < 0) return null;

        // 实体缓存
        if (Meta.Session.Count < MaxCacheCount) return Meta.Cache.Find(e => e.Id == id);

        // 单对象缓存
        return Meta.SingleCache[id];

        //return Find(_.Id == id);
    }

    /// <summary>根据工单号查找</summary>
    /// <param name="orderId">工单号</param>
    /// <returns>实体对象</returns>
    public static WorkOrder FindByOrderId(String orderId)
    {
        if (orderId.IsNullOrEmpty()) return null;

        // 实体缓存
        if (Meta.Session.Count < MaxCacheCount) return Meta.Cache.Find(e => e.OrderId.EqualIgnoreCase(orderId));

        // 单对象缓存
        return Meta.SingleCache.GetItemWithSlaveKey(orderId) as WorkOrder;

        //return Find(_.OrderId == orderId);
    }

    /// <summary>根据派生状态查找</summary>
    /// <param name="status">派生状态</param>
    /// <returns>实体列表</returns>
    public static IList<WorkOrder> FindAllByStatus(String status)
    {
        if (status.IsNullOrEmpty()) return [];

        // 实体缓存
        if (Meta.Session.Count < MaxCacheCount) return Meta.Cache.FindAll(e => e.Status.EqualIgnoreCase(status));

        return FindAll(_.Status == status);
    }
    #endregion

    #region 高级查询
    /// <summary>高级查询</summary>
    /// <param name="deviceId">设备编号</param>
    /// <param name="status">派生状态。进行中/已完成</param>
    /// <param name="enabled">是否启用。框架兼容字段，独立于Enable</param>
    /// <param name="enable">启用。业务启停标志，独立于Enabled</param>
    /// <param name="start">开工时间UTC开始</param>
    /// <param name="end">开工时间UTC结束</param>
    /// <param name="key">关键字</param>
    /// <param name="page">分页参数信息。可携带统计和数据权限扩展查询等信息</param>
    /// <returns>实体列表</returns>
    public static IList<WorkOrder> Search(String deviceId, String status, Boolean? enabled, Boolean? enable, DateTime start, DateTime end, String key, PageParameter page)
    {
        var exp = new WhereExpression();

        if (!deviceId.IsNullOrEmpty()) exp &= _.DeviceId == deviceId;
        if (!status.IsNullOrEmpty()) exp &= _.Status == status;
        if (enabled != null) exp &= _.Enabled == enabled;
        if (enable != null) exp &= _.Enable == enable;
        exp &= _.StartedAt.Between(start, end);
        if (!key.IsNullOrEmpty()) exp &= SearchWhereByKeys(key);

        return FindAll(exp, page);
    }
    #endregion

    #region 字段名
    /// <summary>取得工单字段信息的快捷方式</summary>
    public partial class _
    {
        /// <summary>编号</summary>
        public static readonly Field Id = FindByName("Id");

        /// <summary>工单号</summary>
        public static readonly Field OrderId = FindByName("OrderId");

        /// <summary>盒型或盒号原值</summary>
        public static readonly Field BoxId = FindByName("BoxId");

        /// <summary>设备编号</summary>
        public static readonly Field DeviceId = FindByName("DeviceId");

        /// <summary>计划数量</summary>
        public static readonly Field PlanQty = FindByName("PlanQty");

        /// <summary>累计完成数。禁止旧值覆盖新值</summary>
        public static readonly Field CompletedQty = FindByName("CompletedQty");

        /// <summary>派生状态。进行中/已完成</summary>
        public static readonly Field Status = FindByName("Status");

        /// <summary>开工时间 UTC</summary>
        public static readonly Field StartedAt = FindByName("StartedAt");

        /// <summary>最后上报时间 UTC</summary>
        public static readonly Field LastReportAt = FindByName("LastReportAt");

        /// <summary>派生完成时间 UTC</summary>
        public static readonly Field CompletedAt = FindByName("CompletedAt");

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

    /// <summary>取得工单字段名称的快捷方式</summary>
    public partial class __
    {
        /// <summary>编号</summary>
        public const String Id = "Id";

        /// <summary>工单号</summary>
        public const String OrderId = "OrderId";

        /// <summary>盒型或盒号原值</summary>
        public const String BoxId = "BoxId";

        /// <summary>设备编号</summary>
        public const String DeviceId = "DeviceId";

        /// <summary>计划数量</summary>
        public const String PlanQty = "PlanQty";

        /// <summary>累计完成数。禁止旧值覆盖新值</summary>
        public const String CompletedQty = "CompletedQty";

        /// <summary>派生状态。进行中/已完成</summary>
        public const String Status = "Status";

        /// <summary>开工时间 UTC</summary>
        public const String StartedAt = "StartedAt";

        /// <summary>最后上报时间 UTC</summary>
        public const String LastReportAt = "LastReportAt";

        /// <summary>派生完成时间 UTC</summary>
        public const String CompletedAt = "CompletedAt";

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

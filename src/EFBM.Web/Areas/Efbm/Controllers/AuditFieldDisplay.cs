using NewLife.Cube;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>业务表审计字段的后台显示配置，12 个实体控制器共用。</summary>
/// <remarks>
/// 规范要求的 13 字段中，技术性标志与外键 ID 不进列表 / 表单：
/// SortCode / Deleted / Enable / CreateUserId / UpdateUserId / CreateIP / UpdateIP 全部隐藏；
/// 列表保留「最后更新人 / 更新时间」（UpdateUserName / UpdateTime）供运维核对；
/// 新增 / 编辑表单隐藏全部审计列——审计值由 AuditStamp 从上下文填充，不接受人工录入。
/// </remarks>
public static class AuditFieldDisplay
{
    /// <summary>列表中要隐藏的技术性审计字段。</summary>
    private static readonly String[] HiddenInList =
    [
        "Enable", "SortCode", "Deleted", "CreateUserId", "UpdateUserId", "CreateIP", "UpdateIP", "CreateTime",
    ];

    /// <summary>所有审计字段（表单中全部隐藏）。</summary>
    private static readonly String[] HiddenInForm =
    [
        "Enable", "SortCode", "Deleted",
        "CreateUserId", "CreateUserName", "CreateTime", "CreateIP",
        "UpdateUserId", "UpdateUserName", "UpdateTime", "UpdateIP",
    ];

    /// <summary>对实体控制器统一应用审计字段显示规则。</summary>
    /// <param name="listFields">列表字段集合。</param>
    /// <param name="addFormFields">新增表单字段集合。</param>
    /// <param name="editFormFields">编辑表单字段集合。</param>
    public static void Apply(FieldCollection listFields, FieldCollection addFormFields, FieldCollection editFormFields)
    {
        listFields?.RemoveField(HiddenInList);
        addFormFields?.RemoveField(HiddenInForm);
        editFormFields?.RemoveField(HiddenInForm);
    }
}

using XCode;

namespace EFBM.Data.Audit;

/// <summary>统一审计字段填充器：所有业务表在 OnInsert / OnUpdate 中调用。</summary>
/// <remarks>
/// 填充规则（与规范一致，不要改成「全部覆盖」）：
/// 插入：8 个审计列仅在调用方未显式赋值时填（判据 IsDirty），保证存量导入 / 单测固定时间 / 显式身份不被刷掉；
///       未赋值的 Update* 四列取与 Create* 相同的值，保证「最后更新时间」永不为空。
/// 更新：创建侧 4 列一个都不碰，更新侧 4 列无条件覆盖为当前操作人与时间。
/// 通过 IEntity.SetItem 按名赋值，属性不存在不抛异常，一份代码可用于全部表。
/// 数据库侧 NOT NULL + DEFAULT 是第二道防线；时间列由这里显式填（XCode 不表达 DEFAULT GETDATE()）。
/// </remarks>
public static class AuditStamp
{
    private const String CreateUserId = "CreateUserId";
    private const String CreateUserName = "CreateUserName";
    private const String CreateTime = "CreateTime";
    private const String CreateIP = "CreateIP";
    private const String UpdateUserId = "UpdateUserId";
    private const String UpdateUserName = "UpdateUserName";
    private const String UpdateTime = "UpdateTime";
    private const String UpdateIP = "UpdateIP";

    /// <summary>填充审计字段。</summary>
    /// <param name="entity">业务实体。</param>
    /// <param name="isNew">是否插入（true=OnInsert，false=OnUpdate）。</param>
    public static void Fill(IEntity entity, Boolean isNew)
    {
        if (entity == null) return;

        var now = DateTime.Now;
        var user = AuditContext.Current;

        if (isNew)
        {
            FillIfAbsent(entity, CreateUserId, user.UserId);
            FillIfAbsent(entity, CreateUserName, user.UserName);
            FillIfAbsent(entity, CreateTime, now);
            FillIfAbsent(entity, CreateIP, user.IP);

            // 插入瞬间「最后更新」= 创建，四列同值
            FillIfAbsent(entity, UpdateUserId, user.UserId);
            FillIfAbsent(entity, UpdateUserName, user.UserName);
            FillIfAbsent(entity, UpdateTime, now);
            FillIfAbsent(entity, UpdateIP, user.IP);
        }
        else
        {
            // 更新：创建侧四列坚决不动，更新侧四列无条件覆盖
            entity.SetItem(UpdateUserId, user.UserId);
            entity.SetItem(UpdateUserName, user.UserName);
            entity.SetItem(UpdateTime, now);
            entity.SetItem(UpdateIP, user.IP);
        }
    }

    /// <summary>仅当调用方未显式赋值时填充。</summary>
    /// <param name="entity">业务实体。</param>
    /// <param name="name">字段名。</param>
    /// <param name="value">填充值。</param>
    private static void FillIfAbsent(IEntity entity, String name, Object value)
    {
        if (entity.IsDirty(name)) return;
        entity.SetItem(name, value);
    }
}

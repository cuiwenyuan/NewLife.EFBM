using System.Data;
using XCode.DataAccessLayer;

namespace EFBM.Web.Services;

/// <summary>实体层直写 SQL 的小工具：用于原子更新与唯一键冲突识别，避免「读整行 → 内存改 → 覆盖写」。</summary>
/// <remarks>
/// 为什么需要直写：<c>FindAll(...).FirstOrDefault()</c> 会把 <c>RawJson</c> 等大字段整行拉回，
/// 多实例并发时「读-改-写」还会互相覆盖；条件更新把「比较 + 赋值」交给数据库一次完成。
/// 参数名不带 <c>@</c>（内部会自动加前缀）；SQL 只写 SQLite / MySQL 共同语法。
/// </remarks>
internal static class EntitySql
{
    /// <summary>执行一条参数化 SQL，返回受影响行数。</summary>
    /// <param name="sql">SQL 文本，参数用 <c>@name</c> 占位。</param>
    /// <param name="parameters">参数名与值；名不带 <c>@</c>。</param>
    /// <returns>受影响行数。</returns>
    public static Int32 Execute(String sql, params (String Name, Object Value)[] parameters)
    {
        IDictionary<String, Object> ps = null;
        if (parameters != null && parameters.Length > 0)
        {
            var dict = new Dictionary<String, Object>(parameters.Length, StringComparer.Ordinal);
            foreach (var pair in parameters)
            {
                // XCode 参数绑定会把 DateTimeKind.Utc 序列化成 "…Z" 文本，SQLite 读回时按本地时区再转一次（时钟 +8h）；
                // 实体写入的是不带时区标记的 UTC 钟面文本，这里统一去 Kind / 转 UTC 钟面，保证两种写法读写一致。
                var value = pair.Value;
                if (value is DateTime time)
                {
                    if (time.Kind == DateTimeKind.Local) time = time.ToUniversalTime();
                    value = DateTime.SpecifyKind(time, DateTimeKind.Unspecified);
                }
                dict[pair.Name] = value ?? DBNull.Value;
            }
            ps = dict;
        }

        return DAL.Create("EFBM").Execute(sql, CommandType.Text, ps);
    }

    /// <summary>识别 SQLite / MySQL 的唯一索引冲突（含内层异常），便于走幂等路径。</summary>
    /// <param name="ex">捕获到的异常。</param>
    /// <returns>是唯一键冲突返回 <c>true</c>。</returns>
    public static Boolean IsDuplicateKey(Exception ex)
    {
        for (var e = ex; e != null; e = e.InnerException)
        {
            var text = e.Message ?? String.Empty;
            if (text.Contains("UNIQUE constraint failed", StringComparison.OrdinalIgnoreCase)
                || text.Contains("Duplicate entry", StringComparison.OrdinalIgnoreCase)
                || text.Contains("Duplicate key", StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        return false;
    }
}

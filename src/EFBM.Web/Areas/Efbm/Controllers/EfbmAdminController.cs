using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>EFBM 后台自定义页面的公共基类：操作人、二次确认、结果提示。</summary>
/// <remarks>
/// 只收敛「每个写操作都要重复一遍」的三件小事，不接管权限：
/// 权限依旧由各动作上的 <see cref="EntityAuthorizeAttribute"/> 声明，菜单由魔方按控制器生成。
/// 二次确认也不是权限——它防的是「手滑点错」，与「有没有权限」正交，所以放在这里而不放进特性。
/// </remarks>
public abstract class EfbmAdminController : Controller
{
    /// <summary>二次确认请求头名。</summary>
    public const String ConfirmHeader = "X-Confirm";

    /// <summary>操作人：优先取魔方当前登录用户，取不到时记 unknown。</summary>
    /// <remarks>审计日志里写 <c>unknown</c> 比写空白强：至少能看出「这条没取到登录信息」。</remarks>
    protected String OperatorName => ManageProvider.User?.Name is { Length: > 0 } name ? name : "unknown";

    /// <summary>当前用户是否拥有本页的修改权限。</summary>
    protected Boolean CanWrite => HasPermission(PermissionFlags.Update);

    /// <summary>当前用户是否拥有本页的删除权限。</summary>
    protected Boolean CanDelete => HasPermission(PermissionFlags.Delete);

    /// <summary>本页写权限探测：静态页启动时调用，决定是否渲染写控件。</summary>
    /// <returns><c>{ code, message, data: { canWrite, canDelete, operatorName } }</c>。</returns>
    /// <remarks>
    /// 为什么不让页面自己判断：静态页只有 <c>localStorage</c> 里的令牌，看不到菜单权限串；
    /// 而权限位与菜单的对应关系（<c>菜单ID#权限位</c>）只有服务端知道，硬编码菜单 ID 到页面里会在换库后失效。
    /// 服务端算一次、页面照着藏，是唯一不会漂移的做法。
    ///
    /// 声明 <see cref="PermissionFlags.Detail"/> 而不是放过匿名：未登录时这里必须先返回 401，
    /// 页面才能把用户踢回登录页，而不是渲染出一堆「点了就 401」的按钮。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    public ActionResult Capability() => Json(0, null, new
    {
        canWrite = CanWrite,
        canDelete = CanDelete,
        operatorName = OperatorName,
    });

    /// <summary>判断当前用户是否拥有本页（控制器对应菜单）的指定权限。</summary>
    /// <param name="flags">权限位。</param>
    /// <returns>有权限返回 <c>true</c>。</returns>
    /// <remarks>
    /// 与魔方 <c>ToolbarBuilder.Filter</c> 同一判定：<c>user.Has(menu, flags)</c>，菜单取当前请求解析到的那个。
    /// 取不到用户或菜单时一律返回 <c>false</c>——宁可少显示写按钮，也不要显示出来再报 403。
    /// </remarks>
    protected Boolean HasPermission(PermissionFlags flags)
    {
        var user = ManageProvider.User;
        if (user == null) return false;

        var menu = ManageProvider.CurrentMenu
            ?? ManageProvider.Menu?.FindByFullName(GetType().FullName);
        if (menu == null) return false;

        return user.Has(menu, flags);
    }

    /// <summary>检查二次确认头。</summary>
    /// <param name="action">动作名，需与请求头值完全一致。</param>
    /// <returns>一致时返回 <c>true</c>。</returns>
    protected Boolean Confirmed(String action)
        => String.Equals(Request.Headers[ConfirmHeader].ToString(), action, StringComparison.Ordinal);

    /// <summary>确认头缺失时的提示。</summary>
    /// <param name="actionName">动作的中文名。</param>
    /// <returns>面向运维的提示，含正确写法。</returns>
    protected static String ConfirmHint(String actionName)
        => $"缺少二次确认：请在请求头带上 {ConfirmHeader}: <动作名> 再执行{actionName}";

    /// <summary>统一 JSON 响应：<c>{ code, message, data }</c>，与页面脚本约定一致。</summary>
    /// <param name="code">业务码，0 表示成功。</param>
    /// <param name="message">提示信息。</param>
    /// <param name="data">附加数据。</param>
    /// <returns>JSON 结果。</returns>
    /// <remarks>
    /// WebAPI 版 Cube 的 <c>ControllerBaseX</c> 不再继承 MVC 的 <c>Controller</c>（因此没有 View/ViewBag），
    /// 自定义页面改为继承原生 <c>Controller</c> 自行渲染 Razor，故在这里补齐原先由基类提供的 JSON 出口。
    /// 字段名与前端脚本的 <c>json.code / json.message / json.data</c> 严格一致，避免改前端。
    /// </remarks>
    protected ActionResult Json(Int32 code, String message, Object data = null)
        => new JsonResult(new { code, message, data });
}

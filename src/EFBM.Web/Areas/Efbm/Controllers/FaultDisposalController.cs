using System.ComponentModel;
using EFBM.Web.Services;
using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>故障处置：未关闭故障列表与「手动关闭」。</summary>
/// <remarks>
/// 与只读的「故障记录」页分工：那边查历史与导出，这边只处理<b>还没闭环</b>的故障。
/// 设备恢复事件 <c>FAULT_CLEARED</c> 可能永远不来（断电、掉网、设备报废），
/// 没有手动关闭这些故障会一直挂在「未清除」里，把现场告警淹掉。
///
/// 权限仍然完全走魔方：打开页面要 <c>Detail</c>，关闭要 <c>Update</c>，删除按钮不提供。
/// 关闭前要求请求头 <c>X-Confirm: Close</c>，并由服务端强制校验关闭原因必填。
///
/// WebAPI 版的 Cube 没有 MVC 视图引擎，页面是 SPA 内的 Vue 页面
/// （<c>src/EFBM.CubeSkin/web/apps/efbm/src/views/Efbm/FaultDisposal</c>）。页面通过 <see cref="QueryOpen"/> 拉列表、
/// 通过 <see cref="Close"/> 关闭，共用 SPA 的登录态。
/// </remarks>
[EfbmArea]
[Menu(81, true, Icon = "fa-medkit")]
[DisplayName("故障处置")]
[Description("未关闭故障列表与手动关闭；关闭只改状态与清除时间，不改设备上报的事实字段。")]
public class FaultDisposalController : EfbmAdminController
{
    private readonly FaultDisposalService _service;

    /// <summary>构造故障处置页控制器。</summary>
    /// <param name="service">故障处置服务。</param>
    public FaultDisposalController(FaultDisposalService service)
    {
        _service = service ?? throw new ArgumentNullException(nameof(service));
    }

    /// <summary>故障处置入口：跳到 SPA 页面。</summary>
    /// <returns>重定向到 <c>/Efbm/FaultDisposal</c>。</returns>
    /// <remarks>保留旧菜单地址可用；页面由 SPA 前端渲染，与侧边栏菜单是同一个路由。</remarks>
    [EntityAuthorize(PermissionFlags.Detail)]
    public ActionResult Index() => Redirect("/Efbm/FaultDisposal");

    /// <summary>拉取未关闭故障（供 SPA 页面分页展示）。</summary>
    /// <param name="deviceId">设备编号过滤，可空。</param>
    /// <param name="page">页码，从 1 开始。</param>
    /// <param name="pageSize">每页条数，0 或空取默认 20。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns><c>{ code, message, data }</c>，data 为 <c>{ items, total, page, pageSize, totalPages }</c>。</returns>
    /// <remarks>
    /// 字段名显式写成小写：前端直接用 <c>data.items</c> 访问，不依赖序列化时的命名策略，
    /// 避免 Cube 改 JsonOptions 后前端静默取到 undefined。
    /// 时间统一转本地时区字符串，与 MVC 版页面的显示口径一致。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    public async Task<ActionResult> QueryOpen(String deviceId, Int32 page, Int32 pageSize, CancellationToken cancellationToken)
    {
        var result = await _service.QueryOpenAsync(deviceId, page, pageSize, cancellationToken);

        var items = result.Items.Select(e => new
        {
            id = e.Id,
            deviceId = e.DeviceId,
            message = e.Message,
            occurredAt = e.OccurredAt > DateTime.MinValue ? e.OccurredAt.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss") : "",
            duration = FaultDisposalService.DescribeDuration(e),
            eventKey = e.EventKey,
        }).ToList();

        return Json(0, "ok", new
        {
            items,
            total = result.Total,
            page = result.Page,
            pageSize = result.PageSize,
            totalPages = result.TotalPages,
        });
    }

    /// <summary>手动关闭一条故障。</summary>
    /// <param name="id">故障主键。</param>
    /// <param name="remark">关闭原因，必填并写进审计。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>关闭结果。</returns>
    /// <remarks>
    /// 参数必须显式 <c>[FromForm]</c>：WebAPI 版 Cube 的模型绑定对自定义动作默认不取表单值，
    /// 不加会把 id 收成 0、remark 收成 null（表现为「故障 ID 必须大于 0」）。
    /// </remarks>
    [HttpPost]
    [EntityAuthorize(PermissionFlags.Update)]
    public async Task<ActionResult> Close([FromForm] Int64 id, [FromForm] String remark, CancellationToken cancellationToken)
    {
        if (id <= 0) return Json(400, "故障 ID 必须大于 0");
        if (!Confirmed("Close")) return Json(400, ConfirmHint("手动关闭故障"));

        var result = await _service.CloseAsync(id, remark, OperatorName, cancellationToken);

        AdminAudit.Write(this, "手动关闭故障", result.Success,
            result.Success ? $"设备 {result.Fault?.DeviceId}；原因：{remark}" : result.Reason, id);

        return result.Success
            ? Json(0, $"已关闭（设备 {result.Fault?.DeviceId}）", new { id, deviceId = result.Fault?.DeviceId })
            : Json(409, result.Reason);
    }
}

using System.ComponentModel;
using EFBM.Data.Entities;
using EFBM.Web.Services;
using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>原始报文：设备上报的原文，只读。</summary>
/// <remarks>
/// 页面完全由魔方内置的列表 / 详情模板渲染，权限走 <see cref="EntityAuthorizeAttribute"/>：
/// 列表与详情要求 <c>Detail</c>，导出沿用同一权限位。报文由设备产生，页面不提供新增与编辑。
///
/// 「重放」以工具栏按钮的形式挂在列表页：用户在列表里勾选若干条报文后直接重放，
/// 参数由 SPA 按选中行的主键拼成 <c>keys</c> 提交，不需要另外输入。
/// 按时间区间回放、标记处理状态、导出与清理需要手工填写起止时间或凭证，无法用工具栏按钮表达，
/// 仍留在「数据维护」页。
/// </remarks>
[EfbmArea]
[Menu(10, true, Icon = "fa-file-text-o")]
[DisplayName("原始报文")]
[Description("设备上报的原始报文，只读；支持按设备、事件类型、处理状态与接收时间检索。")]
public class DeviceEventRawController : ReadOnlyEntityController<DeviceEventRaw>
{
    /// <summary>单次重放上限，防止一次勾选几百条把共享流打满。</summary>
    private const Int32 MaxBatch = 50;

    private readonly EventReplayService _replay;

    /// <summary>构造原始报文控制器。</summary>
    /// <param name="replay">重放服务。</param>
    public DeviceEventRawController(EventReplayService replay) => _replay = replay ?? throw new ArgumentNullException(nameof(replay));

    static DeviceEventRawController()
    {
        // 列表只放定位用的列，原文 / 解析结果这类大字段进详情页再看，避免一页几 MB
        ListFields.RemoveField("RawJson", "DataJson", "ExtJson", "UnknownFields", "ParseWarning", "ReplayOf");
        ListFields.RemoveField("SourceIp", "PersistedAt", "HandleRemark", "HandleBy", "HandleAt");
        AuditFieldDisplay.Apply(ListFields, AddFormFields, EditFormFields);
    }

    /// <summary>打开数据维护页（按时间区间回放、标记、导出、下载、清理）。</summary>
    /// <returns>跳转到静态维护页。</returns>
    /// <remarks>
    /// 这 5 个动作都需要手工输入起止时间、报文 ID 或导出凭证，SPA 的工具栏按钮没有输入框通道
    /// （只能提交选中行 keys 与当前查询条件），因此退化为一个链接按钮，跳到独立静态页。
    /// 静态页与 SPA 共用 localStorage 里的 Bearer 令牌，不需要二次登录。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    [ToolbarButton("数据维护", PermissionFlags.Detail, Kind = "link", Url = "/admin/maintenance.html", Target = "_self", Icon = "fa-tools", Include = "")]
    public ActionResult Maintenance() => Redirect("/admin/maintenance.html");

    /// <summary>打开字段演进页（未登记字段监测与现场补登）。</summary>
    /// <returns>跳转到静态页。</returns>
    /// <remarks>
    /// 从「这条报文里的字段是哪来的」直接跳过去看字典与未登记字段，比回侧边栏找菜单顺手。
    /// 同样是链接按钮：目标页需要手工填字段名与中文名，工具栏没有输入通道。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    [ToolbarButton("字段演进", PermissionFlags.Detail, Kind = "link", Url = "/admin/field-evolution.html", Target = "_self", Icon = "fa-sitemap", Include = "")]
    public ActionResult FieldEvolution() => Redirect("/admin/field-evolution.html");

    /// <summary>重放选中的报文。</summary>
    /// <param name="keys">选中行主键，逗号分隔，由列表页自动提交。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>批量结果。</returns>
    /// <remarks>
    /// 二次确认由 <see cref="ToolbarButtonAttribute.Confirm"/> 在前端弹出，服务端仅校验权限与条数上限。
    /// 不再要求 <c>X-Confirm</c> 请求头：SPA 的工具栏请求固定不带自定义头，无法满足。
    /// 逐条重放并汇总，单条失败不影响其余。
    /// </remarks>
    [HttpPost]
    [EntityAuthorize(PermissionFlags.Update)]
    [ToolbarButton("重放", PermissionFlags.Update, Method = "POST", Icon = "fa-paper-plane", Type = "primary", Confirm = "确认重放选中的报文？")]
    public async Task<ActionResult> ReplaySelected([FromForm] String keys, CancellationToken cancellationToken)
    {
        var ids = ParseKeys(keys);
        if (ids.Count == 0) return Fail(400, "请先勾选要重放的报文");
        if (ids.Count > MaxBatch) return Fail(400, $"单次最多重放 {MaxBatch} 条，当前 {ids.Count} 条");

        var operatorName = ManageProvider.User?.Name is { Length: > 0 } name ? name : "unknown";
        var ok = 0;
        var fail = 0;
        String lastError = null;

        foreach (var id in ids)
        {
            var result = await _replay.ReplayEventAsync(id, operatorName, cancellationToken);
            if (result.Success)
            {
                ok++;
                AdminAudit.Write(this, "重放原始报文", true, $"新消息 {result.MessageId}，原消息 {result.ReplayOf}", id);
            }
            else
            {
                fail++;
                lastError = result.Reason;
                AdminAudit.Write(this, "重放原始报文", false, result.Reason, id);
            }
        }

        var message = fail == 0
            ? $"已重放 {ok} 条"
            : $"成功 {ok} 条，失败 {fail} 条" + (lastError == null ? "" : $"（{lastError}）");

        return Ok(fail == 0 ? 0 : 409, message);
    }

    /// <summary>解析逗号分隔的主键。</summary>
    private static IList<Int64> ParseKeys(String keys)
    {
        var list = new List<Int64>();
        if (String.IsNullOrWhiteSpace(keys)) return list;

        foreach (var item in keys.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (Int64.TryParse(item, out var id) && id > 0) list.Add(id);
        }

        return list;
    }

    /// <summary>成功响应，<c>refresh</c> 让列表刷新。</summary>
    private JsonResult Ok(Int32 code, String message)
        => new JsonResult(new { code, message, data = new { refresh = true } });

    /// <summary>失败响应。</summary>
    private JsonResult Fail(Int32 code, String message)
        => new JsonResult(new { code, message, data = (Object)null });
}

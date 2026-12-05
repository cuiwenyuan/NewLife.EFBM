using System.ComponentModel;
using EFBM.Data.Entities;
using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>故障记录：设备上报的故障与恢复。</summary>
/// <remarks>
/// 本页只读，查历史与导出。处理<b>还没闭环</b>的故障请走「故障处置」页——
/// 那里只列 <c>Status=0</c>，并允许填写原因后手动关闭。
/// </remarks>
[EfbmArea]
[Menu(80, true, Icon = "fa-wrench")]
[DisplayName("故障记录")]
[Description("设备上报的故障与恢复记录，未恢复的故障 <c>ClearedAt</c> 为空。")]
public class FaultRecordController : ReadOnlyEntityController<FaultRecord>
{
    public FaultRecordController()
    {
        ListFields.RemoveField("ExtJson");
        AuditFieldDisplay.Apply(ListFields, AddFormFields, EditFormFields);
    }

    /// <summary>打开故障处置页（只看未关闭故障，可填写原因手动关闭）。</summary>
    /// <returns>跳转到静态处置页。</returns>
    /// <remarks>
    /// 关闭故障必须填写原因（写进审计），SPA 的工具栏按钮只能提交选中行 keys、
    /// 没有输入框通道，因此退化成一个链接按钮，跳到独立静态页。
    /// </remarks>
    [HttpGet]
    [EntityAuthorize(PermissionFlags.Detail)]
    [ToolbarButton("故障处置", PermissionFlags.Detail, Kind = "link", Url = "/admin/fault-disposal.html", Target = "_self", Icon = "fa-medkit", Include = "")]
    public ActionResult Disposal() => Redirect("/admin/fault-disposal.html");
}

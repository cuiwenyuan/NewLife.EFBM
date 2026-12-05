using System.ComponentModel;
using EFBM.Data.Entities;
using EFBM.Web.Services;
using Microsoft.AspNetCore.Mvc;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;
using XCode.Membership;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>死信：超过重试上限后被移入死信队列的报文，只读。</summary>
/// <remarks>
/// 死信重放做成列表页的工具栏按钮：勾选若干条后点「重放」，参数由选中行主键拼成 <c>keys</c> 提交。
/// 需要用户手工输入参数的「按区间重放 / 标记 / 导出 / 清理」仍在「数据维护」页。
/// </remarks>
[EfbmArea]
[Menu(20, true, Icon = "fa-exclamation-triangle")]
[DisplayName("死信队列")]
[Description("超过重试上限的报文。原文保留在此，排查后可重放回队列。")]
public class DeadLetterController : ReadOnlyEntityController<DeadLetter>
{
    /// <summary>单次重放上限，防止一次勾选几百条把消费端打满。</summary>
    private const Int32 MaxBatch = 50;

    private readonly EventReplayService _replay;

    /// <summary>构造死信控制器。</summary>
    /// <param name="replay">重放服务。</param>
    public DeadLetterController(EventReplayService replay) => _replay = replay ?? throw new ArgumentNullException(nameof(replay));

    static DeadLetterController()
    {
        ListFields.RemoveField("RawJson");
        AuditFieldDisplay.Apply(ListFields, AddFormFields, EditFormFields);
    }

    /// <summary>重放选中的死信。</summary>
    /// <param name="keys">选中行主键，逗号分隔，由列表页自动提交。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>批量结果。</returns>
    [HttpPost]
    [EntityAuthorize(PermissionFlags.Update)]
    [ToolbarButton("重放", PermissionFlags.Update, Method = "POST", Icon = "fa-redo", Type = "danger", Confirm = "确认重放选中的死信？")]
    public async Task<ActionResult> ReplaySelected([FromForm] String keys, CancellationToken cancellationToken)
    {
        var ids = ParseKeys(keys);
        if (ids.Count == 0) return Fail(400, "请先勾选要重放的死信");
        if (ids.Count > MaxBatch) return Fail(400, $"单次最多重放 {MaxBatch} 条，当前 {ids.Count} 条");

        var operatorName = ManageProvider.User?.Name is { Length: > 0 } name ? name : "unknown";
        var ok = 0;
        var fail = 0;
        String lastError = null;

        foreach (var id in ids)
        {
            var result = await _replay.ReplayDeadLetterAsync(id, operatorName, cancellationToken);
            if (result.Success)
            {
                ok++;
                AdminAudit.Write(this, "重放死信", true, $"新消息 {result.MessageId}", id);
            }
            else
            {
                fail++;
                lastError = result.Reason;
                AdminAudit.Write(this, "重放死信", false, result.Reason, id);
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

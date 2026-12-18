using System.ComponentModel;
using EFBM.Data.Entities;
using EFBM.Web.Services;
using NewLife.Cube;
using EFBM.Web.Areas.Efbm;

namespace EFBM.Web.Areas.Efbm.Controllers;

/// <summary>接入凭据：设备上报用的 AppKey / AppSecret。</summary>
/// <remarks>
/// 列表不显示 <c>AppSecret</c>，只在编辑表单里可见——后台列表可能被投屏或截图，
/// 密钥不该出现在上面。权限位与其它实体一致：查看 / 新增 / 修改 / 删除。
/// 保存或删除后立即失效凭据缓存：接收链路用进程内 TTL 缓存，不失效的话
/// 停用 / 重置 / 新发凭据要等一个 TTL 才生效，旧密钥在窗口内仍可上报。
/// </remarks>
[EfbmArea]
[Menu(50, true, Icon = "fa-key")]
[DisplayName("接入凭据")]
[Description("设备上报使用的 AppKey / AppSecret。新增后请把密钥抄给现场，后台列表不展示密钥。")]
public class AppCredentialController : EntityController<AppCredential, AppCredential>
{
    private readonly DeviceCredentialStore _credentials;

    /// <summary>构造接入凭据控制器。</summary>
    /// <param name="credentials">凭据缓存存储，保存 / 删除后主动失效。</param>
    public AppCredentialController(DeviceCredentialStore credentials)
    {
        _credentials = credentials ?? throw new ArgumentNullException(nameof(credentials));
        ListFields.RemoveField("AppSecret");
        AuditFieldDisplay.Apply(ListFields, AddFormFields, EditFormFields);
    }

    /// <summary>新增凭据后清空缓存，避免此前的空结果缓存挡住新凭据。</summary>
    /// <param name="entity">待插入实体。</param>
    /// <returns>受影响行数。</returns>
    protected override Int32 OnInsert(AppCredential entity)
    {
        var count = base.OnInsert(entity);
        _credentials.Clear();
        return count;
    }

    /// <summary>修改凭据后清空缓存，停用 / 重置密钥立即生效。</summary>
    /// <param name="entity">待更新实体。</param>
    /// <returns>受影响行数。</returns>
    protected override Int32 OnUpdate(AppCredential entity)
    {
        var count = base.OnUpdate(entity);
        _credentials.Clear();
        return count;
    }

    /// <summary>删除凭据后清空缓存，旧密钥立即失效。</summary>
    /// <param name="entity">待删除实体。</param>
    /// <returns>受影响行数。</returns>
    protected override Int32 OnDelete(AppCredential entity)
    {
        var count = base.OnDelete(entity);
        _credentials.Clear();
        return count;
    }
}

import { InternalAxiosRequestConfig, AxiosResponse, AxiosInstance, AxiosRequestConfig } from 'axios';

interface TokenStorage {
    getToken(): string | null;
    /**
     * 保存令牌
     * @param token 访问令牌
     * @param expireIn 有效期（秒）。持久化存储（如 Cookie）据此设置过期时间，实现"保存密码"跨会话免登录；localStorage 等忽略
     */
    setToken(token: string, expireIn?: number): void;
    clearToken(): void;
}
/**
 * Token 管理器 — 统一管理访问令牌的存取与清除
 *
 * 默认使用 Cookie 存储（与 Cube.Vue 行为一致），可选 localStorage。
 */
declare class TokenManager {
    private storage;
    private onChange?;
    constructor(storage?: TokenStorage | 'cookie' | 'localStorage', onChange?: () => void);
    /** 获取当前 Token */
    getToken(): string | null;
    /** 设置 Token（expireIn 供持久化存储设置过期时间） */
    setToken(token: string, expireIn?: number): void;
    /** 清除 Token */
    clearToken(): void;
}
/**
 * 从 URL hash 中提取访问令牌（SSO 第三方登录回调）
 *
 * 魔方后端第三方登录成功后，重定向到 `/#token=xxx`（或 `#/path#token=xxx`），
 * 皮肤在应用启动时调用本函数提取 token 并写入本地存储，即可完成自动登录。
 *
 * @param hash URL hash 字符串（含 #）。缺省时取 window.location.hash
 * @returns 提取到的 token；未找到返回 null
 * @example
 * extractTokenFromHash('#token=abc123') // 'abc123'
 * extractTokenFromHash('#/home#token=abc123') // 'abc123'
 */
declare function extractTokenFromHash(hash?: string): string | null;

/** 字段级验证错误 */
interface FieldError {
    /** 字段名（与前端表单字段对应） */
    field: string;
    /** 错误消息，例如"XX字段不可以为空" */
    message: string;
}
/** 魔方标准 API 响应结构 */
interface ApiResponse<T = unknown> {
    /** 状态码，0 表示成功 */
    code: number;
    /** 数据 */
    data: T;
    /** 消息 */
    message?: string;
    /** 分页信息 */
    page?: PageInfo;
    /** 统计行数据 */
    stat?: Record<string, unknown>;
    /** 跟踪编号 */
    traceId?: string;
    /** 字段级验证错误列表（新增/编辑/删除时校验失败返回） */
    fieldErrors?: FieldError[];
}
/** 包含完整 API 响应的业务错误，用于 try-catch 中提取字段级错误 */
declare class ApiError<T = unknown> extends Error {
    /** API 响应码 */
    code: number;
    /** 字段级验证错误 */
    fieldErrors?: FieldError[];
    /** 完整响应数据 */
    response: ApiResponse<T>;
    constructor(response: ApiResponse<T>);
}
/** 分页信息 */
interface PageInfo {
    /** 页码（从 1 开始） */
    pageIndex: number;
    /** 每页大小 */
    pageSize: number;
    /** 总记录数 */
    totalCount: number;
    /** 长整型总数（字符串） */
    longTotalCount?: string;
}
/** 分页查询参数 */
interface PageParams {
    /** 页码（从 1 开始，默认 1；第一页可不传） */
    pageIndex?: number;
    /** 每页大小（默认 20，恰为 20 可不传） */
    pageSize?: number;
    /** 排序字段 */
    sort?: string;
    /** 是否降序 */
    desc?: boolean;
    /** 其它搜索参数 */
    [key: string]: unknown;
}
/** 字段元数据（对应后端 DataField） */
interface DataField {
    /** 字段名 */
    name: string;
    /** 显示名称 */
    displayName?: string;
    /** 说明 */
    description?: string;
    /** 分类（表单分组） */
    category?: string;
    /** .NET 类型名（Int32/String/Boolean/DateTime 等） */
    typeName?: string;
    /** UI 控件类型（mail/mobile/image/file 等特殊字段） */
    itemType?: string;
    /** 长度 */
    length?: number;
    /** 精度 */
    precision?: number;
    /** 小数位 */
    scale?: number;
    /** 是否主键 */
    primaryKey?: boolean;
    /** 是否允许空 */
    nullable?: boolean;
    /** 是否只读 */
    readOnly?: boolean;
    /** 是否必填 */
    required?: boolean;
    /** 是否可见。列表字段为 false 时仍作为可用列下发，由表格设置按需打开 */
    visible?: boolean;
    /** 映射字段名 */
    mapField?: string;
    /** 映射键的 CLR 类型名（如 RoleId → Int32）。无数据源时据此决定退回数字输入还是只读文本 */
    mapTypeName?: string;
    /** 取值字段。列表单元格优先取该字段值，为空时回退到本字段（如名称列优先显示昵称：Name.valueField=DisplayName） */
    valueField?: string;
    /** 链接 URL（支持变量替换 {Id} 等） */
    url?: string;
    /** 链接目标 */
    target?: string;
    /** 链接文字。列表单元格有 url 时优先显示该文字（如「追踪」），为空回退显示字段值，支持占位符 */
    text?: string;
    /** 单元格提示文字，支持占位符 */
    title?: string;
    /** 数据动作。action 表示点击链接走 AJAX 请求后刷新列表 */
    dataAction?: string;
    /** 表头文字 */
    header?: string;
    /** 表头提示文字 */
    headerTitle?: string;
    /** 最大宽度（超长文本截断字符数） */
    maxWidth?: number;
    /** 文本对齐。后端 TextAligns 枚举值或 left/center/right */
    textAlign?: string | number;
    /** 单元格样式类 */
    class?: string;
    /** 列宽。数字为像素，'auto' 为自适应；由呈现配置（preset）或皮肤覆盖 */
    width?: number | 'auto';
    /** 固定列。由呈现配置（preset）或皮肤覆盖 */
    fixed?: 'left' | 'right';
    /** 行/模型级显示条件。由呈现配置（preset）写入，皮肤按当前行/模型求值 */
    visibleWhen?: (model: Record<string, unknown>) => boolean;
    /** 模型级必填条件。由呈现配置（preset）写入，优先于静态 required */
    requiredWhen?: (model: Record<string, unknown>) => boolean;
    /** 数据字典（键值对列表） */
    dataSource?: Record<string, string>;
    /** 值集编码（枚举 / singleSelect / multipleSelect 由后端静态构造下发，前端绝不硬编码） */
    lovCode?: string;
    /** 是否多选（multipleSelect 为 true；亦可由前端在映射时推导） */
    multiple?: boolean;
    /** 级联父字段名。带 `[Parent]` 的枚举子字典下发，用于「父变过滤子」 */
    parentField?: string;
    /** 渲染器名。对应控制器 View/ItemView/GroupView，前端按名注册 */
    view?: string;
    /** 扩展属性。核心不解释，透传给渲染器 */
    props?: Record<string, unknown>;
    /** 是否非实体列（链接列、虚拟查询项） */
    virtual?: boolean;
    /** 搜索项类型。keyword 统一由关键字框处理，range 表示区间 */
    kind?: 'keyword' | 'range';
    /** 区间结束参数名（kind=range） */
    end?: string;
    /** 区间对应的实体字段名（kind=range） */
    field?: string;
}
/** 页面设置（meta.data.setting） */
interface PageSetting {
    navView?: string;
    enableNavbar?: boolean;
    enableToolbar?: boolean;
    enableAdd?: boolean;
    enableSelect?: boolean;
    enableFooter?: boolean;
    isReadOnly?: boolean;
    enableTableDoubleClick?: boolean;
    orderByKey?: boolean;
    doubleDelete?: boolean;
    /** 开发模式（后端 SysConfig.Develop）。驱动列表页高级菜单显示备份/还原/清空数据表等开发功能 */
    develop?: boolean;
    /** 当前用户是否系统管理员。开发功能仅系统管理员可用 */
    isSystem?: boolean;
    /** 当前页面菜单编号，用于和用户权限串匹配 */
    menuId?: number;
    /** 页面动作所需权限位。有效权限由前端结合用户信息计算 */
    requiredPermissions?: RequiredPermissions;
}
/** 页面动作所需权限位 */
interface RequiredPermissions {
    /** 新增 */
    add?: number;
    /** 编辑 */
    update?: number;
    /** 删除 */
    delete?: number;
}
/** 实体标识（meta.data.entity） */
interface EntityMeta {
    /** 实体类型名 */
    name?: string;
    /** 实体显示名 */
    displayName?: string;
    /** 主键字段名 */
    primaryKey?: string;
}
/** 工具栏按钮类型 */
type ToolbarKind = 'link' | 'request' | 'upload' | 'custom';
/**
 * 工具栏自定义按钮（meta.data.toolbar[]）。
 *
 * 内置按钮（添加/导入/导出/批量删除/刷新）由 `setting` 控制，本类型只描述后端声明的自定义按钮。
 * 对齐 MVC 的 `_List_Toolbar_Custom` / `_List_Toolbar_Batch`：
 * `url`/`action` 对应 `data-url`，`include` 对应 `data-fields`，`method` 对应 `data-method`。
 */
interface ToolbarItem {
    /** 唯一名称 */
    name: string;
    /** 显示名 */
    displayName?: string;
    /** 图标名 */
    icon?: string;
    /** 按钮风格 primary/danger/warning/success/info */
    type?: string;
    /** 按钮类型 */
    kind: ToolbarKind;
    /** 跳转地址（link） */
    url?: string;
    /** 控制器动作名（request/upload），前端拼接当前控制器地址 */
    action?: string;
    /** 请求方法，缺省 GET */
    method?: string;
    /** 提交字段：keys 表示选中行主键，其它名字取当前查询参数 */
    include?: string[];
    /** 是否携带当前查询参数（link） */
    appendQuery?: boolean;
    /** 链接目标 _blank/_self */
    target?: string;
    /** 上传文件类型 */
    accept?: string;
    /** 二次确认文案 */
    confirm?: string;
    /** 是否要求先选中数据 */
    requiresSelection?: boolean;
    /** 前端渲染器名（custom） */
    renderer?: string;
}
/** meta 聚合元数据 */
interface PageMeta {
    /** 新结构：页面设置 */
    setting?: PageSetting;
    /** 兼容旧结构 */
    pageSetting?: PageSetting;
    /** 实体标识 */
    entity?: EntityMeta;
    /** 列表字段 */
    list?: DataField[];
    addForm?: DataField[];
    editForm?: DataField[];
    detail?: DataField[];
    search?: DataField[];
    /** 工具栏自定义按钮（内置按钮由 setting 控制） */
    toolbar?: ToolbarItem[];
    /** 页面 UI 扩展。核心不解释，原样透传给前端 preset / 渲染器 */
    ui?: Record<string, unknown>;
    /** 兼容旧结构：fields 嵌套 */
    fields?: {
        list?: DataField[];
        form?: {
            addForm?: DataField[];
            editForm?: DataField[];
            detail?: DataField[];
        };
        search?: DataField[];
    };
}
/** `/meta` 响应数据：各视图直接是字段数组，消费端零合并 */
interface PageMetaData {
    /** 实体标识 */
    entity?: EntityMeta;
    /** 页面设置 */
    setting?: PageSetting;
    /** 列表字段 */
    list?: DataField[];
    /** 表单字段（编辑表单） */
    form?: DataField[];
    /** 新增表单；与 form 相同则省略 */
    add?: DataField[];
    /** 详情视图；与 form 相同则省略 */
    detail?: DataField[];
    /** 搜索区查询项 */
    search?: DataField[];
    /** 工具栏自定义按钮 */
    toolbar?: ToolbarItem[];
    /** 页面 UI 扩展。核心不解释 */
    ui?: Record<string, unknown>;
}
/** 字段视图类型枚举（保留给需要单场景字段的调用方；实体元数据统一由 meta 返回） */
declare enum FieldKind {
    /** 列表字段 */
    List = 1,
    /** 详情字段 */
    Detail = 2,
    /** 新增字段 */
    Add = 3,
    /** 编辑字段 */
    Edit = 4,
    /** 搜索字段 */
    Search = 5
}
/** 用户信息 */
interface UserInfo {
    id: number;
    name: string;
    displayName: string;
    sex?: string;
    mail?: string;
    mobile?: string;
    avatar?: string;
    roleId?: number;
    roleName?: string;
    online?: boolean;
    enable?: boolean;
    /** 邮箱已验证（安全中心展示验证状态） */
    mailVerified?: boolean;
    /** 手机已验证（安全中心展示验证状态） */
    mobileVerified?: boolean;
    /** 生日（用户中心编辑资料展示） */
    birthday?: string;
    logins?: number;
    lastLogin?: string;
    lastLoginIP?: string;
    /** 注册时间 */
    registerTime?: string;
    permission?: string;
    remark?: string;
    /** 是否启用多租户。false 时隐藏租户相关 UI */
    enableTenant?: boolean;
    /** 当前租户编号。0=管理后台，>0=租户；未开启多租户恒为 0 */
    tenantId?: number;
    /** 当前租户编码。管理后台或未开启多租户为空 */
    tenantCode?: string;
    /** 当前租户名称。管理后台或未开启多租户为空 */
    tenantName?: string;
    /** 租户模式。0=未设置，1=管理后台，2=租户 */
    tenantMode?: number;
    /** 是否系统管理员。可进入管理后台，可切换任意租户 */
    isSystemAdmin?: boolean;
    /** 当前用户所属有效租户列表（租户切换器数据源） */
    tenants?: TenantItem[];
}
/** 租户切换器选项 */
interface TenantItem {
    /** 租户编号 */
    id: number;
    /** 租户编码 */
    code?: string;
    /** 租户名称 */
    name?: string;
}
/** 登录返回 */
interface LoginResult {
    /** 访问令牌 */
    accessToken: string;
    /** 刷新令牌 */
    refreshToken?: string;
    /** 过期时间（秒） */
    expireIn?: number;
    /** 是否待激活。true 表示注册成功但需先激活邮箱/手机才能登录（此时 accessToken 为空） */
    pendingActivation?: boolean;
    /** 已发送激活的渠道列表。mail/sms */
    channels?: string[];
    /** 对应渠道的脱敏目标 */
    targets?: string[];
    /** @internal 后端 snake_case 兼容字段，请使用 accessToken */
    access_token?: string;
    /** @internal 后端 PascalCase 兼容字段，请使用 accessToken */
    Token?: string;
    /** @internal 后端 snake_case 兼容字段，请使用 refreshToken */
    refresh_token?: string;
    /** @internal 后端 PascalCase 兼容字段，请使用 refreshToken */
    RefreshToken?: string;
    /** @internal 后端 snake_case 兼容字段，请使用 expireIn */
    expire_in?: number;
    /** @internal 后端 PascalCase 兼容字段，请使用 expireIn */
    ExpireIn?: number;
}
/** OAuth 提供商 */
interface OAuthProvider {
    name: string;
    logo?: string;
    nickName?: string;
}
/** 登录配置 */
/** 登录能力配置 */
interface LoginAbility {
    /** 允许密码登录 */
    password?: boolean;
    /** 允许短信验证码登录 */
    sms?: boolean;
    /** 允许邮箱验证码登录 */
    mail?: boolean;
    /** 登录时需要图片验证码 */
    captcha?: boolean;
    /** 发送验证码时需要图片验证码（防短信轰炸） */
    sendCode?: boolean;
}
/** 注册能力配置 */
interface RegisterAbility {
    /** 是否允许注册 */
    enabled?: boolean;
    /** 允许用户名密码注册 */
    password?: boolean;
    /** 允许手机验证码注册 */
    sms?: boolean;
    /** 允许邮箱验证码注册 */
    mail?: boolean;
    /** 注册时需要图片验证码 */
    captcha?: boolean;
    /** 需要邮箱验证。注册后必须激活邮箱才能登录，注册表单须强制填写邮箱 */
    requireMailVerify?: boolean;
    /** 需要手机验证。注册后必须激活手机才能登录，注册表单须强制填写手机 */
    requireMobileVerify?: boolean;
}
/** 安全策略配置 */
interface SecurityConfig {
    /** 是否要求 Challenge-Response 加密传输密码 */
    challengeRequired?: boolean;
    /** 是否开放 MFA 功能 */
    mfaAvailable?: boolean;
    /** 是否启用密码复杂度校验。false 时登录页仅要求密码非空，不做复杂度校验 */
    passwordComplexity?: boolean;
    /** 密码强度正则。* 表示无限制，客户端可用于校验提示 */
    passwordStrength?: string;
}
/** 登录配置（新版嵌套结构，v2 起）。站点品牌/语言/开关由 /Cube/Site 提供 */
interface LoginConfig {
    /** 是否启用多租户。前端据此控制租户相关 UI（切换器/租户字段）显隐 */
    enableTenant?: boolean;
    /** 租户 Code，有租户时非空 */
    code?: string;
    /** 登录能力配置 */
    login?: LoginAbility;
    /** 注册能力配置 */
    register?: RegisterAbility;
    /** OAuth 提供商列表 */
    oauth?: OAuthProvider[];
    /** 安全策略 */
    security?: SecurityConfig;
}
/** 语言信息（对应 NewLife.Core 的 LanguageInfo） */
interface SiteLanguageInfo {
    /** 语言代码，如 zh-CN */
    name: string;
    /** 该语言的自称，如简体中文 */
    nativeName: string;
    /** 英文名称，如 Chinese (Simplified) */
    englishName: string;
}
/** 站点语言信息 */
interface SiteLanguage {
    /** 当前请求解析出的语言 */
    current?: string;
    /** 站点默认语言。浏览器语言不受支持时回退到该语言 */
    default?: string;
    /** 是否锁定语言。true 时前端隐藏语言切换入口 */
    locked?: boolean;
    /** 支持的语言列表 */
    options?: SiteLanguageInfo[];
}
/** 站点 AI 能力 */
interface SiteAiFeature {
    /** 是否启用 AI */
    enabled?: boolean;
    /** AI 主色 */
    primaryColor?: string;
    /** AI 辅色 */
    secondaryColor?: string;
    /** Mermaid 脚本地址 */
    mermaidUrl?: string;
}
/** 站点功能开关 */
interface SiteFeatures {
    /** AI 能力 */
    ai?: SiteAiFeature;
    /** 菜单搜索。导航栏是否提供菜单模糊搜索 */
    menuSearch?: boolean;
}
/** 站点配置（匿名接口 /Cube/Site） */
interface SiteConfig {
    /** 站点名称（租户级优先） */
    name?: string;
    /** 站点 Logo（租户级优先，回退到登录页 Logo 配置） */
    logo?: string;
    /** 登录页背景图 */
    loginBackground?: string;
    /** 登录提示 */
    loginTip?: string;
    /** 版权信息，服务端已替换变量，前端直接渲染（支持 HTML） */
    copyright?: string;
    /** 备案号 */
    registration?: string;
    /** 站点程序版本 */
    version?: string;
    /** 站点构建时间 */
    buildTime?: string;
    /** 当前租户编码。非空表示处于租户上下文 */
    tenantCode?: string;
    /** 语言信息 */
    language?: SiteLanguage;
    /** 功能开关 */
    features?: SiteFeatures;
}
/**
 * 统一认证分类，适用于登录与注册接口的 category 字段
 *
 * 与后端 AuthCategory 枚举对应：Password=0, Mobile=1, Mail=2, OAuth=3
 */
type AuthCategory = '' | 'mobile' | 'mail' | 'oauth';
/** 注册参数 */
interface RegisterModel {
    category?: AuthCategory;
    username?: string;
    email?: string;
    mobile?: string;
    password: string;
    confirmPassword?: string;
    password2?: string;
    code?: string;
    oauthToken?: string;
    /** 多租户：OAuth 应用 AppId，请求时转为 X-App-Id 头，按 OAuth 配置定位租户（优先于 tenantCode） */
    appId?: string;
    /** 多租户：租户编码，请求时转为 X-Tenant 头，按编码查询租户 */
    tenantCode?: string;
}
/** OAuth 回跳待注册信息 */
interface OAuthPendingInfo {
    provider?: string;
    username?: string;
    email?: string;
    mobile?: string;
    avatar?: string;
}
/** 重置密码参数（忘记密码流程） */
interface ResetPasswordModel {
    /** 手机号或邮箱 */
    username: string;
    /** 短信/邮件验证码 */
    code: string;
    /** 新密码 */
    newPassword: string;
    /** 确认密码 */
    confirmPassword: string;
    /** 挑战码标识 */
    challengeId?: string;
}
/** 激活参数。邮箱/手机验证码激活 */
interface ActivateModel {
    /** 渠道。mail/sms */
    channel: string;
    /** 邮箱或手机号 */
    account: string;
    /** 验证码 */
    code: string;
}
/** 验证联系方式参数。安全中心验证/更换邮箱或手机 */
interface VerifyContactModel {
    /** 渠道。mail/sms */
    channel: string;
    /** 新邮箱或手机号 */
    account: string;
    /** 验证码（经 sendCode action=bind 发送） */
    code: string;
}
/** 联系方式验证状态 */
interface VerifyStatus {
    /** 邮箱已验证 */
    mailVerified: boolean;
    /** 手机已验证 */
    mobileVerified: boolean;
}
/** 第三方绑定记录（对应后端 UserConnect，GET /Admin/User/Binds） */
interface UserBind {
    /** 编号 */
    id?: number;
    /** 平台标识（OpenWeixin/Microsoft/Github 等，与 OAuthPlatform.name 对应） */
    provider?: string;
    /** 第三方昵称 */
    nickName?: string;
    /** 第三方头像 */
    avatar?: string;
    /** 是否启用（解绑后为 false） */
    enable?: boolean;
    /** 绑定时间 */
    createTime?: string;
}
/** 可绑定的第三方平台（对应后端 OAuthConfig） */
interface OAuthPlatform {
    /** 编号 */
    id?: number;
    /** 平台标识（绑定/解绑 URL 使用） */
    name?: string;
    /** 平台显示名 */
    nickName?: string;
    /** 平台 Logo */
    logo?: string;
    /** 是否启用 */
    enable?: boolean;
    /** 是否可见 */
    visible?: boolean;
}
/** 第三方授权绑定数据（GET /Admin/User/Binds 返回） */
interface BindsResult {
    /** 用户名 */
    name?: string;
    /** 已绑定记录 */
    connects?: UserBind[];
    /** 可选的第三方平台 */
    oAuthItems?: OAuthPlatform[];
}
/** 修改密码（POST /Admin/User/ChangePassword） */
interface ChangePasswordModel {
    /** 原密码 */
    oldPassword: string;
    /** 新密码 */
    newPassword: string;
    /** 确认新密码 */
    newPassword2: string;
}
/**
 * Challenge-Response 安全登录挑战响应
 *
 * 调用 GET /Auth/Challenge 返回此对象。
 * 前端用 publicKey 以 RSA-OAEP/SHA-256 加密原始密码，
 * 再携带 challengeId + 加密密文提交 POST /Auth/Login。
 */
interface ChallengeResult {
    /** 挑战标识，登录时原样传回 LoginModel.challengeId 字段 */
    challengeId: string;
    /** PEM(SPKI) 格式 RSA 公钥，用于 Web Crypto importKey('spki', ...) */
    publicKey: string;
}
/** 图片验证码结果（GET /Auth/Captcha） */
interface CaptchaResult {
    /** 验证码 ID，登录/注册时原样传回 captchaId 字段 */
    captchaId: string;
    /** SVG 图片内容（算数题） */
    image: string;
}
/** MFA 二步验证结果 */
interface MfaVerifyResult {
    accessToken: string;
    refreshToken?: string;
    /** 访问令牌有效期（秒） */
    expireIn?: number;
}
/** MFA 初始化结果 */
interface MfaSetupResult {
    /** Authenticator App 二维码 URI */
    qrCodeUri: string;
    /** 密钥（手动输入用） */
    secret: string;
}
/** 菜单树节点 */
interface MenuItem {
    id: number;
    name: string;
    displayName: string;
    parentId: number;
    url: string;
    icon?: string;
    visible: boolean;
    newWindow?: boolean;
    permissions?: Record<string, string>;
    /** 拼音全拼。后端按库中源文显示名计算，用于菜单搜索 */
    pinYin?: string;
    /** 拼音首字母。后端按库中源文显示名计算，用于菜单搜索 */
    initials?: string;
    children: MenuItem[];
}

/** 同一策略对象上的可选令牌恢复。不传时保持原来的 401 处理。 */
interface TokenRefreshOptions {
    /** 当前会话是否允许恢复。 */
    isEnabled(): boolean;
    /** 令牌轮换期间保持不变，换登录后必须变化。 */
    getSessionKey?(): string | number;
    /** 刷新并保存令牌。失败时拒绝。 */
    refresh(): Promise<void>;
}

/**
 * 归一化后的错误描述（非 UI，纯数据）。由皮肤自行决定如何展示（弹窗/文案/本地化）。
 */
interface ResponseErrorInfo {
    /** HTTP 状态码；网络错误（无响应）时为 undefined */
    status?: number;
    /** 是否为网络层错误（无响应 / ERR_NETWORK / Network Error） */
    isNetwork: boolean;
    /** 错误消息（优先取后端 data.message，否则 axios 原始消息） */
    message: string;
    /** 错误描述（来自 data.description / content / requestMessage + detailsMessage） */
    description: string;
    /** 原始响应体 */
    data?: unknown;
}
interface ApiClientOptions {
    /** 不传时关闭。恢复失败仍走原来的未授权处理。 */
    tokenRefresh?: TokenRefreshOptions;
    /**
     * API 基础地址（含协议、主机、可选端口，可选带 /api 前缀），默认 ''（同源）。
     * 请求层按 resolveRequestUrl 规则拼接最终地址：
     * - 含 /api 前缀（如 http://host:5000/api）：实体请求保留 /api、服务接口去掉 /api、url 自带 /api 则去重；
     * - 不含 /api 前缀（如 http://host:5000，cube-vue 推荐传纯主机）：服务接口不加、非服务接口缺 /api 则补。
     */
    baseURL?: string;
    /** Authorization 头 token 前缀，默认 ''（如 'bearer '）。cube-vue 后端要求 'bearer '，其他皮肤可留空 */
    tokenHeaderPrefix?: string;
    /** 响应成功时是否解包为 response.data（即 ApiResponse 对象）而非完整响应，默认 false（向后兼容） */
    unwrapResponse?: boolean;
    /** 请求超时毫秒数，默认 50000 */
    timeout?: number;
    /** 自定义 Token 管理器 */
    tokenManager?: TokenManager;
    /** 是否携带跨域凭证（withCredentials），默认 false */
    withCredentials?: boolean;
    /** 附加请求头（静态对象或返回对象的函数），请求时合并进 headers */
    additionalRequestHeaders?: Record<string, string> | (() => Record<string, string>);
    /** 请求钩子：皮肤可注入自定义请求处理逻辑（在 token 注入与地址解析之后执行）。允许返回 Promise（同 axios 拦截器） */
    onRequestHook?: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;
    /** 响应钩子（responseInterceptor，成功与失败响应均触发）：传入完整 axios 响应 */
    onResponseHook?: (response: AxiosResponse) => void;
    /** 401 时的回调（默认触发 cube:unauthorized 事件）。url 为当前请求路径，便于上层判断是否为自身请求 */
    onUnauthorized?: (url?: string) => void;
    /** 业务错误回调（code 非 0） */
    onBusinessError?: (code: number, message: string) => void;
    /** 字段级验证错误回调（fieldErrors 非空时触发，用于统一 toast 提示） */
    onFieldError?: (fieldErrors: {
        field: string;
        message: string;
    }[]) => void;
    /** 非 401 的响应错误回调（网络/4xx/5xx）。传入已归一化的错误描述，由皮肤决定如何展示 */
    onResponseError?: (info: ResponseErrorInfo) => void;
}
/**
 * 创建统一的 API 客户端实例
 * @param options 配置选项
 * @returns axios 实例
 */
declare function createApiClient(options?: ApiClientOptions): AxiosInstance;
/**
 * 创建类型安全的请求函数
 * @param client axios 实例
 * @returns 泛型请求函数
 */
declare function createRequest(client: AxiosInstance): <T = unknown>(config: AxiosRequestConfig) => Promise<ApiResponse<T>>;

type RequestFn$2 = <T>(config: AxiosRequestConfig) => Promise<ApiResponse<T>>;
/** 批量删除单次主键上限，与后端 EntityController.MaxBatchDelete 保持一致 */
declare const MaxBatchDelete = 100;
/** 密码登录附加参数（图画验证码与记住登录态） */
interface PasswordLoginOptions {
    /** 图片验证码 ID（登录配置 login.captcha=true 时必填） */
    captchaId?: string;
    /** 图片验证码答案 */
    captchaCode?: string;
    /** 记住登录状态（true 时后端把令牌有效期延长到 365 天） */
    remember?: boolean;
}
/**
 * 密码登录通用业务逻辑（皮肤无关，沉淀在 api-core 供所有皮肤复用）
 *
 * 与后端 GET /Auth/Challenge 协作，自动尝试 RSA-OAEP 公钥加密密码；
 * Challenge 接口不可达 / 公钥为空 / 加密失败时降级为明文传输。
 * captchaId/captchaCode/remember 可选，仅在传值时携带对应字段。
 *
 * @param login 发起登录请求的 callback（sku 注入：user.login）
 * @param getChallenge 获取 RSA 挑战的 callback（sku 注入：user.getChallenge）
 * @param username 用户名
 * @param password 原始明文密码（本函数内部按需加密）
 * @param opts 附加参数（验证码 / 记住）
 * @returns 登录结果 ApiResponse（登录成功时 data 含 accessToken）
 */
declare function passwordLoginWithChallenge(login: (data: {
    username: string;
    password: string;
    category?: AuthCategory;
    challengeId?: string;
    captchaId?: string;
    captchaCode?: string;
    remember?: boolean;
}) => Promise<ApiResponse<LoginResult>>, getChallenge: () => Promise<ApiResponse<ChallengeResult>>, username: string, password: string, opts?: PasswordLoginOptions): Promise<ApiResponse<LoginResult>>;
/**
 * 用户认证相关 API
 *
 * 新版使用 /Auth/* 路径，由 AuthController 提供
 */
declare function createUserApi(request: RequestFn$2): {
    /** 密码登录（传入 category 可切换：手机验证码登录/邮箱验证码登录） */
    login: (data: {
        username: string;
        password: string;
        category?: AuthCategory;
        challengeId?: string;
        captchaId?: string;
        captchaCode?: string;
        remember?: boolean;
    }) => Promise<ApiResponse<LoginResult>>;
    /**
     * 密码登录（皮肤通用逻辑，自动 RSA Challenge 加密）
     *
     * 内部先 GET /Auth/Challenge 取公钥加密密码并携带 challengeId 登录；
     * 服务端不支持 / 不可达 / 加密失败时降级明文。验证码与记住登录态按需传 opts。
     */
    loginWithPassword: (username: string, password: string, opts?: PasswordLoginOptions) => Promise<ApiResponse<LoginResult>>;
    /** 发送验证码 */
    sendCode: (data: {
        channel: string;
        username: string;
        action?: string;
        captchaId?: string;
        captchaCode?: string;
    }) => Promise<ApiResponse<number>>;
    /** 刷新令牌 */
    refreshToken: (data: {
        refreshToken: string;
        userName?: string;
    }) => Promise<ApiResponse<LoginResult>>;
    /** 登出 */
    logout: () => Promise<ApiResponse<void>>;
    /** 注销账号（不可恢复：禁用账号、清空个性化数据，并通知下游清理业务数据）。成功后应清理本地登录态并跳转登录页 */
    closeAccount: () => Promise<ApiResponse<void>>;
    /** 获取当前用户信息 */
    info: () => Promise<ApiResponse<UserInfo>>;
    /** 切换当前租户（多租户开启时）。0=管理后台（仅系统管理员），>0=租户编号；成功后前端应刷新页面（菜单/数据随租户变化） */
    switchTenant: (tenantId: number) => Promise<ApiResponse<boolean>>;
    /** 获取登录页配置（OAuth 提供商列表等），可传入租户标识（id/code/name/domain） */
    getLoginConfig: (tenant?: string) => Promise<ApiResponse<LoginConfig>>;
    /** 获取图片验证码（SVG 算数题），返回 captchaId 和 image */
    getCaptcha: () => Promise<ApiResponse<CaptchaResult>>;
    /** 注册新用户。多租户场景可传 appId（转为 X-App-Id 头）或 tenantCode（转为 X-Tenant 头） */
    register: (data: RegisterModel & {
        captchaId?: string;
        captchaCode?: string;
        appId?: string;
        tenantCode?: string;
    }) => Promise<ApiResponse<LoginResult>>;
    /** 微信小程序登录。appId 可选，后端支持请求体或 X-App-Id 头兜底 */
    wxMiniLogin: (data: {
        code: string;
        appId?: string;
    }) => Promise<ApiResponse<LoginResult>>;
    /** 微信APP登录。appId 可选，后端支持请求体或 X-App-Id 头兜底 */
    wxAppLogin: (data: {
        code: string;
        appId?: string;
    }) => Promise<ApiResponse<LoginResult>>;
    /** 获取OAuth回跳待注册预填信息 */
    getOAuthPendingInfo: (token: string) => Promise<ApiResponse<OAuthPendingInfo>>;
    /**
     * 获取 RSA 公钥挑战，用于加密密码防明文传输
     *
    * 流程：getChallenge() → 用 publicKey 加密密码 → login(username, encryptedPwd, challengeId)
     * 密钥有效期 300s，使用一次后服务端立即删除防重放。
     */
    getChallenge: () => Promise<ApiResponse<ChallengeResult>>;
    /**
     * 完成 MFA 二步验证登录
     *
     * 当 Login 返回消息中含有 mfa_required:xxx 时，提取 mfaToken 并让用户输入 Authenticator App 验证码
     * 再调用此接口完成登录。
     */
    mfaVerify: (data: {
        mfaToken: string;
        code: string;
    }) => Promise<ApiResponse<MfaVerifyResult>>;
    /** 初始化 MFA（返回二维码 URI 和密钥） */
    mfaSetup: () => Promise<ApiResponse<MfaSetupResult>>;
    /** 激活 MFA（输入扫码后第一个验证码），返回备用码 */
    mfaActivate: (code: string) => Promise<ApiResponse<{
        backupCodes: string[];
    }>>;
    /** 禁用 MFA */
    mfaDisable: (code: string) => Promise<ApiResponse<void>>;
    /** 查询 MFA 开启状态 */
    mfaStatus: () => Promise<ApiResponse<{
        enabled: boolean;
        available: boolean;
    }>>;
    /**
     * 通过验证码重置密码（忘记密码流程）
     *
     * 先调用 sendCode({ channel, username, action: 'reset' }) 发送验证码，
     * 再调用本接口提交验证码 + 新密码完成重置。
     * 内部先 GET /Auth/Challenge 取公钥加密新密码（服务端禁止明文密码时必需），不可达时降级明文。
     */
    resetPassword: (data: ResetPasswordModel) => Promise<ApiResponse<boolean>>;
    /**
     * 邮箱激活链接直达。激活邮件中的链接指向 {ActivateUrl}?token=&account=，前端 /activate 页解析后调用
     */
    activateByLink: (token: string, account: string) => Promise<ApiResponse<{
        activated: boolean;
    }>>;
    /** 验证码激活（邮箱验证码/手机短信验证码） */
    activateByCode: (data: ActivateModel) => Promise<ApiResponse<{
        activated: boolean;
    }>>;
    /** 重发激活。未激活账号重新发送激活邮件/短信（登录页「未激活？重新发送」） */
    sendActivateCode: (channel: string, account: string) => Promise<ApiResponse<{
        target: string;
    }>>;
    /** 已登录用户验证/更换邮箱或手机（安全中心）。验证码经 sendCode(action=bind) 发送 */
    verifyContact: (data: VerifyContactModel) => Promise<ApiResponse<VerifyStatus>>;
    /** 获取当前用户详细资料（GET /Admin/User/Info，含邮箱/手机验证状态）。列表/首页信息经 /Auth/Info */
    profile: () => Promise<ApiResponse<UserInfo>>;
    /** 更新当前用户资料（昵称/性别/生日/邮箱/手机等文本字段，POST /Admin/User/Info）。
     *  头像走 page.uploadFile('/Admin/User', file) 上传后，将返回 filePath 回填到 avatar 字段再提交 */
    updateProfile: (data: Record<string, unknown>) => Promise<ApiResponse<UserInfo>>;
    /** 修改当前登录用户密码（SSO 登录可免原密码）。密码要求 8 位起且包含数字大小写字母和符号 */
    changePassword: (data: ChangePasswordModel) => Promise<ApiResponse<boolean>>;
    /** 第三方授权绑定列表（GET /Admin/User/Binds）：已绑定记录 + 可绑定平台 */
    binds: () => Promise<ApiResponse<BindsResult>>;
    /** 解绑第三方平台（GET /Sso/UnBind/{provider}） */
    unbind: (provider: string) => Promise<ApiResponse<boolean>>;
};
/**
 * 菜单 API
 */
declare function createMenuApi(request: RequestFn$2): {
    /** 获取菜单树，新路径 /Cube/MenuTree（旧路径 /Admin/Index/GetMenuTree 保持兼容） */
    getMenuTree: (params?: {
        module?: string;
    }) => Promise<ApiResponse<MenuItem[]>>;
};
/** 清空页面元数据缓存（登出/切换用户/切语言/列设置保存时调用）。传入 type 时只清该页面 */
declare function clearPageMetaCache(type?: string): void;
/** 设置元数据缓存有效期（毫秒）。0 表示会话级，SPA 不刷新不重复请求 */
declare function setMetaCacheTtl(ms: number): void;
/**
 * 把 `/meta` 的各视图数组展开为消费端结构（list/addForm/editForm/detail/search）。
 * 旧服务端直接返回数组的响应原样保留。
 */
declare function expandPageMeta(raw: unknown): PageMeta | undefined;
declare function createPageApi(request: RequestFn$2, baseApiUrl?: string, metaCacheScope?: () => string): {
    /**
     * 获取页面元数据（展开后为 setting + entity + list/addForm/editForm/detail/search + toolbar）。
     * 同一 scope + type 会话内缓存；refresh=true 强制重新请求。
     */
    getPage: (type: string, options?: {
        refresh?: boolean;
    }) => Promise<ApiResponse<PageMeta>>;
    /** 列表查询（分页） */
    getList: <T = Record<string, unknown>>(type: string, params: PageParams) => Promise<ApiResponse<T[]>>;
    /** 查看详情：GET {type}/{id}（extra 作为附加查询参数） */
    getDetail: <T = Record<string, unknown>>(type: string, id: number | string, extra?: Record<string, unknown>) => Promise<ApiResponse<T>>;
    /** 新增 */
    add: (type: string, data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    /** 编辑：PUT {type}/{id}。主键取自 data 的 id/Id/ID，也可由 id 显式指定；body 只需携带变更字段 */
    update: (type: string, data: Record<string, unknown>, id?: number | string) => Promise<ApiResponse<unknown>>;
    /** 删除单条：DELETE {type}/{id} */
    remove: (type: string, id: number | string) => Promise<ApiResponse<unknown>>;
    /** 恢复软删除单条：DELETE {type}/{id}?restore=true（后端 ProcessDelete 识别 restore 参数） */
    restore: (type: string, id: number | string) => Promise<ApiResponse<unknown>>;
    /**
     * 批量删除选中：DELETE {type}?ids=1,2,3。
     * 单次最多 {@link MaxBatchDelete} 个主键，超出时自动分片串行提交，返回最后一片的响应。
     */
    deleteSelect: (type: string, keys: (number | string)[]) => Promise<ApiResponse<unknown>>;
    /** 按条件删除：DELETE {type}?<搜索条件>，params 与 getList 的搜索条件同形（至少一个业务条件，否则后端拒绝） */
    deleteAll: (type: string, params?: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    /** 字典查询（codes 逗号分隔） */
    lookup: (codes: string) => Promise<ApiResponse<Record<string, Record<string, unknown>[]>>>;
    /** 获取导出 URL（直接下载，不走 ajax） */
    getExportUrl: (type: string, format: string) => string;
    /** 导入文件 */
    importFile: (type: string, file: File) => Promise<ApiResponse<unknown>>;
    /** 上传文件，type 为实体路径前缀（如 '/Admin/User'），options.id 为主记录主键（0 表示新增） */
    uploadFile: (type: string, file: File, options?: {
        id?: number;
        title?: string;
    }) => Promise<ApiResponse<Record<string, unknown>>>;
    /** 获取图表数据 */
    getChartData: (type: string) => Promise<ApiResponse<unknown[]>>;
    /** 调用控制器自定义 GET Action，如 PageApi.getAction('Admin/Index', 'Dashboard') */
    getAction: <T = unknown>(type: string, action: string, params?: Record<string, unknown>) => Promise<ApiResponse<T>>;
    /** 调用控制器自定义 POST Action，如 PageApi.postAction('Admin/Index', 'SaveWidgetLayout', layout) */
    postAction: <T = unknown>(type: string, action: string, data?: unknown) => Promise<ApiResponse<T>>;
};
/**
 * 系统配置 API
 */
declare function createConfigApi(request: RequestFn$2): {
    /** 获取登录页配置（系统名称/Logo/版权/OAuth 提供商等） */
    getPageConfig: () => Promise<ApiResponse<LoginConfig>>;
    /** 获取系统配置 */
    getSetting: () => Promise<ApiResponse<Record<string, unknown>>>;
    /** 更新系统配置 */
    updateSetting: (data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    /** 获取页面配置（用户级优先、全局兜底，后端 PageService 读取） */
    getPageSetting: (kind: string, page: string) => Promise<ApiResponse<Record<string, unknown>>>;
    /** 保存页面配置（当前登录用户级；未登录写全局）。用于列显隐/顺序等页面偏好持久化 */
    savePageSetting: (kind: string, page: string, value: Record<string, unknown>) => Promise<ApiResponse<number>>;
};

type RequestFn$1 = <T>(config: AxiosRequestConfig) => Promise<ApiResponse<T>>;
/**
 * 站点配置 API（/Cube/Site，匿名可访问）
 *
 * @param request 服务接口请求函数（不带 /api 前缀）
 */
declare function createSiteApi(request: RequestFn$1): {
    /**
     * 获取站点配置
     *
     * 返回品牌、语言、版本与功能开关。品牌字段由服务端按当前租户合并，
     * 前端拿到的就是可直接渲染的有效值。
     *
     * @param tenant 租户标识（编号/编码/名称），为空时取当前请求上下文
     */
    getSite: (tenant?: string) => Promise<ApiResponse<SiteConfig>>;
};

/**
 * 地区级联的框架无关控制器（各皮肤共用同一份状态机）
 *
 * 后端接口口径（与 MVC `_Area3` / Vue `AreaSelect` 一致）：
 * - `GET /Cube/AreaChilds?id={parentId}` 懒加载子级，`id=0` 取省；
 * - `GET /Cube/AreaParents?id={id}&isContainSelf=true` 回显从省到自身的路径。
 *
 * 皮肤只需：把 `state.options` 渲染成 `targetLevel` 个下拉，选中后调用 `selectLevel`，
 * 再按下拉最后一层的值提交（`state.value`），即与 MVC 的 city-picker 行为一致。
 */
/** 地区下拉项 */
interface AreaOption {
    /** 地区编号 */
    id: number;
    /** 地区名称 */
    name: string;
}
/** 地区级联快照（皮肤把它塞进自己的响应式状态） */
interface AreaCascadeState {
    /** 每一级的可选项，长度等于目标层级 */
    options: AreaOption[][];
    /** 已选路径（省 → 市 → 区 → 街道），长度不超过目标层级 */
    path: number[];
    /** 当前提交值：路径最后一层；未选任何层级时为 null */
    value: number | null;
}
/** 地区子级接口路径 */
declare const AREA_CHILDREN_PATH = "/Cube/AreaChilds";
/** 地区父级路径接口路径 */
declare const AREA_PARENTS_PATH = "/Cube/AreaParents";
/** 归一化 `/Cube/AreaChilds` 响应为下拉项（兼容 {data:[...]}、{items:[...]} 与裸数组） */
declare function normalizeAreaOptions(raw: unknown): AreaOption[];
/** 归一化 `/Cube/AreaParents` 响应为 id 路径（从省到自身；缺失层级时按响应顺序） */
declare function normalizeAreaPath(raw: unknown): number[];
/** 级联依赖：由皮肤提供自身的 HTTP 客户端 */
interface AreaCascadeDeps {
    /** 加载某父级的子级地区；parentId=0 取省 */
    loadChildren: (parentId: number) => Promise<AreaOption[]>;
    /** 按地区编号回显完整路径 */
    loadPath: (id: number) => Promise<number[]>;
}
/**
 * 地区级联控制器。
 *
 * 构造后先 `await init(初始值)`，之后每次下拉变更 `await selectLevel(级, 编号)`，
 * 用返回的快照刷新界面；提交时取 `snapshot.value`。
 *
 * @example
 * const cascade = new AreaCascade({ loadChildren, loadPath }, 3);
 * await cascade.init(110101);
 * await cascade.selectLevel(1, 110100);
 * cascade.snapshot.value; // 提交值
 */
declare class AreaCascade {
    private readonly _deps;
    private readonly _level;
    private _options;
    private _path;
    /**
     * @param deps 加载依赖
     * @param targetLevel 目标层级：1 省 / 2 市 / 3 区 / 4 街道（ItemType=area 默认 3）
     */
    constructor(deps: AreaCascadeDeps, targetLevel?: number);
    /** 当前快照（浅拷贝，皮肤可直接 diff） */
    get snapshot(): AreaCascadeState;
    /**
     * 按已有值回显：加载每一级选项并定位到该值。
     *
     * @param id 当前地区编号；0/null 表示未选
     */
    init(id?: number | null): Promise<AreaCascadeState>;
    /**
     * 选择某一级：清空其下级并重新加载。
     *
     * @param level 层级（0 起）
     * @param id 地区编号；null 表示清空该级及以下
     */
    selectLevel(level: number, id: number | null): Promise<AreaCascadeState>;
    /** 重新加载 from 层及以下的可选项（上级未选则下级为空） */
    private _reload;
}

/** 地区接口（/Cube/Area*，服务路由，不带 /api 前缀） */

/** 请求函数签名（与 createRequest 返回一致） */
type RequestFn = <T>(config: AxiosRequestConfig) => Promise<ApiResponse<T>>;
/** 地区 API：供 ItemType=area/area1~4 的级联选择使用 */
declare function createAreaApi(request: RequestFn): {
    /**
     * 地区子级。
     *
     * @param parentId 父级编号；0 取省
     */
    getChildren: (parentId?: number) => Promise<ApiResponse<unknown>>;
    /**
     * 地区父级路径（从省到自身）。
     *
     * @param id 地区编号
     */
    getPath: (id: number) => Promise<ApiResponse<unknown>>;
};
/** 地区 API 的返回类型 */
type AreaApi = ReturnType<typeof createAreaApi>;
/**
 * 用某个 API 客户端创建地区级联控制器（各皮肤同口径）。
 *
 * @param api 地区 API
 * @param targetLevel 目标层级 1~4（`area` 默认三级）
 * @example
 * const cascade = createAreaCascade(api.area, 3);
 * await cascade.init(row.areaId);
 */
declare function createAreaCascade(api: AreaApi, targetLevel?: number): AreaCascade;

interface CubeApiOptions extends ApiClientOptions {
    /** Token 存储方式，默认 cookie */
    tokenStorage?: TokenStorage | 'cookie' | 'localStorage';
    /** 页面元数据缓存作用域（用户 + 语言 + 租户）。缺省按 Token 隔离，避免换用户后复用上一账号的元数据 */
    metaCacheScope?: () => string;
}
interface CubeApi {
    /** 底层 axios 实例（实体/页面接口，带 baseURL 如 /api） */
    client: AxiosInstance;
    /** Token 管理器 */
    tokenManager: TokenManager;
    /** 用户认证 API（/Auth/*，后端无 /api 前缀） */
    user: ReturnType<typeof createUserApi>;
    /** 菜单 API（/Cube/* 服务，后端无 /api 前缀） */
    menu: ReturnType<typeof createMenuApi>;
    /** 通用 CRUD 及数据操作 API（实体/页面，带 /api 前缀） */
    page: ReturnType<typeof createPageApi>;
    /** 系统配置 API（/Auth /Cube 服务，后端无 /api 前缀） */
    config: ReturnType<typeof createConfigApi>;
    /** 站点配置 API（/Cube/Site 服务，匿名可访问） */
    site: ReturnType<typeof createSiteApi>;
    /** 地区 API（/Cube/Area* 服务，供地区级联控件使用） */
    area: ReturnType<typeof createAreaApi>;
}
/**
 * 一键创建完整的魔方 API 客户端
 *
 * 实体/页面接口（page、client）使用 baseURL（如 /api）拼接 /api 前缀，
 * 服务接口（user/menu/config/site：/Auth、/Cube、/Sso 等）走同源、不带 /api 前缀。
 *
 * @example
 * ```ts
 * const api = createCubeApi({ baseURL: '/api' });
 * const { data } = await api.user.login({ username: 'admin', password: '123' });
 * api.tokenManager.setToken(data.token);
 * ```
 */
declare function createCubeApi(options?: CubeApiOptions): CubeApi;

/**
 * DataField 元数据到 UI 组件的映射规则引擎
 *
 * 根据后端返回的 DataField 元数据，自动推断应使用的前端组件类型。
 * 各皮肤包基于此规则引擎，将抽象组件类型映射到具体 UI 库组件。
 */

/** 抽象组件类型，各皮肤包自行映射到具体组件 */
type WidgetType = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'switch' | 'date' | 'datetime' | 'time' | 'password' | 'readonly' | 'link' | 'image' | 'file' | 'email' | 'phone' | 'url' | 'color' | 'code' | 'html' | 'markdown' | 'json' | 'icon' | 'lov' | 'lovMulti' | 'area' | 'timeSpan' | 'mapSelect' | 'mapInput';
/** 时长存储单位（由字段描述推断） */
type TimeSpanUnit = 'milliseconds' | 'seconds' | 'minutes' | 'hours';
/** 时长分段（时/分/秒）。毫秒单位下秒可带 3 位小数 */
interface TimeSpanParts {
    hours: number;
    minutes: number;
    seconds: number;
}
/** 字段映射结果 */
interface FieldMapping {
    /** 推断的组件类型 */
    widget: WidgetType;
    /** 原始字段元数据 */
    field: DataField;
    /** 附加属性（由推断逻辑填充） */
    props?: Record<string, unknown>;
}
/**
 * 从字段描述推断时长存储单位（与后端 `ViewHelper.FormatValue` 同口径）。
 *
 * 顺序：毫秒/ms → 小时/hour → 分/minute → 默认秒。
 *
 * @param description 字段描述，如「累计在线总时间，单位秒」
 * @returns 存储单位
 * @example timeSpanUnitOfDescription('耗时，单位毫秒') // 'milliseconds'
 */
declare function timeSpanUnitOfDescription(description?: string): TimeSpanUnit;
/**
 * 时长存储值 → 秒（保留负号，供列表格式化使用）。
 *
 * @param value 存储值
 * @param unit 存储单位
 * @returns 总秒数
 */
declare function timeSpanToSeconds(value: unknown, unit: TimeSpanUnit): number;
/**
 * 秒 → 时长存储值，按存储单位的整数语义四舍五入。
 *
 * @param seconds 总秒数
 * @param unit 存储单位
 * @returns 存储值
 */
declare function secondsToTimeSpan(seconds: number, unit: TimeSpanUnit): number;
/**
 * 时长存储值 → 时/分/秒分段（供输入组件回显）。负值按 0 处理。
 *
 * @param value 存储值
 * @param unit 存储单位
 * @returns 时/分/秒分段；毫秒单位下秒保留 3 位小数
 * @example splitTimeSpan(22515, 'seconds') // { hours: 6, minutes: 15, seconds: 15 }
 */
declare function splitTimeSpan(value: unknown, unit: TimeSpanUnit): TimeSpanParts;
/**
 * 时/分/秒分段 → 时长存储值。各段非法或负数按 0 处理。
 *
 * @param parts 时/分/秒分段
 * @param unit 存储单位
 * @returns 存储值
 */
declare function joinTimeSpan(parts: TimeSpanParts, unit: TimeSpanUnit): number;
/**
 * 解析 `decimal(p,s)` 形式的 ItemType。
 *
 * @param itemType 字段 ItemType
 * @returns 精度与小数位；非该形式返回 null
 */
declare function parseDecimalItemType(itemType?: string): {
    precision: number;
    scale: number;
} | null;
/**
 * 地区字段层级：`area` 默认三级（省市区分到底），`area1~area4` 对应省/市/区/街道。
 *
 * @param field 字段元数据
 * @returns 层级 1~4
 */
declare function areaLevelOf(field: DataField): number;
/**
 * 表单实际读写的模型键。映射字段（`RoleName`通过 Map 指向 `RoleId`）要提交的是关联键。
 *
 * @param field 字段元数据
 * @returns 模型键
 */
declare function mapValueKey(field: DataField): string;
/**
 * 解析模型里实际存在的键（大小写不敏感兜底）。
 *
 * 后端元数据字段名为 PascalCase（`RoleId`），行数据/表单模型多为 camelCase（`roleId`），
 * 直接按元数据名读写会出现「同字段大小写双键共存」，提交时两个键都可能被绑定。
 *
 * @param key 期望的键
 * @param model 模型对象（可为空）
 * @returns 模型中实际存在的键；不存在时返回原键
 */
declare function resolveExistingKey(key: string, model?: Record<string, unknown> | null): string;
/**
 * 表单实际读写的模型键：映射字段取关联键（`RoleName` → `RoleId`），并按模型大小写归一。
 *
 * @param field 字段元数据
 * @param model 当前表单/行模型
 * @returns 模型键
 * @example resolveModelKey({ name: 'RoleName', mapField: 'RoleId' }, { roleId: 3 }) // 'roleId'
 */
declare function resolveModelKey(field: DataField, model?: Record<string, unknown> | null): string;
/**
 * 映射键是否为数值类型（无数据源时据此退回数字输入而非只读文本）。
 *
 * @param field 字段元数据
 * @returns 是否数值键
 */
declare function isNumericMapKey(field: DataField): boolean;
/** 后端是否下发了取值字典（枚举 / 关联表） */
declare function hasDataSource(field: DataField): boolean;
/**
 * 根据 DataField 元数据推断组件类型
 *
 * 判断优先级（对齐 MVC `_Form_Item` / `_Form_String` / `_Form_Editor`）：
 * itemType 精确/前缀 → 映射字段(Map) → lovCode → dataSource → typeName → 名称模式 → 长度 → 默认。
 *
 * @param field 字段元数据
 * @returns 映射结果
 * @example resolveWidget({ name: 'OnlineTime', typeName: 'Int32', itemType: 'TimeSpan' }).widget // 'timeSpan'
 * @example resolveWidget({ name: 'RoleName', mapField: 'RoleId', dataSource: { '1': '管理员' } }).widget // 'mapSelect'
 */
declare function resolveWidget(field: DataField): FieldMapping;
/**
 * 批量推断字段映射
 * @param fields 字段元数据数组
 * @returns 映射结果数组
 */
declare function resolveWidgets(fields: DataField[]): FieldMapping[];
/** 列宽规范：数值列最小宽度（像素） */
declare const NUMBER_COLUMN_WIDTH = 100;
/** 列宽规范：时间列宽度（像素） */
declare const TIME_COLUMN_WIDTH = 140;
/** 列宽规范：主键列宽度（像素） */
declare const KEY_COLUMN_WIDTH = 80;
/** 列宽规范：图标/颜色/布尔等窄列宽度（像素） */
declare const NARROW_COLUMN_WIDTH = 90;
/** 列宽规范：图片/文件列宽度（像素） */
declare const MEDIA_COLUMN_WIDTH = 100;
/**
 * 计算列表列宽（SKIN-12 列宽规范）
 *
 * 优先级：呈现配置 `width`（数字）→ 主键 → 图片/文件 → 图标/颜色/布尔 → 时间 → 数值 → 自适应（undefined）。
 * 字符串列不设固定宽度，交给表格自适应；`width: 'auto'` 同样视为自适应。
 *
 * @param field 字段元数据
 * @returns 像素宽度；undefined 表示自适应
 * @example resolveColumnWidth({ name: 'Id', primaryKey: true }) // 80
 * @example resolveColumnWidth({ name: 'CreateTime', typeName: 'DateTime' }) // 140
 * @example resolveColumnWidth({ name: 'Name', typeName: 'String' }) // undefined
 */
declare function resolveColumnWidth(field: DataField): number | undefined;
/**
 * 计算列表列对齐（SKIN-12 列宽规范配套）
 *
 * 数值右对齐便于比较大小；主键与图标/颜色/布尔居中；其余左对齐。
 *
 * @param field 字段元数据
 * @returns 对齐方式
 * @example resolveColumnAlign({ name: 'Count', typeName: 'Int32' }) // 'right'
 */
declare function resolveColumnAlign(field: DataField): 'left' | 'center' | 'right';

/** 认证状态快照 */
interface AuthState {
    userInfo: UserInfo | null;
    permissions: string[];
    menus: MenuItem[];
}
/** 状态变更回调 */
type AuthStateUpdater = (partial: Partial<AuthState>) => void;
/**
 * 认证业务逻辑核心类
 *
 * 不依赖任何 UI 框架，通过构造时注入的 `update` 回调通知状态变更。
 */
declare class AuthLogic {
    private api;
    private update;
    private state;
    constructor(api: CubeApi, update: AuthStateUpdater, initialState?: Partial<AuthState>);
    /** 当前状态快照（只读） */
    getState(): Readonly<AuthState>;
    /** 是否已登录 */
    get isLoggedIn(): boolean;
    /**
     * 密码登录（自动尝试 RSA-OAEP Challenge 加密，服务端不支持时降级明文）
     *
     * @param captchaId  图片验证码 ID（当 LoginConfig.login.captcha=true 时需传入）
     * @param captchaCode 图片验证码答案
     * @param remember  记住登录状态（保存密码）。true 时后端把令牌有效期延长到 365 天，重开系统免登录
     * @returns 若服务端要求 MFA，返回值中 data 为 null，需从 message 提取 mfaToken 继续二步验证
     */
    login(username: string, password: string, captchaId?: string, captchaCode?: string, remember?: boolean): Promise<ApiResponse<LoginResult>>;
    /** 登出 */
    logout(): Promise<void>;
    /** 获取用户信息并解析权限 */
    fetchUserInfo(): Promise<UserInfo>;
    /** 获取菜单树 */
    fetchMenus(): Promise<MenuItem[]>;
    /** 获取指定路径的菜单权限映射 */
    getMenuPermission(path: string): Record<string, string>;
    /** 递归查找菜单 */
    findMenu(path: string): MenuItem | undefined;
    /** 发送验证码登录短信/邮件 */
    sendLoginCode(username: string, channel: 'mobile' | 'mail', captchaId?: string, captchaCode?: string): Promise<ApiResponse<number>>;
    /** 验证码登录（手机/邮箱），等同于 login 并传入 category='mobile'|'mail' */
    loginByCode(username: string, code: string, category: AuthCategory, captchaId?: string, captchaCode?: string): Promise<ApiResponse<LoginResult>>;
    /**
     * 注册新用户。开启邮箱/手机验证时，注册成功返回 pendingActivation（不写 token，需先激活）
     */
    register(model: RegisterModel, captchaId?: string, captchaCode?: string): Promise<ApiResponse<LoginResult>>;
    /** 邮箱激活链接直达（解析激活邮件链接后调用） */
    activateByLink(token: string, account: string): Promise<ApiResponse<{
        activated: boolean;
    }>>;
    /** 验证码激活（邮箱验证码/手机短信验证码） */
    activateByCode(channel: string, account: string, code: string): Promise<ApiResponse<{
        activated: boolean;
    }>>;
    /** 重发激活。未激活账号重新发送激活邮件/短信 */
    sendActivateCode(channel: string, account: string): Promise<ApiResponse<{
        target: string;
    }>>;
    /** 已登录用户验证/更换邮箱或手机（安全中心） */
    verifyContact(channel: string, account: string, code: string): Promise<ApiResponse<VerifyStatus>>;
    /**
     * 生成 OAuth 第三方登录跳转 URL
     * @param provider OAuth 提供商名，如 'github'、'wechat'
     * @param returnUrl 登录成功后回跳的前端路由，默认为当前页面
     */
    buildOAuthUrl(provider: string, returnUrl?: string): string;
}
/** MFA 二步验证流程状态 */
interface MfaState {
    /** 正在验证 */
    verifying: boolean;
    /** 错误信息 */
    error: string;
}
/** MFA 状态变更回调 */
type MfaStateUpdater = (partial: Partial<MfaState>) => void;
/**
 * MFA 二步验证逻辑
 *
 * 登录时服务端返回 mfa_required:xxx 时构造此类，持有 mfaToken，
 * 用户输入 Authenticator App 验证码后调用 verify()，成功后持久化令牌。
 *
 * @example
 * ```ts
 * // 从 Login 响应消息提取 mfaToken
 * const match = res.message?.match(/mfa_required:(\S+)/);
 * if (match) {
 *   const mfaLogic = new MfaLoginLogic(api, mfaToken, update);
 *   await mfaLogic.verify(code);
 * }
 * ```
 */
declare class MfaLoginLogic {
    private api;
    private mfaToken;
    private update;
    state: MfaState;
    constructor(api: CubeApi, mfaToken: string, update: MfaStateUpdater);
    private setState;
    /**
     * 提交 TOTP 验证码完成登录
     * @param code 6 位 Authenticator App 验证码，或备用码
     * @returns 成功返回 MfaVerifyResult（accessToken/refreshToken/expireIn），失败返回 null
     */
    verify(code: string): Promise<MfaVerifyResult | null>;
    reset(): void;
}
/** 忘记密码流程步骤 */
type ForgotStep = 'input' | 'verify';
/** 忘记密码状态 */
interface ForgotPasswordState {
    /** 当前步骤：input=输入账号发码，verify=输入验证码设置新密码 */
    step: ForgotStep;
    /** 正在发送验证码 */
    sending: boolean;
    /** 正在提交重置 */
    submitting: boolean;
    /** 倒计时秒数（0 表示可重新发送） */
    countdown: number;
    /** 错误信息 */
    error: string;
}
/** 忘记密码状态变更回调 */
type ForgotStateUpdater = (partial: Partial<ForgotPasswordState>) => void;
/**
 * 忘记密码业务逻辑核心类
 *
 * 封装两步重置密码流程（发码→重置），不依赖任何 UI 框架。
 * 倒计时由内部 setInterval 驱动，通过 `update` 回调通知框架。
 */
declare class ForgotPasswordLogic {
    private api;
    private update;
    private _timer;
    state: ForgotPasswordState;
    constructor(api: CubeApi, update: ForgotStateUpdater);
    private setState;
    /** 发送忘记密码验证码（步骤1） */
    sendCode(username: string, channel: string): Promise<boolean>;
    /** 重新发送验证码 */
    resendCode(username: string, channel: string): Promise<boolean>;
    /** 提交新密码重置（步骤2） */
    confirmReset(model: ResetPasswordModel): Promise<boolean>;
    /** 重置为初始状态 */
    reset(): void;
    private _startCountdown;
    private _clearCountdown;
}
/** 注册状态 */
interface RegisterState {
    sending: boolean;
    submitting: boolean;
    countdown: number;
    error: string;
    oauthPending: OAuthPendingInfo | null;
}
/** 注册状态变更回调 */
type RegisterStateUpdater = (partial: Partial<RegisterState>) => void;
/** 注册逻辑（密码注册/验证码注册/OAuth回跳注册） */
declare class RegisterLogic {
    private api;
    private update;
    private _timer;
    state: RegisterState;
    constructor(api: CubeApi, update: RegisterStateUpdater);
    private setState;
    sendRegisterCode(username: string, channel: 'Sms' | 'Mail'): Promise<boolean>;
    loadOAuthPendingInfo(token: string): Promise<OAuthPendingInfo | null>;
    register(model: RegisterModel): Promise<boolean>;
    reset(): void;
    private _startCountdown;
    private _clearCountdown;
}

/**
 * 列表页业务编排逻辑（框架无关核心）
 *
 * 将字段加载、列表查询、CRUD、导入导出、图表数据等列表页通用逻辑
 * 封装为框架无关的编排类，各框架通过适配器桥接到具体状态管理。
 */

/** 分页信息 */
interface Pagination {
    pageIndex: number;
    pageSize: number;
    totalCount: number;
}
/** 页面状态快照 */
interface PageState {
    /** 列表字段映射 */
    listFields: FieldMapping[];
    /** 搜索字段映射 */
    searchFields: FieldMapping[];
    /** 新增字段映射 */
    addFields: FieldMapping[];
    /** 编辑字段映射 */
    editFields: FieldMapping[];
    /** 详情字段映射 */
    detailFields: FieldMapping[];
    /** 主键字段名 */
    pkField: string;
    /** 表格数据 */
    tableData: Record<string, unknown>[];
    /** 统计行数据 */
    statData: Record<string, unknown> | null;
    /** 分页 */
    pagination: Pagination;
    /** 图表数据 */
    chartList: unknown[];
    /** 数据加载中 */
    loading: boolean;
    /** 表单提交中 */
    formLoading: boolean;
    /** 页面设置（由 meta 返回的 setting 字段） */
    pageSetting: PageSetting | null;
    /** 实体标识（meta.entity：名称/显示名/主键） */
    entity: EntityMeta | null;
    /** 工具栏自定义按钮（meta.toolbar，服务端已按权限过滤） */
    toolbar: ToolbarItem[];
    /** 页面 UI 扩展（meta.ui，核心不解释，透传给 preset 与渲染器） */
    ui: Record<string, unknown>;
    /** 当前页面生效的呈现配置（未注册为 null） */
    preset: PagePreset | null;
    /** 是否允许新增（来自 pageSetting 与菜单权限） */
    canAdd: boolean;
    /** 是否允许编辑（来自菜单权限） */
    canEdit: boolean;
    /** 是否允许删除（来自 pageSetting 与菜单权限） */
    canDelete: boolean;
    /** 是否允许导出（来自菜单权限） */
    canExport: boolean;
    /** 是否允许导入（来自菜单权限） */
    canImport: boolean;
    /** 是否可用开发功能（高级菜单 备份/还原/备份导出/清空数据表）。开发模式 && 系统管理员 */
    canDevelop: boolean;
}
/** 状态变更回调 */
type PageStateUpdater = (partial: Partial<PageState>) => void;
/** 单个字段的呈现补丁（preset，纯前端；不改字段类型与提交语义） */
interface FieldPresetPatch {
    /** 表头文案（写回 header） */
    label?: string;
    /** 列宽（写回 width；像素或 auto） */
    width?: number | 'auto';
    /** 对齐（写回 textAlign） */
    align?: 'left' | 'center' | 'right';
    /** 固定列（写回 fixed） */
    fixed?: 'left' | 'right';
    /** 渲染器名（写回 view） */
    renderer?: string;
    /** 是否隐藏（写回 visible=false） */
    hidden?: boolean;
    /** 行/模型级显示条件（写回 visibleWhen，由皮肤求值） */
    visibleWhen?: (model: Record<string, unknown>) => boolean;
    /** 模型级必填条件（写回 requiredWhen，由皮肤求值） */
    requiredWhen?: (model: Record<string, unknown>) => boolean;
}
/** 字段集合补丁：移除 → 补丁 → 排序 → 追加 */
interface FieldPresetSpec {
    /** 移除字段名 */
    remove?: string[];
    /** 字段补丁，键为字段名（大小写不敏感） */
    patch?: Record<string, FieldPresetPatch>;
    /** 追加字段（名称重复时跳过） */
    append?: DataField[];
    /** 列序；未列出的字段保持原序排在后面 */
    order?: string[];
}
/** 页面呈现配置（对应呈现架构 §6.6 / F1） */
interface PagePreset {
    /** 页面设置覆盖 */
    setting?: Partial<PageSetting>;
    /** 列表区 */
    list?: FieldPresetSpec;
    /** 树形列表父字段名；false 关闭自动识别（菜单/部门/地区等树形实体） */
    treeBy?: string | false;
    /** 表单区（新增/编辑/详情共用） */
    form?: FieldPresetSpec & {
        /** 弹窗/表单列数 */
        columns?: 1 | 2 | 3;
        /** 分组方式 */
        groupBy?: 'auto' | 'category' | 'tabs' | 'flat';
    };
    /** 搜索区 */
    search?: {
        remove?: string[];
        append?: DataField[];
    };
}
/**
 * 应用字段集合补丁：移除 → 补丁 → 排序 → 追加。
 *
 * 只改呈现字段（header/textAlign/view/visible/width/fixed/visibleWhen/requiredWhen），不改 typeName、dataSource 等提交语义。
 *
 * @param fields 原始字段数组
 * @param spec 补丁；为空时原样返回
 * @returns 应用补丁后的新数组
 */
declare function applyFieldPreset(fields: DataField[], spec?: FieldPresetSpec | null): DataField[];
/**
 * 注册页面呈现配置（同一路径后注册覆盖先注册）
 *
 * @param type 实体路径前缀（如 `/Admin/User`）
 * @param preset 页面呈现配置
 */
declare function registerPagePreset(type: string, preset: PagePreset): void;
/**
 * 取页面呈现配置
 *
 * @param type 实体路径前缀
 * @returns 页面呈现配置；未注册返回 null
 */
declare function getPagePreset(type?: string | null): PagePreset | null;
/** 清空 preset 注册表（测试用） */
declare function clearPagePresets(): void;
/** 魔方动作权限位（对齐 XCode.Membership.PermissionFlags） */
declare const PermissionFlags: {
    /** 查看 */
    readonly Detail: 1;
    /** 新增/导入 */
    readonly Insert: 2;
    /** 修改 */
    readonly Update: 4;
    /** 删除 */
    readonly Delete: 8;
};
/**
 * 解析用户权限串为 menuId → 权限位。
 *
 * 服务端 `UserInfo.permission` 格式为 `id#flag,id#flag`；`-1` 等价于 All（0xFFFFFFFF）。
 * 非法项（缺 #、非数字）跳过，不抛异常。
 *
 * @param value 权限串，可空
 * @returns menuId → 位集合；无有效项时返回空 Map
 */
declare function parsePermissionString(value?: string | null): Map<number, number>;
/**
 * 权限位测试：判断某菜单的位集合是否包含动作位。
 *
 * @param map 权限串解析结果
 * @param menuId 菜单编号；空表示无法判定
 * @param flag 动作位；空表示无法判定
 * @returns true 有权限 / false 无权限 / null 无法判定（交给调用方回退口径）
 */
declare function hasPermissionAction(map: Map<number, number>, menuId?: number | null, flag?: number | null): boolean | null;
/** PageLogic 构造选项 */
interface PageLogicOptions {
    /** CubeApi 实例 */
    api: CubeApi;
    /** 状态变更回调 */
    update: PageStateUpdater;
    /** 默认每页大小 */
    defaultPageSize?: number;
    /** 菜单权限（来自 auth-logic getMenuPermission），用于推断 canAdd/canEdit/canDelete 等；
     *  可传静态对象或返回对象的函数（菜单异步加载后动态读取） */
    menuPermissions?: Record<string, string> | (() => Record<string, string>);
    /** 当前用户权限串（UserInfo.permission，如 `1#3,2#8`）。提供时优先用 setting.menuId + requiredPermissions 做位测试 */
    userPermission?: string | (() => string | undefined);
    /** 是否系统管理员。true 时编辑/删除等动作直通（对齐服务端系统角色） */
    isSystemAdmin?: boolean | (() => boolean);
    /** 页面呈现配置；缺省按实体路径从注册表查找 */
    preset?: PagePreset | null;
}
/**
 * 列表页业务编排逻辑核心类
 */
declare class PageLogic {
    private api;
    private update;
    private state;
    private getMenuPermissions;
    private getUserPermission;
    private getIsSystemAdmin;
    private explicitPreset?;
    constructor(options: PageLogicOptions);
    /** 当前状态快照 */
    getState(): Readonly<PageState>;
    /** 并行加载 5 类字段元数据，同时提取页面设置与权限标志 */
    loadFields(type: string): Promise<void>;
    /** 加载列表数据（分页 + 搜索） */
    loadData(type: string, searchParams?: Record<string, unknown>): Promise<void>;
    /** 设置分页参数 */
    setPagination(page: number, pageSize?: number): void;
    /** 新增记录 */
    add(type: string, data: Record<string, unknown>): Promise<ApiResponse<unknown>>;
    /** 编辑记录 */
    update_(type: string, data: Record<string, unknown>): Promise<ApiResponse<unknown>>;
    /** 删除单条记录 */
    remove(type: string, id: number | string): Promise<ApiResponse<unknown>>;
    /** 恢复软删除单条记录 */
    restore(type: string, id: number | string): Promise<ApiResponse<unknown>>;
    /** 批量删除 */
    deleteSelect(type: string, keys: (number | string)[]): Promise<ApiResponse<unknown>>;
    /** 按条件删除，params 为搜索条件（至少需携带一个参数，否则后端拒绝） */
    deleteAll(type: string, params?: Record<string, unknown>): Promise<ApiResponse<unknown>>;
    /** 获取详情 */
    getDetail<T = Record<string, unknown>>(type: string, id: number | string): Promise<T>;
    /** 获取导出 URL */
    getExportUrl(type: string, format: string): string;
    /** 导入文件 */
    importFile(type: string, file: File): Promise<ApiResponse<unknown>>;
    /** 上传文件，type 为实体路径前缀，options.id 为主记录主键（0=新增） */
    uploadFile(type: string, file: File, options?: {
        id?: number;
        title?: string;
    }): Promise<ApiResponse<Record<string, unknown>>>;
    /** 加载图表数据 */
    loadChart(type: string): Promise<unknown[]>;
    /** 字典查询 */
    lookup(codes: string): Promise<ApiResponse<Record<string, Record<string, unknown>[]>>>;
}

export { type PageParams as $, AREA_CHILDREN_PATH as A, type BindsResult as B, type CubeApi as C, type DataField as D, type EntityMeta as E, type FieldMapping as F, type LoginResult as G, MaxBatchDelete as H, type MenuItem as I, MfaLoginLogic as J, KEY_COLUMN_WIDTH as K, type LoginConfig as L, MEDIA_COLUMN_WIDTH as M, type MfaSetupResult as N, type MfaState as O, type MfaStateUpdater as P, type MfaVerifyResult as Q, NARROW_COLUMN_WIDTH as R, NUMBER_COLUMN_WIDTH as S, type OAuthPendingInfo as T, type OAuthPlatform as U, type OAuthProvider as V, type PageInfo as W, PageLogic as X, type PageLogicOptions as Y, type PageMeta as Z, type PageMetaData as _, AREA_PARENTS_PATH as a, resolveExistingKey as a$, type PagePreset as a0, type PageSetting as a1, type PageState as a2, type PageStateUpdater as a3, type Pagination as a4, type PasswordLoginOptions as a5, PermissionFlags as a6, RegisterLogic as a7, type RegisterModel as a8, type RegisterState as a9, clearPagePresets as aA, createApiClient as aB, createAreaApi as aC, createAreaCascade as aD, createConfigApi as aE, createCubeApi as aF, createMenuApi as aG, createPageApi as aH, createRequest as aI, createSiteApi as aJ, createUserApi as aK, expandPageMeta as aL, extractTokenFromHash as aM, getPagePreset as aN, hasDataSource as aO, hasPermissionAction as aP, isNumericMapKey as aQ, joinTimeSpan as aR, mapValueKey as aS, normalizeAreaOptions as aT, normalizeAreaPath as aU, parseDecimalItemType as aV, parsePermissionString as aW, passwordLoginWithChallenge as aX, registerPagePreset as aY, resolveColumnAlign as aZ, resolveColumnWidth as a_, type RegisterStateUpdater as aa, type RequiredPermissions as ab, type ResetPasswordModel as ac, type ResponseErrorInfo as ad, type SiteAiFeature as ae, type SiteConfig as af, type SiteFeatures as ag, type SiteLanguage as ah, type SiteLanguageInfo as ai, TIME_COLUMN_WIDTH as aj, type TenantItem as ak, type TimeSpanParts as al, type TimeSpanUnit as am, TokenManager as an, type TokenRefreshOptions as ao, type TokenStorage as ap, type ToolbarItem as aq, type ToolbarKind as ar, type UserBind as as, type UserInfo as at, type VerifyContactModel as au, type VerifyStatus as av, type WidgetType as aw, applyFieldPreset as ax, areaLevelOf as ay, clearPageMetaCache as az, type ActivateModel as b, resolveModelKey as b0, resolveWidget as b1, resolveWidgets as b2, secondsToTimeSpan as b3, setMetaCacheTtl as b4, splitTimeSpan as b5, timeSpanToSeconds as b6, timeSpanUnitOfDescription as b7, type ApiClientOptions as c, ApiError as d, type ApiResponse as e, type AreaApi as f, AreaCascade as g, type AreaCascadeDeps as h, type AreaCascadeState as i, type AreaOption as j, type AuthCategory as k, AuthLogic as l, type AuthState as m, type AuthStateUpdater as n, type CaptchaResult as o, type ChallengeResult as p, type ChangePasswordModel as q, type CubeApiOptions as r, type FieldError as s, FieldKind as t, type FieldPresetPatch as u, type FieldPresetSpec as v, ForgotPasswordLogic as w, type ForgotPasswordState as x, type ForgotStateUpdater as y, type ForgotStep as z };

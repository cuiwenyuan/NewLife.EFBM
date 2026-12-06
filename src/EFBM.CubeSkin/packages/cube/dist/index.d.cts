import { C as CubeApi, F as FieldMapping, D as DataField } from './index-wSnhmQ0x.cjs';
export { A as AREA_CHILDREN_PATH, a as AREA_PARENTS_PATH, b as ActivateModel, c as ApiClientOptions, d as ApiError, e as ApiResponse, f as AreaApi, g as AreaCascade, h as AreaCascadeDeps, i as AreaCascadeState, j as AreaOption, k as AuthCategory, l as AuthLogic, m as AuthState, n as AuthStateUpdater, B as BindsResult, o as CaptchaResult, p as ChallengeResult, q as ChangePasswordModel, r as CubeApiOptions, E as EntityMeta, s as FieldError, t as FieldKind, u as FieldPresetPatch, v as FieldPresetSpec, w as ForgotPasswordLogic, x as ForgotPasswordState, y as ForgotStateUpdater, z as ForgotStep, K as KEY_COLUMN_WIDTH, L as LoginConfig, G as LoginResult, M as MEDIA_COLUMN_WIDTH, H as MaxBatchDelete, I as MenuItem, J as MfaLoginLogic, N as MfaSetupResult, O as MfaState, P as MfaStateUpdater, Q as MfaVerifyResult, R as NARROW_COLUMN_WIDTH, S as NUMBER_COLUMN_WIDTH, T as OAuthPendingInfo, U as OAuthPlatform, V as OAuthProvider, W as PageInfo, X as PageLogic, Y as PageLogicOptions, Z as PageMeta, _ as PageMetaData, $ as PageParams, a0 as PagePreset, a1 as PageSetting, a2 as PageState, a3 as PageStateUpdater, a4 as Pagination, a5 as PasswordLoginOptions, a6 as PermissionFlags, a7 as RegisterLogic, a8 as RegisterModel, a9 as RegisterState, aa as RegisterStateUpdater, ab as RequiredPermissions, ac as ResetPasswordModel, ad as ResponseErrorInfo, ae as SiteAiFeature, af as SiteConfig, ag as SiteFeatures, ah as SiteLanguage, ai as SiteLanguageInfo, aj as TIME_COLUMN_WIDTH, ak as TenantItem, al as TimeSpanParts, am as TimeSpanUnit, an as TokenManager, ao as TokenRefreshOptions, ap as TokenStorage, aq as ToolbarItem, ar as ToolbarKind, as as UserBind, at as UserInfo, au as VerifyContactModel, av as VerifyStatus, aw as WidgetType, ax as applyFieldPreset, ay as areaLevelOf, az as clearPageMetaCache, aA as clearPagePresets, aB as createApiClient, aC as createAreaApi, aD as createAreaCascade, aE as createConfigApi, aF as createCubeApi, aG as createMenuApi, aH as createPageApi, aI as createRequest, aJ as createSiteApi, aK as createUserApi, aL as expandPageMeta, aM as extractTokenFromHash, aN as getPagePreset, aO as hasDataSource, aP as hasPermissionAction, aQ as isNumericMapKey, aR as joinTimeSpan, aS as mapValueKey, aT as normalizeAreaOptions, aU as normalizeAreaPath, aV as parseDecimalItemType, aW as parsePermissionString, aX as passwordLoginWithChallenge, aY as registerPagePreset, aZ as resolveColumnAlign, a_ as resolveColumnWidth, a$ as resolveExistingKey, b0 as resolveModelKey, b1 as resolveWidget, b2 as resolveWidgets, b3 as secondsToTimeSpan, b4 as setMetaCacheTtl, b5 as splitTimeSpan, b6 as timeSpanToSeconds, b7 as timeSpanUnitOfDescription } from './index-wSnhmQ0x.cjs';
import 'axios';

/**
 * 后端服务控制器识别
 *
 * 魔方 WebAPI 版路由约定：
 * - 实体/后台控制器位于 {area}，固定带 /api 前缀，如 /api/Admin/User/Index
 * - 服务控制器（Auth/Sso/Mfa/OAuth/Notify/Ai/CubeController）不带 /api 前缀，如 /Auth/Login、/Sso/Login、/Notify/Count、/Cube/MenuTree
 * - 注意 Cube 区域实体控制器（/Cube/App、/Cube/CronJob 等）仍带 /api 前缀
 */
/**
 * 由实体 baseURL 派生服务接口 baseURL
 *
 * 实体接口带 /api 路径前缀，服务接口（Auth/Cube/Sso/Mfa）不带：
 * - `http://host:7116/api` → `http://host:7116`（跨域部署，保留协议+主机+端口）
 * - `/api` 或 `''` → `''`（同域部署）
 *
 * @param baseUrl 实体 baseURL（如 '/api' 或 'http://host/api'）
 * @returns 服务接口 baseURL
 */
declare function getServiceBaseUrl(baseUrl?: string): string;
/**
 * 解析最终请求地址：合并 baseUrl（主机，可选带 /api 前缀）与相对 url，
 * 按「baseUrl 是否含 /api」与「url 是否为服务接口」统一去重 / 补 /api。
 *
 * 规则：
 * - baseUrl 含 /api（如 http://host:5000/api）：实体请求保留 /api、服务接口去掉 /api；
 *   url 自身若已带 /api 则去重，避免得到 http://host/api/api/...。
 * - baseUrl 不含 /api（如 http://host:5000，cube-vue 推荐只传纯主机）：
 *   服务接口不补前缀；非服务接口已带 /api 的不重复补、缺 /api 则补。
 * - 绝对地址（含协议或 //）原样返回。
 *
 * @param baseUrl 基础地址（如 'http://host:5000' 或 'http://host:5000/api'）
 * @param url 相对请求路径
 * @returns 完整请求地址
 */
declare function resolveRequestUrl(baseUrl: string, url: string): string;
/**
 * 判断请求路径是否为服务接口（后端路由不带 /api 前缀）
 *
 * 用于前端请求层决定是否拼接 /api 前缀：服务接口直接请求，实体接口由 baseURL 提供 /api。
 *
 * @param url 请求路径，如 '/Auth/Login'、'/Cube/MenuTree'、'/Admin/User/Index'
 * @returns true 表示服务接口，无需拼接 /api 前缀
 */
declare function isServiceApiPath(url: string): boolean;

/**
 * 密码安全工具
 *
 * 使用浏览器原生 Web Crypto API（无需额外依赖）实现 RSA-OAEP 密码加密，
 * 配合后端 GET /Auth/Challenge 接口防止密码明文传输。
 */
/**
 * 使用 RSA-OAEP/SHA-256 加密密码（浏览器原生 Web Crypto API）
 *
 * 配合后端 GET /Auth/Challenge 接口使用，防止密码明文传输：
 * 1. 调用 getChallenge() 获取 { challengeId, publicKey }
 * 2. 调用本函数 encryptPassword(password, publicKey) 得到 encryptedBase64
 * 3. 提交 POST /Auth/Login 携带 { username, password: encryptedBase64, challengeId }
 *
 * @param password 用户输入的原始密码
 * @param publicKey 后端返回的 PEM(SPKI) 格式 RSA 公钥
 * @returns Base64 编码的加密密文
 */
declare function encryptPassword(password: string, publicKey: string): Promise<string>;

/**
 * 页面工具函数集（零框架依赖）
 *
 * 提供 URL 变量替换、权限检查、菜单查找、导出格式常量等通用工具。
 * 所有皮肤包共享此模块，避免重复实现。
 */
/** 菜单树节点（最小必要字段） */
interface MenuNode {
    url?: string;
    permissions?: Record<string, string>;
    children?: MenuNode[];
}
/** 权限码常量（2 的幂） */
declare const Auth: {
    /** 查看 */
    readonly VIEW: 1;
    /** 新增 */
    readonly ADD: 2;
    /** 编辑 */
    readonly EDIT: 4;
    /** 删除 */
    readonly DELETE: 8;
    /** 导出 */
    readonly EXPORT: 16;
    /** 导入 */
    readonly IMPORT: 32;
};
type AuthCode = (typeof Auth)[keyof typeof Auth];
/** 导出格式定义 */
interface ExportFormat {
    /** 后端 format 参数值 */
    key: string;
    /** 显示标签 */
    label: string;
}
/** 预定义导出格式列表 */
declare const EXPORT_FORMATS: ExportFormat[];
/** 大小写不敏感取值：行 JSON 键与模板占位符大小写可能不一致（后端 camelCase vs 元数据 PascalCase） */
/**
 * 读取数据行的字段值（字段名大小写不敏感）
 *
 * 行数据来自实体接口，键名是 camelCase（`id`/`onlineTime`）；字段元数据的 `name` 是 PascalCase（`ID`/`OnlineTime`）。
 * 各皮肤的列表单元格、详情与表单回显都应经由此函数取值，避免某个皮肤按 `row[field.name]` 精确匹配导致整列空白。
 *
 * @param row - 数据行对象
 * @param name - 字段名（PascalCase 或 camelCase 均可）
 * @returns 字段值；未找到返回 undefined
 *
 * @example
 * getFieldValue({ id: 42 }, 'ID') // 42
 * getFieldValue({ onlineTime: 60 }, 'OnlineTime') // 60
 */
declare function getFieldValue(row: Record<string, unknown> | null | undefined, name: string): unknown;
/**
 * URL 变量替换：将 `/path/{Id}` 替换为 `/path/123`，字段名大小写不敏感匹配
 *
 * @param url - 含变量占位符的 URL 模板
 * @param row - 数据行对象
 * @returns 替换后的 URL
 *
 * @example
 * resolveUrl('/Admin/User/Detail?id={Id}', { id: 42 })
 * // => '/Admin/User/Detail?id=42'
 */
declare function resolveUrl(url: string, row: Record<string, unknown>): string;
/**
 * 字符串转小驼峰
 *
 * @example toCamelCase("User_Name") → "userName"
 * @example toCamelCase("UserName") → "userName"
 */
declare function toCamelCase(str: string): string;
/**
 * 按 System.Text.Json 默认 camelCase 策略转换字段名。
 *
 * 与 {@link toCamelCase} 的区别：首部连续大写缩写会整体转小写，仅保留最后一个大写
 * （当其后为小写时）。用于对齐对象接口的 JSON 键名：
 * `AISwitch → aiSwitch`、`SQLPath → sqlPath`、`IPAddress → ipAddress`、`ID → id`。
 *
 * 列表投影接口另有「仅小写首字母」口径（`aISwitch`），两者都需兼容。
 *
 * @param name - 实体属性名（PascalCase）
 * @returns camelCase 键名
 *
 * @example
 * toJsonCamelCase('AISwitch') // 'aiSwitch'
 * toJsonCamelCase('Name') // 'name'
 */
declare function toJsonCamelCase(name: string): string;
/**
 * 检查当前权限映射中是否包含指定权限码
 *
 * @param perms - 菜单的 permissions 对象 `{ "2": "添加", "4": "编辑" }`
 * @param auth - 要检查的权限码（Auth.ADD / Auth.EDIT 等）
 * @returns 是否具备该权限
 */
declare function checkAuth(perms: Record<string, string>, auth: AuthCode | number): boolean;
/**
 * 递归查找菜单树中 URL 匹配的节点
 *
 * @param menus - 菜单树根节点数组
 * @param path - 当前路径（如 `/Admin/User`）
 * @returns 匹配的菜单节点，或 undefined
 */
declare function findMenu<T extends MenuNode>(menus: T[], path: string): T | undefined;
/**
 * 获取指定路径的菜单权限映射
 *
 * @param menus - 菜单树
 * @param path - 当前路径
 * @returns 权限码到权限名的映射
 */
declare function getMenuPermission<T extends MenuNode>(menus: T[], path: string): Record<string, string>;
/**
 * 构造统一导出下载 URL
 *
 * @param type - 路径前缀，如 `/Admin/User`
 * @param format - 导出格式，如 `Excel`、`Csv`
 * @param baseUrl - API 基础路径（可选）
 * @returns 完整导出 URL
 */
declare function buildExportUrl(type: string, format: string, baseUrl?: string): string;
/**
 * 分解二进制权限值为各权限码数组
 *
 * @param value - 权限值（如 23 = 1+2+4+16）
 * @returns 各权限码数组 [1, 2, 4, 16]
 */
declare function decomposePowerOfTwo(value: number): number[];

/**
 * 工作台（Dashboard）业务逻辑与视图模型
 *
 * 后端 `Admin/Index/Dashboard` 返回弱类型的聚合数据（KPI + 内容卡 + 快捷入口 + 个人信息 + 系统信息），
 * `Admin/Index/MonitorData` 返回 CPU/内存快照。各皮肤只需按本模块输出的视图模型渲染，
 * 不再各自实现数据归一化，避免多皮肤口径漂移。
 */

/** 工作台后端控制器路径前缀 */
declare const WORKBENCH_TYPE = "Admin/Index";
/** 聚合数据动作名 */
declare const WORKBENCH_DASHBOARD_ACTION = "Dashboard";
/** 监控快照动作名 */
declare const WORKBENCH_MONITOR_ACTION = "MonitorData";
/** 监控曲线最多保留的点数。5 秒一轮，约保留最近 5 分钟 */
declare const MAX_MONITOR_POINTS = 60;
/** 监控轮询间隔（毫秒） */
declare const MONITOR_POLL_INTERVAL = 5000;
/** 工作台 KPI 指标卡 */
interface WorkbenchKpi {
    /** 部件名称，如 UserCount */
    name: string;
    /** 显示标题 */
    label: string;
    /** 主数值。后端可能返回数字或已格式化文本 */
    value: string | number;
    /** 趋势/说明文本 */
    trend?: string;
    /** 配色名：blue/green/cyan/orange/red/purple/grey */
    color?: string;
    /** 点击跳转地址 */
    url?: string;
}
/** 工作台内容卡 */
interface WorkbenchWidget {
    /** 部件名称，如 Profile/Monitor/SysInfo */
    name: string;
    /** 卡片标题 */
    title: string;
    /** 图标名 */
    icon?: string;
    /** 12 栅格宽度 */
    cols?: number;
    /** 分类：系统/个人/通用/业务模块名 */
    category?: string;
    /** 卡片类型：Kpi/Content/Html/Kv/Chart */
    widgetType: string;
    /** 部件数据。Chart 卡由前端独立轮询 MonitorData，此处为 null */
    data: unknown;
}
/** 快捷入口 */
interface WorkbenchQuickLink {
    name: string;
    url: string;
    icon?: string;
}
/** 工作台聚合响应 */
interface WorkbenchData {
    user?: {
        name?: string;
        displayName?: string;
        roles?: string[] | string;
    };
    kpis: WorkbenchKpi[];
    hiddenKpis?: WorkbenchKpi[];
    widgets: WorkbenchWidget[];
    hiddenWidgets?: WorkbenchWidget[];
    quickLinks?: WorkbenchQuickLink[];
    profile?: {
        name?: string;
        displayName?: string;
        roleNames?: string | string[];
        online?: boolean;
        logins?: number;
        lastLogin?: string;
        lastLoginIP?: string;
        registerTime?: string;
    };
    sysInfo?: Record<string, unknown>;
}
/** `Admin/Index/MonitorData` 单次快照 */
interface MonitorSnapshot {
    /** X 轴新点。约定为单元素数组 */
    xs?: string[];
    /** 各系列新数据。约定 [CPU 百分比, 内存百分比] */
    series?: number[][];
    /** 已用内存（MB） */
    memUsed?: number;
    /** 总内存（MB） */
    memTotal?: number;
}
/** 前端累计的监控点 */
interface MonitorPoint {
    /** 时间标签 */
    label: string;
    /** CPU 使用率（0-100） */
    cpu: number;
    /** 内存使用率（0-100） */
    memory: number;
    /** 已用内存（MB） */
    memUsed?: number;
    /** 总内存（MB） */
    memTotal?: number;
}
/** 键值行。链接型值已解析出 href/text，皮肤不得直接输出 HTML */
interface WorkbenchRow {
    key: string;
    text: string;
    link: {
        href: string;
        text: string;
        external: boolean;
    } | null;
}
/** 快捷入口项 */
interface WorkbenchLink {
    name: string;
    url: string;
    icon?: string;
}
/** 登录/在线列表项 */
interface WorkbenchLogItem {
    title: string;
    subtitle: string;
    time: string;
}
/** KPI 视图项。数值已转文本，配色已收敛为合法语义色 */
interface WorkbenchKpiView {
    name: string;
    label: string;
    value: string;
    trend?: string;
    color: string;
    url?: string;
}
/** 内容卡视图项 */
interface WorkbenchWidgetView {
    name: string;
    title: string;
    icon?: string;
    cols: number;
    /** 卡片呈现类型 */
    kind: 'profile' | 'quickLinks' | 'loginLog' | 'monitor' | 'kv' | 'text' | 'empty';
    /** 个人信息卡 */
    profile?: {
        name: string;
        displayName: string;
        initial: string;
        online: boolean;
        roles: string[];
        rows: WorkbenchRow[];
    };
    /** 快捷入口卡 */
    links?: WorkbenchLink[];
    /** 登录与在线卡 */
    logins?: WorkbenchLogItem[];
    onlines?: WorkbenchLogItem[];
    /** 键值卡 */
    rows?: WorkbenchRow[];
    /** 纯文本卡 */
    text?: string;
}
/** 工作台整体视图模型 */
interface WorkbenchView {
    displayName: string;
    roles: string[];
    roleText: string;
    kpis: WorkbenchKpiView[];
    widgets: WorkbenchWidgetView[];
    quickLinks: WorkbenchLink[];
    sysInfoRows: WorkbenchRow[];
    /** 是否含需要轮询监控数据的图表卡 */
    hasChartWidget: boolean;
    /** 是否有可渲染内容 */
    hasContent: boolean;
}
/** 监控曲线 SVG 坐标 */
interface MonitorChartGeometry {
    width: number;
    height: number;
    /** CPU 折线 points 值，空数据为空串 */
    cpuPoints: string;
    /** 内存折线 points 值，空数据为空串 */
    memPoints: string;
}
/** 判断后端业务响应是否成功。兼容 code=0 与 code=200 两种历史约定 */
declare function isSuccessCode(code: unknown): boolean;
/** 任意值转为可展示文本。对象转 JSON，HTML 标签剥离，空值显示 - */
declare function formatCell(value: unknown): string;
/**
 * 从后端键值中提取链接
 *
 * SysInfo 等部件允许返回 `<a href="/Admin/Index/Main">查看完整服务器信息 »</a>`。
 * 皮肤不得把服务端字符串当 HTML 注入，只解析出 href/text 后用路由链接渲染。
 */
declare function extractLink(value: unknown): {
    href: string;
    text: string;
} | null;
/** 角色字段可能是逗号分隔字符串或数组，统一为数组 */
declare function normalizeRoles(value: string | string[] | undefined | null): string[];
/** 是否为站外链接 */
declare function isExternalLink(href: string): boolean;
/** 把未知值收窄为普通对象。数组/原始值返回空对象，避免模板访问属性报错 */
declare function asRecord(value: unknown): Record<string, unknown>;
/** 归一化 KPI 配色，未知值回退蓝色，避免把后端字符串直接拼进样式 */
declare function normalizeKpiColor(color?: string | null): string;
/** 归一化 12 栅格宽度。缺省 6，越界收敛到 1-12 */
declare function normalizeCols(cols?: number | null): number;
/** 从 MonitorData 响应提取一个监控点。数据缺失时返回 null，避免把脏数据画进曲线 */
declare function toMonitorPoint(snapshot: MonitorSnapshot | null | undefined): MonitorPoint | null;
/** 追加监控点并限制最大长度。返回新数组，不修改入参 */
declare function appendMonitorPoint(points: MonitorPoint[], point: MonitorPoint | null, max?: number): MonitorPoint[];
/** 构建监控曲线 SVG 折线坐标。数据为空时返回空串 */
declare function buildMonitorChart(points: MonitorPoint[], width?: number, height?: number): MonitorChartGeometry;
/**
 * 构建工作台视图模型
 *
 * 输入后端聚合响应，输出皮肤可直接渲染的结构：KPI 数值已转文本、配色已收敛、
 * 内容卡已按呈现类型分类、快捷入口与系统信息行已归一化。
 */
declare function buildWorkbenchView(data: WorkbenchData | null | undefined): WorkbenchView;
/**
 * 创建工作台数据加载器
 *
 * 各皮肤自行管理响应式状态，这里只统一请求路径与成功判定：
 * `load()` 拉取聚合数据，`pollMonitor()` 拉取一次监控快照。
 */
declare function createWorkbenchLoader(api: CubeApi): {
    /** 拉取工作台聚合数据 */
    load(): Promise<{
        data?: WorkbenchData;
        error?: string;
    }>;
    /** 拉取一次监控快照 */
    pollMonitor(): Promise<MonitorPoint | null>;
};

/**
 * 响应式布局判定（SKIN-11 屏幕宽度基础兼容）
 *
 * 皮肤布局共用同一断点口径，避免各皮肤各写一套 magic number。
 */
/** 窄屏断点（像素）。小于该宽度时侧边栏自动折叠，内容区按 100% 宽度渲染 */
declare const MOBILE_BREAKPOINT = 768;
/**
 * 是否需要自动折叠侧边栏
 *
 * @param width 视口宽度（像素）
 * @returns 窄屏返回 true；非法宽度返回 false
 * @example
 * ```ts
 * if (shouldAutoCollapseSidebar(window.innerWidth)) appStore.collapsed = true;
 * ```
 */
declare function shouldAutoCollapseSidebar(width: number): boolean;

/**
 * 列表页「表格 / 图表」视图切换逻辑
 *
 * 各皮肤（Vue / React / Svelte 家族）都实现了同一套图表视图行为：切换按钮在两种视图间来回切换、
 * 图表接口返回非数组时按空列表处理、离开图表视图时释放 ECharts 实例。
 * 统一收敛到本模块，避免多皮肤口径漂移，并让行为可单测。
 */
/** 列表视图模式。表格视图为主视图，图表视图按需加载图表数据 */
type ListViewMode = 'table' | 'chart';
/** 在表格视图与图表视图之间切换 */
declare function toggleListView(mode: ListViewMode): ListViewMode;
/** 切换到指定视图后是否需要释放图表实例。进入图表视图时由渲染逻辑初始化，离开时才释放 */
declare function shouldDisposeCharts(next: ListViewMode): boolean;
/** 归一化图表接口返回。非数组或空数组统一返回空数组，供各皮肤渲染「暂无图表」空状态 */
declare function normalizeChartList(payload: unknown): Record<string, unknown>[];

/**
 * 表单必填校验
 *
 * 各皮肤的新增/编辑表单都按字段元数据里的 `required` 拦截空值。校验口径统一收敛到本模块，
 * 避免各皮肤各写一套（Vue 皮肤已有等价实现，SPA 皮肤直接复用本函数）。
 */

/** 校验错误：字段名与提示文案 */
interface FieldValidationError {
    /** 字段名（提交时的键） */
    name: string;
    /** 提示文案 */
    message: string;
}
/** 判断字段值是否为空（空串、仅空白、空数组、null/undefined 都算空） */
declare function isBlankValue(value: unknown): boolean;
/**
 * 校验字段列表中的必填项
 *
 * 字段元数据名为 PascalCase（`Name`/`RoleId`），表单模型多为接口回填的 camelCase（`name`/`roleId`），
 * 因此取值按大小写不敏感匹配；映射字段（`RoleName` → `RoleId`）先取关联键，未提交时回退字段自身键。
 *
 * @param fields 表单字段（字段映射或字段元数据，按界面顺序）
 * @param values 当前表单值
 * @param keyOf 字段名到表单值键的映射。多数皮肤直接同名；个别皮肤把字段名转小驼峰后入表单
 * @returns 错误列表；全部通过时返回空数组
 */
declare function validateRequiredFields(fields: Array<FieldMapping | DataField>, values: Record<string, unknown>, keyOf?: (name: string) => string): FieldValidationError[];

/**
 * 多标签页（页签导航）纯逻辑
 *
 * Vue 皮肤以 Pinia store 实现，其余皮肤此前没有。本模块把「打开/关闭/关闭其他/关闭全部」
 * 的判定收敛为框架无关的纯函数，各皮肤只负责渲染与路由跳转。
 */
/** 单个标签页 */
interface TabItem {
    /** 唯一标识：路径 + query 序列化结果 */
    id: string;
    /** 路由路径（不含 query） */
    path: string;
    /** 完整路径（含 query/hash） */
    fullPath: string;
    /** 标签标题 */
    title: string;
    /** 是否可关闭。首页标签不可关闭 */
    closable: boolean;
}
/** 首页路径。命中时标签不可关闭 */
declare const HOME_PATHS: string[];
/** 判断路径是否为不可关闭的首页 */
declare function isHomePath(path: string): boolean;
/** 由路径与完整路径生成标签 id；query 不同视为不同标签，hash 不参与 */
declare function buildTabId(path: string, fullPath: string): string;
/**
 * 打开标签：已存在则更新标题并保持顺序，不存在则追加到末尾
 *
 * @param tabs 当前标签列表
 * @param tab 待打开的标签
 * @returns 新数组
 */
declare function openTab(tabs: TabItem[], tab: TabItem): TabItem[];
/**
 * 关闭标签
 *
 * @param tabs 当前标签列表
 * @param id 待关闭标签 id
 * @param activeId 当前激活标签 id
 * @returns 新的标签列表；若关闭后需要切换激活标签，`nextActiveId` 给出目标；无需切换时为 null
 */
declare function closeTab(tabs: TabItem[], id: string, activeId: string): {
    tabs: TabItem[];
    nextActiveId: string | null;
};
/** 关闭其他标签：保留不可关闭的标签与指定标签 */
declare function closeOtherTabs(tabs: TabItem[], id: string): TabItem[];
/** 关闭全部标签：只保留不可关闭的标签 */
declare function closeAllTabs(tabs: TabItem[]): TabItem[];
/** 由路径与标题构造标签 */
declare function createTab(path: string, fullPath: string, title: string): TabItem;

/**
 * 工作台卡片布局（拖动排序 / 隐藏 / 持久化）纯逻辑
 *
 * 后端 `Admin/Index/GetWidgetLayout|SaveWidgetLayout|ResetWidgetLayout` 以
 * `{ [卡片名]: { sort, hide } }` 形式按用户持久化。本模块只做「布局 ⇄ 卡片列表」的归一化与接口封装，
 * 与具体 UI 框架无关，各皮肤（含 Vue）共用同一套口径。
 */

/** 单个卡片的布局项 */
interface WidgetLayout {
    /** 排序位置，越小越靠前 */
    sort?: number;
    /** 是否隐藏 */
    hide?: boolean;
}
/** 卡片名 → 布局项 */
type WidgetLayoutMap = Record<string, WidgetLayout>;
/** 参与布局的最小卡片契约。各皮肤的工作台卡片视图模型均满足该形状 */
interface LayoutWidget {
    /** 卡片名，作为布局的唯一键 */
    name: string;
}
/** 应用布局后的卡片分组 */
interface RankedWidgets<T extends LayoutWidget> {
    /** 可见卡片，已按 sort 排序 */
    visible: T[];
    /** 隐藏卡片，已按 sort 排序 */
    hidden: T[];
}
/**
 * 把后端布局应用到卡片列表
 *
 * 未在布局中登记的卡片按原始顺序排在已登记卡片之后；`hide` 为 true 的卡片进入 hidden。
 *
 * @param widgets 后端下发的卡片列表
 * @param layout 用户布局
 * @returns 可见与隐藏两组卡片
 */
declare function mergeWidgetsWithLayout<T extends LayoutWidget>(widgets: T[], layout?: WidgetLayoutMap | null): RankedWidgets<T>;
/**
 * 由当前可见/隐藏顺序生成待保存的布局
 *
 * @param visible 可见卡片（顺序即显示顺序）
 * @param hidden 隐藏卡片（顺序即恢复顺序）
 * @returns 卡片名 → 布局项
 */
declare function buildWidgetLayout<T extends LayoutWidget>(visible: T[], hidden: T[]): WidgetLayoutMap;
/**
 * 把卡片移动到目标卡片的位置
 *
 * 语义与 Vue 皮肤既有实现一致：被拖动卡片插入到目标卡片所在的索引位置，
 * 向后拖动时表现为落在目标卡片之后。
 *
 * @param list 当前可见卡片
 * @param from 被拖动卡片名
 * @param to 目标卡片名
 * @returns 新数组；名称找不到时原样返回拷贝
 */
declare function moveWidget<T extends LayoutWidget>(list: T[], from: string, to: string): T[];
/**
 * 创建工作台卡片布局加载器
 *
 * 三个动作都以「是否成功」返回，提示文案由各皮肤自行决定。
 */
declare function createWidgetLayoutLoader(api: CubeApi): {
    /** 读取用户布局。接口不可用时回退默认顺序，不打断工作台主流程 */
    load(): Promise<WidgetLayoutMap>;
    /** 保存布局 */
    save(layout: WidgetLayoutMap): Promise<boolean>;
    /** 重置布局为后端默认 */
    reset(): Promise<boolean>;
};

export { Auth, type AuthCode, CubeApi, DataField, EXPORT_FORMATS, type ExportFormat, FieldMapping, type FieldValidationError, HOME_PATHS, type LayoutWidget, type ListViewMode, MAX_MONITOR_POINTS, MOBILE_BREAKPOINT, MONITOR_POLL_INTERVAL, type MenuNode, type MonitorChartGeometry, type MonitorPoint, type MonitorSnapshot, type RankedWidgets, type TabItem, WORKBENCH_DASHBOARD_ACTION, WORKBENCH_MONITOR_ACTION, WORKBENCH_TYPE, type WidgetLayout, type WidgetLayoutMap, type WorkbenchData, type WorkbenchKpi, type WorkbenchKpiView, type WorkbenchLink, type WorkbenchLogItem, type WorkbenchQuickLink, type WorkbenchRow, type WorkbenchView, type WorkbenchWidget, type WorkbenchWidgetView, appendMonitorPoint, asRecord, buildExportUrl, buildMonitorChart, buildTabId, buildWidgetLayout, buildWorkbenchView, checkAuth, closeAllTabs, closeOtherTabs, closeTab, createTab, createWidgetLayoutLoader, createWorkbenchLoader, decomposePowerOfTwo, encryptPassword, extractLink, findMenu, formatCell, getFieldValue, getMenuPermission, getServiceBaseUrl, isBlankValue, isExternalLink, isHomePath, isServiceApiPath, isSuccessCode, mergeWidgetsWithLayout, moveWidget, normalizeChartList, normalizeCols, normalizeKpiColor, normalizeRoles, openTab, resolveRequestUrl, resolveUrl, shouldAutoCollapseSidebar, shouldDisposeCharts, toCamelCase, toJsonCamelCase, toMonitorPoint, toggleListView, validateRequiredFields };

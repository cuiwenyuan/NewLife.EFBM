import { UseBoundStore, StoreApi } from 'zustand';
import { m as AuthState, e as ApiResponse, G as LoginResult, k as AuthCategory, at as UserInfo, I as MenuItem, x as ForgotPasswordState, ac as ResetPasswordModel, a9 as RegisterState, T as OAuthPendingInfo, a8 as RegisterModel, C as CubeApi, a2 as PageState } from './index-wSnhmQ0x.cjs';
import 'axios';

/**
 * 认证 Zustand 适配器
 *
 * 将 AuthLogic 桥接为 Zustand store，供 React 系皮肤使用。
 *
 * @example
 * ```ts
 * import { createZustandAuthStore } from '@newlifex/cube/zustand';
 * import api from '@/api';
 * export const useUserStore = createZustandAuthStore(api);
 * ```
 */

interface ZustandAuthState extends AuthState {
    isLoggedIn: () => boolean;
    /**
     * 密码登录（自动尝试 RSA-OAEP Challenge 加密）。
     * 返回完整响应供调用方检查 pendingActivation / mfa_required 等。
     * @param remember 记住登录状态（保存密码）。true 时后端把令牌有效期延长到 365 天，重开系统免登录
     */
    login: (username: string, password: string, captchaId?: string, captchaCode?: string, remember?: boolean) => Promise<ApiResponse<LoginResult>>;
    /** 验证码登录（手机/邮箱，category 为 'mobile' | 'mail'） */
    loginByCode: (username: string, code: string, category: AuthCategory, captchaId?: string, captchaCode?: string) => Promise<ApiResponse<LoginResult>>;
    logout: () => Promise<void>;
    fetchUserInfo: () => Promise<UserInfo>;
    fetchMenus: () => Promise<MenuItem[]>;
    getMenuPermission: (path: string) => Record<string, string>;
}
/**
 * 创建 Zustand 用户认证 Store
 *
 * @param api - CubeApi 实例
 */
declare function createZustandAuthStore(api: CubeApi): UseBoundStore<StoreApi<ZustandAuthState>>;
interface ZustandForgotPasswordState extends ForgotPasswordState {
    sendCode: (username: string, channel: string) => Promise<boolean>;
    resendCode: (username: string, channel: string) => Promise<boolean>;
    confirmReset: (model: ResetPasswordModel) => Promise<boolean>;
    reset: () => void;
}
/**
 * 创建 Zustand 忘记密码 Store
 *
 * @param api - CubeApi 实例
 *
 * @example
 * ```ts
 * import { createZustandForgotPasswordStore } from '@newlifex/cube/zustand';
 * export const useForgotPasswordStore = createZustandForgotPasswordStore(api);
 * ```
 */
declare function createZustandForgotPasswordStore(api: CubeApi): UseBoundStore<StoreApi<ZustandForgotPasswordState>>;
interface ZustandRegisterState extends RegisterState {
    sendSmsCode: (mobile: string) => Promise<boolean>;
    sendMailCode: (email: string) => Promise<boolean>;
    loadOAuthPendingInfo: (token: string) => Promise<OAuthPendingInfo | null>;
    registerByPassword: (model: Omit<RegisterModel, 'category'>) => Promise<boolean>;
    registerByPhone: (model: Omit<RegisterModel, 'category'>) => Promise<boolean>;
    registerByEmail: (model: Omit<RegisterModel, 'category'>) => Promise<boolean>;
    registerByOAuth: (model: Omit<RegisterModel, 'category'>) => Promise<boolean>;
    reset: () => void;
}
/** 创建 Zustand 注册 Store */
declare function createZustandRegisterStore(api: CubeApi): UseBoundStore<StoreApi<ZustandRegisterState>>;

/**
 * 列表页 Zustand 适配器
 *
 * 将 PageLogic 桥接为 React hooks，供 React 系皮肤使用。
 *
 * @example
 * ```ts
 * import { createPageStore } from '@newlifex/cube/zustand';
 * import api from '@/api';
 * const usePageStore = createPageStore(api, '/Admin/User');
 * ```
 */

interface ZustandPageState extends PageState {
    loadFields: () => Promise<void>;
    loadData: (searchParams?: Record<string, unknown>) => Promise<void>;
    setPagination: (page: number, pageSize?: number) => void;
    add: (data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    update: (data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    remove: (id: number | string) => Promise<ApiResponse<unknown>>;
    restore: (id: number | string) => Promise<ApiResponse<unknown>>;
    deleteSelect: (keys: (number | string)[]) => Promise<ApiResponse<unknown>>;
    /** 按条件删除全部，params 为搜索条件（不传则后端拒绝空条件删除） */
    deleteAll: (params?: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    getDetail: <T = Record<string, unknown>>(id: number | string) => Promise<T>;
    getExportUrl: (format: string) => string;
    importFile: (file: File) => Promise<ApiResponse<unknown>>;
    uploadFile: (file: File, category?: string) => Promise<ApiResponse<Record<string, unknown>>>;
    loadChart: () => Promise<unknown[]>;
}
/**
 * 创建 Zustand 页面逻辑 Store
 *
 * @param api - CubeApi 实例
 * @param type - 路径前缀，如 `/Admin/User`
 * @param defaultPageSize - 默认每页大小
 * @param menuPermissions - 菜单权限（对象或返回对象的函数），用于推断 canAdd/canEdit 等
 * @param userPermission - 当前用户权限串（`menuId#flag` 逗号分隔）；提供时优先按 menuId + requiredPermissions 判定
 * @param isSystemAdmin - 是否系统管理员（动作权限直通）
 */
declare function createPageStore(api: CubeApi, type: string, defaultPageSize?: number, menuPermissions?: Record<string, string> | (() => Record<string, string>), userPermission?: string | (() => string | undefined), isSystemAdmin?: boolean | (() => boolean)): UseBoundStore<StoreApi<ZustandPageState>>;

export { type ZustandAuthState, type ZustandForgotPasswordState, type ZustandPageState, type ZustandRegisterState, createPageStore, createZustandAuthStore, createZustandForgotPasswordStore, createZustandRegisterStore };

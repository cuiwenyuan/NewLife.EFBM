import { C as CubeApi, m as AuthState, l as AuthLogic, e as ApiResponse, G as LoginResult, at as UserInfo, I as MenuItem, x as ForgotPasswordState, w as ForgotPasswordLogic, ac as ResetPasswordModel, a9 as RegisterState, a7 as RegisterLogic, T as OAuthPendingInfo, a8 as RegisterModel, F as FieldMapping, a4 as Pagination, a1 as PageSetting, E as EntityMeta, aq as ToolbarItem, a0 as PagePreset } from './index-wSnhmQ0x.cjs';
import * as pinia from 'pinia';
import { Ref } from 'vue';
import 'axios';

/**
 * 创建 Pinia 用户认证 Store
 *
 * @param api - CubeApi 实例
 * @param storeId - Store ID，默认 'user'
 */
declare function createPiniaAuthStore(api: CubeApi, storeId?: string): pinia.StoreDefinition<string, AuthState, {
    isLoggedIn(): boolean;
    displayName(state: {
        userInfo: {
            id: number;
            name: string;
            displayName: string;
            sex?: string | undefined;
            mail?: string | undefined;
            mobile?: string | undefined;
            avatar?: string | undefined;
            roleId?: number | undefined;
            roleName?: string | undefined;
            online?: boolean | undefined;
            enable?: boolean | undefined;
            mailVerified?: boolean | undefined;
            mobileVerified?: boolean | undefined;
            birthday?: string | undefined;
            logins?: number | undefined;
            lastLogin?: string | undefined;
            lastLoginIP?: string | undefined;
            registerTime?: string | undefined;
            permission?: string | undefined;
            remark?: string | undefined;
            enableTenant?: boolean | undefined;
            tenantId?: number | undefined;
            tenantCode?: string | undefined;
            tenantName?: string | undefined;
            tenantMode?: number | undefined;
            isSystemAdmin?: boolean | undefined;
            tenants?: {
                id: number;
                code?: string | undefined;
                name?: string | undefined;
            }[] | undefined;
        } | null;
        permissions: string[];
        menus: {
            id: number;
            name: string;
            displayName: string;
            parentId: number;
            url: string;
            icon?: string | undefined;
            visible: boolean;
            newWindow?: boolean | undefined;
            permissions?: Record<string, string> | undefined;
            pinYin?: string | undefined;
            initials?: string | undefined;
            children: /*elided*/ any[];
        }[];
    } & pinia.PiniaCustomStateProperties<AuthState>): string;
    avatar(state: {
        userInfo: {
            id: number;
            name: string;
            displayName: string;
            sex?: string | undefined;
            mail?: string | undefined;
            mobile?: string | undefined;
            avatar?: string | undefined;
            roleId?: number | undefined;
            roleName?: string | undefined;
            online?: boolean | undefined;
            enable?: boolean | undefined;
            mailVerified?: boolean | undefined;
            mobileVerified?: boolean | undefined;
            birthday?: string | undefined;
            logins?: number | undefined;
            lastLogin?: string | undefined;
            lastLoginIP?: string | undefined;
            registerTime?: string | undefined;
            permission?: string | undefined;
            remark?: string | undefined;
            enableTenant?: boolean | undefined;
            tenantId?: number | undefined;
            tenantCode?: string | undefined;
            tenantName?: string | undefined;
            tenantMode?: number | undefined;
            isSystemAdmin?: boolean | undefined;
            tenants?: {
                id: number;
                code?: string | undefined;
                name?: string | undefined;
            }[] | undefined;
        } | null;
        permissions: string[];
        menus: {
            id: number;
            name: string;
            displayName: string;
            parentId: number;
            url: string;
            icon?: string | undefined;
            visible: boolean;
            newWindow?: boolean | undefined;
            permissions?: Record<string, string> | undefined;
            pinYin?: string | undefined;
            initials?: string | undefined;
            children: /*elided*/ any[];
        }[];
    } & pinia.PiniaCustomStateProperties<AuthState>): string;
}, {
    /** 获取/初始化 AuthLogic 实例 */
    _getLogic(): AuthLogic;
    login(username: string, password: string): Promise<ApiResponse<LoginResult>>;
    logout(): Promise<void>;
    fetchUserInfo(): Promise<UserInfo>;
    fetchMenus(): Promise<MenuItem[]>;
    getMenuPermission(path: string): Record<string, string>;
}>;
/**
 * 创建 Pinia 忘记密码 Store
 *
 * @param api - CubeApi 实例
 * @param storeId - Store ID，默认 'forgotPassword'
 *
 * @example
 * ```ts
 * import { createPiniaForgotPasswordStore } from '@newlifex/cube/pinia';
 * export const useForgotPasswordStore = createPiniaForgotPasswordStore(api);
 * ```
 */
declare function createPiniaForgotPasswordStore(api: CubeApi, storeId?: string): pinia.StoreDefinition<string, ForgotPasswordState, {}, {
    _getLogic(): ForgotPasswordLogic;
    sendCode(username: string, channel: string): Promise<boolean>;
    resendCode(username: string, channel: string): Promise<boolean>;
    confirmReset(model: ResetPasswordModel): Promise<boolean>;
    reset(): void;
}>;
/**
 * 创建 Pinia 注册 Store
 *
 * @param api - CubeApi 实例
 * @param storeId - Store ID，默认 'register'
 */
declare function createPiniaRegisterStore(api: CubeApi, storeId?: string): pinia.StoreDefinition<string, RegisterState, {}, {
    _getLogic(): RegisterLogic;
    sendSmsCode(mobile: string): Promise<boolean>;
    sendMailCode(email: string): Promise<boolean>;
    loadOAuthPendingInfo(token: string): Promise<OAuthPendingInfo | null>;
    registerByPassword(model: Omit<RegisterModel, "category">): Promise<boolean>;
    registerByPhone(model: Omit<RegisterModel, "category">): Promise<boolean>;
    registerByEmail(model: Omit<RegisterModel, "category">): Promise<boolean>;
    registerByOAuth(model: Omit<RegisterModel, "category">): Promise<boolean>;
    reset(): void;
}>;

/**
 * 列表页 Pinia 适配器
 *
 * 将 PageLogic 桥接为 Pinia composable，供 Vue 系皮肤使用。
 *
 * @example
 * ```ts
 * import { usePageLogic } from '@newlifex/cube/pinia';
 * const page = usePageLogic(api, '/Admin/User');
 * await page.loadFields();
 * await page.loadData();
 * ```
 */

interface PiniaPageLogic {
    listFields: Ref<FieldMapping[]>;
    searchFields: Ref<FieldMapping[]>;
    addFields: Ref<FieldMapping[]>;
    editFields: Ref<FieldMapping[]>;
    detailFields: Ref<FieldMapping[]>;
    pkField: Ref<string>;
    tableData: Ref<Record<string, unknown>[]>;
    statData: Ref<Record<string, unknown> | null>;
    pagination: Pagination;
    chartList: Ref<unknown[]>;
    loading: Ref<boolean>;
    formLoading: Ref<boolean>;
    pageSetting: Ref<PageSetting | null>;
    /** 实体标识（meta.entity） */
    entity: Ref<EntityMeta | null>;
    /** 工具栏自定义按钮（meta.toolbar） */
    toolbar: Ref<ToolbarItem[]>;
    /** 页面 UI 扩展（meta.ui） */
    ui: Ref<Record<string, unknown>>;
    /** 页面呈现配置 */
    preset: Ref<PagePreset | null>;
    canAdd: Ref<boolean>;
    canEdit: Ref<boolean>;
    canDelete: Ref<boolean>;
    canExport: Ref<boolean>;
    canImport: Ref<boolean>;
    /** 是否可用开发功能（高级菜单 备份/还原/备份导出/清空数据表）。开发模式 && 系统管理员 */
    canDevelop: Ref<boolean>;
    loadFields: () => Promise<void>;
    loadData: (searchParams?: Record<string, unknown>) => Promise<void>;
    setPagination: (page: number, pageSize?: number) => void;
    add: (data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    update: (data: Record<string, unknown>) => Promise<ApiResponse<unknown>>;
    remove: (id: number | string) => Promise<ApiResponse<unknown>>;
    deleteSelect: (keys: (number | string)[]) => Promise<ApiResponse<unknown>>;
    deleteAll: () => Promise<ApiResponse<unknown>>;
    getDetail: <T = Record<string, unknown>>(id: number | string) => Promise<T>;
    getExportUrl: (format: string) => string;
    importFile: (file: File) => Promise<ApiResponse<unknown>>;
    uploadFile: (file: File, category?: string) => Promise<ApiResponse<Record<string, unknown>>>;
    loadChart: () => Promise<unknown[]>;
}
/**
 * 创建 Pinia/Vue composable 风格的 PageLogic
 *
 * @param api - CubeApi 实例
 * @param type - 路径前缀，如 `/Admin/User`
 * @param defaultPageSize - 默认每页大小
 * @param menuPermissions - 来自 auth-logic 的菜单权限映射，用于推断 canAdd/canEdit 等
 * @param userPermission - 当前用户权限串（`menuId#flag`）；提供时优先按 menuId + requiredPermissions 判定
 * @param isSystemAdmin - 是否系统管理员（动作权限直通）
 */
declare function usePageLogic(api: CubeApi, type: string, defaultPageSize?: number, menuPermissions?: Record<string, string>, userPermission?: string, isSystemAdmin?: boolean): PiniaPageLogic;

export { type PiniaPageLogic, createPiniaAuthStore, createPiniaForgotPasswordStore, createPiniaRegisterStore, usePageLogic };

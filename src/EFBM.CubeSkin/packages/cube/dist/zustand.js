import {
  AuthLogic,
  ForgotPasswordLogic,
  PageLogic,
  RegisterLogic,
  getMenuPermission
} from "./chunk-ZC4LQHLM.js";

// src/auth/zustand.ts
import { create } from "zustand";
function createZustandAuthStore(api) {
  let logic;
  return create((set, get) => {
    logic = new AuthLogic(api, (partial) => set(partial));
    return {
      userInfo: null,
      permissions: [],
      menus: [],
      isLoggedIn: () => !!api.tokenManager.getToken(),
      login: (username, password, captchaId, captchaCode, remember) => logic.login(username, password, captchaId, captchaCode, remember),
      loginByCode: (username, code, category, captchaId, captchaCode) => logic.loginByCode(username, code, category, captchaId, captchaCode),
      logout: async () => {
        await logic.logout();
      },
      fetchUserInfo: async () => {
        return logic.fetchUserInfo();
      },
      fetchMenus: async () => {
        return logic.fetchMenus();
      },
      getMenuPermission: (path) => {
        return getMenuPermission(get().menus, path);
      }
    };
  });
}
function createZustandForgotPasswordStore(api) {
  let logic;
  return create((set) => {
    logic = new ForgotPasswordLogic(api, (partial) => set(partial));
    return {
      step: "input",
      sending: false,
      submitting: false,
      countdown: 0,
      error: "",
      sendCode: (username, channel) => logic.sendCode(username, channel),
      resendCode: (username, channel) => logic.resendCode(username, channel),
      confirmReset: (model) => logic.confirmReset(model),
      reset: () => logic.reset()
    };
  });
}
function createZustandRegisterStore(api) {
  let logic;
  return create((set) => {
    logic = new RegisterLogic(api, (partial) => set(partial));
    return {
      sending: false,
      submitting: false,
      countdown: 0,
      error: "",
      oauthPending: null,
      sendSmsCode: (mobile) => logic.sendRegisterCode(mobile, "Sms"),
      sendMailCode: (email) => logic.sendRegisterCode(email, "Mail"),
      loadOAuthPendingInfo: (token) => logic.loadOAuthPendingInfo(token),
      registerByPassword: (model) => logic.register({ ...model, category: "" }),
      registerByPhone: (model) => logic.register({ ...model, category: "mobile" }),
      registerByEmail: (model) => logic.register({ ...model, category: "mail" }),
      registerByOAuth: (model) => logic.register({ ...model, category: "oauth" }),
      reset: () => logic.reset()
    };
  });
}

// src/page/zustand.ts
import { create as create2 } from "zustand";
function createPageStore(api, type, defaultPageSize = 20, menuPermissions, userPermission, isSystemAdmin) {
  let logic;
  return create2((set) => {
    logic = new PageLogic({
      api,
      update: (partial) => set(partial),
      defaultPageSize,
      menuPermissions,
      userPermission,
      isSystemAdmin
    });
    return {
      // 初始状态
      listFields: [],
      searchFields: [],
      addFields: [],
      editFields: [],
      detailFields: [],
      pkField: "id",
      tableData: [],
      statData: null,
      pagination: { pageIndex: 1, pageSize: defaultPageSize, totalCount: 0 },
      chartList: [],
      loading: false,
      formLoading: false,
      pageSetting: null,
      entity: null,
      toolbar: [],
      ui: {},
      preset: null,
      canAdd: true,
      canEdit: true,
      canDelete: true,
      canExport: true,
      canImport: true,
      canDevelop: false,
      // 操作方法
      loadFields: () => logic.loadFields(type),
      loadData: (searchParams) => logic.loadData(type, searchParams),
      setPagination: (page, pageSize) => logic.setPagination(page, pageSize),
      add: (data) => logic.add(type, data),
      update: (data) => logic.update_(type, data),
      remove: (id) => logic.remove(type, id),
      restore: (id) => logic.restore(type, id),
      deleteSelect: (keys) => logic.deleteSelect(type, keys),
      deleteAll: (params) => logic.deleteAll(type, params),
      getDetail: (id) => logic.getDetail(type, id),
      getExportUrl: (format) => logic.getExportUrl(type, format),
      importFile: (file) => logic.importFile(type, file),
      uploadFile: (file, category) => logic.uploadFile(type, file, category ? { title: category } : void 0),
      loadChart: () => logic.loadChart(type)
    };
  });
}
export {
  createPageStore,
  createZustandAuthStore,
  createZustandForgotPasswordStore,
  createZustandRegisterStore
};

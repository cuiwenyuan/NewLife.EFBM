import {
  AuthLogic,
  ForgotPasswordLogic,
  PageLogic,
  RegisterLogic,
  getMenuPermission
} from "./chunk-ZC4LQHLM.js";

// src/auth/pinia.ts
import { defineStore } from "pinia";
function createPiniaAuthStore(api, storeId = "user") {
  const logics = /* @__PURE__ */ new WeakMap();
  return defineStore(storeId, {
    state: () => ({
      userInfo: null,
      permissions: [],
      menus: []
    }),
    getters: {
      isLoggedIn() {
        return !!api.tokenManager.getToken();
      },
      displayName(state) {
        return state.userInfo?.displayName ?? state.userInfo?.name ?? "";
      },
      avatar(state) {
        return state.userInfo?.avatar ?? "";
      }
    },
    actions: {
      /** 获取/初始化 AuthLogic 实例 */
      _getLogic() {
        let logic = logics.get(this);
        if (!logic) {
          logic = new AuthLogic(api, (partial) => {
            if (partial.userInfo !== void 0) this.userInfo = partial.userInfo;
            if (partial.permissions !== void 0) this.permissions = partial.permissions;
            if (partial.menus !== void 0) this.menus = partial.menus;
          });
          logics.set(this, logic);
        }
        return logic;
      },
      async login(username, password) {
        return this._getLogic().login(username, password);
      },
      async logout() {
        return this._getLogic().logout();
      },
      async fetchUserInfo() {
        return this._getLogic().fetchUserInfo();
      },
      async fetchMenus() {
        return this._getLogic().fetchMenus();
      },
      getMenuPermission(path) {
        return getMenuPermission(this.menus, path);
      }
    }
  });
}
function createPiniaForgotPasswordStore(api, storeId = "forgotPassword") {
  let logic = null;
  return defineStore(storeId, {
    state: () => ({
      step: "input",
      sending: false,
      submitting: false,
      countdown: 0,
      error: ""
    }),
    actions: {
      _getLogic() {
        if (!logic) {
          logic = new ForgotPasswordLogic(api, (partial) => {
            Object.assign(this.$state, partial);
          });
        }
        return logic;
      },
      async sendCode(username, channel) {
        return this._getLogic().sendCode(username, channel);
      },
      async resendCode(username, channel) {
        return this._getLogic().resendCode(username, channel);
      },
      async confirmReset(model) {
        return this._getLogic().confirmReset(model);
      },
      reset() {
        this._getLogic().reset();
      }
    }
  });
}
function createPiniaRegisterStore(api, storeId = "register") {
  let logic = null;
  return defineStore(storeId, {
    state: () => ({
      sending: false,
      submitting: false,
      countdown: 0,
      error: "",
      oauthPending: null
    }),
    actions: {
      _getLogic() {
        if (!logic) {
          logic = new RegisterLogic(api, (partial) => {
            Object.assign(this.$state, partial);
          });
        }
        return logic;
      },
      async sendSmsCode(mobile) {
        return this._getLogic().sendRegisterCode(mobile, "Sms");
      },
      async sendMailCode(email) {
        return this._getLogic().sendRegisterCode(email, "Mail");
      },
      async loadOAuthPendingInfo(token) {
        return this._getLogic().loadOAuthPendingInfo(token);
      },
      async registerByPassword(model) {
        return this._getLogic().register({ ...model, category: "" });
      },
      async registerByPhone(model) {
        return this._getLogic().register({ ...model, category: "mobile" });
      },
      async registerByEmail(model) {
        return this._getLogic().register({ ...model, category: "mail" });
      },
      async registerByOAuth(model) {
        return this._getLogic().register({ ...model, category: "oauth" });
      },
      reset() {
        this._getLogic().reset();
      }
    }
  });
}

// src/page/pinia.ts
import { ref, reactive } from "vue";
function usePageLogic(api, type, defaultPageSize = 20, menuPermissions, userPermission, isSystemAdmin) {
  const listFields = ref([]);
  const searchFields = ref([]);
  const addFields = ref([]);
  const editFields = ref([]);
  const detailFields = ref([]);
  const pkField = ref("id");
  const tableData = ref([]);
  const statData = ref(null);
  const pagination = reactive({ pageIndex: 1, pageSize: defaultPageSize, totalCount: 0 });
  const chartList = ref([]);
  const loading = ref(false);
  const formLoading = ref(false);
  const pageSetting = ref(null);
  const entity = ref(null);
  const toolbar = ref([]);
  const ui = ref({});
  const preset = ref(null);
  const canAdd = ref(true);
  const canEdit = ref(true);
  const canDelete = ref(true);
  const canExport = ref(true);
  const canImport = ref(true);
  const canDevelop = ref(false);
  const logic = new PageLogic({
    api,
    update: (partial) => {
      if (partial.listFields !== void 0) listFields.value = partial.listFields;
      if (partial.searchFields !== void 0) searchFields.value = partial.searchFields;
      if (partial.addFields !== void 0) addFields.value = partial.addFields;
      if (partial.editFields !== void 0) editFields.value = partial.editFields;
      if (partial.detailFields !== void 0) detailFields.value = partial.detailFields;
      if (partial.pkField !== void 0) pkField.value = partial.pkField;
      if (partial.tableData !== void 0) tableData.value = partial.tableData;
      if (partial.statData !== void 0) statData.value = partial.statData;
      if (partial.pagination !== void 0) Object.assign(pagination, partial.pagination);
      if (partial.chartList !== void 0) chartList.value = partial.chartList;
      if (partial.loading !== void 0) loading.value = partial.loading;
      if (partial.formLoading !== void 0) formLoading.value = partial.formLoading;
      if (partial.pageSetting !== void 0) pageSetting.value = partial.pageSetting;
      if (partial.entity !== void 0) entity.value = partial.entity;
      if (partial.toolbar !== void 0) toolbar.value = partial.toolbar;
      if (partial.ui !== void 0) ui.value = partial.ui;
      if (partial.preset !== void 0) preset.value = partial.preset;
      if (partial.canAdd !== void 0) canAdd.value = partial.canAdd;
      if (partial.canEdit !== void 0) canEdit.value = partial.canEdit;
      if (partial.canDelete !== void 0) canDelete.value = partial.canDelete;
      if (partial.canExport !== void 0) canExport.value = partial.canExport;
      if (partial.canImport !== void 0) canImport.value = partial.canImport;
      if (partial.canDevelop !== void 0) canDevelop.value = partial.canDevelop;
    },
    defaultPageSize,
    menuPermissions,
    userPermission,
    isSystemAdmin
  });
  return {
    listFields,
    searchFields,
    addFields,
    editFields,
    detailFields,
    pkField,
    tableData,
    statData,
    pagination,
    chartList,
    loading,
    formLoading,
    pageSetting,
    entity,
    toolbar,
    ui,
    preset,
    canAdd,
    canEdit,
    canDelete,
    canExport,
    canImport,
    canDevelop,
    loadFields: () => logic.loadFields(type),
    loadData: (searchParams) => logic.loadData(type, searchParams),
    setPagination: (page, pageSize) => {
      logic.setPagination(page, pageSize);
      pagination.pageIndex = page;
      if (pageSize !== void 0) pagination.pageSize = pageSize;
    },
    add: (data) => logic.add(type, data),
    update: (data) => logic.update_(type, data),
    remove: (id) => logic.remove(type, id),
    deleteSelect: (keys) => logic.deleteSelect(type, keys),
    deleteAll: () => logic.deleteAll(type),
    getDetail: (id) => logic.getDetail(type, id),
    getExportUrl: (format) => logic.getExportUrl(type, format),
    importFile: (file) => logic.importFile(type, file),
    uploadFile: (file, category) => logic.uploadFile(type, file, category ? { title: category } : void 0),
    loadChart: () => logic.loadChart(type)
  };
}
export {
  createPiniaAuthStore,
  createPiniaForgotPasswordStore,
  createPiniaRegisterStore,
  usePageLogic
};

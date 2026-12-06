"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/pinia.ts
var pinia_exports = {};
__export(pinia_exports, {
  createPiniaAuthStore: () => createPiniaAuthStore,
  createPiniaForgotPasswordStore: () => createPiniaForgotPasswordStore,
  createPiniaRegisterStore: () => createPiniaRegisterStore,
  usePageLogic: () => usePageLogic
});
module.exports = __toCommonJS(pinia_exports);

// src/auth/pinia.ts
var import_pinia = require("pinia");

// src/utils/index.ts
function findMenu(menus, path) {
  for (const m of menus) {
    if (m.url && path.toLowerCase().endsWith(m.url.toLowerCase())) return m;
    if (m.children?.length) {
      const found = findMenu(m.children, path);
      if (found) return found;
    }
  }
  return void 0;
}
function getMenuPermission(menus, path) {
  const item = findMenu(menus, path);
  return item?.permissions ?? {};
}
function buildExportUrl(type, format, baseUrl) {
  const base = baseUrl ?? "";
  return `${base}${type}/export?format=${encodeURIComponent(format)}`;
}

// src/api/service-path.ts
function getServiceBaseUrl(baseUrl) {
  return (baseUrl ?? "").replace(/\/+$/, "").replace(/\/api$/i, "");
}

// src/api/crypto.ts
function pemToArrayBuffer(pem) {
  const base64 = pem.replace(/-----BEGIN [^-]+-----/, "").replace(/-----END [^-]+-----/, "").replace(/\s/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
async function encryptPassword(password, publicKey) {
  const keyData = pemToArrayBuffer(publicKey);
  const cryptoKey = await crypto.subtle.importKey(
    "spki",
    keyData,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    cryptoKey,
    new TextEncoder().encode(password)
  );
  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}

// src/auth/index.ts
var AuthLogic = class {
  constructor(api, update, initialState) {
    this.api = api;
    this.update = update;
    this.state = {
      userInfo: null,
      permissions: [],
      menus: [],
      ...initialState
    };
  }
  /** 当前状态快照（只读） */
  getState() {
    return this.state;
  }
  /** 是否已登录 */
  get isLoggedIn() {
    return !!this.api.tokenManager.getToken();
  }
  /**
   * 密码登录（自动尝试 RSA-OAEP Challenge 加密，服务端不支持时降级明文）
   *
   * @param captchaId  图片验证码 ID（当 LoginConfig.login.captcha=true 时需传入）
   * @param captchaCode 图片验证码答案
   * @param remember  记住登录状态（保存密码）。true 时后端把令牌有效期延长到 365 天，重开系统免登录
   * @returns 若服务端要求 MFA，返回值中 data 为 null，需从 message 提取 mfaToken 继续二步验证
   */
  async login(username, password, captchaId, captchaCode, remember) {
    const res = await this.api.user.loginWithPassword(username, password, {
      captchaId,
      captchaCode,
      remember
    });
    if (res.data?.accessToken) {
      this.api.tokenManager.setToken(res.data.accessToken, res.data.expireIn);
    }
    return res;
  }
  /** 登出 */
  async logout() {
    try {
      await this.api.user.logout();
    } catch {
    }
    this.api.tokenManager.clearToken();
    this.state = { userInfo: null, permissions: [], menus: [] };
    this.update(this.state);
  }
  /** 获取用户信息并解析权限 */
  async fetchUserInfo() {
    const res = await this.api.user.info();
    const info = res.data;
    const permissions = info?.permission?.split(",").filter(Boolean) ?? [];
    this.state.userInfo = info;
    this.state.permissions = permissions;
    this.update({ userInfo: info, permissions });
    return info;
  }
  /** 获取菜单树 */
  async fetchMenus() {
    const res = await this.api.menu.getMenuTree();
    const menus = res.data ?? [];
    this.state.menus = menus;
    this.update({ menus });
    return menus;
  }
  /** 获取指定路径的菜单权限映射 */
  getMenuPermission(path) {
    return getMenuPermission(this.state.menus, path);
  }
  /** 递归查找菜单 */
  findMenu(path) {
    return findMenu(this.state.menus, path);
  }
  /** 发送验证码登录短信/邮件 */
  async sendLoginCode(username, channel, captchaId, captchaCode) {
    return this.api.user.sendCode({
      channel,
      username,
      ...captchaId ? { captchaId } : {},
      ...captchaCode ? { captchaCode } : {}
    });
  }
  /** 验证码登录（手机/邮箱），等同于 login 并传入 category='mobile'|'mail' */
  async loginByCode(username, code, category, captchaId, captchaCode) {
    const res = await this.api.user.login({
      username,
      password: code,
      category,
      ...captchaId ? { captchaId } : {},
      ...captchaCode ? { captchaCode } : {}
    });
    if (res.data?.accessToken) {
      this.api.tokenManager.setToken(res.data.accessToken, res.data.expireIn);
    }
    return res;
  }
  /**
   * 注册新用户。开启邮箱/手机验证时，注册成功返回 pendingActivation（不写 token，需先激活）
   */
  async register(model, captchaId, captchaCode) {
    const res = await this.api.user.register({
      ...model,
      ...captchaId ? { captchaId } : {},
      ...captchaCode ? { captchaCode } : {}
    });
    if (res.data?.accessToken) {
      this.api.tokenManager.setToken(res.data.accessToken);
    }
    return res;
  }
  /** 邮箱激活链接直达（解析激活邮件链接后调用） */
  async activateByLink(token, account) {
    return this.api.user.activateByLink(token, account);
  }
  /** 验证码激活（邮箱验证码/手机短信验证码） */
  async activateByCode(channel, account, code) {
    return this.api.user.activateByCode({ channel, account, code });
  }
  /** 重发激活。未激活账号重新发送激活邮件/短信 */
  async sendActivateCode(channel, account) {
    return this.api.user.sendActivateCode(channel, account);
  }
  /** 已登录用户验证/更换邮箱或手机（安全中心） */
  async verifyContact(channel, account, code) {
    return this.api.user.verifyContact({ channel, account, code });
  }
  /**
   * 生成 OAuth 第三方登录跳转 URL
   * @param provider OAuth 提供商名，如 'github'、'wechat'
   * @param returnUrl 登录成功后回跳的前端路由，默认为当前页面
   */
  buildOAuthUrl(provider, returnUrl) {
    const base = getServiceBaseUrl(this.api.client.defaults.baseURL ?? "").replace(/\/$/, "");
    const r = encodeURIComponent(returnUrl ?? window.location.href);
    return `${base}/Sso/Login/${provider}?r=${r}`;
  }
};
var ForgotPasswordLogic = class {
  constructor(api, update) {
    this._timer = null;
    this.state = {
      step: "input",
      sending: false,
      submitting: false,
      countdown: 0,
      error: ""
    };
    this.api = api;
    this.update = update;
  }
  setState(partial) {
    Object.assign(this.state, partial);
    this.update(partial);
  }
  /** 发送忘记密码验证码（步骤1） */
  async sendCode(username, channel) {
    if (!username) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u624B\u673A\u53F7\u6216\u90AE\u7BB1" });
      return false;
    }
    this.setState({ sending: true, error: "" });
    try {
      await this.api.user.sendCode({ channel, username, action: "reset" });
      this.setState({ step: "verify", sending: false });
      this._startCountdown();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u53D1\u9001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
      this.setState({ sending: false, error: msg });
      return false;
    }
  }
  /** 重新发送验证码 */
  async resendCode(username, channel) {
    if (this.state.countdown > 0) return false;
    return this.sendCode(username, channel);
  }
  /** 提交新密码重置（步骤2） */
  async confirmReset(model) {
    if (!model.code) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u9A8C\u8BC1\u7801" });
      return false;
    }
    if (!model.newPassword) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u65B0\u5BC6\u7801" });
      return false;
    }
    if (model.newPassword !== model.confirmPassword) {
      this.setState({ error: "\u4E24\u6B21\u5BC6\u7801\u8F93\u5165\u4E0D\u4E00\u81F4" });
      return false;
    }
    this.setState({ submitting: true, error: "" });
    let finalPwd = model.newPassword;
    let finalConfirmPwd = model.confirmPassword;
    let challengeId;
    try {
      const challengeRes = await this.api.user.getChallenge();
      const challenge = challengeRes.data;
      if (challenge?.publicKey) {
        finalPwd = await encryptPassword(model.newPassword, challenge.publicKey);
        finalConfirmPwd = await encryptPassword(model.confirmPassword, challenge.publicKey);
        challengeId = challenge.challengeId;
      }
    } catch {
    }
    try {
      await this.api.user.resetPassword({
        ...model,
        newPassword: finalPwd,
        confirmPassword: finalConfirmPwd,
        challengeId
      });
      this.setState({ submitting: false });
      this._clearCountdown();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u91CD\u7F6E\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5";
      this.setState({ submitting: false, error: msg });
      return false;
    }
  }
  /** 重置为初始状态 */
  reset() {
    this._clearCountdown();
    this.setState({ step: "input", sending: false, submitting: false, countdown: 0, error: "" });
  }
  _startCountdown(seconds = 60) {
    this._clearCountdown();
    this.setState({ countdown: seconds });
    this._timer = setInterval(() => {
      const next = this.state.countdown - 1;
      this.setState({ countdown: next });
      if (next <= 0) this._clearCountdown();
    }, 1e3);
  }
  _clearCountdown() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }
};
var RegisterLogic = class {
  constructor(api, update) {
    this._timer = null;
    this.state = {
      sending: false,
      submitting: false,
      countdown: 0,
      error: "",
      oauthPending: null
    };
    this.api = api;
    this.update = update;
  }
  setState(partial) {
    Object.assign(this.state, partial);
    this.update(partial);
  }
  async sendRegisterCode(username, channel) {
    if (!username) {
      this.setState({ error: channel === "Sms" ? "\u8BF7\u8F93\u5165\u624B\u673A\u53F7" : "\u8BF7\u8F93\u5165\u90AE\u7BB1" });
      return false;
    }
    this.setState({ sending: true, error: "" });
    try {
      await this.api.user.sendCode({ channel, username, action: "register" });
      this.setState({ sending: false });
      this._startCountdown();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u53D1\u9001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
      this.setState({ sending: false, error: msg });
      return false;
    }
  }
  async loadOAuthPendingInfo(token) {
    if (!token) {
      this.setState({ error: "oauthToken\u4E0D\u80FD\u4E3A\u7A7A" });
      return null;
    }
    this.setState({ error: "" });
    try {
      const res = await this.api.user.getOAuthPendingInfo(token);
      const data = res.data ?? null;
      this.setState({ oauthPending: data });
      return data;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u83B7\u53D6OAuth\u9884\u586B\u4FE1\u606F\u5931\u8D25";
      this.setState({ error: msg, oauthPending: null });
      return null;
    }
  }
  async register(model) {
    if (!model.password) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u5BC6\u7801" });
      return false;
    }
    const confirmPassword = model.confirmPassword ?? model.password2;
    if (!confirmPassword) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u786E\u8BA4\u5BC6\u7801" });
      return false;
    }
    if (model.password !== confirmPassword) {
      this.setState({ error: "\u4E24\u6B21\u5BC6\u7801\u8F93\u5165\u4E0D\u4E00\u81F4" });
      return false;
    }
    if ((model.category ?? "") === "mobile" && !model.code) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u624B\u673A\u9A8C\u8BC1\u7801" });
      return false;
    }
    if ((model.category ?? "") === "mail" && !model.code) {
      this.setState({ error: "\u8BF7\u8F93\u5165\u90AE\u7BB1\u9A8C\u8BC1\u7801" });
      return false;
    }
    if ((model.category ?? "") === "oauth" && !model.oauthToken) {
      this.setState({ error: "oauthToken\u4E0D\u80FD\u4E3A\u7A7A" });
      return false;
    }
    this.setState({ submitting: true, error: "" });
    try {
      const payload = {
        ...model,
        confirmPassword
      };
      const res = await this.api.user.register(payload);
      if (res.data?.accessToken) this.api.tokenManager.setToken(res.data.accessToken, res.data.expireIn);
      this.setState({ submitting: false });
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u6CE8\u518C\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
      this.setState({ submitting: false, error: msg });
      return false;
    }
  }
  reset() {
    this._clearCountdown();
    this.setState({ sending: false, submitting: false, countdown: 0, error: "", oauthPending: null });
  }
  _startCountdown(seconds = 60) {
    this._clearCountdown();
    this.setState({ countdown: seconds });
    this._timer = setInterval(() => {
      const next = this.state.countdown - 1;
      this.setState({ countdown: next });
      if (next <= 0) this._clearCountdown();
    }, 1e3);
  }
  _clearCountdown() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }
};

// src/auth/pinia.ts
function createPiniaAuthStore(api, storeId = "user") {
  const logics = /* @__PURE__ */ new WeakMap();
  return (0, import_pinia.defineStore)(storeId, {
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
  return (0, import_pinia.defineStore)(storeId, {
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
  return (0, import_pinia.defineStore)(storeId, {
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
var import_vue = require("vue");

// src/field/index.ts
var NUMERIC_TYPE_NAMES = /* @__PURE__ */ new Set([
  "int16",
  "int32",
  "int64",
  "uint16",
  "uint32",
  "uint64",
  "byte",
  "sbyte",
  "single",
  "double",
  "decimal",
  "float"
]);
function timeSpanUnitOfDescription(description) {
  const text = (description ?? "").toLowerCase();
  if (/毫秒|ms|millisecond/.test(text)) return "milliseconds";
  if (/小时|hour/.test(text)) return "hours";
  if (/分|minute/.test(text)) return "minutes";
  return "seconds";
}
function parseDecimalItemType(itemType) {
  const match = /^decimal\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec((itemType ?? "").trim());
  return match ? { precision: Number(match[1]), scale: Number(match[2]) } : null;
}
function areaLevelOf(field) {
  const match = /^area([1-4])$/i.exec((field.itemType ?? "").trim());
  return match ? Number(match[1]) : 3;
}
function isNumericMapKey(field) {
  return NUMERIC_TYPE_NAMES.has((field.mapTypeName ?? "").trim().toLowerCase());
}
function hasDataSource(field) {
  return !!field.dataSource && Object.keys(field.dataSource).length > 0;
}
function resolveWidget(field) {
  const itemType = (field.itemType ?? "").trim().toLowerCase();
  const rawItemType = (field.itemType ?? "").trim();
  const typeName = (field.typeName ?? "").trim().toLowerCase();
  const name = field.name ?? "";
  if (field.mapField) {
    const base = { field, props: { mapField: field.mapField, mapTypeName: field.mapTypeName, multiple: !!field.multiple } };
    if (field.lovCode) {
      return {
        widget: field.multiple ? "lovMulti" : "lov",
        field,
        props: { ...base.props, lovCode: field.lovCode, dataSource: field.dataSource }
      };
    }
    if (hasDataSource(field)) return { widget: "mapSelect", ...base };
    return { widget: isNumericMapKey(field) ? "mapInput" : "readonly", ...base };
  }
  if (field.readOnly || field.primaryKey) {
    return { widget: "readonly", field };
  }
  if (itemType.startsWith("image")) return { widget: "image", field };
  if (itemType.startsWith("file")) return { widget: "file", field };
  if (itemType.startsWith("timespan")) {
    return {
      widget: "timeSpan",
      field,
      props: {
        unit: timeSpanUnitOfDescription(field.description),
        format: rawItemType.includes(":") ? rawItemType.slice(rawItemType.indexOf(":") + 1).trim() : void 0
      }
    };
  }
  if (itemType) {
    const itemTypeMap = {
      mail: "email",
      email: "email",
      mobile: "phone",
      phone: "phone",
      tel: "phone",
      fax: "phone",
      image: "image",
      avatar: "image",
      photo: "image",
      file: "file",
      files: "file",
      attachment: "file",
      url: "url",
      link: "link",
      color: "color",
      code: "code",
      html: "html",
      richtext: "html",
      markdown: "markdown",
      json: "json",
      icon: "icon",
      password: "password",
      textarea: "textarea",
      text: "text",
      number: "number",
      time: "time",
      datetime: "datetime",
      date: "date",
      singleselect: "lov",
      select: "select",
      radio: "select",
      lovtable: "lov",
      multipleselect: "lovMulti",
      checkbox: "lovMulti",
      checkboxes: "lovMulti",
      lovtablemulti: "lovMulti",
      area: "area",
      area1: "area",
      area2: "area",
      area3: "area",
      area4: "area",
      gmk: "number",
      percent: "number",
      percentage: "number",
      money: "number"
    };
    const mapped = itemTypeMap[itemType];
    if (mapped) {
      if (mapped === "area") {
        return { widget: mapped, field, props: { areaLevel: areaLevelOf(field) } };
      }
      if (mapped === "number") {
        return { widget: mapped, field, props: numberProps(field, itemType) };
      }
      if (mapped === "lov" || mapped === "lovMulti" || mapped === "select") {
        const multiple = mapped === "lovMulti" || !!field.multiple || itemType === "multipleselect" || itemType === "lovtablemulti";
        return {
          widget: mapped === "select" ? "select" : multiple ? "lovMulti" : "lov",
          field,
          props: { lovCode: field.lovCode, multiple, dataSource: field.dataSource }
        };
      }
      return { widget: mapped, field };
    }
  }
  const decimalType = parseDecimalItemType(itemType);
  if (decimalType) return { widget: "number", field, props: decimalType };
  if (field.lovCode) {
    const multiple = field.multiple || itemType === "multipleselect" || itemType === "lovtablemulti";
    return {
      widget: multiple ? "lovMulti" : "lov",
      field,
      props: { lovCode: field.lovCode, multiple, dataSource: field.dataSource }
    };
  }
  if (hasDataSource(field)) {
    const multi = field.multiple || itemType === "multipleselect" || itemType === "lovtablemulti" || /s$/i.test(name);
    return { widget: multi ? "lovMulti" : "select", field, props: { multiple: multi, dataSource: field.dataSource } };
  }
  if (field.url) {
    return { widget: "link", field, props: { href: field.url, target: field.target } };
  }
  if (typeName === "boolean") {
    return { widget: "switch", field };
  }
  if (typeName === "datetime" || typeName === "datetimeoffset") {
    const isDateOnly = itemType === "date" || !itemType && /(date|day)$/i.test(name);
    return { widget: isDateOnly ? "date" : "datetime", field };
  }
  if (typeName === "date") {
    return { widget: "date", field };
  }
  if (typeName === "timespan") {
    return { widget: "time", field };
  }
  if (typeName === "guid") {
    return { widget: "readonly", field };
  }
  if (NUMERIC_TYPE_NAMES.has(typeName) || typeName === "intptr" || typeName === "uintptr") {
    return { widget: "number", field, props: { precision: field.scale } };
  }
  const PRIMITIVE_TYPES = /* @__PURE__ */ new Set([
    "string",
    "boolean",
    "datetime",
    "datetimeoffset",
    "date",
    "timespan",
    "guid",
    "int32",
    "int64",
    "int16",
    "decimal",
    "double",
    "single",
    "float",
    "byte",
    "sbyte",
    "uint32",
    "uint64",
    "enum"
  ]);
  if (typeName === "enum" || typeName && !PRIMITIVE_TYPES.has(typeName)) {
    return { widget: "lov", field };
  }
  if (/password|pwd|secret/i.test(name)) {
    return { widget: "password", field };
  }
  if (/e?mail/i.test(name)) {
    return { widget: "email", field };
  }
  if (/mobile|phone|tel/i.test(name)) {
    return { widget: "phone", field };
  }
  if (/avatar|logo|icon|photo|image/i.test(name)) {
    return { widget: "image", field };
  }
  if (/url|href|link/i.test(name)) {
    return { widget: "url", field };
  }
  if (typeof field.length === "number" && (field.length < 0 || field.length >= 300) || typeof field.length === "number" && field.length >= 200 && /remark|description|comment|content|body|summary|memo/i.test(name) || /remark|content|body|description|summary|memo/i.test(name)) {
    return { widget: "textarea", field };
  }
  return { widget: "text", field };
}
function numberProps(field, itemType) {
  const props = { precision: field.scale };
  if (itemType === "percent" || itemType === "percentage") props.percent = true;
  if (itemType === "money") props.money = true;
  if (itemType === "gmk") props.gmk = true;
  return props;
}
function resolveWidgets(fields) {
  return fields.map(resolveWidget);
}

// src/page/index.ts
function applyFieldPreset(fields, spec) {
  if (!spec) return fields;
  const lower = (s) => s.toLowerCase();
  const removed = new Set((spec.remove ?? []).map(lower));
  const patches = new Map(Object.entries(spec.patch ?? {}).map(([k, v]) => [lower(k), v]));
  let result = fields.filter((f) => !removed.has(lower(f.name))).map((f) => {
    const patch = patches.get(lower(f.name));
    if (!patch) return f;
    const next = { ...f };
    if (patch.label !== void 0) next.header = patch.label;
    if (patch.align !== void 0) next.textAlign = patch.align;
    if (patch.renderer !== void 0) next.view = patch.renderer;
    if (patch.hidden !== void 0) next.visible = !patch.hidden;
    if (patch.width !== void 0) next.width = patch.width;
    if (patch.fixed !== void 0) next.fixed = patch.fixed;
    if (patch.visibleWhen !== void 0) next.visibleWhen = patch.visibleWhen;
    if (patch.requiredWhen !== void 0) next.requiredWhen = patch.requiredWhen;
    return next;
  });
  if (spec.order?.length) {
    const map = new Map(result.map((f) => [lower(f.name), f]));
    const ordered = [];
    for (const name of spec.order) {
      const field = map.get(lower(name));
      if (!field) continue;
      ordered.push(field);
      map.delete(lower(name));
    }
    for (const field of result) {
      if (map.has(lower(field.name))) ordered.push(field);
    }
    result = ordered;
  }
  if (spec.append?.length) {
    const exists = new Set(result.map((f) => lower(f.name)));
    for (const field of spec.append) {
      if (!field?.name || exists.has(lower(field.name))) continue;
      result.push({ ...field });
      exists.add(lower(field.name));
    }
  }
  return result;
}
var pagePresets = /* @__PURE__ */ new Map();
function getPagePreset(type) {
  if (!type) return null;
  return pagePresets.get(type.toLowerCase()) ?? null;
}
var PermissionFlags = {
  /** 查看 */
  Detail: 1,
  /** 新增/导入 */
  Insert: 2,
  /** 修改 */
  Update: 4,
  /** 删除 */
  Delete: 8
};
function parsePermissionString(value) {
  const map = /* @__PURE__ */ new Map();
  if (!value) return map;
  for (const item of value.split(",")) {
    const text = item.trim();
    if (!text) continue;
    const index = text.indexOf("#");
    if (index <= 0) continue;
    const idText = text.slice(0, index).trim();
    const flagText = text.slice(index + 1).trim();
    if (!idText || !flagText) continue;
    const id = Number(idText);
    const flag = Number(flagText);
    if (!Number.isInteger(id) || !Number.isInteger(flag)) continue;
    map.set(id, flag);
  }
  return map;
}
function hasPermissionAction(map, menuId, flag) {
  if (menuId == null || flag == null) return null;
  const bits = map.get(menuId);
  if (bits == null) return false;
  return (bits & flag) === flag;
}
var PageLogic = class {
  constructor(options) {
    this.api = options.api;
    this.update = options.update;
    const mp = options.menuPermissions;
    this.getMenuPermissions = typeof mp === "function" ? mp : () => mp ?? {};
    const up = options.userPermission;
    this.getUserPermission = typeof up === "function" ? up : () => up;
    const sa = options.isSystemAdmin;
    this.getIsSystemAdmin = typeof sa === "function" ? sa : () => sa === true;
    this.explicitPreset = options.preset;
    this.state = {
      listFields: [],
      searchFields: [],
      addFields: [],
      editFields: [],
      detailFields: [],
      pkField: "id",
      tableData: [],
      statData: null,
      pagination: { pageIndex: 1, pageSize: options.defaultPageSize ?? 20, totalCount: 0 },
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
      canDevelop: false
    };
  }
  /** 当前状态快照 */
  getState() {
    return this.state;
  }
  /** 并行加载 5 类字段元数据，同时提取页面设置与权限标志 */
  async loadFields(type) {
    const pageRes = await this.api.page.getPage(type);
    const pageMeta = pageRes.data ?? {};
    const preset = this.explicitPreset !== void 0 ? this.explicitPreset : getPagePreset(type);
    const listData = applyFieldPreset(pageMeta.list ?? pageMeta.fields?.list ?? [], preset?.list);
    const addData = applyFieldPreset(pageMeta.addForm ?? pageMeta.fields?.form?.addForm ?? [], preset?.form);
    const editData = applyFieldPreset(pageMeta.editForm ?? pageMeta.fields?.form?.editForm ?? [], preset?.form);
    const detailData = applyFieldPreset(pageMeta.detail ?? pageMeta.fields?.form?.detail ?? [], preset?.form);
    const searchData = applyFieldPreset(
      pageMeta.search ?? pageMeta.fields?.search ?? [],
      preset?.search ? { remove: preset.search.remove, append: preset.search.append } : null
    );
    const listFields = resolveWidgets(listData);
    const searchFields = resolveWidgets(searchData);
    const addFields = resolveWidgets(addData);
    const editFields = resolveWidgets(editData);
    const detailFields = resolveWidgets(detailData);
    const baseSetting = pageMeta.setting ?? pageMeta.pageSetting ?? null;
    const pageSetting = preset?.setting ? { ...baseSetting ?? {}, ...preset.setting } : baseSetting;
    const entity = pageMeta.entity ?? null;
    const toolbar = pageMeta.toolbar ?? [];
    const ui = pageMeta.ui ?? {};
    const pk = listData.find((f) => f.primaryKey);
    const pkField = entity?.primaryKey ?? pk?.name ?? "id";
    const perms = this.getMenuPermissions();
    const hasLegacy = (codes, labels, keys) => keys.some((k) => perms[k] !== void 0) || codes.some((c) => perms[String(c)] !== void 0) || Object.values(perms).some((v) => labels.includes(v));
    const legacyAdd = hasLegacy([2], ["\u65B0\u589E", "\u6DFB\u52A0", "Add"], ["Add"]);
    const legacyEdit = hasLegacy([4], ["\u7F16\u8F91", "\u4FEE\u6539", "Edit"], ["Edit"]);
    const legacyDelete = hasLegacy([8], ["\u5220\u9664", "Delete"], ["Delete"]);
    const legacyExport = hasLegacy([1, 16], ["\u67E5\u770B", "\u5BFC\u51FA", "Export", "Detail"], ["Detail", "Export"]);
    const legacyImport = hasLegacy([2, 32], ["\u6DFB\u52A0", "\u65B0\u589E", "\u5BFC\u5165", "Import", "Insert"], ["Insert", "Import"]);
    const noPermConfig = Object.keys(perms).length === 0 && !pageSetting?.menuId;
    const permMap = parsePermissionString(this.getUserPermission());
    const isSystem = this.getIsSystemAdmin();
    const menuId = pageSetting?.menuId;
    const required = pageSetting?.requiredPermissions;
    const allowed = (flag) => {
      if (isSystem) return true;
      return hasPermissionAction(permMap, menuId, flag);
    };
    const canAdd = (allowed(required?.add) ?? (noPermConfig || legacyAdd)) && pageSetting?.enableAdd !== false && pageSetting?.isReadOnly !== true;
    const canEdit = (allowed(required?.update) ?? (noPermConfig || legacyEdit)) && pageSetting?.isReadOnly !== true;
    const canDelete = (allowed(required?.delete) ?? (noPermConfig || legacyDelete)) && pageSetting?.isReadOnly !== true;
    const canExport = allowed(PermissionFlags.Detail) ?? (noPermConfig || legacyExport);
    const canImport = allowed(PermissionFlags.Insert) ?? (noPermConfig || legacyImport);
    const canDevelop = !!(pageSetting?.develop && pageSetting?.isSystem);
    this.state.listFields = listFields;
    this.state.searchFields = searchFields;
    this.state.addFields = addFields;
    this.state.editFields = editFields;
    this.state.detailFields = detailFields;
    this.state.pkField = pkField;
    this.state.pageSetting = pageSetting;
    this.state.entity = entity;
    this.state.toolbar = toolbar;
    this.state.ui = ui;
    this.state.preset = preset;
    this.state.canAdd = canAdd;
    this.state.canEdit = canEdit;
    this.state.canDelete = canDelete;
    this.state.canExport = canExport;
    this.state.canImport = canImport;
    this.state.canDevelop = canDevelop;
    this.update({
      listFields,
      searchFields,
      addFields,
      editFields,
      detailFields,
      pkField,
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
      canDevelop
    });
  }
  /** 加载列表数据（分页 + 搜索） */
  async loadData(type, searchParams) {
    this.state.loading = true;
    this.update({ loading: true });
    try {
      const pageIndex = this.state.pagination.pageIndex;
      const pageSize = this.state.pagination.pageSize;
      const params = {
        ...pageIndex > 1 ? { pageIndex } : {},
        ...pageSize !== 20 ? { pageSize } : {},
        ...searchParams
      };
      const res = await this.api.page.getList(type, params);
      const tableData = res.data ?? [];
      const pagination = { ...this.state.pagination };
      if (res.page) {
        pagination.totalCount = res.page.totalCount;
        pagination.pageIndex = res.page.pageIndex;
        pagination.pageSize = res.page.pageSize;
      }
      const statData = res.stat ?? null;
      this.state.tableData = tableData;
      this.state.pagination = pagination;
      this.state.statData = statData;
      this.update({ tableData, pagination, statData });
    } finally {
      this.state.loading = false;
      this.update({ loading: false });
    }
  }
  /** 设置分页参数 */
  setPagination(page, pageSize) {
    this.state.pagination.pageIndex = page;
    if (pageSize !== void 0) this.state.pagination.pageSize = pageSize;
    this.update({ pagination: { ...this.state.pagination } });
  }
  /** 新增记录 */
  async add(type, data) {
    this.state.formLoading = true;
    this.update({ formLoading: true });
    try {
      return await this.api.page.add(type, data);
    } finally {
      this.state.formLoading = false;
      this.update({ formLoading: false });
    }
  }
  /** 编辑记录 */
  async update_(type, data) {
    this.state.formLoading = true;
    this.update({ formLoading: true });
    try {
      return await this.api.page.update(type, data);
    } finally {
      this.state.formLoading = false;
      this.update({ formLoading: false });
    }
  }
  /** 删除单条记录 */
  async remove(type, id) {
    return this.api.page.remove(type, id);
  }
  /** 恢复软删除单条记录 */
  async restore(type, id) {
    return this.api.page.restore(type, id);
  }
  /** 批量删除 */
  async deleteSelect(type, keys) {
    return this.api.page.deleteSelect(type, keys);
  }
  /** 按条件删除，params 为搜索条件（至少需携带一个参数，否则后端拒绝） */
  async deleteAll(type, params) {
    return this.api.page.deleteAll(type, params);
  }
  /** 获取详情 */
  async getDetail(type, id) {
    const res = await this.api.page.getDetail(type, id);
    return res.data;
  }
  /** 获取导出 URL */
  getExportUrl(type, format) {
    return buildExportUrl(type, format, this.api.client.defaults.baseURL);
  }
  /** 导入文件 */
  async importFile(type, file) {
    return this.api.page.importFile(type, file);
  }
  /** 上传文件，type 为实体路径前缀，options.id 为主记录主键（0=新增） */
  async uploadFile(type, file, options) {
    return this.api.page.uploadFile(type, file, options);
  }
  /** 加载图表数据 */
  async loadChart(type) {
    try {
      const res = await this.api.page.getChartData(type);
      const chartList = res.data ?? [];
      this.state.chartList = chartList;
      this.update({ chartList });
      return chartList;
    } catch {
      return [];
    }
  }
  /** 字典查询 */
  async lookup(codes) {
    return this.api.page.lookup(codes);
  }
};

// src/page/pinia.ts
function usePageLogic(api, type, defaultPageSize = 20, menuPermissions, userPermission, isSystemAdmin) {
  const listFields = (0, import_vue.ref)([]);
  const searchFields = (0, import_vue.ref)([]);
  const addFields = (0, import_vue.ref)([]);
  const editFields = (0, import_vue.ref)([]);
  const detailFields = (0, import_vue.ref)([]);
  const pkField = (0, import_vue.ref)("id");
  const tableData = (0, import_vue.ref)([]);
  const statData = (0, import_vue.ref)(null);
  const pagination = (0, import_vue.reactive)({ pageIndex: 1, pageSize: defaultPageSize, totalCount: 0 });
  const chartList = (0, import_vue.ref)([]);
  const loading = (0, import_vue.ref)(false);
  const formLoading = (0, import_vue.ref)(false);
  const pageSetting = (0, import_vue.ref)(null);
  const entity = (0, import_vue.ref)(null);
  const toolbar = (0, import_vue.ref)([]);
  const ui = (0, import_vue.ref)({});
  const preset = (0, import_vue.ref)(null);
  const canAdd = (0, import_vue.ref)(true);
  const canEdit = (0, import_vue.ref)(true);
  const canDelete = (0, import_vue.ref)(true);
  const canExport = (0, import_vue.ref)(true);
  const canImport = (0, import_vue.ref)(true);
  const canDevelop = (0, import_vue.ref)(false);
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createPiniaAuthStore,
  createPiniaForgotPasswordStore,
  createPiniaRegisterStore,
  usePageLogic
});

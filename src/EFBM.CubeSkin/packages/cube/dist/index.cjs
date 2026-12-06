"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AREA_CHILDREN_PATH: () => AREA_CHILDREN_PATH,
  AREA_PARENTS_PATH: () => AREA_PARENTS_PATH,
  ApiError: () => ApiError,
  AreaCascade: () => AreaCascade,
  Auth: () => Auth,
  AuthLogic: () => AuthLogic,
  EXPORT_FORMATS: () => EXPORT_FORMATS,
  FieldKind: () => FieldKind,
  ForgotPasswordLogic: () => ForgotPasswordLogic,
  HOME_PATHS: () => HOME_PATHS,
  KEY_COLUMN_WIDTH: () => KEY_COLUMN_WIDTH,
  MAX_MONITOR_POINTS: () => MAX_MONITOR_POINTS,
  MEDIA_COLUMN_WIDTH: () => MEDIA_COLUMN_WIDTH,
  MOBILE_BREAKPOINT: () => MOBILE_BREAKPOINT,
  MONITOR_POLL_INTERVAL: () => MONITOR_POLL_INTERVAL,
  MaxBatchDelete: () => MaxBatchDelete,
  MfaLoginLogic: () => MfaLoginLogic,
  NARROW_COLUMN_WIDTH: () => NARROW_COLUMN_WIDTH,
  NUMBER_COLUMN_WIDTH: () => NUMBER_COLUMN_WIDTH,
  PageLogic: () => PageLogic,
  PermissionFlags: () => PermissionFlags,
  RegisterLogic: () => RegisterLogic,
  TIME_COLUMN_WIDTH: () => TIME_COLUMN_WIDTH,
  TokenManager: () => TokenManager,
  WORKBENCH_DASHBOARD_ACTION: () => WORKBENCH_DASHBOARD_ACTION,
  WORKBENCH_MONITOR_ACTION: () => WORKBENCH_MONITOR_ACTION,
  WORKBENCH_TYPE: () => WORKBENCH_TYPE,
  appendMonitorPoint: () => appendMonitorPoint,
  applyFieldPreset: () => applyFieldPreset,
  areaLevelOf: () => areaLevelOf,
  asRecord: () => asRecord,
  buildExportUrl: () => buildExportUrl,
  buildMonitorChart: () => buildMonitorChart,
  buildTabId: () => buildTabId,
  buildWidgetLayout: () => buildWidgetLayout,
  buildWorkbenchView: () => buildWorkbenchView,
  checkAuth: () => checkAuth,
  clearPageMetaCache: () => clearPageMetaCache,
  clearPagePresets: () => clearPagePresets,
  closeAllTabs: () => closeAllTabs,
  closeOtherTabs: () => closeOtherTabs,
  closeTab: () => closeTab,
  createApiClient: () => createApiClient,
  createAreaApi: () => createAreaApi,
  createAreaCascade: () => createAreaCascade,
  createConfigApi: () => createConfigApi,
  createCubeApi: () => createCubeApi,
  createMenuApi: () => createMenuApi,
  createPageApi: () => createPageApi,
  createRequest: () => createRequest,
  createSiteApi: () => createSiteApi,
  createTab: () => createTab,
  createUserApi: () => createUserApi,
  createWidgetLayoutLoader: () => createWidgetLayoutLoader,
  createWorkbenchLoader: () => createWorkbenchLoader,
  decomposePowerOfTwo: () => decomposePowerOfTwo,
  encryptPassword: () => encryptPassword,
  expandPageMeta: () => expandPageMeta,
  extractLink: () => extractLink,
  extractTokenFromHash: () => extractTokenFromHash,
  findMenu: () => findMenu,
  formatCell: () => formatCell,
  getFieldValue: () => getFieldValue,
  getMenuPermission: () => getMenuPermission,
  getPagePreset: () => getPagePreset,
  getServiceBaseUrl: () => getServiceBaseUrl,
  hasDataSource: () => hasDataSource,
  hasPermissionAction: () => hasPermissionAction,
  isBlankValue: () => isBlankValue,
  isExternalLink: () => isExternalLink,
  isHomePath: () => isHomePath,
  isNumericMapKey: () => isNumericMapKey,
  isServiceApiPath: () => isServiceApiPath,
  isSuccessCode: () => isSuccessCode,
  joinTimeSpan: () => joinTimeSpan,
  mapValueKey: () => mapValueKey,
  mergeWidgetsWithLayout: () => mergeWidgetsWithLayout,
  moveWidget: () => moveWidget,
  normalizeAreaOptions: () => normalizeAreaOptions,
  normalizeAreaPath: () => normalizeAreaPath,
  normalizeChartList: () => normalizeChartList,
  normalizeCols: () => normalizeCols,
  normalizeKpiColor: () => normalizeKpiColor,
  normalizeRoles: () => normalizeRoles,
  openTab: () => openTab,
  parseDecimalItemType: () => parseDecimalItemType,
  parsePermissionString: () => parsePermissionString,
  passwordLoginWithChallenge: () => passwordLoginWithChallenge,
  registerPagePreset: () => registerPagePreset,
  resolveColumnAlign: () => resolveColumnAlign,
  resolveColumnWidth: () => resolveColumnWidth,
  resolveExistingKey: () => resolveExistingKey,
  resolveModelKey: () => resolveModelKey,
  resolveRequestUrl: () => resolveRequestUrl,
  resolveUrl: () => resolveUrl,
  resolveWidget: () => resolveWidget,
  resolveWidgets: () => resolveWidgets,
  secondsToTimeSpan: () => secondsToTimeSpan,
  setMetaCacheTtl: () => setMetaCacheTtl,
  shouldAutoCollapseSidebar: () => shouldAutoCollapseSidebar,
  shouldDisposeCharts: () => shouldDisposeCharts,
  splitTimeSpan: () => splitTimeSpan,
  timeSpanToSeconds: () => timeSpanToSeconds,
  timeSpanUnitOfDescription: () => timeSpanUnitOfDescription,
  toCamelCase: () => toCamelCase,
  toJsonCamelCase: () => toJsonCamelCase,
  toMonitorPoint: () => toMonitorPoint,
  toggleListView: () => toggleListView,
  validateRequiredFields: () => validateRequiredFields
});
module.exports = __toCommonJS(index_exports);

// src/api/client.ts
var import_axios2 = __toESM(require("axios"), 1);

// src/api/token.ts
var TOKEN_KEY = "token";
var CookieTokenStorage = class {
  getToken() {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${TOKEN_KEY}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  }
  setToken(token, expireIn) {
    const exp = expireIn && expireIn > 0 ? `; max-age=${expireIn}` : "";
    document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; path=/; SameSite=Lax${exp}`;
  }
  clearToken() {
    document.cookie = `${TOKEN_KEY}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
};
var LocalTokenStorage = class {
  constructor(key = TOKEN_KEY) {
    this.key = key;
  }
  getToken() {
    return localStorage.getItem(this.key);
  }
  setToken(token, expireIn) {
    localStorage.setItem(this.key, token);
  }
  clearToken() {
    localStorage.removeItem(this.key);
  }
};
var TokenManager = class {
  constructor(storage, onChange) {
    if (!storage || storage === "cookie") {
      this.storage = new CookieTokenStorage();
    } else if (storage === "localStorage") {
      this.storage = new LocalTokenStorage();
    } else {
      this.storage = storage;
    }
    this.onChange = onChange;
  }
  /** 获取当前 Token */
  getToken() {
    return this.storage.getToken();
  }
  /** 设置 Token（expireIn 供持久化存储设置过期时间） */
  setToken(token, expireIn) {
    this.storage.setToken(token, expireIn);
    this.onChange?.();
  }
  /** 清除 Token */
  clearToken() {
    this.storage.clearToken();
    this.onChange?.();
  }
};
function extractTokenFromHash(hash) {
  const h = hash ?? (typeof window !== "undefined" ? window.location.hash : "");
  if (!h) return null;
  const match = h.match(/[#&]token=([^&]+)/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

// src/api/types.ts
var ApiError = class extends Error {
  constructor(response) {
    super(response.message ?? `API error: ${response.code}`);
    this.name = "ApiError";
    this.code = response.code ?? -1;
    this.fieldErrors = response.fieldErrors;
    this.response = response;
  }
};
var FieldKind = /* @__PURE__ */ ((FieldKind2) => {
  FieldKind2[FieldKind2["List"] = 1] = "List";
  FieldKind2[FieldKind2["Detail"] = 2] = "Detail";
  FieldKind2[FieldKind2["Add"] = 3] = "Add";
  FieldKind2[FieldKind2["Edit"] = 4] = "Edit";
  FieldKind2[FieldKind2["Search"] = 5] = "Search";
  return FieldKind2;
})(FieldKind || {});

// src/api/client.ts
var import_qs = __toESM(require("qs"), 1);

// src/api/service-path.ts
var SERVICE_PREFIXES = ["/Auth/", "/Sso/", "/Mfa/", "/OAuth/", "/Notify/", "/Ai/"];
var CUBE_SERVICE_ACTIONS = /* @__PURE__ */ new Set([
  "Info",
  "Apis",
  "Site",
  "UserSearch",
  "DepartmentSearch",
  "GetArea",
  "AreaChilds",
  "AreaParents",
  "AreaAllParents",
  "Lookup",
  "SaveLayout",
  "GetAiConfig",
  "GetPageConfig",
  "SetPageConfig",
  "MenuTree",
  "Image",
  "File",
  "Setting",
  "Avatar"
]);
function withLeadingSlash(url) {
  return url.startsWith("/") ? url : `/${url}`;
}
function getServiceBaseUrl(baseUrl) {
  return (baseUrl ?? "").replace(/\/+$/, "").replace(/\/api$/i, "");
}
function resolveRequestUrl(baseUrl, url) {
  if (!url || /^(?:https?:)?\/\//i.test(url)) return url;
  const relative = withLeadingSlash(url);
  const base = (baseUrl ?? "").replace(/\/+$/, "");
  const baseNoApi = base.replace(/\/api$/i, "");
  if (isServiceApiPath(relative)) {
    return `${baseNoApi}${relative}`;
  }
  const path = relative.startsWith("/api") ? relative.slice(4) : relative;
  return `${baseNoApi}/api${path}`;
}
function isServiceApiPath(url) {
  if (!url || /^(?:https?:)?\/\//i.test(url)) return false;
  const path = withLeadingSlash(url);
  if (SERVICE_PREFIXES.some((p) => path.startsWith(p))) return true;
  if (path.startsWith("/Cube/")) {
    const seg = (path.split("/")[2] ?? "").split(/[?/]/)[0];
    return CUBE_SERVICE_ACTIONS.has(seg);
  }
  return false;
}

// src/api/token-refresh.ts
var import_axios = __toESM(require("axios"), 1);
var refreshSessions = /* @__PURE__ */ new WeakMap();
var refreshLockName = "cube.token-refresh";
function runExclusive(work) {
  const locks = globalThis.navigator?.locks;
  if (!locks?.request) return work();
  return locks.request(refreshLockName, { mode: "exclusive" }, work);
}
function readSessionKey(policy) {
  try {
    return { ok: true, key: policy?.getSessionKey?.() };
  } catch {
    return { ok: false };
  }
}
function isRefreshEnabled(policy) {
  try {
    return policy?.isEnabled() === true;
  } catch {
    return false;
  }
}
function readAuthorization(config) {
  const headers = config?.headers;
  return String(headers?.get?.("Authorization") ?? headers?.Authorization ?? "");
}
function sameSession(config, policy) {
  const read = readSessionKey(policy);
  return read.ok && config.__cubeRefreshSessionKey === read.key;
}
function isRefreshExchange(config) {
  const path = String(config?.url ?? "").split("?")[0];
  return path.endsWith("/Auth/Refresh");
}
function createRefreshCoordinator(options) {
  const { tokenManager, tokenHeaderPrefix, policy } = options;
  function currentAuthorization() {
    const token = tokenManager.getToken();
    return token ? `${tokenHeaderPrefix}${token}` : "";
  }
  function shouldClearToken(config) {
    const refreshConfig = config;
    const sent = readAuthorization(refreshConfig);
    const current = currentAuthorization();
    if (refreshConfig?.__cubeRefreshActive && current && sent && current !== sent) return false;
    if (!policy || !isRefreshEnabled(policy)) return true;
    if (isRefreshExchange(refreshConfig)) return false;
    if (refreshConfig?.__cubeRefreshRetry) return true;
    if (!refreshConfig) return false;
    const session = refreshSessions.get(policy);
    if (refreshConfig.__cubeRefreshFailed) {
      const token = tokenManager.getToken();
      if (token && readAuthorization(refreshConfig) !== currentAuthorization()) return false;
      if (session?.clearNotified) return false;
      if (session) session.clearNotified = true;
      return true;
    }
    if (!tokenManager.getToken()) {
      if (session?.clearNotified) return false;
      return true;
    }
    return false;
  }
  function prepare(config) {
    const token = tokenManager.getToken();
    if (config.__cubeRefreshRetry) {
      if (!policy || !sameSession(config, policy) || !isRefreshEnabled(policy) || token !== config.__cubeRefreshReplayToken) {
        throw new import_axios.default.CanceledError("Session changed before request replay");
      }
      return;
    }
    const read = readSessionKey(policy);
    if (read.ok) config.__cubeRefreshSessionKey = read.key;
  }
  async function recover(config) {
    if (!config || !policy || config.__cubeRefreshRetry) return false;
    if (!isRefreshEnabled(policy)) return false;
    if (isRefreshExchange(config)) return false;
    if (policy.getSessionKey && !sameSession(config, policy)) {
      config.__cubeRefreshActive = true;
      return false;
    }
    config.__cubeRefreshActive = true;
    const current = tokenManager.getToken();
    if (!current) return false;
    const sent = readAuthorization(config);
    const sessionKey = config.__cubeRefreshSessionKey;
    let session = refreshSessions.get(policy);
    if (!session || session.key !== sessionKey) {
      session = { key: sessionKey };
      refreshSessions.set(policy, session);
    }
    const activeSession = session;
    const authorization = (token) => `${tokenHeaderPrefix}${token}`;
    const sentCurrent = sent === authorization(current);
    const sentPrevious = !!activeSession.previousToken && sent === authorization(activeSession.previousToken) && activeSession.refreshedToken === current;
    const sentRotating = !!activeSession.task && !!activeSession.rotatingFrom && sent === authorization(activeSession.rotatingFrom);
    if (!sentCurrent && !sentRotating) {
      if (!sentPrevious) return false;
      config.__cubeRefreshReplayToken = current;
      return true;
    }
    if (!activeSession.task) {
      activeSession.failed = false;
      activeSession.clearNotified = false;
      activeSession.rotatingFrom = current;
      const startedWith = current;
      activeSession.task = Promise.resolve().then(async () => {
        if (!sameSession(config, policy) || !isRefreshEnabled(policy) || tokenManager.getToken() !== startedWith) return;
        try {
          await runExclusive(async () => {
            if (!sameSession(config, policy) || !isRefreshEnabled(policy)) return;
            const latest = tokenManager.getToken();
            if (latest && latest !== startedWith) {
              activeSession.previousToken = startedWith;
              activeSession.refreshedToken = latest;
              return;
            }
            if (latest !== startedWith) {
              activeSession.failed = true;
              return;
            }
            try {
              await policy.refresh();
            } catch {
              if (tokenManager.getToken() === startedWith) {
                activeSession.failed = true;
                tokenManager.clearToken();
              }
              return;
            }
            if (!sameSession(config, policy) || !isRefreshEnabled(policy) || refreshSessions.get(policy) !== activeSession) return;
            const refreshed2 = tokenManager.getToken();
            if (!refreshed2 || refreshed2 === startedWith) {
              activeSession.failed = true;
              if (tokenManager.getToken() === startedWith) tokenManager.clearToken();
              return;
            }
            activeSession.previousToken = startedWith;
            activeSession.refreshedToken = refreshed2;
          });
        } catch {
          if (tokenManager.getToken() === startedWith) {
            activeSession.failed = true;
            tokenManager.clearToken();
          } else if (!tokenManager.getToken()) {
            activeSession.failed = true;
          }
        }
      }).finally(() => {
        activeSession.task = void 0;
      });
    }
    try {
      await activeSession.task;
    } catch {
      if (activeSession.failed) config.__cubeRefreshFailed = true;
      return false;
    }
    if (activeSession.failed) {
      config.__cubeRefreshFailed = true;
      return false;
    }
    const refreshed = tokenManager.getToken();
    const replayToken = activeSession.refreshedToken;
    if (!sameSession(config, policy) || !isRefreshEnabled(policy) || !refreshed || replayToken !== refreshed) return false;
    const startedHere = activeSession.previousToken === current;
    const joinedRotation = !!activeSession.previousToken && sent === authorization(activeSession.previousToken);
    if (!startedHere && !joinedRotation) return false;
    config.__cubeRefreshReplayToken = refreshed;
    return true;
  }
  return { prepare, recover, shouldClearToken };
}

// src/api/client.ts
function normalizeLoginResult(data) {
  const raw = data;
  return {
    // 保留后端返回的其余字段（如注册待激活 pendingActivation/channels/targets），
    // 避免归一化时只挑令牌字段而丢失业务信息。
    ...data,
    accessToken: raw.accessToken ?? raw.access_token ?? raw.Token ?? "",
    refreshToken: raw.refreshToken ?? raw.refresh_token ?? raw.RefreshToken,
    expireIn: raw.expireIn ?? raw.expire_in ?? raw.ExpireIn
  };
}
var LOGIN_RESULT_PATHS = ["/Auth/Login", "/Auth/Register", "/Auth/Refresh", "/Sso/WxMiniLogin", "/Sso/WxAppLogin"];
function buildResponseErrorInfo(error) {
  const { response } = error;
  if (!response || error.code === "ERR_NETWORK" || error.message === "Network Error") {
    return {
      isNetwork: true,
      status: response?.status,
      message: error.message || "Network Error",
      description: "",
      data: response?.data
    };
  }
  const data = response.data;
  const info = {
    isNetwork: false,
    status: response.status,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    message: error.message,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    description: `${data?.description || data?.content || response?.requestMessage || ""}`,
    data: response.data
  };
  if (data && typeof data.code === "number" && data.code > 200) {
    info.message = data.message || data.code || data.type || "\u64CD\u4F5C\u5931\u8D25";
  }
  if (data && typeof data.detailsMessage === "string") {
    info.description += `
 ${data.detailsMessage}`;
  }
  return info;
}
function createApiClient(options = {}) {
  const {
    baseURL = "",
    tokenHeaderPrefix = "",
    unwrapResponse = false,
    timeout = 5e4,
    tokenManager,
    withCredentials = false,
    additionalRequestHeaders,
    onRequestHook,
    onResponseHook,
    onUnauthorized,
    onBusinessError,
    onFieldError,
    onResponseError
  } = options;
  const tm = tokenManager ?? new TokenManager();
  const refresh = createRefreshCoordinator({ tokenManager: tm, tokenHeaderPrefix, policy: options.tokenRefresh });
  const client = import_axios2.default.create({
    baseURL,
    timeout,
    headers: { "Content-Type": "application/json" },
    paramsSerializer: { serialize(params) {
      return import_qs.default.stringify(params, { allowDots: true });
    } }
  });
  client.interceptors.request.use((config) => {
    const refreshConfig = config;
    refresh.prepare(refreshConfig);
    const token = tm.getToken();
    if (token) {
      config.headers.set("Authorization", `${tokenHeaderPrefix}${token}`);
    }
    if (!refreshConfig.__cubeRefreshRetry) {
      config.url = resolveRequestUrl(config.baseURL ?? "", config.url ?? "");
    }
    config.baseURL = "";
    if (withCredentials) {
      config.withCredentials = true;
    }
    if (additionalRequestHeaders) {
      const extra = typeof additionalRequestHeaders === "function" ? additionalRequestHeaders() : additionalRequestHeaders;
      config.headers = { ...extra, ...config.headers };
    }
    if (onRequestHook) {
      return onRequestHook(config);
    }
    return config;
  });
  client.interceptors.response.use(
    async (response) => {
      const res = response.data;
      if (res.code && res.code !== 0) {
        if (res.code === 401 || res.code === 4001) {
          if (await refresh.recover(response.config)) return client.request({ ...response.config, __cubeRefreshRetry: true });
          if (refresh.shouldClearToken(response.config)) {
            tm.clearToken();
            if (onUnauthorized) {
              onUnauthorized(response.config?.url);
            } else {
              window.dispatchEvent(new CustomEvent("cube:unauthorized"));
            }
          }
        } else {
          if (res.message && onBusinessError) {
            onBusinessError(res.code, res.message);
          }
          if (res.fieldErrors && res.fieldErrors.length > 0 && onFieldError) {
            onFieldError(res.fieldErrors);
          }
          if (onResponseHook) onResponseHook(response);
        }
        return Promise.reject(new ApiError(res));
      }
      if (response.status === 204) {
        return void 0;
      }
      const url = response.config?.url ?? "";
      if (LOGIN_RESULT_PATHS.some((p) => url.endsWith(p)) && res.data && typeof res.data === "object") {
        res.data = normalizeLoginResult(res.data);
      }
      const contentType = response.headers["content-type"] || "";
      if (contentType === "application/octet-stream" || contentType === "arraybuffer") {
        return response.data;
      }
      if (contentType === "text" && typeof response.data !== "string") {
        return JSON.stringify(response.data);
      }
      if (res.traceId) {
        console.log("TraceId:", res.traceId);
      }
      if (onResponseHook) {
        onResponseHook(response);
      }
      if (unwrapResponse) return response.data;
      return response;
    },
    async (error) => {
      if (error instanceof ApiError) {
        return Promise.reject(error);
      }
      const { response } = error;
      if (response?.status === 401) {
        if (await refresh.recover(error.config)) return client.request({ ...error.config, __cubeRefreshRetry: true });
        if (refresh.shouldClearToken(error.config)) {
          tm.clearToken();
          if (onUnauthorized) {
            onUnauthorized(error.config?.url);
          } else {
            window.dispatchEvent(new CustomEvent("cube:unauthorized"));
          }
        }
      } else {
        if (response && onResponseHook) {
          onResponseHook(response);
        }
        if (onResponseError) {
          onResponseError(buildResponseErrorInfo(error));
        }
      }
      return Promise.reject(error);
    }
  );
  return client;
}
function createRequest(client) {
  return (config) => {
    return client.request(config).then((res) => res?.data);
  };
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

// src/api/api.ts
var MaxBatchDelete = 100;
async function passwordLoginWithChallenge(login, getChallenge, username, password, opts = {}) {
  let finalPassword = password;
  let challengeId;
  try {
    const challenge = (await getChallenge()).data;
    if (challenge?.publicKey) {
      finalPassword = await encryptPassword(password, challenge.publicKey);
      challengeId = challenge.challengeId;
    }
  } catch {
  }
  return login({
    username,
    password: finalPassword,
    ...challengeId ? { challengeId } : {},
    ...opts.captchaId ? { captchaId: opts.captchaId } : {},
    ...opts.captchaCode ? { captchaCode: opts.captchaCode } : {},
    ...opts.remember ? { remember: opts.remember } : {}
  });
}
async function resetPasswordWithChallenge(reset, getChallenge, data) {
  let newPassword = data.newPassword;
  let confirmPassword = data.confirmPassword;
  let challengeId;
  try {
    const challenge = (await getChallenge()).data;
    if (challenge?.publicKey) {
      newPassword = await encryptPassword(data.newPassword, challenge.publicKey);
      if (data.confirmPassword) confirmPassword = await encryptPassword(data.confirmPassword, challenge.publicKey);
      challengeId = challenge.challengeId;
    }
  } catch {
    newPassword = data.newPassword;
    confirmPassword = data.confirmPassword;
    challengeId = void 0;
  }
  return reset({
    ...data,
    newPassword,
    confirmPassword,
    ...challengeId ? { challengeId } : {}
  });
}
function createUserApi(request) {
  return {
    /** 密码登录（传入 category 可切换：手机验证码登录/邮箱验证码登录） */
    login: (data) => request({ url: "/Auth/Login", method: "post", data }),
    /**
     * 密码登录（皮肤通用逻辑，自动 RSA Challenge 加密）
     *
     * 内部先 GET /Auth/Challenge 取公钥加密密码并携带 challengeId 登录；
     * 服务端不支持 / 不可达 / 加密失败时降级明文。验证码与记住登录态按需传 opts。
     */
    loginWithPassword: (username, password, opts = {}) => passwordLoginWithChallenge(
      (data) => request({ url: "/Auth/Login", method: "post", data }),
      () => request({ url: "/Auth/Challenge", method: "get" }),
      username,
      password,
      opts
    ),
    /** 发送验证码 */
    sendCode: (data) => request({ url: "/Auth/SendCode", method: "post", data }),
    /** 刷新令牌 */
    refreshToken: (data) => request({ url: "/Auth/Refresh", method: "post", data }),
    /** 登出 */
    logout: () => request({ url: "/Auth/Logout", method: "post" }),
    /** 注销账号（不可恢复：禁用账号、清空个性化数据，并通知下游清理业务数据）。成功后应清理本地登录态并跳转登录页 */
    closeAccount: () => request({ url: "/Auth/CloseAccount", method: "post" }),
    /** 获取当前用户信息 */
    info: () => request({ url: "/Auth/Info", method: "get" }),
    /** 切换当前租户（多租户开启时）。0=管理后台（仅系统管理员），>0=租户编号；成功后前端应刷新页面（菜单/数据随租户变化） */
    switchTenant: (tenantId) => request({ url: "/Auth/SwitchTenant", method: "post", data: { tenantId } }),
    /** 获取登录页配置（OAuth 提供商列表等），可传入租户标识（id/code/name/domain） */
    getLoginConfig: (tenant) => request({ url: "/Auth/LoginConfig", method: "get", params: tenant ? { tenant } : void 0 }),
    /** 获取图片验证码（SVG 算数题），返回 captchaId 和 image */
    getCaptcha: () => request({ url: "/Auth/Captcha", method: "get" }),
    /** 注册新用户。多租户场景可传 appId（转为 X-App-Id 头）或 tenantCode（转为 X-Tenant 头） */
    register: (data) => {
      const { appId, tenantCode, ...rest } = data;
      const headers = {};
      if (appId) headers["X-App-Id"] = appId;
      if (tenantCode) headers["X-Tenant"] = tenantCode;
      return request({ url: "/Auth/Register", method: "post", data: rest, headers: Object.keys(headers).length > 0 ? headers : void 0 });
    },
    /** 微信小程序登录。appId 可选，后端支持请求体或 X-App-Id 头兜底 */
    wxMiniLogin: (data) => request({ url: "/Sso/WxMiniLogin", method: "post", data }),
    /** 微信APP登录。appId 可选，后端支持请求体或 X-App-Id 头兜底 */
    wxAppLogin: (data) => request({ url: "/Sso/WxAppLogin", method: "post", data }),
    /** 获取OAuth回跳待注册预填信息 */
    getOAuthPendingInfo: (token) => request({ url: "/Auth/OAuthPendingInfo", method: "get", params: { token } }),
    /**
     * 获取 RSA 公钥挑战，用于加密密码防明文传输
     *
    * 流程：getChallenge() → 用 publicKey 加密密码 → login(username, encryptedPwd, challengeId)
     * 密钥有效期 300s，使用一次后服务端立即删除防重放。
     */
    getChallenge: () => request({ url: "/Auth/Challenge", method: "get" }),
    /**
     * 完成 MFA 二步验证登录
     *
     * 当 Login 返回消息中含有 mfa_required:xxx 时，提取 mfaToken 并让用户输入 Authenticator App 验证码
     * 再调用此接口完成登录。
     */
    mfaVerify: (data) => request({ url: "/Mfa/Verify", method: "post", data }),
    /** 初始化 MFA（返回二维码 URI 和密钥） */
    mfaSetup: () => request({ url: "/Mfa/Setup", method: "get" }),
    /** 激活 MFA（输入扫码后第一个验证码），返回备用码 */
    mfaActivate: (code) => request({ url: "/Mfa/Activate", method: "post", data: { code } }),
    /** 禁用 MFA */
    mfaDisable: (code) => request({ url: "/Mfa/Disable", method: "post", data: { code } }),
    /** 查询 MFA 开启状态 */
    mfaStatus: () => request({ url: "/Mfa/Status", method: "get" }),
    /**
     * 通过验证码重置密码（忘记密码流程）
     *
     * 先调用 sendCode({ channel, username, action: 'reset' }) 发送验证码，
     * 再调用本接口提交验证码 + 新密码完成重置。
     * 内部先 GET /Auth/Challenge 取公钥加密新密码（服务端禁止明文密码时必需），不可达时降级明文。
     */
    resetPassword: (data) => resetPasswordWithChallenge(
      (payload) => request({ url: "/Auth/ResetPassword", method: "post", data: payload }),
      () => request({ url: "/Auth/Challenge", method: "get" }),
      data
    ),
    /**
     * 邮箱激活链接直达。激活邮件中的链接指向 {ActivateUrl}?token=&account=，前端 /activate 页解析后调用
     */
    activateByLink: (token, account) => request({ url: "/Auth/Activate", method: "get", params: { token, account } }),
    /** 验证码激活（邮箱验证码/手机短信验证码） */
    activateByCode: (data) => request({ url: "/Auth/Activate", method: "post", data }),
    /** 重发激活。未激活账号重新发送激活邮件/短信（登录页「未激活？重新发送」） */
    sendActivateCode: (channel, account) => request({ url: "/Auth/SendActivateCode", method: "post", data: { channel, username: account } }),
    /** 已登录用户验证/更换邮箱或手机（安全中心）。验证码经 sendCode(action=bind) 发送 */
    verifyContact: (data) => request({ url: "/Auth/VerifyContact", method: "post", data }),
    /** 获取当前用户详细资料（GET /Admin/User/Info，含邮箱/手机验证状态）。列表/首页信息经 /Auth/Info */
    profile: () => request({ url: "/Admin/User/Info", method: "get" }),
    /** 更新当前用户资料（昵称/性别/生日/邮箱/手机等文本字段，POST /Admin/User/Info）。
     *  头像走 page.uploadFile('/Admin/User', file) 上传后，将返回 filePath 回填到 avatar 字段再提交 */
    updateProfile: (data) => request({ url: "/Admin/User/Info", method: "post", data }),
    /** 修改当前登录用户密码（SSO 登录可免原密码）。密码要求 8 位起且包含数字大小写字母和符号 */
    changePassword: (data) => request({ url: "/Admin/User/ChangePassword", method: "post", data }),
    /** 第三方授权绑定列表（GET /Admin/User/Binds）：已绑定记录 + 可绑定平台 */
    binds: () => request({ url: "/Admin/User/Binds", method: "get" }),
    /** 解绑第三方平台（GET /Sso/UnBind/{provider}） */
    unbind: (provider) => request({ url: `/Sso/UnBind/${provider}`, method: "get" })
  };
}
function createMenuApi(request) {
  return {
    /** 获取菜单树，新路径 /Cube/MenuTree（旧路径 /Admin/Index/GetMenuTree 保持兼容） */
    getMenuTree: (params) => request({ url: "/Cube/MenuTree", method: "get", params })
  };
}
var pageMetaCache = /* @__PURE__ */ new Map();
var metaCacheTtl = 0;
function clearPageMetaCache(type) {
  if (!type) {
    pageMetaCache.clear();
    return;
  }
  for (const key of [...pageMetaCache.keys()]) {
    if (key.endsWith(`|${type}`)) pageMetaCache.delete(key);
  }
}
function setMetaCacheTtl(ms) {
  metaCacheTtl = Math.max(0, ms);
}
function expandPageMeta(raw) {
  if (!raw || typeof raw !== "object") return raw;
  const meta = raw;
  if (!meta.form) return meta;
  const form = meta.form ?? [];
  const result = {
    setting: meta.setting,
    entity: meta.entity,
    addForm: meta.add ?? form,
    editForm: form,
    detail: meta.detail ?? form
  };
  if (meta.list) result.list = meta.list;
  if (meta.search) result.search = meta.search;
  if (meta.toolbar) result.toolbar = meta.toolbar;
  if (meta.ui) result.ui = meta.ui;
  return result;
}
function createPageApi(request, baseApiUrl, metaCacheScope) {
  return {
    /**
     * 获取页面元数据（展开后为 setting + entity + list/addForm/editForm/detail/search + toolbar）。
     * 同一 scope + type 会话内缓存；refresh=true 强制重新请求。
     */
    getPage: (type, options) => {
      const key = `${metaCacheScope?.() ?? ""}|${type}`;
      const hit = pageMetaCache.get(key);
      if (!options?.refresh && hit) {
        if (hit.promise) return hit.promise;
        if (hit.data && (metaCacheTtl === 0 || Date.now() < hit.expireAt)) return Promise.resolve(hit.data);
      }
      let promise;
      promise = request({ url: `${type}/meta`, method: "get" }).then((res) => {
        if (!res || !res.data || typeof res.data === "string") {
          pageMetaCache.delete(key);
          return res;
        }
        const expanded = { ...res, data: expandPageMeta(res.data) };
        pageMetaCache.set(key, { data: expanded, expireAt: metaCacheTtl > 0 ? Date.now() + metaCacheTtl : 0 });
        return expanded;
      }).catch((error) => {
        const current = pageMetaCache.get(key);
        if (current?.promise === promise) pageMetaCache.delete(key);
        throw error;
      });
      pageMetaCache.set(key, { data: hit?.data, expireAt: hit?.expireAt ?? 0, promise });
      return promise;
    },
    /** 列表查询（分页） */
    getList: (type, params) => request({ url: type, method: "get", params }),
    /** 查看详情：GET {type}/{id}（extra 作为附加查询参数） */
    getDetail: (type, id, extra) => request({ url: `${type}/${encodeURIComponent(id)}`, method: "get", params: extra }),
    /** 新增 */
    add: (type, data) => request({ url: type, method: "post", data }),
    /** 编辑：PUT {type}/{id}。主键取自 data 的 id/Id/ID，也可由 id 显式指定；body 只需携带变更字段 */
    update: async (type, data, id) => {
      const key = id ?? data.id ?? data.Id ?? data.ID;
      if (key === void 0 || key === null || key === "") throw new Error(`\u7F3A\u5C11\u4E3B\u952E\uFF0C\u65E0\u6CD5\u66F4\u65B0 ${type}`);
      return request({ url: `${type}/${encodeURIComponent(key)}`, method: "put", data });
    },
    /** 删除单条：DELETE {type}/{id} */
    remove: (type, id) => request({ url: `${type}/${encodeURIComponent(id)}`, method: "delete" }),
    /** 恢复软删除单条：DELETE {type}/{id}?restore=true（后端 ProcessDelete 识别 restore 参数） */
    restore: (type, id) => request({ url: `${type}/${encodeURIComponent(id)}`, method: "delete", params: { restore: true } }),
    /**
     * 批量删除选中：DELETE {type}?ids=1,2,3。
     * 单次最多 {@link MaxBatchDelete} 个主键，超出时自动分片串行提交，返回最后一片的响应。
     */
    deleteSelect: async (type, keys) => {
      let res = { code: 0, data: null };
      for (let i = 0; i < keys.length; i += MaxBatchDelete) {
        const ids = keys.slice(i, i + MaxBatchDelete).join(",");
        res = await request({ url: type, method: "delete", params: { ids } });
      }
      return res;
    },
    /** 按条件删除：DELETE {type}?<搜索条件>，params 与 getList 的搜索条件同形（至少一个业务条件，否则后端拒绝） */
    deleteAll: (type, params) => request({ url: type, method: "delete", params }),
    /** 字典查询（codes 逗号分隔） */
    lookup: (codes) => request({ url: "/Cube/Lookup", method: "get", params: { codes } }),
    /** 获取导出 URL（直接下载，不走 ajax） */
    getExportUrl: (type, format) => {
      const url = resolveRequestUrl(baseApiUrl ?? "", `/${type}/export`);
      return `${url}?format=${encodeURIComponent(format)}`;
    },
    /** 导入文件 */
    importFile: (type, file) => {
      const formData = new FormData();
      formData.append("file", file);
      return request({
        url: `${type}/import`,
        method: "post",
        headers: { "Content-Type": "multipart/form-data" },
        data: formData
      });
    },
    /** 上传文件，type 为实体路径前缀（如 '/Admin/User'），options.id 为主记录主键（0 表示新增） */
    uploadFile: (type, file, options) => {
      const formData = new FormData();
      formData.append("file", file);
      return request({
        url: `${type}/attachments`,
        method: "post",
        headers: { "Content-Type": "multipart/form-data" },
        data: formData,
        params: options
      });
    },
    /** 获取图表数据 */
    getChartData: (type) => request({ url: `${type}/charts`, method: "get" }),
    /** 调用控制器自定义 GET Action，如 PageApi.getAction('Admin/Index', 'Dashboard') */
    getAction: (type, action, params) => request({ url: `${type}/${action}`, method: "get", params }),
    /** 调用控制器自定义 POST Action，如 PageApi.postAction('Admin/Index', 'SaveWidgetLayout', layout) */
    postAction: (type, action, data) => request({ url: `${type}/${action}`, method: "post", data })
  };
}
function createConfigApi(request) {
  return {
    /** 获取登录页配置（系统名称/Logo/版权/OAuth 提供商等） */
    getPageConfig: () => request({ url: "/Auth/LoginConfig", method: "get" }),
    /** 获取系统配置 */
    getSetting: () => request({ url: "/Cube/Setting", method: "get" }),
    /** 更新系统配置 */
    updateSetting: (data) => request({ url: "/Cube/Setting", method: "put", data }),
    /** 获取页面配置（用户级优先、全局兜底，后端 PageService 读取） */
    getPageSetting: (kind, page) => request({ url: "/Cube/GetPageConfig", method: "get", params: { kind, page } }),
    /** 保存页面配置（当前登录用户级；未登录写全局）。用于列显隐/顺序等页面偏好持久化 */
    savePageSetting: (kind, page, value) => request({ url: "/Cube/SetPageConfig", method: "post", params: { kind, page }, data: value })
  };
}

// src/api/site.ts
function createSiteApi(request) {
  return {
    /**
     * 获取站点配置
     *
     * 返回品牌、语言、版本与功能开关。品牌字段由服务端按当前租户合并，
     * 前端拿到的就是可直接渲染的有效值。
     *
     * @param tenant 租户标识（编号/编码/名称），为空时取当前请求上下文
     */
    getSite: (tenant) => request({
      url: "/Cube/Site",
      method: "get",
      params: tenant ? { tenant } : void 0
    })
  };
}

// src/field/area.ts
var AREA_CHILDREN_PATH = "/Cube/AreaChilds";
var AREA_PARENTS_PATH = "/Cube/AreaParents";
function normalizeAreaOptions(raw) {
  const list = extractList(raw);
  const options = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item;
    const id = Number(row.id ?? row.ID ?? row.value);
    if (!Number.isFinite(id) || id <= 0) continue;
    const name = String(row.name ?? row.displayName ?? row.label ?? id);
    options.push({ id, name });
  }
  return options;
}
function normalizeAreaPath(raw) {
  const list = extractList(raw);
  const path = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item;
    const id = Number(row.id ?? row.ID ?? row.value);
    if (!Number.isFinite(id) || id <= 0) continue;
    path.push(id);
  }
  return path;
}
function extractList(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== "object") return [];
  const wrapper = raw;
  for (const key of ["data", "items", "list", "rows", "result"]) {
    const value = wrapper[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}
var AreaCascade = class {
  /**
   * @param deps 加载依赖
   * @param targetLevel 目标层级：1 省 / 2 市 / 3 区 / 4 街道（ItemType=area 默认 3）
   */
  constructor(deps, targetLevel = 3) {
    this._options = [];
    this._path = [];
    this._deps = deps;
    this._level = Math.min(4, Math.max(1, Math.trunc(targetLevel) || 3));
    this._options = Array.from({ length: this._level }, () => []);
  }
  /** 当前快照（浅拷贝，皮肤可直接 diff） */
  get snapshot() {
    return {
      options: this._options.map((x) => x.slice()),
      path: this._path.slice(),
      value: this._path.length ? this._path[this._path.length - 1] : null
    };
  }
  /**
   * 按已有值回显：加载每一级选项并定位到该值。
   *
   * @param id 当前地区编号；0/null 表示未选
   */
  async init(id) {
    this._path = [];
    this._options = Array.from({ length: this._level }, () => []);
    const value = Number(id ?? 0);
    if (Number.isFinite(value) && value > 0) {
      const path = await this._deps.loadPath(value);
      this._path = path.slice(0, this._level);
    }
    await this._reload(0);
    return this.snapshot;
  }
  /**
   * 选择某一级：清空其下级并重新加载。
   *
   * @param level 层级（0 起）
   * @param id 地区编号；null 表示清空该级及以下
   */
  async selectLevel(level, id) {
    if (level < 0 || level >= this._level) return this.snapshot;
    const next = Number(id ?? 0);
    this._path = this._path.slice(0, level);
    if (Number.isFinite(next) && next > 0) this._path.push(next);
    await this._reload(level);
    return this.snapshot;
  }
  /** 重新加载 from 层及以下的可选项（上级未选则下级为空） */
  async _reload(from) {
    for (let i = from; i < this._level; i++) {
      const parent = i === 0 ? 0 : this._path[i - 1] ?? 0;
      if (i > 0 && !parent) {
        this._options[i] = [];
        continue;
      }
      this._options[i] = await this._deps.loadChildren(parent);
    }
  }
};

// src/api/area.ts
function createAreaApi(request) {
  return {
    /**
     * 地区子级。
     *
     * @param parentId 父级编号；0 取省
     */
    getChildren: (parentId = 0) => request({ url: AREA_CHILDREN_PATH, method: "get", params: { id: parentId } }),
    /**
     * 地区父级路径（从省到自身）。
     *
     * @param id 地区编号
     */
    getPath: (id) => request({ url: AREA_PARENTS_PATH, method: "get", params: { id, isContainSelf: true } })
  };
}
function createAreaCascade(api, targetLevel = 3) {
  return new AreaCascade(
    {
      loadChildren: async (parentId) => {
        const res = await api.getChildren(parentId);
        return normalizeAreaOptions(res?.data);
      },
      loadPath: async (id) => {
        const res = await api.getPath(id);
        return normalizeAreaPath(res?.data);
      }
    },
    targetLevel
  );
}

// src/api/cube.ts
function createCubeApi(options = {}) {
  const { tokenStorage, ...clientOpts } = options;
  const tokenManager = new TokenManager(tokenStorage, () => clearPageMetaCache());
  const metaCacheScope = options.metaCacheScope ?? (() => tokenManager.getToken() ?? "");
  const entityClient = createApiClient({ ...clientOpts, tokenManager });
  const serviceClient = createApiClient({
    ...clientOpts,
    baseURL: getServiceBaseUrl(options.baseURL),
    tokenManager
  });
  const request = createRequest(entityClient);
  const serviceRequest = createRequest(serviceClient);
  return {
    client: entityClient,
    tokenManager,
    user: createUserApi(serviceRequest),
    menu: createMenuApi(serviceRequest),
    // 导出下载 URL 不走 axios，需直接拼完整地址；createPageApi 内部经 resolveRequestUrl 统一补 /api
    page: createPageApi(request, options.baseURL, metaCacheScope),
    config: createConfigApi(serviceRequest),
    site: createSiteApi(serviceRequest),
    area: createAreaApi(serviceRequest)
  };
}

// src/utils/index.ts
var Auth = {
  /** 查看 */
  VIEW: 1,
  /** 新增 */
  ADD: 2,
  /** 编辑 */
  EDIT: 4,
  /** 删除 */
  DELETE: 8,
  /** 导出 */
  EXPORT: 16,
  /** 导入 */
  IMPORT: 32
};
var EXPORT_FORMATS = [
  { key: "Excel", label: "\u5BFC\u51FA Excel" },
  { key: "Csv", label: "\u5BFC\u51FA CSV" },
  { key: "Json", label: "\u5BFC\u51FA JSON" },
  { key: "Xml", label: "\u5BFC\u51FA XML" },
  { key: "Zip", label: "\u5BFC\u51FA Zip" }
];
function getFieldValue(row, name) {
  if (!row || !name) return void 0;
  if (name in row) return row[name];
  const firstLower = name.charAt(0).toLowerCase() + name.slice(1);
  if (firstLower !== name && firstLower in row) return row[firstLower];
  const jsonCamel = toJsonCamelCase(name);
  if (jsonCamel !== name && jsonCamel !== firstLower && jsonCamel in row) return row[jsonCamel];
  const lowerKey = name.toLowerCase();
  for (const k in row) {
    if (k.toLowerCase() === lowerKey) return row[k];
  }
  return void 0;
}
function resolveUrl(url, row) {
  return url.replace(/\{(\w+)\}/g, (_, key) => {
    const val = getFieldValue(row, key);
    return val !== void 0 && val !== null ? encodeURIComponent(String(val)) : "";
  });
}
function toCamelCase(str) {
  if (!str) return "";
  const s = str.replace(/[-_](\w)/g, (_, c) => c ? c.toUpperCase() : "");
  return s.charAt(0).toLowerCase() + s.slice(1);
}
function toJsonCamelCase(name) {
  if (!name || name.charAt(0) !== name.charAt(0).toUpperCase()) return name;
  const chars = name.split("");
  for (let i = 0; i < chars.length; i++) {
    if (i === 1 && chars[i] === chars[i].toLowerCase()) break;
    const hasNext = i + 1 < chars.length;
    if (i > 0 && hasNext && chars[i + 1] === chars[i + 1].toLowerCase()) break;
    chars[i] = chars[i].toLowerCase();
  }
  return chars.join("");
}
function checkAuth(perms, auth) {
  return String(auth) in perms;
}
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
function decomposePowerOfTwo(value) {
  const result = [];
  let bit = 1;
  while (bit <= value) {
    if (value & bit) result.push(bit);
    bit <<= 1;
  }
  return result;
}

// src/field/index.ts
var TIME_SPAN_UNIT_SECONDS = {
  milliseconds: 1e-3,
  seconds: 1,
  minutes: 60,
  hours: 3600
};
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
function toFiniteNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
function toNonNegativeNumber(value) {
  const n = toFiniteNumber(value);
  return n > 0 ? n : 0;
}
function timeSpanUnitOfDescription(description) {
  const text = (description ?? "").toLowerCase();
  if (/毫秒|ms|millisecond/.test(text)) return "milliseconds";
  if (/小时|hour/.test(text)) return "hours";
  if (/分|minute/.test(text)) return "minutes";
  return "seconds";
}
function timeSpanToSeconds(value, unit) {
  return toFiniteNumber(value) * TIME_SPAN_UNIT_SECONDS[unit];
}
function secondsToTimeSpan(seconds, unit) {
  return Math.round(toFiniteNumber(seconds) / TIME_SPAN_UNIT_SECONDS[unit]);
}
function splitTimeSpan(value, unit) {
  const total = Math.max(0, timeSpanToSeconds(value, unit));
  let hours = Math.floor(total / 3600);
  let minutes = Math.floor(total % 3600 / 60);
  const factor = unit === "milliseconds" ? 1e3 : 1;
  let seconds = Math.round(total % 60 * factor) / factor;
  if (seconds >= 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes >= 60) {
    minutes = 0;
    hours += 1;
  }
  return { hours, minutes, seconds };
}
function joinTimeSpan(parts, unit) {
  const hours = Math.floor(toNonNegativeNumber(parts.hours));
  const minutes = Math.floor(toNonNegativeNumber(parts.minutes));
  const seconds = toNonNegativeNumber(parts.seconds);
  return secondsToTimeSpan(hours * 3600 + minutes * 60 + seconds, unit);
}
function parseDecimalItemType(itemType) {
  const match = /^decimal\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec((itemType ?? "").trim());
  return match ? { precision: Number(match[1]), scale: Number(match[2]) } : null;
}
function areaLevelOf(field) {
  const match = /^area([1-4])$/i.exec((field.itemType ?? "").trim());
  return match ? Number(match[1]) : 3;
}
function mapValueKey(field) {
  return field.mapField || field.name;
}
function resolveExistingKey(key, model) {
  if (!model || !key) return key;
  if (Object.prototype.hasOwnProperty.call(model, key)) return key;
  const firstLower = key.charAt(0).toLowerCase() + key.slice(1);
  if (firstLower !== key && Object.prototype.hasOwnProperty.call(model, firstLower)) return firstLower;
  const jsonCamel = toJsonCamelCase(key);
  if (jsonCamel !== key && jsonCamel !== firstLower && Object.prototype.hasOwnProperty.call(model, jsonCamel)) {
    return jsonCamel;
  }
  const pascal = key.charAt(0).toUpperCase() + key.slice(1);
  if (pascal !== key && Object.prototype.hasOwnProperty.call(model, pascal)) return pascal;
  const lowerKey = key.toLowerCase();
  for (const k in model) {
    if (k.toLowerCase() === lowerKey && Object.prototype.hasOwnProperty.call(model, k)) return k;
  }
  return key;
}
function resolveModelKey(field, model) {
  return resolveExistingKey(mapValueKey(field), model);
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
var NUMBER_COLUMN_WIDTH = 100;
var TIME_COLUMN_WIDTH = 140;
var KEY_COLUMN_WIDTH = 80;
var NARROW_COLUMN_WIDTH = 90;
var MEDIA_COLUMN_WIDTH = 100;
var NUMBER_TYPES = /* @__PURE__ */ new Set([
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
  "intptr",
  "uintptr"
]);
var TIME_TYPES = /* @__PURE__ */ new Set(["datetime", "datetimeoffset", "dateonly", "date", "time", "timespan"]);
function resolveColumnWidth(field) {
  if (!field) return void 0;
  if (typeof field.width === "number" && field.width > 0) return field.width;
  if (field.width === "auto") return void 0;
  if (field.primaryKey) return KEY_COLUMN_WIDTH;
  const itemType = (field.itemType || "").toLowerCase();
  if (itemType === "image" || itemType === "avatar" || itemType === "file" || itemType === "upload") return MEDIA_COLUMN_WIDTH;
  if (itemType === "color" || itemType === "icon" || itemType === "switch" || itemType === "boolean" || itemType === "checkbox") {
    return NARROW_COLUMN_WIDTH;
  }
  const typeName = (field.typeName || "").toLowerCase();
  if (TIME_TYPES.has(typeName)) return TIME_COLUMN_WIDTH;
  if (typeName === "boolean" || typeName === "bool") return NARROW_COLUMN_WIDTH;
  if (NUMBER_TYPES.has(typeName)) return NUMBER_COLUMN_WIDTH;
  return void 0;
}
function resolveColumnAlign(field) {
  if (!field) return "left";
  if (field.primaryKey) return "center";
  const itemType = (field.itemType || "").toLowerCase();
  if (["image", "avatar", "file", "upload", "color", "icon", "switch", "boolean", "checkbox"].includes(itemType)) return "center";
  const typeName = (field.typeName || "").toLowerCase();
  if (NUMBER_TYPES.has(typeName)) return "right";
  if (typeName === "boolean" || typeName === "bool") return "center";
  return "left";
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
var MfaLoginLogic = class {
  constructor(api, mfaToken, update) {
    this.state = { verifying: false, error: "" };
    this.api = api;
    this.mfaToken = mfaToken;
    this.update = update;
  }
  setState(partial) {
    Object.assign(this.state, partial);
    this.update(partial);
  }
  /**
   * 提交 TOTP 验证码完成登录
   * @param code 6 位 Authenticator App 验证码，或备用码
   * @returns 成功返回 MfaVerifyResult（accessToken/refreshToken/expireIn），失败返回 null
   */
  async verify(code) {
    if (!code) {
      this.setState({ error: "\u8BF7\u8F93\u5165 6 \u4F4D\u9A8C\u8BC1\u7801" });
      return null;
    }
    this.setState({ verifying: true, error: "" });
    try {
      const res = await this.api.user.mfaVerify({ mfaToken: this.mfaToken, code });
      const result = res.data;
      if (result?.accessToken) {
        this.api.tokenManager.setToken(result.accessToken, result.expireIn);
      }
      this.setState({ verifying: false });
      return result ?? null;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "\u9A8C\u8BC1\u7801\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5";
      this.setState({ verifying: false, error: msg });
      return null;
    }
  }
  reset() {
    this.setState({ verifying: false, error: "" });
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

// src/page/workbench.ts
var WORKBENCH_TYPE = "Admin/Index";
var WORKBENCH_DASHBOARD_ACTION = "Dashboard";
var WORKBENCH_MONITOR_ACTION = "MonitorData";
var MAX_MONITOR_POINTS = 60;
var MONITOR_POLL_INTERVAL = 5e3;
function isSuccessCode(code) {
  return code === 0 || code === 200;
}
function formatCell(value) {
  if (value === null || value === void 0 || value === "") return "-";
  if (typeof value === "string") {
    const text = value.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
    return text || "-";
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
function extractLink(value) {
  if (typeof value !== "string") return null;
  const matched = value.match(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
  if (!matched) return null;
  const href = matched[1].trim();
  const text = formatCell(matched[2]);
  if (!href || text === "-") return null;
  return { href, text };
}
function normalizeRoles(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}
function isExternalLink(href) {
  return /^https?:\/\//i.test(href) || href.startsWith("//");
}
function asRecord(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  return {};
}
var KPI_COLORS = /* @__PURE__ */ new Set(["blue", "green", "cyan", "orange", "red", "purple", "grey"]);
function normalizeKpiColor(color) {
  const value = (color || "").trim().toLowerCase();
  return KPI_COLORS.has(value) ? value : "blue";
}
function normalizeCols(cols) {
  if (!Number.isFinite(cols)) return 6;
  return Math.min(12, Math.max(1, Math.round(cols)));
}
function toPercent(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(100, Math.max(0, num));
}
function toMonitorPoint(snapshot) {
  if (!snapshot) return null;
  const cpu = toPercent(snapshot.series?.[0]?.[0]);
  const memory = toPercent(snapshot.series?.[1]?.[0]);
  if (cpu === null || memory === null) return null;
  const label = snapshot.xs?.[0] || (/* @__PURE__ */ new Date()).toLocaleTimeString();
  return {
    label,
    cpu,
    memory,
    memUsed: snapshot.memUsed,
    memTotal: snapshot.memTotal
  };
}
function appendMonitorPoint(points, point, max = MAX_MONITOR_POINTS) {
  if (!point) return points;
  const limit = Number.isFinite(max) && max > 0 ? Math.floor(max) : MAX_MONITOR_POINTS;
  return [...points, point].slice(-limit);
}
function buildMonitorChart(points, width = 320, height = 120) {
  const w = Number.isFinite(width) && width > 0 ? width : 320;
  const h = Number.isFinite(height) && height > 0 ? height : 120;
  if (!points || points.length === 0) return { width: w, height: h, cpuPoints: "", memPoints: "" };
  const toPoints = (pick) => {
    const step = points.length > 1 ? w / (points.length - 1) : 0;
    return points.map((item, index) => {
      const y = h - (toPercent(pick(item)) ?? 0) * (h / 100);
      return `${Math.round(index * step)},${Math.round(y)}`;
    }).join(" ");
  };
  return {
    width: w,
    height: h,
    cpuPoints: toPoints((item) => item.cpu),
    memPoints: toPoints((item) => item.memory)
  };
}
function toRows(source) {
  return Object.entries(source).map(([key, value]) => {
    const link = extractLink(value);
    return {
      key,
      text: formatCell(value),
      link: link ? { ...link, external: isExternalLink(link.href) } : null
    };
  });
}
function buildProfile(data, payload) {
  const source = Object.keys(payload).length > 0 ? payload : asRecord(data?.profile);
  const name = String(source.name ?? data?.user?.name ?? "");
  const displayName = String(source.displayName ?? data?.user?.displayName ?? name ?? "");
  const roles = normalizeRoles(
    source.roleNames ?? data?.user?.roles ?? data?.profile?.roleNames
  );
  return {
    name,
    displayName: displayName || "-",
    initial: Array.from(displayName || name || "?")[0] || "?",
    online: Boolean(source.online),
    roles,
    rows: [
      { key: "logins", text: formatCell(source.logins ?? 0), link: null },
      { key: "lastLogin", text: formatCell(source.lastLogin), link: null },
      { key: "lastLoginIP", text: formatCell(source.lastLoginIP), link: null },
      { key: "registerTime", text: formatCell(source.registerTime), link: null }
    ]
  };
}
function buildWidgetView(widget, data) {
  const payload = asRecord(widget.data);
  const base = {
    name: widget.name || "",
    title: widget.title || widget.name || "",
    icon: widget.icon,
    cols: normalizeCols(widget.cols),
    kind: "empty"
  };
  if (widget.widgetType === "Chart" || widget.name === "Monitor") {
    return { ...base, kind: "monitor" };
  }
  if (widget.name === "Profile") {
    return { ...base, kind: "profile", profile: buildProfile(data, payload) };
  }
  if (widget.name === "QuickLink") {
    const links = Array.isArray(payload.links) ? payload.links : [];
    return {
      ...base,
      kind: "quickLinks",
      links: links.filter((item) => item && item.url).map((item) => ({ name: item.name || item.url, url: item.url, icon: item.icon }))
    };
  }
  if (widget.name === "LoginLog") {
    const logins = Array.isArray(payload.logins) ? payload.logins : [];
    const onlines = Array.isArray(payload.onlines) ? payload.onlines : [];
    return {
      ...base,
      kind: "loginLog",
      logins: logins.map((item) => ({
        title: formatCell(item.userName),
        subtitle: formatCell(item.action),
        time: formatCell(item.createTime)
      })),
      onlines: onlines.map((item) => ({
        title: formatCell(item.name),
        subtitle: formatCell(item.oAuthProvider),
        time: formatCell(item.createTime)
      }))
    };
  }
  if (payload && Object.keys(payload).length > 0) {
    return { ...base, kind: "kv", rows: toRows(payload) };
  }
  if (widget.data === null || widget.data === void 0 || widget.data === "") {
    return { ...base, kind: "empty" };
  }
  if (typeof widget.data === "object") {
    return Array.isArray(widget.data) ? { ...base, kind: "text", text: formatCell(widget.data) } : { ...base, kind: "empty" };
  }
  return { ...base, kind: "text", text: formatCell(widget.data) };
}
function buildWorkbenchView(data) {
  const widgets = data?.widgets ?? [];
  const quickLinks = (data?.quickLinks ?? []).filter((item) => item && item.url).map((item) => ({ name: item.name || item.url, url: item.url, icon: item.icon }));
  return {
    displayName: String(data?.user?.displayName || data?.profile?.displayName || data?.user?.name || "-"),
    roles: normalizeRoles(data?.user?.roles ?? data?.profile?.roleNames),
    roleText: normalizeRoles(data?.user?.roles ?? data?.profile?.roleNames).join(" / "),
    kpis: (data?.kpis ?? []).map((kpi) => ({
      name: kpi.name || "",
      label: kpi.label || kpi.name || "",
      value: formatCell(kpi.value),
      trend: kpi.trend,
      color: normalizeKpiColor(kpi.color),
      url: kpi.url
    })),
    widgets: widgets.map((widget) => buildWidgetView(widget, data)),
    quickLinks,
    sysInfoRows: toRows(asRecord(data?.sysInfo)),
    hasChartWidget: widgets.some((item) => item.widgetType === "Chart" || item.name === "Monitor"),
    hasContent: (data?.kpis?.length ?? 0) > 0 || widgets.length > 0
  };
}
function createWorkbenchLoader(api) {
  return {
    /** 拉取工作台聚合数据 */
    async load() {
      const res = await api.page.getAction(WORKBENCH_TYPE, WORKBENCH_DASHBOARD_ACTION);
      if (isSuccessCode(res?.code) && res.data) return { data: res.data };
      return { error: res?.message || "Failed to load workbench data" };
    },
    /** 拉取一次监控快照 */
    async pollMonitor() {
      const res = await api.page.getAction(WORKBENCH_TYPE, WORKBENCH_MONITOR_ACTION);
      if (!isSuccessCode(res?.code)) return null;
      return toMonitorPoint(res.data);
    }
  };
}

// src/page/layout.ts
var MOBILE_BREAKPOINT = 768;
function shouldAutoCollapseSidebar(width) {
  return Number.isFinite(width) && width > 0 && width < MOBILE_BREAKPOINT;
}

// src/page/list-chart.ts
function toggleListView(mode) {
  return mode === "table" ? "chart" : "table";
}
function shouldDisposeCharts(next) {
  return next !== "chart";
}
function normalizeChartList(payload) {
  if (!Array.isArray(payload) || payload.length === 0) return [];
  return payload;
}

// src/page/form.ts
function isBlankValue(value) {
  if (value === null || value === void 0) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
function validateRequiredFields(fields, values, keyOf) {
  const errors = [];
  for (const mapping of fields) {
    const field = mapping.field ?? mapping;
    if (!field?.required) continue;
    const key = keyOf ? keyOf(field.name) : mapValueKey(field);
    if (!isBlankValue(getFieldValue(values, key))) continue;
    const mapKey = mapValueKey(field);
    if (mapKey !== field.name && !isBlankValue(getFieldValue(values, field.name))) continue;
    errors.push({ name: key, message: `${field.displayName ?? field.name} \u4E0D\u80FD\u4E3A\u7A7A` });
  }
  return errors;
}

// src/page/tabs.ts
var HOME_PATHS = ["/", "/home"];
function isHomePath(path) {
  return HOME_PATHS.includes(path);
}
function buildTabId(path, fullPath) {
  const queryIndex = fullPath.indexOf("?");
  if (queryIndex < 0) return path;
  const hashIndex = fullPath.indexOf("#", queryIndex);
  const query = hashIndex >= 0 ? fullPath.slice(queryIndex, hashIndex) : fullPath.slice(queryIndex);
  return path + query;
}
function openTab(tabs, tab) {
  const list = [...tabs ?? []];
  const index = list.findIndex((item) => item.id === tab.id);
  if (index >= 0) {
    list[index] = { ...list[index], title: tab.title, fullPath: tab.fullPath, path: tab.path };
    return list;
  }
  return [...list, tab];
}
function closeTab(tabs, id, activeId) {
  const list = [...tabs ?? []];
  const index = list.findIndex((item) => item.id === id);
  if (index < 0 || !list[index].closable) return { tabs: list, nextActiveId: null };
  list.splice(index, 1);
  if (activeId !== id) return { tabs: list, nextActiveId: null };
  const next = list[Math.min(index, list.length - 1)];
  return { tabs: list, nextActiveId: next?.id ?? null };
}
function closeOtherTabs(tabs, id) {
  return (tabs ?? []).filter((item) => !item.closable || item.id === id);
}
function closeAllTabs(tabs) {
  return (tabs ?? []).filter((item) => !item.closable);
}
function createTab(path, fullPath, title) {
  return {
    id: buildTabId(path, fullPath),
    path,
    fullPath,
    title: title || path,
    closable: !isHomePath(path)
  };
}

// src/page/widget-layout.ts
var WORKBENCH_TYPE2 = "Admin/Index";
function mergeWidgetsWithLayout(widgets, layout) {
  const source = widgets ?? [];
  const map = layout ?? {};
  const originalIndex = new Map(source.map((item, index) => [item.name, index]));
  const sortOf = (name) => {
    const sort = map[name]?.sort;
    if (typeof sort === "number" && Number.isFinite(sort)) return sort;
    return originalIndex.get(name) ?? Number.MAX_SAFE_INTEGER;
  };
  const sorted = [...source].sort((a, b) => sortOf(a.name) - sortOf(b.name));
  return {
    visible: sorted.filter((item) => !map[item.name]?.hide),
    hidden: sorted.filter((item) => Boolean(map[item.name]?.hide))
  };
}
function buildWidgetLayout(visible, hidden) {
  const layout = {};
  (visible ?? []).forEach((item, index) => {
    layout[item.name] = { sort: index, hide: false };
  });
  (hidden ?? []).forEach((item, index) => {
    layout[item.name] = { sort: (visible?.length ?? 0) + index, hide: true };
  });
  return layout;
}
function moveWidget(list, from, to) {
  const source = [...list ?? []];
  const fromIndex = source.findIndex((item) => item.name === from);
  const toIndex = source.findIndex((item) => item.name === to);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return source;
  const [moved] = source.splice(fromIndex, 1);
  source.splice(toIndex, 0, moved);
  return source;
}
function createWidgetLayoutLoader(api) {
  return {
    /** 读取用户布局。接口不可用时回退默认顺序，不打断工作台主流程 */
    async load() {
      try {
        const res = await api.page.getAction(WORKBENCH_TYPE2, "GetWidgetLayout");
        if (isSuccessCode(res?.code) && res.data && typeof res.data === "object") return res.data;
      } catch {
      }
      return {};
    },
    /** 保存布局 */
    async save(layout) {
      const res = await api.page.postAction(WORKBENCH_TYPE2, "SaveWidgetLayout", layout);
      return isSuccessCode(res?.code);
    },
    /** 重置布局为后端默认 */
    async reset() {
      const res = await api.page.postAction(WORKBENCH_TYPE2, "ResetWidgetLayout");
      return isSuccessCode(res?.code);
    }
  };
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
function registerPagePreset(type, preset) {
  if (!type) return;
  pagePresets.set(type.toLowerCase(), preset);
}
function getPagePreset(type) {
  if (!type) return null;
  return pagePresets.get(type.toLowerCase()) ?? null;
}
function clearPagePresets() {
  pagePresets.clear();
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AREA_CHILDREN_PATH,
  AREA_PARENTS_PATH,
  ApiError,
  AreaCascade,
  Auth,
  AuthLogic,
  EXPORT_FORMATS,
  FieldKind,
  ForgotPasswordLogic,
  HOME_PATHS,
  KEY_COLUMN_WIDTH,
  MAX_MONITOR_POINTS,
  MEDIA_COLUMN_WIDTH,
  MOBILE_BREAKPOINT,
  MONITOR_POLL_INTERVAL,
  MaxBatchDelete,
  MfaLoginLogic,
  NARROW_COLUMN_WIDTH,
  NUMBER_COLUMN_WIDTH,
  PageLogic,
  PermissionFlags,
  RegisterLogic,
  TIME_COLUMN_WIDTH,
  TokenManager,
  WORKBENCH_DASHBOARD_ACTION,
  WORKBENCH_MONITOR_ACTION,
  WORKBENCH_TYPE,
  appendMonitorPoint,
  applyFieldPreset,
  areaLevelOf,
  asRecord,
  buildExportUrl,
  buildMonitorChart,
  buildTabId,
  buildWidgetLayout,
  buildWorkbenchView,
  checkAuth,
  clearPageMetaCache,
  clearPagePresets,
  closeAllTabs,
  closeOtherTabs,
  closeTab,
  createApiClient,
  createAreaApi,
  createAreaCascade,
  createConfigApi,
  createCubeApi,
  createMenuApi,
  createPageApi,
  createRequest,
  createSiteApi,
  createTab,
  createUserApi,
  createWidgetLayoutLoader,
  createWorkbenchLoader,
  decomposePowerOfTwo,
  encryptPassword,
  expandPageMeta,
  extractLink,
  extractTokenFromHash,
  findMenu,
  formatCell,
  getFieldValue,
  getMenuPermission,
  getPagePreset,
  getServiceBaseUrl,
  hasDataSource,
  hasPermissionAction,
  isBlankValue,
  isExternalLink,
  isHomePath,
  isNumericMapKey,
  isServiceApiPath,
  isSuccessCode,
  joinTimeSpan,
  mapValueKey,
  mergeWidgetsWithLayout,
  moveWidget,
  normalizeAreaOptions,
  normalizeAreaPath,
  normalizeChartList,
  normalizeCols,
  normalizeKpiColor,
  normalizeRoles,
  openTab,
  parseDecimalItemType,
  parsePermissionString,
  passwordLoginWithChallenge,
  registerPagePreset,
  resolveColumnAlign,
  resolveColumnWidth,
  resolveExistingKey,
  resolveModelKey,
  resolveRequestUrl,
  resolveUrl,
  resolveWidget,
  resolveWidgets,
  secondsToTimeSpan,
  setMetaCacheTtl,
  shouldAutoCollapseSidebar,
  shouldDisposeCharts,
  splitTimeSpan,
  timeSpanToSeconds,
  timeSpanUnitOfDescription,
  toCamelCase,
  toJsonCamelCase,
  toMonitorPoint,
  toggleListView,
  validateRequiredFields
});

/**
 * EFBM 运维页请求层。
 *
 * 这四页（数据维护 / 故障处置 / 消费组监控 / 字段演进）不是实体页，走的是
 * `EfbmAdminController` 基类提供的自定义动作：`POST {prefix}/{Action}`，
 * 参数为 form-urlencoded，写操作用 `X-Confirm` 头二次确认。
 *
 * 协议沿用早期静态页的约定（服务端没变），只是从 DOM 换成 Vue 状态：
 *   - 令牌取 localStorage（Cube.Vue 的 auth.tokenKey 默认 `token`，可被 __CUBE_CONFIG__ 覆盖）
 *   - 统一响应 `{ code, message, data }`，`code === 0` 为成功
 *   - 401 视为登录失效，403 是权限不足（不当成登录失效）
 */

/** 令牌键名，跟 SPA 保持一致 */
function tokenKey(): string {
  const cfg = (window as any).__CUBE_CONFIG__;
  return cfg?.auth?.tokenKey || 'token';
}

/** 取当前登录令牌 */
export function getToken(): string {
  return localStorage.getItem(tokenKey()) || '';
}

/** 统一响应体 */
export interface ApiResult<T = any> {
  code: number;
  message?: string;
  data?: T;
}

/** 请求失败的原因分类，供页面决定提示措辞 */
export type ApiErrorKind = 'no-token' | 'unauthorized' | 'forbidden' | 'network' | 'non-json';

/** 请求失败时抛出的错误 */
export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.kind = kind;
    this.status = status;
    this.name = 'ApiError';
  }
}

/** 拼接带令牌的请求头 */
function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const tk = getToken();
  return tk ? { Authorization: `Bearer ${tk}`, ...extra } : { ...extra };
}

/** 解析响应为统一结构；非 2xx / 非 JSON 抛错 */
async function parseResponse<T>(res: Response): Promise<ApiResult<T>> {
  if (res.status === 401) throw new ApiError('unauthorized', '登录已失效，请重新登录后再操作。', 401);
  if (res.status === 403) {
    let message = '当前账号没有该操作的权限。';
    try {
      const j = await res.json();
      if (j?.message) message = j.message;
    } catch {
      /* 403 也可能返回非 JSON，保留默认文案 */
    }
    throw new ApiError('forbidden', message, 403);
  }

  try {
    return (await res.json()) as ApiResult<T>;
  } catch {
    throw new ApiError('non-json', `响应不是 JSON（HTTP ${res.status}）`, res.status);
  }
}

/** GET 请求（查询类动作） */
export async function apiGet<T = any>(path: string): Promise<ApiResult<T>> {
  if (!getToken()) throw new ApiError('no-token', '未登录');

  let res: Response;
  try {
    res = await fetch(path, { headers: authHeaders() });
  } catch (e: any) {
    throw new ApiError('network', `网络请求失败：${e?.message || e}`);
  }
  return parseResponse<T>(res);
}

/**
 * POST 请求（写操作）。
 *
 * @param path    动作地址，如 `/api/Efbm/EventMaintenance/ReplayRange`
 * @param body    表单参数；值会被转成字符串，`undefined` 会被跳过
 * @param confirm 需要二次确认时传动作名，写入 `X-Confirm` 头
 */
export async function apiPost<T = any>(
  path: string,
  body: Record<string, unknown> = {},
  confirm?: string,
): Promise<ApiResult<T>> {
  if (!getToken()) throw new ApiError('no-token', '未登录');

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(body)) {
    if (v === undefined || v === null) continue;
    params.append(k, String(v));
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'X-Requested-With': 'XMLHttpRequest',
    ...authHeaders(),
  };
  if (confirm) headers['X-Confirm'] = confirm;

  let res: Response;
  try {
    res = await fetch(path, { method: 'POST', headers, body: params });
  } catch (e: any) {
    throw new ApiError('network', `网络请求失败：${e?.message || e}`);
  }
  return parseResponse<T>(res);
}

/** 下载端点（CSV）：令牌在请求头里，不能直接 window.open */
export async function apiDownload(path: string): Promise<{ blob: Blob; fileName: string }> {
  if (!getToken()) throw new ApiError('no-token', '未登录');

  let res: Response;
  try {
    res = await fetch(path, { headers: authHeaders() });
  } catch (e: any) {
    throw new ApiError('network', `下载失败：${e?.message || e}`);
  }

  if (res.status === 401) throw new ApiError('unauthorized', '登录已失效，请重新登录后再操作。', 401);
  if (!res.ok) {
    let text = '';
    try {
      text = (await res.text()).slice(0, 200);
    } catch {
      /* 忽略读取失败 */
    }
    throw new ApiError('non-json', `下载失败（HTTP ${res.status}）：${text}`, res.status);
  }

  const blob = await res.blob();
  const dispo = res.headers.get('content-disposition') || '';
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(dispo);
  const fileName = m ? decodeURIComponent(m[1]) : `download-${Date.now()}.csv`;

  return { blob, fileName };
}

/** 触发浏览器下载一个 Blob */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** 把统一响应渲染成一行可读文本（成功/失败都给 message + data） */
export function describeResult(json: ApiResult): { ok: boolean; text: string } {
  const ok = json?.code === 0;
  const head = json?.message || (ok ? '操作成功' : '操作失败');
  const detail = json?.data ? `\n${JSON.stringify(json.data, null, 2)}` : '';
  return { ok, text: head + detail };
}

/** 把错误转成给人看的文案 */
export function describeError(e: unknown): { kind: ApiErrorKind; text: string } {
  if (e instanceof ApiError) return { kind: e.kind, text: e.message };
  return { kind: 'network', text: (e as any)?.message || String(e) };
}

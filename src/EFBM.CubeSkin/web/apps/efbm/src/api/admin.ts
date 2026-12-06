/**
 * EFBM 运维页请求层，建在官方 client 之上。
 *
 * 复用框架的三件事（以前这里是自己重写的一份，会和框架分叉）：
 *   - 地址：`resolveRequestUrl(config.request.baseUrl, path)` 统一补 `/api`，
 *     并跟随 `request.baseUrl` 配置——站点部署到子路径（`/efbm/`）时不会全 404；
 *   - 令牌：`getAccessToken()` 读 `config.auth.tokenKey`（默认 `token`），与 SPA 同一个源；
 *   - 401：api-core 的 `onUnauthorized` 已清令牌并跳 `/login`（或 `/unauthorized`）并带 `redirect` 回跳，
 *     页面这边只负责归类错误，不再自己写「请回到首页重新登录」然后干等。
 *
 * 保留本项目自己的两件事（后端动作的约定，不能跟框架的 JSON 默认走）：
 *   - 写操作 `application/x-www-form-urlencoded` + `X-Confirm` 头；
 *   - 下载端点按 blob 读，文件名取 `content-disposition`（令牌在头里，不能 window.open）。
 *
 * 响应统一 `{ code, message, data }`，`code === 0` 为成功。
 */
import { client } from '@newlifex/cube-vue/core/utils/request';
import { getAccessToken } from '@newlifex/cube-vue/core/utils/token';
import { getConfig } from '@newlifex/cube-vue/core/configure';
import { resolveRequestUrl } from '@newlifex/cube';

/** 取当前登录令牌（与 SPA 同一配置源） */
export function getToken(): string {
  return getAccessToken() || '';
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

/**
 * 拼出最终地址。
 * 页面里仍写 `/api/Efbm/{Controller}/{Action}` 这种完整路径，交给框架按 baseUrl 归一，
 * 既兼容「同域根路径」也兼容「子路径 + 反向代理」两种部署。
 */
function apiUrl(path: string): string {
  return resolveRequestUrl(getConfig().request.baseUrl || '', path);
}

/** 把 axios 错误归类成本项目页面认识的结构 */
function toApiError(e: unknown): ApiError {
  const err = e as { response?: { status?: number; data?: { message?: string } }; message?: string };
  const status = err?.response?.status;
  if (status === 401) return new ApiError('unauthorized', '登录已失效，已跳转登录页。', 401);
  if (status === 403) {
    const message = err?.response?.data?.message || '当前账号没有该操作的权限。';
    return new ApiError('forbidden', message, 403);
  }
  if (!status) return new ApiError('network', `网络请求失败：${err?.message || e}`);
  return new ApiError('non-json', err?.response?.data?.message || `请求失败（HTTP ${status}）`, status);
}

/** GET 请求（查询类动作） */
export async function apiGet<T = any>(path: string): Promise<ApiResult<T>> {
  if (!getToken()) throw new ApiError('no-token', '未登录');
  try {
    const res = await client.request<ApiResult<T>>({ url: apiUrl(path), method: 'get' });
    return res.data;
  } catch (e) {
    throw toApiError(e);
  }
}

/**
 * POST 请求（写操作）。
 *
 * @param path    动作地址，如 `/api/Efbm/EventMaintenance/ReplayRange`
 * @param body    表单参数；值会被转成字符串，`undefined`/`null` 会被跳过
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
  };
  if (confirm) headers['X-Confirm'] = confirm;

  try {
    const res = await client.request<ApiResult<T>>({
      url: apiUrl(path),
      method: 'post',
      data: params,
      headers,
    });
    return res.data;
  } catch (e) {
    throw toApiError(e);
  }
}

/** 下载端点（CSV）：令牌在请求头里，不能直接 window.open */
export async function apiDownload(path: string): Promise<{ blob: Blob; fileName: string }> {
  if (!getToken()) throw new ApiError('no-token', '未登录');

  let res;
  try {
    res = await client.get<Blob>(apiUrl(path), { responseType: 'blob' });
  } catch (e) {
    throw toApiError(e);
  }

  const dispo = String(res.headers?.['content-disposition'] || '');
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(dispo);
  const fileName = m ? decodeURIComponent(m[1]) : `download-${Date.now()}.csv`;

  return { blob: res.data, fileName };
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

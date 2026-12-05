/// <summary>统一 HTTP 封装：令牌注入、401 跳登录、业务码判定。</summary>
/// <remarks>
/// 令牌沿用魔方 SPA 的同一个 localStorage 键 <c>token</c>，切换皮肤时不必重新登录。
/// 接口即使 HTTP 200 也可能带业务错误（如 403 权限不足、500 记录不存在），所以必须看 code 而不是只看状态码。
/// </remarks>

const TOKEN_KEY = 'token'

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  code: number
  constructor(message: string, code: number) {
    super(message)
    this.code = code
  }
}

/** 发请求并解包 { code, message, data }；code 非 0 抛 ApiError。 */
export async function request<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {})
  const token = getToken()
  if (token) headers.set('Authorization', 'Bearer ' + token)

  const res = await fetch(path, { ...init, headers })

  if (res.status === 401) {
    clearToken()
    if (location.pathname !== '/login') location.href = '/login?redirect=' + encodeURIComponent(location.pathname + location.search)
    throw new ApiError('没有登录或登录超时', 401)
  }

  const text = await res.text()
  let json: any = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    throw new ApiError('接口返回的不是 JSON：' + text.slice(0, 120), res.status)
  }
  if (!json) throw new ApiError('接口没有返回内容', res.status)

  if (json.code !== 0 && json.code !== undefined && json.code !== null) {
    throw new ApiError(json.message || '请求失败', json.code ?? res.status)
  }
  return (json.data !== undefined ? json.data : json) as T
}

/** 表单提交（后端自定义动作一律 [FromForm]）。 */
export async function postForm<T = any>(path: string, data: Record<string, any>, headers: Record<string, string> = {}): Promise<T> {
  const body = new URLSearchParams()
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) body.append(k, String(v))
  })
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: body.toString(),
  })
}

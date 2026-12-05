import { request, setToken, clearToken } from './http'

/// <summary>登录与当前用户。</summary>
/// <remarks>
/// 魔方 WebAPI 的登录是普通 JSON 提交（不需要 MVC 版的 RSA 挑战码），返回 HS256 JWT。
/// 失败时 code 非 0，message 直接可展示给现场人员。
/// </remarks>

export interface Profile {
  id: number
  name: string
  displayName: string
  roleName: string
  roleNames: string
  isSystemAdmin?: boolean
}

export async function login(username: string, password: string): Promise<string> {
  const res = await fetch('/Auth/Login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, remember: true }),
  })
  const json = await res.json().catch(() => null)
  if (!json) throw new Error('登录接口返回的不是 JSON')
  if (json.code !== 0) throw new Error(json.message || '登录失败')
  const token = json?.data?.access_token
  if (!token) throw new Error('登录成功但没有拿到 access_token')
  setToken(token)
  return token
}

export function logout(): void {
  clearToken()
}

export function profile(): Promise<Profile> {
  return request<Profile>('/Auth/Info')
}

import { request } from './http'

/// <summary>菜单与实体元数据。</summary>
/// <remarks>
/// 菜单树由 <c>GET /api/Admin/Index/GetMenuTree</c> 返回，每项带 permissions（1 查看 / 2 添加 / 4 修改 / 8 删除），
/// 前端据此决定菜单与按钮的可见性，不再自己猜权限。
/// 实体页的列、表单、工具栏全部来自 <c>GET /api/Efbm/{实体}/meta</c>。
/// </remarks>

export interface MenuNode {
  id: number
  name: string
  displayName: string
  url: string
  icon?: string
  visible?: boolean
  newWindow?: boolean
  permissions?: Record<string, string>
  children?: MenuNode[] | null
}

export interface DataField {
  name: string
  displayName: string
  typeName: string
  primaryKey?: boolean
  nullable?: boolean
  length?: number
}

export interface ToolbarButton {
  name: string
  kind: 'request' | 'link' | 'upload'
  displayName: string
  icon?: string
  url?: string
  action?: string
  method?: string
  confirm?: string
  requiresSelection?: boolean
  include?: string[]
}

export interface EntityMeta {
  entity: { name: string; displayName: string; primaryKey: string }
  setting: {
    enableAdd?: boolean
    enableUpdate?: boolean
    enableDelete?: boolean
    isReadOnly?: boolean
    menuId?: number
    requiredPermissions?: Record<string, number>
  }
  list: DataField[]
  form: DataField[]
  toolbar?: ToolbarButton[] | null
}

export function getMenuTree(): Promise<MenuNode[]> {
  return request<MenuNode[]>('/api/Admin/Index/GetMenuTree')
}

export function getEntityMeta(entity: string): Promise<EntityMeta> {
  return request<EntityMeta>(`/api/Efbm/${entity}/meta`)
}

export function getEntityPage(entity: string, page: number, pageSize: number, query: Record<string, any> = {}) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.append(k, String(v))
  })
  return request<any>(`/api/Efbm/${entity}?${qs.toString()}`)
}

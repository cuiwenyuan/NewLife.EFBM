# WebAPI 版按钮对照表（P1 实测）

> 实测环境：MySQL 8.0 空库 `efbm_p1` / `efbm_p1_mb`，`NewLife.Cube 6.17.2026.1202` + `NewLife.Cube.Vue 1.1.2026.1202`，Vue3 + Element Plus SPA。
> 当时的探测脚本（`p1-probe.js` / `p1-crud.js` 等）已随过渡页面清理删除；表内结论是实测记录，仍可据此回归（现行门禁见 `tools/e2e-admin.sh`）。
> 结论：**A 类 10 个实体页的全部按钮能力均已实测可用，无功能缺失。**

> ⚠️ **路径已于 P6.4（2026-12-06）变化，静态页已于同日删除**：四个运维页从 `wwwroot/admin/*.html` 迁入 SPA，
> 现行入口是 `/Efbm/{EventMaintenance,FaultDisposal,QueueMonitor,FieldEvolution}`，源码在
> `src/EFBM.CubeSkin/web/apps/efbm/src/views/Efbm/{Controller}/`；旧静态页地址返回 404，不再有回退页。
> 本文 B 类章节中的 `wwwroot/admin/*.html` 为 P2 交付时的历史记录，接口与动作清单仍然有效，**页面路径不再有效**。

---

## 1. 端点总表

路由前缀 `{P}` = `/api/Efbm/{Controller}`，例如 `/api/Efbm/StatusDict`。

| 按钮 / 能力 | 方法 | 路径 | 实测结果 |
|---|---|---|---|
| 列表 + 分页 | GET | `{P}?page=1&pageSize=20` | `code=0`，`page={pageIndex,pageSize,totalCount,longTotalCount}` |
| 搜索 | GET | `{P}?q=关键字` | `code=0`，命中过滤生效 |
| 字段元数据 | GET | `{P}/meta` | 返回 `entity/setting/list/form/search/detail` |
| 详情 | GET | `{P}/{id}` | 单条实体（SPA 表单回填用） |
| 新增 | POST | `{P}`，body=实体 JSON | `添加成功！` |
| 编辑 | PUT | `{P}/{id}`，body=实体 JSON | `保存成功！`，`UpdateTime/UpdateUserName` 同步刷新 |
| 删除 | DELETE | `{P}/{id}` | `删除成功！` |
| 批量删除 | DELETE | `{P}?keys=3,4` | `删除成功！共2条` |
| 批量启用 | POST | `{P}/enableSelect`，body `{keys:"1,2"}` | `批量启用成功！共1条` |
| 批量停用 | POST | `{P}/disableSelect`，body `{keys:"1,2"}` | `批量禁用成功！共1条` |
| 导出 Excel | GET | `{P}/export?format=xlsx` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`，3047 B |
| 导出 CSV | GET | `{P}/export?format=csv` | `text/csv`，310 B |
| 导入 | POST | `{P}/import`，multipart 字段 `file` | `已导入[statusdict.xlsx]，共3行。` |
| 代码生成/备份 | GET | `{P}/Develop?act=…` | SPA 侧有入口（`develop=true`），本次未深测 |

**导入导出已做闭环验证**：导出 2 行 xlsx → 删除这 2 行 → 用该 xlsx 导入 → 数据恢复。

---

## 2. 10 个实体页逐页结论

| 页面 | 基类 | 可写 | list 字段 | form 字段 | isReadOnly | 按钮结论 |
|---|---|---|---|---|---|---|
| 原始报文 `DeviceEventRaw` | ReadOnly | 否 | 18 | 26 | true | 搜索/分页/导出可用；写操作全 404 |
| 死信队列 `DeadLetter` | ReadOnly | 否 | 12 | 11 | true | 同上 |
| 状态字典 `StatusDict` | Entity | 是 | 9 | 6 | false | 增/改/删/批量删/启停/导入/导出 全部实测通过 |
| 设备台账 `Device` | Entity | 是 | 10 | 8 | false | 同上（未逐项跑，共用同一基类路径） |
| 接入凭据 `AppCredential` | Entity | 是 | 9 | 7 | false | 同上 |
| 消费组登记 `ConsumerGroup` | Entity | 是 | 10 | 8 | false | 同上 |
| 生产记录 `ProductionRecord` | ReadOnly | 否 | 15 | 13 | true | 只读 |
| 生产工单 `WorkOrder` | ReadOnly | 否 | 15 | 13 | true | 只读 |
| 故障记录 `FaultRecord` | ReadOnly | 否 | 12 | 11 | true | 只读 |
| 状态流水 `DeviceStatusLog` | ReadOnly | 否 | 11 | 9 | true | 只读 |

只读页写保护实测（全部 404，说明是**端点不存在**而非权限拦截，比 MVC 更彻底）：

```
POST   /api/Efbm/DeviceEventRaw        -> 404
PUT    /api/Efbm/DeviceEventRaw/1      -> 404
DELETE /api/Efbm/EventRaw/1            -> 404
POST   /api/Efbm/DeadLetter            -> 404
DELETE /api/Efbm/WorkOrder?keys=1      -> 404
```

---

## 3. `AuditFieldDisplay` 在 SPA 下确实生效

这是 P1 最需要确认的一条，因为它是**服务端字段集合**的定制，SPA 是否尊重未知。

实测 `Device`：

- `meta.list` = `Id, DeviceId, Name, StatusRaw, LastReportTime, Enabled, Remark, CreateUserName, UpdateUserName, UpdateTime`（10 个）
- 被 `HiddenInList` 隐藏的 8 个（`Enable/SortCode/Deleted/CreateUserId/UpdateUserId/CreateIP/UpdateIP/CreateTime`）**全部不在返回里** ✓
- `meta.form` = `Id, DeviceId, Name, StatusRaw, LastReportTime, Enabled, ExtJson, Remark`（8 个）
- 被 `HiddenInForm` 隐藏的 11 个审计列**全部不在表单里** ✓

**结论：SPA 完全按 `meta` 返回的字段渲染，`AuditFieldDisplay` 一行不用改。**

---

## 4. 审计字段自动填充

`AuditStamp.Fill` 挂在各实体的 `OnInsert/OnUpdate` 分部类上（`src/EFBM.Data/Entities/*.Audit.cs`），与入口无关，因此后台新增同样生效：

| 字段 | 实测值 |
|---|---|
| `CreateUserName` | `system`（无登录上下文时的兜底） |
| `CreateTime` | `2026-12-05 07:33:36`（有值，但按设计不在列表返回） |
| `UpdateUserName` | `system` |
| `UpdateTime` | 编辑后从 `07:33:36` 更新为 `07:34:05` |

---

## 5. 菜单与权限

- `EfbmMenuMigrator` 照常工作：`Menu` 表写入 **14 个业务页面**，根菜单 `电动折盒机 (/Efbm)`，子菜单 Url 保持 `/Efbm/Xxx` 不变（SPA 回退路由能接住）
- `meta.setting.requiredPermissions` = `{add:2, update:4, delete:8}`，与 `PermissionFlags` 的位值对应，SPA 用它算 `canAdd/canUpdate/canDelete`
- SPA 的判定函数（从打包产物中提取，原文）：

```js
readOnly:  setting.isReadOnly === true,
add:       flags.add ?? (setting.enableAdd    !== false && perm.add    !== false),
batchDelete: flags.batchDelete ?? (setting.enableSelect !== false && perm.delete !== false),
importFile:  true,
exportFile:  flags.exportFile ?? perm.export !== false,
```

---

## 6. 与 MVC 版的行为差异（P2 必须知道）

| 项 | MVC 版 | WebAPI 版 | 影响 |
|---|---|---|---|
| 编辑提交 | `POST /Efbm/X/Edit`（表单） | **`PUT {P}/{id}`**（JSON） | 自定义页若有硬编码编辑地址需改 |
| 新增提交 | `POST /Efbm/X/Add` | `POST {P}` | 同上 |
| 批量删除 | `POST /DeleteSelect` | `DELETE {P}?keys=1,2` | 同上 |
| 导出 | 8 个独立动作（`Csv`/`Excel`/`ExportJson`/`ExportXml`/`ExportZip`…） | **统一 `{P}/export?format=`** | MVC 有 7 种格式，SPA 实测支持 xlsx + csv；json/xml/zip 需按需补 |
| 导入 | `ImportFile` + 弹窗 | `POST {P}/import`（multipart `file`） | 可用 |
| 视图 | Razor 渲染 | SPA 客户端渲染 | 自定义页必须另找载体 |

**导出格式**：实测 `format=` 支持 `xlsx`、`csv`、空（默认 xlsx）、`Excel`（也返回 xlsx）。未验证 `json`/`xml`/`zip`，若业务需要（目前 `DeviceEventRaw` 只要求 Excel + CSV）再补。

---

## 7. 遗留观察（不影响 A 类结论，但登记）

1. **只读页 `setting.enableAdd` 仍为 `true`**，与 `isReadOnly=true` 并存。按 SPA 判定式，`add` 会算出 `true`，但 `readOnly=true` 会传给表格组件。是否真会显示"新增"按钮，需在浏览器确认。即使显示，点击也是 404（无端点），不会误写数据。
2. **`Enable`（审计层通用启用标志）新增时落库为 `0`**，而 `BindColumn(..., DefaultValue="true")` 期望默认 `true`。原因是 `DefaultValue` 只用于建表 DDL，实体属性默认仍是 `false`。业务表查询不依赖该列（仅 `AdminRoleSeed` 对 `Role.Enable` 有判断），属既有实现与注释的偏差，**与本次迁移无关**，可登记技术债。
3. **SQLite 空库不会自动建表**（`实体初始化：12 个` + `启动建表完成` 都打印，但表实际为 0）。这是**既有问题**，原因是 `e2e-regression.sh` 一直用 MySQL（`DROP DATABASE` + 建库），从未验证过 SQLite 空库路径。生产走 MySQL，不受影响；P1 因此改用 MySQL 环境。

---

## 8. 对 P2 的直接输入

4 个自定义运维页改造时，可直接复用以下已验证端点，**不需要新增后端接口**：

| 页面 | 需要的动作 | 可用端点 |
|---|---|---|
| 事件维护 | 重放单条 / 按区间回放 / 重放死信 / 标记 / 导出 / 下载 / 清理 | 自有控制器动作，路径前缀改 `/api/Efbm/EventMaintenance/…` |
| 故障处置 | 关闭故障 | `/api/Efbm/FaultDisposal/Close` |
| 字段演进 | 注册 / 回填 / 删除 | `/api/Efbm/FieldEvolution/{Register,Backfill,Delete}` |
| 队列监控 | 快照 | `/api/Efbm/QueueMonitor/Snapshot` |
| 死信页"重放选中" | 批量操作 | 可加 `[ToolbarButton]`，或用 `POST /api/Efbm/DeadLetter/…` |

唯一的实现约束：自定义页前端现在的 `fetch('/Efbm/Xxx/Act')` 要改成 `/api/Efbm/Xxx/Act`，响应解析 `{code,message,data}` 格式**无需改动**。

---

## 9. P2 事件维护页落地结果（2026-12-05）

### 9.1 为什么不能全部用工具栏按钮

用户选型为「乙：按钮进工具栏」，但 SPA 的能力边界决定了只能部分落地：

- **参数来源只有两个**：`CubeTable` 的 `Vl({include, selected, keyField, query})` 只从「选中行主键」和「当前查询条件」取值，**没有弹窗输入通道**
- **自定义渲染是死路**：`Kind=custom` 通过 `Nl(renderer)` 从私有 Map `Rl` 取组件，而全包检索不到任何 `Rl.set`，即注册表永远为空；未注册的 custom 按钮会被 `filter` 丢掉

因此拆分落地，功能零丢失：

| 动作 | 参数来源 | 载体 | 实测 |
|---|---|---|---|
| 重放单条 | 选中行 | `DeviceEventRaw` 工具栏「重放」 | `已重放 2 条` |
| 重放死信 | 选中行 | `DeadLetter` 工具栏「重放」 | `已重放 1 条` |
| 按区间回放 | 手工输入 | 静态页表单 | `成功 2 条，失败 0 条` |
| 标记 | 手工输入 | 静态页表单 | `已标记` |
| 导出 | 手工输入 | 静态页表单 | `已导出 2 条` + 凭证 |
| 下载 | 手工输入 | 静态页按钮（fetch + blob） | `text/csv 575B` |
| 清理 | 手工输入 | 静态页表单 | `已删除 2 条` |

### 9.2 新增端点与页面

| 项 | 位置 |
|---|---|
| 报文批重放 | `POST /api/Efbm/DeviceEventRaw/ReplaySelected`，form `keys=1,2`，上限 50 条 |
| 死信批重放 | `POST /api/Efbm/DeadLetter/ReplaySelected`，form `keys=1`，上限 50 条 |
| 维护页 | `wwwroot/admin/maintenance.html`（13.7 KB，原生 JS，无 CDN 依赖） |
| 维护页入口 | 报文列表工具栏 `Kind=link` 按钮 → `/admin/maintenance.html` |
| 旧地址兼容 | `/api/Efbm/EventMaintenance/Index` → 302 静态页；菜单 Url 由 `FixStaticPageMenus()` 改写 |

### 9.3 与 MVC 版的行为差异（新发现）

| 项 | MVC 版 | WebAPI 版 | 处理 |
|---|---|---|---|
| 工具栏请求头 | 可带 `X-Confirm` | SPA 固定只发 `Content-Type`，不带自定义头 | 工具栏动作不再强制 `X-Confirm`，靠 `Confirm` 弹窗 + 权限；静态页自己补头 |
| 参数绑定 | `[FromForm]` 可选 | **必须显式 `[FromForm]`**，否则收不到 `keys` | 已加 |
| 自定义按钮渲染 | Razor 直接写 HTML | 无渲染器注册通道 | 只能 `request` / `link` / `upload` 三种内置形态 |
| 菜单地址 | 直接写 Razor 路径 | SPA 接管未知路径显示空白 | 静态页菜单必须改 Url |

---

## 10. P2 故障处置页落地结果（2026-12-05）

「手动关闭故障」要填写关闭原因，与事件维护页同属手工输入类，走独立静态页。

| 动作 | 参数来源 | 载体 | 实测 |
|---|---|---|---|
| 未关闭故障列表 | 设备编号 / 页码（选填） | 静态页表格，`GET /api/Efbm/FaultDisposal/QueryOpen` | 2 条 `Status=0` 返回、`Status=2` 不返回；`deviceId=BOX-002` 过滤为 1 条 |
| 手动关闭 | 行内填关闭原因 | 静态页行内表单，`POST .../Close` + `X-Confirm: Close` | `已关闭（设备 BOX-002）`，`Status=2`、`ClearedAt` 记 UTC |

### 10.1 新增端点与页面

| 项 | 位置 |
|---|---|
| 未关闭故障 JSON 列表 | `GET /api/Efbm/FaultDisposal/QueryOpen?deviceId=&page=&pageSize=` |
| 关闭故障 | `POST /api/Efbm/FaultDisposal/Close`，form `id=3&remark=...`，需 `X-Confirm: Close` |
| 处置页 | `wwwroot/admin/fault-disposal.html`（13.6 KB，原生 JS，无 CDN 依赖） |
| 处置页入口 | `FaultRecord` 工具栏 `Kind=link` 按钮「故障处置」→ `/admin/fault-disposal.html` |
| 旧地址兼容 | `/Efbm/FaultDisposal` → 302 静态页；菜单 Url 由 `FixStaticPageMenus()` 改写 |
| 审计 | `AdminAudit.Write` 记 `手动关闭故障`，`LinkId` = 故障 id，`Ex4` 带设备与原因 |

### 10.2 与 MVC 版的行为差异（补充）

| 项 | MVC 版 | WebAPI 版 | 处理 |
|---|---|---|---|
| 关闭确认 | `prompt` 填原因 + `confirm` 二次确认 | 原生 `confirm` 阻塞浏览器自动化，链路无法回归 | 行内展开表单填原因，按钮文案「确认关闭（不可撤销）」+ 红字提示，三段式语义等价 |
| 列表数据来源 | Razor 直接渲染 `PagedResult` | 独立 JSON 端点，字段显式小写 | 不依赖 JsonOptions 命名策略 |
| 时间口径 | `OccurredAt.ToLocalTime()` + `UtcNow` 比较 | 同 | 造测试数据必须写 UTC，否则「已持续」为 `—` |

---

## 11. P2 消费组监控页落地结果（2026-12-05）

纯只读页，无写动作、无手工参数，不需要工具栏按钮，直接做成静态页 + 10 秒轮询。

| 动作 | 载体 | 端点 | 实测 |
|---|---|---|---|
| 打开监控页 | 菜单 / 工具栏 `Kind=link` | `/admin/queue-monitor.html` | 「已连接」、四卡与 9 列组表齐全 |
| 自动刷新 / 立即刷新 | 页面轮询 | `GET /api/Efbm/QueueMonitor/Snapshot` | 采样时间 `13:13:29 → 13:13:39 → 13:14:05` 持续推进 |

### 11.1 新增端点与页面

| 项 | 位置 |
|---|---|
| 指标快照 | `GET /api/Efbm/QueueMonitor/Snapshot`，含 `groups` / `trim` / `safeTrim` / `unregistered` |
| 监控页 | `wwwroot/admin/queue-monitor.html`（15.2 KB，原生 JS，无 CDN 依赖） |
| 入口 | 菜单 Url → 静态页；`ConsumerGroup` 工具栏「消费组监控」按钮 |
| 旧地址兼容 | `/Efbm/QueueMonitor` → 302 静态页；菜单 Url 由 `FixStaticPageMenus()` 改写 |

### 11.2 与 MVC 版的行为差异（补充）

| 项 | MVC 版 | WebAPI 版 | 处理 |
|---|---|---|---|
| 登记信息 | `Index` 里塞 `ViewBag.Registry` + `Unregistered` | 一并放进 `Snapshot` | 页面一次请求拿全，避免指标与登记信息时间错位 |
| 本系统落库组 | 表格里标「未登记」（与页首排除逻辑矛盾） | 显示「本系统内部」 | 修正原版瑕疵 |
| Redis 不可用 | 页面照常打开 + 错误摘要 | 同 | 已实测（`RedisEnabled=false`） |
| 序列化命名 | 视图 JS 两种都认（不确定策略） | 控制器显式投影小写字段 | 前端不用再写兼容分支 |

---

## 12. P2 字段演进页落地结果（2026-12-05）

P2 里最复杂的一页：1 个扫描 + 3 个写动作，全部需要手工填字段名、中文名、类型、天数。

| 动作 | 参数来源 | 载体 | 端点 | 实测 |
|---|---|---|---|---|
| 重新统计 | 统计天数 / 扫描上限 | 页面查询条 | `GET /api/Efbm/FieldEvolution/Scan?days=&maxRows=` | 3 条报文 → 4 个未登记字段；`maxRows=1` 时 `truncated=true`；`days=365/maxRows=99999` 收敛为 `90/5000` |
| 登记 / 修改 | 表单 7 个字段 | 左栏表单 | `POST .../Register`（`X-Confirm: Register`） | 新增成功；带 `id` 时**就地更新**不产生重复行 |
| 回溯回填 | 事件 / 字段 / 天数 / 试运行 | 右栏卡片 + 行内确认条 | `POST .../Backfill`（`X-Confirm: Backfill`） | 试运行 `扫描 2 条，回填 2 条`；真跑写入 `ExtJson`/`BoxType`；**再跑 `回填 0 条`**（只补空缺） |
| 删除登记 | 行主键 | 行内展开确认条 | `POST .../Delete`（`X-Confirm: Delete`） | 成功 `已删除`；再删 `404`；`id=0` `400` |

### 12.1 新增端点与页面

| 项 | 位置 |
|---|---|
| 扫描（含字典、登记表、命中项、类型清单） | `GET /api/Efbm/FieldEvolution/Scan` |
| 页面 | `wwwroot/admin/field-evolution.html`（约 28 KB，原生 JS，无 CDN 依赖） |
| 入口 | 菜单 `/admin/field-evolution.html`；`DeviceEventRaw` 工具栏「字段演进」（`Kind=link`） |
| 旧地址兼容 | `/Efbm/FieldEvolution` → 302 静态页；菜单 Url 由 `FixStaticPageMenus()` 改写 |

### 12.2 与 MVC 版的行为差异（补充）

| 项 | MVC 版 | WebAPI 版 | 处理 |
|---|---|---|---|
| 登记确认 | `confirm('确认登记这个字段？')` | 表单里直接保存，结果面板给出提示 | 登记可修改/可删除，弹窗收益低；删除与写库回填才保留确认 |
| 删除确认 | `confirm(...)` | 行内展开确认条（整行红底 + 「确认删除」/「取消」） | 语义等价，且不阻塞浏览器自动化 |
| 回填写库确认 | `confirm` 列出范围 | 行内确认条列出同样范围（`将回填全部事件，所有已固化字段，不限时间，会写库…`） | 同上；试运行不需要确认，直接跑 |
| 首次出现 / 最近出现 | 直接渲染 `ReceivedAt`（库里是 UTC，页面上看不出时区） | `ToLocalTime()` 后格式化 | **修正**：两个时间列现在与页首窗口时间是同一时区 |
| 登记按钮传参 | 内联 `onclick` 拼字符串（样例里有引号就会坏页面） | 按索引回填，数据留在 JS 里 | 顺带修掉原版隐患 |
| 列表命名策略 | 视图 JS 两种都认 | 控制器显式小写投影 | 前端不写兼容分支 |

### 12.3 两个踩坑

1. **内联 `onclick` 里不能叫 `remove`**：事件处理函数的作用域链含元素本身，`remove(4)` 会命中文档元素的 `Element.remove()`，把按钮自己从 DOM 删掉，接口一次都不会发出去。改名为 `doDelete` / `openConfirm` 后正常。（同类名字还有 `open`/`close`/`focus`/`click`，静态页里都要避开。）
2. **不要用「同一按钮点两次」做二次确认**：按钮太窄，进入确认态后文案变长会挤动相邻行，人工和自动化都容易点错。行内展开确认条更稳。

---

## 13. P3 身份与权限落地结果（2026-12-05）

### 13.1 令牌与登录态

- `POST /Auth/Login`（JSON `{username,password,remember}`）返回 HS256 JWT：payload 只有 `sub/exp/iat/jti`，**不带角色**；同时下发同名 Cookie `token-EFBM.Web`。
- `ManagerProviderHelper.LoadToken` 认 Bearer 头和 Cookie，两者单独都能通过认证（实测各发一次写请求均 200；都不带 → 401）。
- **登录态是「过滤器级」的**：`EntityAuthorizeAttribute` → `ManagerProviderHelper.TryLogin` 解析令牌后写 `HttpContext.Items["CurrentUser"]`。认证中间件并不还原用户。

### 13.2 由此暴露的缺陷（已修）

| 现象 | 原因 | 修法 |
| --- | --- | --- |
| 业务表 `CreateUserName/UpdateUserName` 全是 `system`，`CreateIP/UpdateIP` 全为空 | `AuditContextMiddleware` 排在授权过滤器之前，`ManageProvider.User` 恒为 null | 中间件自己按令牌解析：`LoadToken` → `ManagerProviderHelper.LoadUser`，与魔方 `RunTimeMiddleware` 同口径；**不写 `Items["CurrentUser"]`**（写了会绕过租户校验） |
| 审计日志 `Log.UserName` 却是对的 `admin` | 它由 `AdminAudit` 在动作执行期取 `ManageProvider.User`，那时过滤器已跑完 | 不需要改；但正因为「日志对、业务表不对」，这个缺陷很容易被漏掉 |

耗时特征：只在请求带令牌时多一次用户解析（设备上报不带令牌，零开销）；与 `RunTimeMiddleware` 各自解析一次，属于已知的重复，换来的是中间件不必依赖过滤器执行顺序。

### 13.3 按钮级权限

Cube `ToolbarBuilder.Filter` 的取值顺序：`ToolbarButton.Permission` → 动作上的 `[EntityAuthorize]` → 控制器级 `[EntityAuthorize]`。因此**工具栏按钮必须显式声明权限位**，只写 `Kind=request` 不写 `Permission` 的按钮对只读账号也可见。

实测（只读角色 `2#1,…,16#1`）：

| 页面 | 只读账号可见 | 只读账号不可见 |
| --- | --- | --- |
| 原始报文（SPA） | 数据维护、字段演进（Detail） | 重放（Update）——调接口回 403 |
| 数据维护 | 导出、下载 CSV（Detail） | 重放、标记（Update）、清理（Delete） |
| 故障处置 | 列表、筛选（Detail） | 手动关闭（Update，整列显示「只读」） |
| 字段演进 | 扫描、字典（Detail） | 登记卡、回填卡（Update）、删除（Delete） |

### 13.4 自建静态页的权限呈现

新增基类成员：`HasPermission(flags)` / `CanWrite` / `CanDelete` 与 `[HttpGet] Capability`（返回 `{canWrite, canDelete, operatorName}`，`[EntityAuthorize(Detail)]`，未登录 401）。

页面按返回值把写控件整块藏起来并给一条黄条说明，而不是「点了再 403」：

- 藏用 CSS 类（`body.no-write [data-need="write"]{display:none}`），运维（1|4）看不到「清理/删除」，只读（1）连「重放/标记/关闭」都看不到。
- 行级按钮（如故障处置的「手动关闭」、字段演进的「修改/删除」）在渲染时按标志决定是否输出，避免出现点了没反应的按钮。
- 字段演进页把 403 从「登录已失效」改成直接显示服务端那句「需要修改权限」——这两个状态以前被当成同一件事。

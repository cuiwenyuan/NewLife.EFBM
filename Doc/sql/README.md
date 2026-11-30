# 已有库主键迁移说明

## 背景

业务表审计字段规范改造后，12 张业务表主键统一为自增 `Int64 Id`，并移除 `DeviceEventRaw` / `ProductionRecord` 的雪花主键（`DataScale="time"`）。

- **新空库部署**：XCode 直接按新模型建表，主键自增正常，无需执行本脚本。
- **已有库升级**：`XCode.config` 的 `Migration=On` **只加列、不改列类型 / 主键属性**。实测已有库执行迁移后，审计字段（12 个）全部补齐，但 5 张表的主键仍是旧类型：

  | 表 | 迁移前 | 期望 |
  |---|---|---|
  | `fielddict` / `statusdict` / `consumergroup` | `int auto_increment` | `bigint auto_increment` |
  | `deviceeventraw` / `productionrecord` | 雪花 `bigint`（非自增） | `bigint auto_increment` |

  雪花表不改自增量级时，新代码（不再手工生成雪花 Id）写入会得到 `Id=0`，第二条即主键冲突。因此已有库必须用本目录脚本做一次性 DDL。

## 脚本

| 脚本 | 作用 |
|---|---|
| `01-主键迁移前置检查.sql` | **只读**。检查 MySQL 版本、外键依赖、当前主键定义、零 Id 行、各表行数与 Id 范围 |
| `02-主键迁移执行.sql` | 改 5 张表的主键为 `bigint auto_increment`；雪花表自增起始值自动取 `MAX(Id)+1`，保证新 Id 单调递增且与历史值不冲突 |
| `03-主键迁移回滚.sql` | 撤销主键改造（需同时回退程序版本，否则新报文写入 `Id=0` 冲突） |

## 操作步骤

1. **停服**：停止 EFBM.Web（宝塔 .Net 项目面板点「停止」，或 `systemctl stop efbm`）。
2. **备份**：用 `mysqldump` 全量备份业务库，例如：
   ```bash
   mysqldump -u efbm -p --single-transaction --no-tablespaces \
     --routines --triggers --default-character-set=utf8mb4 EFBM > EFBM_before_pk_migration.sql
   ```
   本地开发已在 `backups/` 留有迁移前备份（该目录不入库）。
3. **前置检查**：`mysql -u efbm -p EFBM < Doc/sql/01-主键迁移前置检查.sql`。确认：
   - 外键依赖结果为空；
   - 5 张表当前定义符合「迁移前」列；
   - 零 Id 行全为 0；
   - 雪花表 `MAX(Id)` 未逼近 `BIGINT` 上限（9.22E18）。
4. **执行迁移**：`mysql -u efbm -p EFBM < Doc/sql/02-主键迁移执行.sql`。脚本末尾自带验证输出，确认 5 张表均为 `bigint + auto_increment`、行数与前置检查一致。
5. **启动新版本**：部署程序包并启动。此时 XCode `Migration=On` 只需补齐审计字段（幂等），主键已是目标类型。
6. **验证**：上报一条测试报文或用 `--replay` 回灌，查 `deviceeventraw` / `productionrecord` 的新行 `Id` 非 0 且递增，`CreateUserName` 为 `device:{设备号}`。

## 回滚

DDL 在 MySQL 中**隐式提交**，不能靠事务撤销。优先恢复迁移前的 `mysqldump` 备份；若只需回退主键类型，可执行 `03-主键迁移回滚.sql`，但**必须同时把程序版本回退到迁移前**——旧代码仍手工生成雪花 Id，新代码依赖数据库自增，两者不配套会导致写入失败。

## 实测记录（2026-11-30，本地 MySQL 8.0.46）

在迁移前备份的克隆库上完整演练：

- 前置检查：无外键、无零 Id；雪花表 `MAX(Id)` 约 7.5E18；
- 执行后：5 张表均 `bigint auto_increment`，行数不变（13 / 6 / 1 / 0 / 0）；
- 自增起始值：`deviceeventraw=7526812837779124225`、`productionrecord=7526777740044599297`（`MAX+1`，新行 Id 实测正确生成）；
- 回滚脚本执行后恢复为 3 张 `int auto_increment` + 2 张普通 `bigint`，与迁移前一致。

**新空库自动建表验证**（同一晚，另一条独立路径）：新建完全空的 `efbm_migtest` 库（0 张表），用新版本程序连接启动，XCode `Migration=On` 自动建出 12 张表（日志 `实体初始化：12 个`、`启动建表完成：1851ms`，无异常）：

- 12 张表主键**全部** `bigint auto_increment`（无需任何脚本），每张表 13 个规范字段齐全且 `NOT NULL`；
- 字段类型 / 默认值与 `Model.xml` 一致：`Enable=1`、`Enabled=0`、`Deleted=0`、`SortCode=0`、`CreateUserId/UpdateUserId=0`、`CreateUserName/UpdateUserName='system'`、`CreateIP/UpdateIP=''`、`CreateTime/UpdateTime=0001-01-01`（由审计层显式填充）；
- 索引齐全：`IU_*` 唯一键（DeviceId / EventKey）、`IX_*` 组合索引（`DeviceId+EventTime`、`OrderId+EventTime`、`Event+ReceivedAt`、`ProcessStatus+HandleStatus+ReceivedAt`、`StreamId`）；
- 真实插入验证：自增从 `1` 开始，`CreateUserName` 写入 `device:FBOX-1`、审计列生效。

演练库已删除，生产库与现有开发库均未执行任何迁移。

-- ============================================================
-- EFBM 已有库主键统一 — 回滚（仅在迁移后确认必须退回时使用）
-- 用法：mysql -u efbm -p EFBM < 03-主键迁移回滚.sql
-- 注意：① 本脚本只回滚主键类型 / 自增属性，不改数据；
--       ② 更稳妥的做法是直接恢复迁移前的备份文件（DDL 隐式提交，脚本回滚未必覆盖所有副作用）；
--       ③ 回滚前必须停止 EFBM.Web，并确认表在迁移后没有新增超大 Id。
-- ============================================================

-- A) 3 张字典 / 配置表：bigint → int。
--    回滚前提：MAX(Id) ≤ 2147483647，否则会截断失败。先执行下方检查。
SELECT 'fielddict' AS tbl, MAX(Id) AS max_id FROM fielddict
UNION ALL SELECT 'statusdict', MAX(Id) FROM statusdict
UNION ALL SELECT 'consumergroup', MAX(Id) FROM consumergroup;

ALTER TABLE `fielddict`     MODIFY COLUMN `Id` INT NOT NULL AUTO_INCREMENT COMMENT '编号';
ALTER TABLE `statusdict`    MODIFY COLUMN `Id` INT NOT NULL AUTO_INCREMENT COMMENT '编号';
ALTER TABLE `consumergroup` MODIFY COLUMN `Id` INT NOT NULL AUTO_INCREMENT COMMENT '编号';

-- B) 2 张雪花主键表：去掉 AUTO_INCREMENT，恢复为普通 bigint（Default 0，与迁移前一致）。
--    注意：撤销自增后，新版代码（移除 DataScale=time、依赖数据库自增）将无法生成 Id，
--    必须同时回退到迁移前的程序版本，否则新报文会写入 Id=0 并触发主键冲突。
ALTER TABLE `deviceeventraw`  MODIFY COLUMN `Id` BIGINT NOT NULL DEFAULT 0 COMMENT '编号';
ALTER TABLE `productionrecord` MODIFY COLUMN `Id` BIGINT NOT NULL DEFAULT 0 COMMENT '编号';

-- C) 验证：3 张 int 自增、2 张 bigint 非自增。
SELECT TABLE_NAME, COLUMN_TYPE, EXTRA
FROM information_schema.COLUMNS
WHERE LOWER(TABLE_SCHEMA) = LOWER(DATABASE())
  AND COLUMN_NAME = 'Id'
  AND TABLE_NAME IN ('fielddict', 'statusdict', 'consumergroup', 'deviceeventraw', 'productionrecord')
ORDER BY TABLE_NAME;

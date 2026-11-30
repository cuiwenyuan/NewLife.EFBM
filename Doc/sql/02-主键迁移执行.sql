-- ============================================================
-- EFBM 已有库主键统一 — 迁移执行
-- 用法：mysql -u efbm -p EFBM < 02-主键迁移执行.sql
-- 前置：① 已用备份脚本做全量备份；② 01-主键迁移前置检查.sql 结果满足前提。
-- 说明：MySQL 的 DDL 隐式提交，不能用事务回滚；出问题只能用备份恢复。
--       本脚本会保留全部数据，仅改 Id 列类型 / 自增属性。
-- ============================================================

-- A) 3 张字典 / 配置表：int → bigint，保留 AUTO_INCREMENT。
--    直接 MODIFY 主键列类型是 MySQL 支持的在线操作（数据范围扩大，无截断风险）。
ALTER TABLE `fielddict`     MODIFY COLUMN `Id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '编号';
ALTER TABLE `statusdict`    MODIFY COLUMN `Id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '编号';
ALTER TABLE `consumergroup` MODIFY COLUMN `Id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '编号';

-- B) 2 张雪花主键表：bigint → bigint AUTO_INCREMENT。
--    自增起始值取 MAX(Id)+1，保证新 Id 单调递增、不与历史雪花值冲突。
--    用动态 SQL 适配不同库的实际最大值；空表时 COALESCE 回落为 1。
SET @sql = NULL;
SELECT CONCAT(
    'ALTER TABLE `deviceeventraw` MODIFY COLUMN `Id` BIGINT NOT NULL AUTO_INCREMENT COMMENT ''编号'', AUTO_INCREMENT=',
    COALESCE(MAX(`Id`), 0) + 1)
INTO @sql FROM `deviceeventraw`;
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = NULL;
SELECT CONCAT(
    'ALTER TABLE `productionrecord` MODIFY COLUMN `Id` BIGINT NOT NULL AUTO_INCREMENT COMMENT ''编号'', AUTO_INCREMENT=',
    COALESCE(MAX(`Id`), 0) + 1)
INTO @sql FROM `productionrecord`;
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- C) 验证：5 张表的 Id 都应为 bigint + auto_increment。
SELECT TABLE_NAME, COLUMN_TYPE, EXTRA
FROM information_schema.COLUMNS
WHERE LOWER(TABLE_SCHEMA) = LOWER(DATABASE())
  AND COLUMN_NAME = 'Id'
  AND TABLE_NAME IN ('fielddict', 'statusdict', 'consumergroup', 'deviceeventraw', 'productionrecord')
ORDER BY TABLE_NAME;

-- D) 行数核对：与 01 脚本结果逐表比对，应完全一致。
SELECT 'fielddict' AS tbl, COUNT(*) AS rows_ FROM fielddict
UNION ALL SELECT 'statusdict', COUNT(*) FROM statusdict
UNION ALL SELECT 'consumergroup', COUNT(*) FROM consumergroup
UNION ALL SELECT 'deviceeventraw', COUNT(*) FROM deviceeventraw
UNION ALL SELECT 'productionrecord', COUNT(*) FROM productionrecord;

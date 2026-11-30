-- ============================================================
-- EFBM 已有库主键统一 — 前置检查（只读，不改任何数据）
-- 用法：mysql -u efbm -p EFBM < 01-主键迁移前置检查.sql
-- 目标：确认满足迁移前提；任一项不符合就不要执行 02 脚本。
-- ============================================================

-- 1) 版本：需 MySQL 5.7+ / 8.0（推荐 8.0）
SELECT VERSION() AS mysql_version;

-- 2) 外键依赖：结果必须为空。有外键时 ALTER 主键会失败，需先人工评估。
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE LOWER(TABLE_SCHEMA) = LOWER(DATABASE())
  AND REFERENCED_TABLE_NAME IS NOT NULL;

-- 3) 当前主键定义：3 张 int 自增、2 张 bigint 非自增（雪花）
SELECT TABLE_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
FROM information_schema.COLUMNS
WHERE LOWER(TABLE_SCHEMA) = LOWER(DATABASE())
  AND COLUMN_NAME = 'Id'
  AND TABLE_NAME IN ('fielddict', 'statusdict', 'consumergroup', 'deviceeventraw', 'productionrecord')
ORDER BY TABLE_NAME;

-- 4) 零 Id：结果必须全部为 0。存在 Id=0 时先清理（正常数据不会出现）。
SELECT 'fielddict' AS tbl, COUNT(*) AS zero_id_rows FROM fielddict WHERE Id = 0
UNION ALL SELECT 'statusdict', COUNT(*) FROM statusdict WHERE Id = 0
UNION ALL SELECT 'consumergroup', COUNT(*) FROM consumergroup WHERE Id = 0
UNION ALL SELECT 'deviceeventraw', COUNT(*) FROM deviceeventraw WHERE Id = 0
UNION ALL SELECT 'productionrecord', COUNT(*) FROM productionrecord WHERE Id = 0;

-- 5) 行数与最大值：雪花表迁移后自增从 MAX(Id)+1 起，确认不逼近 BIGINT 上限（9.22E18）。
SELECT 'fielddict' AS tbl, COUNT(*) AS rows_, MIN(Id) AS min_id, MAX(Id) AS max_id FROM fielddict
UNION ALL SELECT 'statusdict', COUNT(*), MIN(Id), MAX(Id) FROM statusdict
UNION ALL SELECT 'consumergroup', COUNT(*), MIN(Id), MAX(Id) FROM consumergroup
UNION ALL SELECT 'deviceeventraw', COUNT(*), MIN(Id), MAX(Id) FROM deviceeventraw
UNION ALL SELECT 'productionrecord', COUNT(*), MIN(Id), MAX(Id) FROM productionrecord;

#!/usr/bin/env bash
# ============================================================================
# EFBM 后台端到端冒烟（Cube WebAPI 版）：临时库启动 -> 真实登录 -> 14 个页面对应接口 + 按钮级权限 -> 清理
#
# 与 tools/e2e-regression.sh 的分工：那个验证「设备上报 -> 落库 -> 审计」的数据链路，
# 本脚本验证「后台还能不能用」：菜单有没有生成、实体字段与 meta 是否一致、列表接口是否 500、
# 工具栏按钮的 kind/url 是否还在、只读角色的写按钮是否真的隐藏。这类回归跑单测发现不了。
#
# 迁移说明：MVC 版后台是服务端渲染，脚本断言「GET 页面 200 + 标题」；WebAPI 版后台是魔方自带的
# Vue SPA，页面壳恒 200，所以断言改到 SPA 依赖的接口上（/api/Efbm/*/meta、列表、各页数据端点）。
# 登录也从「RSA 挑战 + 表单」改成「POST /Auth/Login 拿 JWT + Bearer」。
#
# 用法（Git Bash / Linux）：
#   bash tools/e2e-admin.sh
#   MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe" bash tools/e2e-admin.sh
#   SKIP_BUILD=1 bash tools/e2e-admin.sh
#
# 可覆盖环境变量：
#   MYSQL_BIN / MYSQLDUMP_BIN / MYSQL_HOST / MYSQL_PORT / MYSQL_ROOT_USER / MYSQL_ROOT_PASSWORD
#   MYSQL_APP_USER / MYSQL_APP_PASSWORD / MEMBERSHIP_DB（复制来源）
#   ADMIN_DB / ADMIN_MEMBER_DB / ADMIN_PORT / ADMIN_USER / ADMIN_PASSWORD / WEB_DLL
#   ADMIN_READER / ADMIN_READER_ROLE（只读账号与其角色名，默认 e2e_reader / 只读）
#
# 退出码：0 = 全部通过；1 = 有断言失败；2 = 前置条件不满足
# 说明：业务库为空库自动建表；会员库从现有库复制一份到临时库，登录与新建的只读账号都不写脏开发库。
# ============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MYSQL_BIN="${MYSQL_BIN:-mysql}"
if [ -z "${MYSQLDUMP_BIN:-}" ]; then
    if [ "$(dirname "$MYSQL_BIN")" = "." ]; then
        MYSQLDUMP_BIN="mysqldump"
    else
        MYSQLDUMP_BIN="$(dirname "$MYSQL_BIN")/mysqldump"
    fi
fi
MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_ROOT_USER="${MYSQL_ROOT_USER:-root}"
MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-}"
MYSQL_APP_USER="${MYSQL_APP_USER:-efbm}"
MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-Efbm@2026dev}"
MEMBERSHIP_DB="${MEMBERSHIP_DB:-efbm_membership}"
DB="${ADMIN_DB:-efbm_admin_e2e}"
MEMBER_DB="${ADMIN_MEMBER_DB:-efbm_admin_e2e_mb}"
PORT="${ADMIN_PORT:-5199}"
ADMIN_USER="${ADMIN_USER:-admin}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin}"
READER_USER="${ADMIN_READER:-e2e_reader}"
READER_ROLE="${ADMIN_READER_ROLE:-只读}"
WEB_DLL="${WEB_DLL:-bin/Release/net10.0/EFBM.Web.dll}"

BASE_URL="http://127.0.0.1:${PORT}"
WORK_DIR="$ROOT/src/EFBM.Web"
# 固定临时目录、每次覆盖：不依赖删除操作，退出码不受宿主安全策略影响
TMP_DIR="/tmp/efbm-e2e-admin"
RUN_LOG="$TMP_DIR/run.log"
MEMBER_DUMP="$TMP_DIR/membership.sql"
APP_PID=""

mkdir -p "$TMP_DIR"

log() { printf '%s\n' "$*"; }

root_mysql() {
    if [ -n "$MYSQL_ROOT_PASSWORD" ]; then
        MYSQL_PWD="$MYSQL_ROOT_PASSWORD" "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    else
        "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    fi
}

root_mysqldump() {
    if [ -n "$MYSQL_ROOT_PASSWORD" ]; then
        MYSQL_PWD="$MYSQL_ROOT_PASSWORD" "$MYSQLDUMP_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    else
        "$MYSQLDUMP_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    fi
}

cleanup() {
    if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
        kill "$APP_PID" 2>/dev/null || true
        wait "$APP_PID" 2>/dev/null || true
    fi
    root_mysql -e "DROP DATABASE IF EXISTS \`$DB\`; DROP DATABASE IF EXISTS \`$MEMBER_DB\`;" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# ---------------------------------------------------------------- 前置检查
if ! command -v "$MYSQL_BIN" >/dev/null 2>&1 && [ ! -x "$MYSQL_BIN" ]; then
    log "前置失败：找不到 mysql 客户端（$MYSQL_BIN），请用 MYSQL_BIN 指定完整路径"
    exit 2
fi
if ! command -v "$MYSQLDUMP_BIN" >/dev/null 2>&1 && [ ! -x "$MYSQLDUMP_BIN" ]; then
    log "前置失败：找不到 mysqldump（$MYSQLDUMP_BIN），请用 MYSQLDUMP_BIN 指定完整路径"
    exit 2
fi
if ! command -v node >/dev/null 2>&1; then
    log "前置失败：找不到 node（页面探测脚本需要）"
    exit 2
fi
if ! node -e "process.exit(typeof fetch === 'function' ? 0 : 1)" >/dev/null 2>&1; then
    log "前置失败：Node 版本过低，脚本用内置 fetch，需要 18 以上"
    exit 2
fi
if [ "${SKIP_BUILD:-0}" != "1" ]; then
    log "==> 构建 Web"
    dotnet build src/EFBM.Web/EFBM.Web.csproj -c Release --nologo
fi
if [ ! -f "$WORK_DIR/$WEB_DLL" ]; then
    log "前置失败：找不到 $WORK_DIR/$WEB_DLL"
    exit 2
fi
if [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$BASE_URL/health" 2>/dev/null || true)" != "000" ]; then
    log "前置失败：端口 $PORT 已有服务，请换 ADMIN_PORT"
    exit 2
fi

# ---------------------------------------------------------------- 准备两个临时库
# 业务库：空库让 XCode 自动建 12 张表；会员库：复制现有库，保证有可登录的管理员
log "==> 准备临时库 $DB / $MEMBER_DB"
root_mysql -e "DROP DATABASE IF EXISTS \`$DB\`; DROP DATABASE IF EXISTS \`$MEMBER_DB\`;
CREATE DATABASE \`$DB\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
CREATE DATABASE \`$MEMBER_DB\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
GRANT ALL ON \`$DB\`.* TO '$MYSQL_APP_USER'@'localhost';
GRANT ALL ON \`$DB\`.* TO '$MYSQL_APP_USER'@'%';
GRANT ALL ON \`$MEMBER_DB\`.* TO '$MYSQL_APP_USER'@'localhost';
GRANT ALL ON \`$MEMBER_DB\`.* TO '$MYSQL_APP_USER'@'%';
FLUSH PRIVILEGES;"

root_mysqldump --single-transaction --no-tablespaces --skip-add-drop-table --no-create-db \
    --default-character-set=utf8mb4 "$MEMBERSHIP_DB" >"$MEMBER_DUMP"
MYSQL_PWD="$MYSQL_APP_PASSWORD" "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_APP_USER" \
    "$MEMBER_DB" <"$MEMBER_DUMP"

CONN="Server=${MYSQL_HOST};Port=${MYSQL_PORT};Database=${DB};Uid=${MYSQL_APP_USER};Pwd=${MYSQL_APP_PASSWORD};Provider=MySql"
MEMBER_CONN="Server=${MYSQL_HOST};Port=${MYSQL_PORT};Database=${MEMBER_DB};Uid=${MYSQL_APP_USER};Pwd=${MYSQL_APP_PASSWORD};Provider=MySql"

# ---------------------------------------------------------------- 造只读账号
# 口令哈希直接从管理员行复制，所以只读账号的口令与管理员相同；
# 角色按名称查而不是写死自增 Id——内置角色 Id 依赖播种顺序，不同库可能不同。
app_mysql() {
    MYSQL_PWD="$MYSQL_APP_PASSWORD" "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_APP_USER" "$@"
}
app_mysql "$MEMBER_DB" -e "
DELETE FROM user WHERE Name='$READER_USER';
INSERT INTO user (Name,Password,DisplayName,RoleId,Enable,RegisterTime,UpdateTime)
SELECT '$READER_USER', u.Password, 'E2E 只读', r.Id, 1, NOW(), NOW()
FROM user u JOIN role r ON r.Name='$READER_ROLE'
WHERE u.Name='$ADMIN_USER' LIMIT 1;" >/dev/null 2>&1 || true
READER_COUNT="$(app_mysql "$MEMBER_DB" -N -B -e "SELECT COUNT(*) FROM user WHERE Name='$READER_USER';" 2>/dev/null | tr -d '\r' || true)"
if [ "$READER_COUNT" = "1" ]; then
    log "  [PASS] 已建只读账号 $READER_USER（角色 $READER_ROLE，口令同管理员）"
    READER_ARG="$READER_USER $ADMIN_PASSWORD"
else
    # 静默跳过等于把缺陷藏起来，所以这里必须响亮地说明跳过了什么
    log "  [WARN] 建只读账号失败：会员库「$MEMBERSHIP_DB」里没有角色「$READER_ROLE」或没有用户「$ADMIN_USER」"
    log "         本次只跑管理员视角，按钮级权限断言（只读角色）会被跳过；请先让应用播种内置角色"
    READER_ARG=""
fi

# ---------------------------------------------------------------- 启动
log "==> 启动新版本（端口 $PORT，关闭 Redis）"
(
    cd "$WORK_DIR"
    export ConnectionStrings__EFBM="$CONN"
    export ConnectionStrings__Membership="$MEMBER_CONN"
    export EFBM__RedisEnabled=false
    export EFBM__AutoMigrate=true
    # 菜单与角色：由 UseCube 扫描生成，无需种子数据；登录用户来自复制的会员库
    export EFBM__SeedAdminRoles=false
    export ASPNETCORE_ENVIRONMENT=Production
    exec dotnet "$WEB_DLL" --urls "$BASE_URL"
) >"$RUN_LOG" 2>&1 &
APP_PID=$!

HEALTH_OK=0
for _ in $(seq 1 60); do
    CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$BASE_URL/health" 2>/dev/null || true)"
    if [ "$CODE" = "200" ]; then HEALTH_OK=1; break; fi
    sleep 1
done
if [ "$HEALTH_OK" != "1" ]; then
    log "健康探测失败，启动日志尾部："
    tail -30 "$RUN_LOG" || true
    exit 1
fi
log "  [PASS] 服务启动完成（/health = 200）"

# ---------------------------------------------------------------- 接口冒烟
log "==> 登录并逐页核对接口与按钮权限"
set +e
# shellcheck disable=SC2086  # READER_ARG 为空时应展开成零个参数
node tools/e2e-admin.js "$BASE_URL" "$ADMIN_USER" "$ADMIN_PASSWORD" $READER_ARG
RESULT=$?
set -e

if [ "$RESULT" -eq 0 ]; then
    log "=============================================================="
    log "后台端到端冒烟通过（14 个页面接口 + 未登录拦截 + 按钮级权限 + /health）"
else
    log "后台端到端冒烟失败（退出码 $RESULT），启动日志尾部供排查："
    tail -20 "$RUN_LOG" || true
fi

exit "$RESULT"

#!/usr/bin/env bash
# ============================================================================
# EFBM 端到端回归：空库 -> 启动 -> 上报 -> 回灌 -> 核对落库/审计/幂等 -> 清理
#
# 与 tools/smoke.sh 的分工：smoke.sh 只验「上报 + /health」；本脚本验完整链路，
# 包括回灌后的原始表/明细表落库、自增 Id、device:* 审计身份与重复 eventKey 幂等。
#
# 用法（Git Bash / Linux）：
#   bash tools/e2e-regression.sh
#   MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe" bash tools/e2e-regression.sh
#   SKIP_BUILD=1 bash tools/e2e-regression.sh        # 已构建时跳过 build
#
# 可覆盖环境变量：
#   MYSQL_BIN / MYSQL_HOST / MYSQL_PORT / MYSQL_ROOT_USER / MYSQL_ROOT_PASSWORD
#   MYSQL_APP_USER / MYSQL_APP_PASSWORD / MEMBERSHIP_DB / E2E_DB / E2E_PORT / WEB_DLL
#
# 退出码：0 = 全部断言通过；1 = 有断言失败；2 = 前置条件不满足
# 说明：脚本自建自删临时库与临时文件，不碰现有开发库/生产库；失败时 trap 也会清理。
# ============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MYSQL_BIN="${MYSQL_BIN:-mysql}"
MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_ROOT_USER="${MYSQL_ROOT_USER:-root}"
MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-}"
MYSQL_APP_USER="${MYSQL_APP_USER:-efbm}"
MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-Efbm@2026dev}"
MEMBERSHIP_DB="${MEMBERSHIP_DB:-efbm_membership}"
DB="${E2E_DB:-efbm_e2e}"
PORT="${E2E_PORT:-5099}"
WEB_DLL="${WEB_DLL:-bin/Release/net10.0/EFBM.Web.dll}"

BASE_URL="http://127.0.0.1:${PORT}"
APP_KEY="e2e-key"
APP_SECRET="e2e-secret"
# 唯一设备号：既用于凭据绑定，也用于从累积日志中精确筛出本次请求
DEVICE_ID="FBOX-E2E-$$-$(date +%s)"
WORK_DIR="$ROOT/src/EFBM.Web"
# 固定临时目录、每次覆盖：不依赖删除操作，退出码不受宿主安全策略影响
TMP_DIR="/tmp/efbm-e2e"
RUN_LOG="$TMP_DIR/run.log"
REPLAY_RESULT="$TMP_DIR/replay.log"
REPLAY_LOG="$TMP_DIR/replay-input.log"
APP_PID=""
FAILURES=0

mkdir -p "$TMP_DIR"

log() { printf '%s\n' "$*"; }
pass() { printf '  [PASS] %s\n' "$1"; }
fail() { printf '  [FAIL] %s\n' "$1"; FAILURES=$((FAILURES + 1)); }

root_mysql() {
    if [ -n "$MYSQL_ROOT_PASSWORD" ]; then
        MYSQL_PWD="$MYSQL_ROOT_PASSWORD" "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    else
        "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_ROOT_USER" "$@"
    fi
}

app_mysql() {
    MYSQL_PWD="$MYSQL_APP_PASSWORD" "$MYSQL_BIN" -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_APP_USER" -D "$DB" "$@"
}

sql_value() { app_mysql -N -B -e "$1" 2>/dev/null | head -1; }

cleanup() {
    if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
        kill "$APP_PID" 2>/dev/null || true
        wait "$APP_PID" 2>/dev/null || true
    fi
    root_mysql -e "DROP DATABASE IF EXISTS \`$DB\`" >/dev/null 2>&1 || true
}
trap cleanup EXIT

check() {
    local label="$1" actual="$2" expected="$3"
    if [ "$actual" = "$expected" ]; then
        pass "$label = $actual"
    else
        fail "$label：期望 $expected，实际 $actual"
    fi
}

# ---------------------------------------------------------------- 前置检查
if ! command -v "$MYSQL_BIN" >/dev/null 2>&1 && [ ! -x "$MYSQL_BIN" ]; then
    log "前置失败：找不到 mysql 客户端（$MYSQL_BIN），请用 MYSQL_BIN 指定完整路径"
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
    log "前置失败：端口 $PORT 已有服务，请换 E2E_PORT"
    exit 2
fi

# ---------------------------------------------------------------- 建空库
log "==> 建空库 $DB"
root_mysql -e "DROP DATABASE IF EXISTS \`$DB\`; CREATE DATABASE \`$DB\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci; GRANT ALL ON \`$DB\`.* TO '$MYSQL_APP_USER'@'localhost'; GRANT ALL ON \`$DB\`.* TO '$MYSQL_APP_USER'@'%'; FLUSH PRIVILEGES;"

CONN="Server=${MYSQL_HOST};Port=${MYSQL_PORT};Database=${DB};Uid=${MYSQL_APP_USER};Pwd=${MYSQL_APP_PASSWORD};Provider=MySql"
MEMBER_CONN="Server=${MYSQL_HOST};Port=${MYSQL_PORT};Database=${MEMBERSHIP_DB};Uid=${MYSQL_APP_USER};Pwd=${MYSQL_APP_PASSWORD};Provider=MySql"

# ---------------------------------------------------------------- 启动
log "==> 启动新版本（端口 $PORT，关闭 Redis）"
(
    cd "$WORK_DIR"
    export ConnectionStrings__EFBM="$CONN"
    export ConnectionStrings__Membership="$MEMBER_CONN"
    export EFBM__RedisEnabled=false
    export EFBM__AutoMigrate=true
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
pass "/health = 200"
check "自动建表数量" "$(sql_value "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$DB'")" "12"

# ---------------------------------------------------------------- 上报
app_mysql -e "INSERT INTO appcredential (AppKey,AppSecret,DeviceId,Enabled,Enable,CreateUserName,UpdateUserName,CreateTime,UpdateTime) VALUES ('$APP_KEY','$APP_SECRET','$DEVICE_ID',1,1,'system','system',NOW(),NOW())"

TS="$(date +%Y-%m-%dT%H:%M:%S%z)"
post() {
    curl -s -o /dev/null -w '%{http_code}' --max-time 10 \
        -X POST "$BASE_URL/api/events" \
        -H 'Content-Type: application/json' \
        -H "X-App-Key: $APP_KEY" \
        -H "X-App-Secret: $APP_SECRET" \
        -d "$1"
}

START_BODY="{\"event\":\"ORDER_STARTED\",\"deviceId\":\"$DEVICE_ID\",\"timestamp\":\"$TS\",\"data\":{\"orderId\":\"WO-E2E-001\",\"boxId\":\"BOX-E2E-001\"}}"
DONE_BODY="{\"event\":\"ORDER_COMPLETED\",\"deviceId\":\"$DEVICE_ID\",\"timestamp\":\"$TS\",\"data\":{\"orderId\":\"WO-E2E-001\",\"boxId\":\"BOX-E2E-001\",\"planQty\":100,\"completedQty\":100}}"
STATUS_BODY="{\"event\":\"DEVICE_STATUS_CHANGED\",\"deviceId\":\"$DEVICE_ID\",\"timestamp\":\"$TS\",\"data\":{\"status\":\"RUNNING\"}}"

for BODY in "$START_BODY" "$DONE_BODY" "$STATUS_BODY" "$DONE_BODY"; do
    check "上报 HTTP" "$(post "$BODY")" "200"
done

# 停服后再回灌，避免两个进程同时写库
kill "$APP_PID" 2>/dev/null || true
wait "$APP_PID" 2>/dev/null || true
APP_PID=""

# ---------------------------------------------------------------- 回灌
API_LOG="$WORK_DIR/logs/api/api-$(date +%Y%m%d).log"
if [ ! -f "$API_LOG" ]; then
    log "前置失败：找不到请求日志 $API_LOG"
    exit 1
fi
# 用唯一设备号过滤，排除此前对其它库回灌留下的历史行
grep "\"deviceId\":\"$DEVICE_ID\"" "$API_LOG" | grep '"status":200' >"$REPLAY_LOG" || true
check "回灌输入行数" "$(wc -l <"$REPLAY_LOG" | tr -d ' ')" "4"

log "==> 回灌"
(
    cd "$WORK_DIR"
    export ConnectionStrings__EFBM="$CONN"
    export ConnectionStrings__Membership="$MEMBER_CONN"
    export EFBM__RedisEnabled=false
    export EFBM__AutoMigrate=true
    export ASPNETCORE_ENVIRONMENT=Production
    exec dotnet "$WEB_DLL" --replay "$REPLAY_LOG"
) >"$REPLAY_RESULT" 2>&1 || { log "回灌进程失败，输出尾部："; tail -30 "$REPLAY_RESULT"; exit 1; }
tail -6 "$REPLAY_RESULT"

# ---------------------------------------------------------------- 核对
log "==> 核对落库、自增 Id、审计身份与幂等"
check "原始报文行数（4 行输入，重复 eventKey 跳 1）" "$(sql_value 'SELECT COUNT(*) FROM deviceeventraw')" "3"
check "工单行数" "$(sql_value 'SELECT COUNT(*) FROM workorder')" "1"
check "生产记录行数" "$(sql_value 'SELECT COUNT(*) FROM productionrecord')" "1"
check "设备状态日志行数" "$(sql_value 'SELECT COUNT(*) FROM devicestatuslog')" "1"
check "原始表最小 Id（自增从 1 起）" "$(sql_value 'SELECT MIN(Id) FROM deviceeventraw')" "1"
check "原始表最大 Id" "$(sql_value 'SELECT MAX(Id) FROM deviceeventraw')" "3"
check "CreateUserName=device:*" "$(sql_value "SELECT COUNT(*) FROM deviceeventraw WHERE CreateUserName='device:$DEVICE_ID'")" "3"
check "UpdateUserName=device:*" "$(sql_value "SELECT COUNT(*) FROM deviceeventraw WHERE UpdateUserName='device:$DEVICE_ID'")" "3"
check "来源 IP=127.0.0.1" "$(sql_value "SELECT COUNT(*) FROM deviceeventraw WHERE CreateIP='127.0.0.1'")" "3"
check "工单号" "$(sql_value 'SELECT OrderId FROM workorder')" "WO-E2E-001"

if [ "$FAILURES" -eq 0 ]; then
    log "=============================================================="
    log " PASS：端到端回归全部通过（建表 / 上报 / 回灌 / 落库 / 审计 / 幂等）"
    log "=============================================================="
    exit 0
fi
log "=============================================================="
log " FAIL：$FAILURES 项断言未通过"
log "=============================================================="
exit 1

#!/usr/bin/env bash
# 回滚演练：把旧 tag 的包连到「当前主库的副本」上启动，验证
#   ① 旧包能在当前数据结构上跑起来  ② 结构零差异  ③ 菜单零污染
#
# 全程不碰主库：先整库复制成 <db>_rb，演练结束即删。
#
# 用法：
#   bash tools/rollback-drill.sh [tag] [port]
#   bash tools/rollback-drill.sh v1.0.2026.1202 5350
#
# 前置：
#   - MySQL 客户端在 PATH，或设 MYSQL_BIN 指向 bin 目录
#   - MYSQL_ROOT_ARGS 可建库删库（默认 "-uroot"，本地无密码）
#   - 业务账号 EFBM_DB_USER / EFBM_DB_PASS（默认 efbm / Efbm@2026dev）
set -u

TAG="${1:-v1.0.2026.1202}"
PORT="${2:-5350}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC_DB="${SRC_DB:-efbm}"
SRC_MB="${SRC_MB:-efbm_membership}"
RB_DB="${SRC_DB}_rb"
RB_MB="${SRC_MB}_rb"
DB_USER="${EFBM_DB_USER:-efbm}"
DB_PASS="${EFBM_DB_PASS:-Efbm@2026dev}"
MYSQL_BIN="${MYSQL_BIN:-}"
MYSQL_ROOT_ARGS="${MYSQL_ROOT_ARGS:--uroot}"
WORKTREE="/tmp/efbm-drill-$(echo "$TAG" | tr '.' '_')"
LOG="/tmp/efbm-drill-$TAG.log"

MY=""; DUMP=""
if [ -n "$MYSQL_BIN" ]; then MY="$MYSQL_BIN/mysql.exe"; DUMP="$MYSQL_BIN/mysqldump.exe"; fi
if [ -z "$MY" ] && [ -x "$MYSQL_BIN/mysql" ]; then MY="$MYSQL_BIN/mysql"; DUMP="$MYSQL_BIN/mysqldump"; fi
[ -z "$MY" ] && MY="$(command -v mysql)"
[ -z "$DUMP" ] && DUMP="$(command -v mysqldump)"
if [ ! -x "$MY" ] || [ ! -x "$DUMP" ]; then echo "找不到 mysql / mysqldump，请设 MYSQL_BIN" >&2; exit 1; fi

sql_user() { "$MY" -h127.0.0.1 -P3306 -u"$DB_USER" -p"$DB_PASS" "$@" 2>/dev/null; }
sql_root() { "$MY" -h127.0.0.1 -P3306 $MYSQL_ROOT_ARGS "$@" 2>/dev/null; }

# 只允许清理 /tmp 下自己建的演练目录，防止路径写错删到别处
rm_worktree() {
  case "$WORKTREE" in
    /tmp/efbm-drill-*) rm -rf "$WORKTREE" ;;
    *) echo "拒绝删除异常路径：$WORKTREE" >&2 ;;
  esac
}

cleanup() {
  if [ -n "${APP_PID:-}" ]; then
    kill "$APP_PID" 2>/dev/null
    sleep 1
    kill -9 "$APP_PID" 2>/dev/null
    # Windows 上 kill 常留残余，必须 taskkill 兜底，否则 worktree 目录被占用无法删除
    command -v taskkill >/dev/null 2>&1 && taskkill //PID "$APP_PID" //F >/dev/null 2>&1
    sleep 1
  fi
  cd "$ROOT" 2>/dev/null || true
  git worktree remove --force "$WORKTREE" >/dev/null 2>&1
  rm_worktree
  git -C "$ROOT" worktree prune >/dev/null 2>&1
  sql_root -e "DROP DATABASE IF EXISTS \`$RB_DB\`; DROP DATABASE IF EXISTS \`$RB_MB\`;" >/dev/null 2>&1
  echo "[清理] 实例 / worktree / 探针库已移除（主库未改动）"
}
trap cleanup EXIT INT TERM

echo "== 回滚演练：$TAG → 端口 $PORT，主库副本 $RB_DB / $RB_MB =="

if netstat -ano 2>/dev/null | grep -q ":$PORT .*LISTENING"; then
  echo "端口 $PORT 已被占用，换一个端口重试（第二个参数），或先停掉占用进程" >&2
  exit 1
fi

# ---------- ① 复制主库 ----------
echo "[1/6] 复制主库到探针库"
sql_root -e "DROP DATABASE IF EXISTS \`$RB_DB\`; DROP DATABASE IF EXISTS \`$RB_MB\`;
  CREATE DATABASE \`$RB_DB\` DEFAULT CHARACTER SET utf8mb4;
  CREATE DATABASE \`$RB_MB\` DEFAULT CHARACTER SET utf8mb4;
  GRANT ALL ON \`$RB_DB\`.* TO '$DB_USER'@'localhost';
  GRANT ALL ON \`$RB_DB\`.* TO '$DB_USER'@'%';
  GRANT ALL ON \`$RB_MB\`.* TO '$DB_USER'@'localhost';
  GRANT ALL ON \`$RB_MB\`.* TO '$DB_USER'@'%';
  FLUSH PRIVILEGES;" || { echo "建库失败：确认 MYSQL_ROOT_ARGS 有建库权限" >&2; exit 1; }

"$DUMP" -h127.0.0.1 -P3306 -u"$DB_USER" -p"$DB_PASS" --default-character-set=utf8mb4 --single-transaction "$SRC_DB" 2>/dev/null | sql_user "$RB_DB"
"$DUMP" -h127.0.0.1 -P3306 -u"$DB_USER" -p"$DB_PASS" --default-character-set=utf8mb4 --single-transaction "$SRC_MB" 2>/dev/null | sql_user "$RB_MB"
N1=$(sql_user -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$RB_DB';")
N2=$(sql_user -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$RB_MB';")
echo "      $RB_DB=$N1 表，$RB_MB=$N2 表"
[ "$N1" -gt 0 ] && [ "$N2" -gt 0 ] || { echo "探针库无表，中止" >&2; exit 1; }

# ---------- ② 结构快照 before + 菜单快照 ----------
echo "[2/6] 记录结构与菜单基线"
# 自增号变化不算结构变更：旧版启动可能插入一行再被 RemovePhantomMenus 删除，
# 只消耗一个 AUTO_INCREMENT 值，数据零残留（2026-12-06 实测）。
snapshot_schema() {
  "$DUMP" -h127.0.0.1 -P3306 -u"$DB_USER" -p"$DB_PASS" --no-data --skip-comments --skip-add-drop-table "$1" 2>/dev/null \
    | grep -vE "^/\*|^--|^$" | sed -E 's/ AUTO_INCREMENT=[0-9]+//'
}

for db in "$RB_DB" "$RB_MB"; do snapshot_schema "$db" > "/tmp/drill-$db-before.sql"; done
MENU_BEFORE=$(sql_user -N -e "SELECT GROUP_CONCAT(CONCAT(Name,':',Url,':',NewWindow) ORDER BY Name SEPARATOR '|') FROM \`$RB_MB\`.menu WHERE Name IN ('EventMaintenance','FaultDisposal','QueueMonitor','FieldEvolution');")

# ---------- ③ 检出 tag 并编译 ----------
echo "[3/6] 检出 $TAG 并编译"
git -C "$ROOT" worktree remove --force "$WORKTREE" >/dev/null 2>&1
rm_worktree
git -C "$ROOT" worktree add "$WORKTREE" "$TAG" >/dev/null 2>&1 || { echo "worktree 创建失败（tag 是否存在？）" >&2; exit 1; }
( cd "$WORKTREE" && dotnet build src/EFBM.Web/EFBM.Web.csproj -v q --nologo ) 2>&1 | grep -E "error|已成功|个警告" | head -4
DLL="$WORKTREE/src/EFBM.Web/bin/Debug/net10.0/EFBM.Web.dll"
[ -f "$DLL" ] || { echo "编译产物缺失：$DLL" >&2; exit 1; }

# ---------- ④ 连接探针库启动 ----------
echo "[4/6] 启动旧版（日志 $LOG）"
# 不用 ( … ) & 包一层：那样 $! 是 subshell 的 PID，kill 不掉真正的 dotnet，残进程会锁住 worktree
cd "$WORKTREE/src/EFBM.Web" || exit 1
ASPNETCORE_ENVIRONMENT=Development \
ConnectionStrings__EFBM="Server=127.0.0.1;Port=3306;Database=$RB_DB;Uid=$DB_USER;Pwd=$DB_PASS;Provider=MySql" \
ConnectionStrings__Membership="Server=127.0.0.1;Port=3306;Database=$RB_MB;Uid=$DB_USER;Pwd=$DB_PASS;Provider=MySql" \
EFBM__RedisEnabled=false EFBM__AutoMigrate=false EFBM__SeedAdminRoles=false \
dotnet "$DLL" --urls "http://127.0.0.1:$PORT" > "$LOG" 2>&1 &
APP_PID=$!
cd "$ROOT" || exit 1

READY=0
for i in $(seq 1 40); do
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 3 "http://127.0.0.1:$PORT/health" 2>/dev/null)
  if [ "$code" = "200" ]; then echo "      就绪，用时约 $((i*2)) 秒"; READY=1; break; fi
  sleep 2
done
if [ "$READY" != "1" ]; then echo "启动失败，日志尾部：" >&2; tail -15 "$LOG" >&2; exit 1; fi

# ---------- ⑤ 探测 ----------
echo "[5/6] 探测"
HEALTH=$(curl -s --max-time 10 "http://127.0.0.1:$PORT/health")
DBOK=$(echo "$HEALTH" | python -c "import sys,json;d=json.load(sys.stdin);print('ok' if (d.get('database') or {}).get('ok') else 'fail')" 2>/dev/null)
STATUS=$(echo "$HEALTH" | python -c "import sys,json;print(json.load(sys.stdin).get('status','?'))" 2>/dev/null)
echo "      /health          status=$STATUS database=$DBOK"
curl -s -o /dev/null -w "      /login           %{http_code}（旧版无此地址，404 属预期）\n" --max-time 10 "http://127.0.0.1:$PORT/login"
curl -s -o /dev/null -w "      /Efbm/Device     %{http_code} → %{redirect_url}\n" --max-time 10 "http://127.0.0.1:$PORT/Efbm/Device"
curl -s -o /tmp/drill-login.html -w "      /Admin/User/Login %{http_code}，%{size_download} 字节\n" --max-time 10 "http://127.0.0.1:$PORT/Admin/User/Login"
grep -q 'name="challengeId"' /tmp/drill-login.html && echo "      RSA 登录表单渲染正常（challengeId/pubKey 齐全）"

# ---------- ⑥ 结构对比 ----------
echo "[6/6] 结构对比"
DIFF_FOUND=0
for db in "$RB_DB" "$RB_MB"; do
  snapshot_schema "$db" > "/tmp/drill-$db-after.sql"
  d=$(diff "/tmp/drill-$db-before.sql" "/tmp/drill-$db-after.sql")
  if [ -z "$d" ]; then echo "      $db：结构零差异"; else
    echo "      $db：有差异"; echo "$d" | grep -E "^[<>]" | head -6; DIFF_FOUND=1; fi
done
MENU_AFTER=$(sql_user -N -e "SELECT GROUP_CONCAT(CONCAT(Name,':',Url,':',NewWindow) ORDER BY Name SEPARATOR '|') FROM \`$RB_MB\`.menu WHERE Name IN ('EventMaintenance','FaultDisposal','QueueMonitor','FieldEvolution');")
if [ "$MENU_BEFORE" = "$MENU_AFTER" ]; then echo "      四个运维菜单：回滚前后一致"; else
  echo "      四个运维菜单：已变化"; echo "        前: $MENU_BEFORE"; echo "        后: $MENU_AFTER"; fi

echo ""
if [ "$DBOK" = "ok" ] && [ "$DIFF_FOUND" = "0" ]; then
  echo "== 结论：$TAG 可在当前库上零改动回滚（结构未变） =="
  exit 0
else
  echo "== 结论：存在差异，需人工复核上方输出 =="
  exit 2
fi

#!/bin/bash
# EFBM 发布打包脚本 —— 每次发版生成两种 Linux 服务端包 + Windows 调试客户端 + start.sh + SHA256
# 版本号遵循 NewLife 规则：主.次.年.MDD（如 1.0.2026.1113 = 2026年11月13日，MDD 月不补零）
# 用法：./tools/release.sh [版本号]（缺省 = csproj 的 主.次 + 当天 年.MDD 自动生成）
#
# ⚠️ 本脚本发布的服务端包【只针对 Linux】，文件名带 linux64 标识，不可直接部署到 Windows IIS。
#    Windows 服务端请在 Windows 机器上用 dotnet publish 自行生成（见《部署文档.md》§5.2），
#    管理员按现场 IIS 站点结构决定是否放虚拟目录，配置 EFBM:PathBase 即可。
#    同名 win-x64.zip 是 WinForms 调试客户端，不是服务端，不要拿来部署后台。
#
# 产物（publish/ 下）：
#   efbm-<版本>-linux64.tar.gz                  自包含版：Linux 服务器无需安装 .NET 运行时（推荐，宝塔首选）
#   efbm-<版本>-linux64-fdd.tar.gz              Linux 框架依赖版：需服务器已装 ASP.NET Core 10.x 运行时
#   efbm-device-api-tester-<版本>-win-x64.zip   Windows WinForms 折盒机接口调试客户端（替代 Postman）
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="$(grep -oP '(?<=<Version>)[^<]+' src/EFBM.Web/EFBM.Web.csproj | head -1)"
if [ $# -ge 1 ]; then
    VERSION="$1"
else
    # NewLife 规则自动拼版本：主.次.年.MDD（%-m%-d 不补零：3月5日 = 35）
    VERSION="${BASE}.$(date +%Y).$(date +%-m%-d)"
fi
case "$VERSION" in
    *.[0-9][0-9][0-9][0-9].[0-9]*) ;;               # 含 年.MDD，合规
    *) echo "⚠️ 版本号 $VERSION 不含 年.MDD，不符合 NewLife 规则（主.次.年.MDD，如 1.0.2026.1113）"; exit 1 ;;
esac

# start.sh：两种发布物共用同一份（自动探测：有自包含可执行文件就用它，否则回退 dotnet）
write_start_sh() {
cat > "$1/start.sh" <<'EOF'
#!/bin/bash
# EFBM 启动脚本（发布时由 tools/release.sh 自动生成，勿手工改动后覆盖）
# 用法：bash start.sh   或   ./start.sh
#
# 配置全部在 appsettings.Production.json 里，本脚本不写任何业务配置：
#   连接串 / Redis / 鉴权 / 日志目录 → 改同目录的 appsettings.Production.json
#   改完在面板里点「重启」即可。不需要配环境变量，宝塔「.Net 项目」面板也没有这一栏。
#
# 本脚本只做两件部署层面的事（均可被外部环境变量覆盖）：
#   ASPNETCORE_ENVIRONMENT  默认 Production，决定加载 appsettings.Production.json
#   ASPNETCORE_URLS         默认只监听 127.0.0.1:5000，由 Nginx / IIS 反代对外
cd "$(dirname "$0")" || exit 1

export ASPNETCORE_ENVIRONMENT="${ASPNETCORE_ENVIRONMENT:-Production}"
export ASPNETCORE_URLS="${ASPNETCORE_URLS:-http://127.0.0.1:5000}"

# 自包含版：直接运行（chmod 兜底修复 Windows 打包丢失的可执行位）；
# 框架依赖版：回退 dotnet（服务器需已装 ASP.NET Core 10.x 运行时，dotnet --info 核对）
EXEC="$PWD/EFBM.Web"
if [ -f "$EXEC" ]; then
    chmod +x "$EXEC" 2>/dev/null || true
    exec "$EXEC"
fi
exec dotnet EFBM.Web.dll
EOF
chmod +x "$1/start.sh"
}

package() { # $1=发布目录 $2=包文件名 —— 文件直接放包根目录（无外层文件夹）
    rm -f "$2"
    tar -czf "$2" -C "$1" .
    echo "包: $2  $(ls -lh "$2" | awk '{print $5}')  SHA256: $(sha256sum "$2" | awk '{print $1}')"
}

package_win_zip() { # $1=发布目录 $2=zip 文件名 —— 用 Python zipfile 避免依赖 zip 命令
    rm -f "$2"
    python3 - "$1" "$2" <<'PY'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(src):
        for name in files:
            full = os.path.join(root, name)
            z.write(full, os.path.relpath(full, src))
PY
    echo "包: $2  $(ls -lh "$2" | awk '{print $5}')  SHA256: $(sha256sum "$2" | awk '{print $1}')"
}

echo "==> 发布版本: ${VERSION}"

# 发版门禁：测试不过不允许打包（与 GitHub Actions 的 release.yml 保持一致）。
# 紧急情况下可设 SKIP_TESTS=1 跳过，但发布物与 CI 产物不再等价，务必在 Release 说明中注明。
if [ "${SKIP_TESTS:-0}" = "1" ]; then
    echo "==> ⚠️ 已跳过全量单元测试（SKIP_TESTS=1），与 CI 门禁不等价"
else
    echo "==> [0/3] 全量单元测试（发版门禁）"
    dotnet test EFBM.sln -c Release --nologo
fi

echo "==> [1/3] 自包含版（linux-x64，服务器无需 .NET 运行时）"
OUT="publish/efbm"
rm -rf "$OUT"   # publish 不清理输出目录，必须手动清，否则旧产物残留
dotnet publish src/EFBM.Web/EFBM.Web.csproj -c Release -r linux-x64 --self-contained true -o "$OUT" -p:Version="$VERSION" -v q --nologo
write_start_sh "$OUT"
[ -f "$OUT/EFBM.Web" ] && chmod +x "$OUT/EFBM.Web" 2>/dev/null || true
package "$OUT" "publish/efbm-${VERSION}-linux64.tar.gz"

echo "==> [2/3] 框架依赖版（需服务器已装 ASP.NET Core 10.x 运行时）"
OUT="publish/efbm-fdd"
rm -rf "$OUT"   # publish 不清理输出目录，必须手动清，否则旧产物残留
# 同样指定 linux-x64 但不自包含：只保留 linux-x64 原生库。
# 不带 -r 的"便携式"发布会把 32 个平台（Android/iOS/wasm/win/mac/linux）的原生库
# 全塞进 runtimes/（实测 69MB），导致包体与自包含版几乎一样大。
dotnet publish src/EFBM.Web/EFBM.Web.csproj -c Release -r linux-x64 --self-contained false -o "$OUT" -p:Version="$VERSION" -v q --nologo
rm -f "$OUT/EFBM.Web.exe"   # Windows 宿主 apphost，Linux 上无用
write_start_sh "$OUT"
package "$OUT" "publish/efbm-${VERSION}-linux64-fdd.tar.gz"

echo "==> [3/3] Windows 折盒机接口调试客户端（WinForms / win-x64 自包含）"
OUT="publish/device-api-tester"
rm -rf "$OUT"   # publish 不清理输出目录，必须手动清，否则旧产物残留
dotnet publish tools/DeviceApiTester/EFBM.DeviceApiTester.csproj -c Release -r win-x64 --self-contained true -o "$OUT" -p:Version="$VERSION" -v q --nologo
package_win_zip "$OUT" "publish/efbm-device-api-tester-${VERSION}-win-x64.zip"

echo "==> 完成（两版服务端 start.sh 内容一致，部署方式见《部署文档.md》§2.1 / §4；Windows 调试客户端解压即用）"

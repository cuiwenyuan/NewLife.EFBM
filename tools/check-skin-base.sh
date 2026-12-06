#!/usr/bin/env bash
# 校验 vendored 官方前端基座是否被改动/丢失（纯本地，不联网）
#
# 对比 src/EFBM.CubeSkin/{web,packages/cube} 下每个官方文件的内容哈希与
# upstream-manifest.json 里记录的上游 blob SHA。UPSTREAM.md 列出的 5 个定制文件
# 以及 apps/efbm、dist 等本项目新增文件不参与比对。
#
# 退出码：0 = 干净；2 = 官方文件被改/丢失；3 = 基线清单本身有问题
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 3

PY=python3
command -v "$PY" >/dev/null 2>&1 || PY=python

"$PY" - "$ROOT" <<'PY'
import json, os, subprocess, sys

root = sys.argv[1]
manifest_path = os.path.join(root, 'src/EFBM.CubeSkin/upstream-manifest.json')


def blob_sha(path: str) -> str:
    """用 git hash-object 算，与上游 blob SHA 同口径。
    不能自己 sha1('blob <len>\\0' + data)：packages/cube 是 CRLF，
    git 会按 core.autocrlf 规范化，自己算会因换行符差异全报漂移。"""
    r = subprocess.run(['git', 'hash-object', path], cwd=root,
                       capture_output=True, text=True)
    return r.stdout.strip()


try:
    with open(manifest_path, encoding='utf-8') as f:
        manifest = json.load(f)
except Exception as e:
    print(f'无法读取基线清单：{e}')
    sys.exit(3)

customized = set(manifest.get('customized', []))
broken = []
checked = 0
expected = set()

for source in manifest['sources']:
    local_root = os.path.join(root, source['local'].replace('/', os.sep))
    files = source['files']
    for rel, sha in files.items():
        expected.add(os.path.normpath(os.path.join(source['local'], rel)))
        if rel in customized:
            continue
        path = os.path.join(local_root, rel.replace('/', os.sep))
        if not os.path.isfile(path):
            broken.append(f'缺失：{source["local"]}/{rel}')
            continue
        actual = blob_sha(path)
        checked += 1
        if actual != sha:
            broken.append(f'改动：{source["local"]}/{rel}（期望 {sha[:10]}，实际 {actual[:10]}）')

# 清单之外的文件不算漂移：apps/efbm、dist、UPSTREAM.md 都是预期新增。
# 但上游文件若被整个删掉，上面已经报「缺失」。

commit = manifest.get('commit', '?')
if broken:
    print(f'官方基座漂移（基线 {commit[:10]}，校验 {checked} 个文件）：')
    for line in broken[:40]:
        print('  ' + line)
    if len(broken) > 40:
        print(f'  ... 还有 {len(broken) - 40} 条')
    print('\n处理：按 src/EFBM.CubeSkin/UPSTREAM.md 升级或还原；若为有意的定制，同步更新基线清单。')
    sys.exit(2)

print(f'官方基座干净：基线 {commit[:10]}，校验 {checked} 个文件，跳过 {len(customized)} 个定制文件。')
PY

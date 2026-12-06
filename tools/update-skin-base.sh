#!/usr/bin/env bash
# 按指定上游 commit 更新 vendored 官方前端基座（web/ + packages/cube/）
#
# 用法：
#   bash tools/update-skin-base.sh --dry-run <commit或tag>   # 只看差异，不写文件
#   bash tools/update-skin-base.sh <commit或tag>              # 覆盖基座文件 + 重写基线清单
#
# 保护规则：只覆盖 upstream-manifest.json 里登记的官方文件；
# UPSTREAM.md 列出的 5 个定制文件（.gitignore / vite.config.ts / configs/config.ts /
# configs/microAppConfig.json / public/favicon.ico）以及 apps/efbm、dist 一律不动。
# 升级后必须重建 dist + dotnet 嵌入，并跑 e2e-admin 与浏览器抽查（见 UPSTREAM.md）。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

REPO="NewLifeX/NewLife.Cube"
MANIFEST="src/EFBM.CubeSkin/upstream-manifest.json"

PY=python3
command -v "$PY" >/dev/null 2>&1 || PY=python

DRY=0
if [ "${1:-}" = "--dry-run" ]; then DRY=1; shift; fi
REF="${1:-}"
if [ -z "$REF" ]; then
  echo "用法：$0 [--dry-run] <上游commit或tag>" >&2
  exit 1
fi

"$PY" - "$REF" "$DRY" "$REPO" "$MANIFEST" <<'PY'
import json, os, sys, urllib.request

ref, dry, repo, manifest_path = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
API = 'https://api.github.com/repos/' + repo
UA = {'User-Agent': 'efbm-skin-base-updater'}

def api(path):
    req = urllib.request.Request(API + path, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def tree(sha, recursive=False):
    return api('/git/trees/' + sha + ('?recursive=1' if recursive else ''))

print(f'解析上游引用 {ref} ...')
commit = api('/commits/' + ref)
commit_sha = commit['sha']
print(f'  -> {commit_sha[:12]} {commit["commit"]["author"]["date"]} '
      f'{commit["commit"]["message"].splitlines()[0][:60]}')

root_tree = tree(commit_sha)
vue_entry = next(x for x in root_tree['tree'] if x['path'] == 'NewLife.Cube.Vue')
pkgs_entry = next(x for x in root_tree['tree'] if x['path'] == 'packages')
web_entry = next(x for x in tree(vue_entry['sha'])['tree'] if x['path'] == 'web')
cube_entry = next(x for x in tree(pkgs_entry['sha'])['tree'] if x['path'] == 'cube')

sources = [
    ('src/EFBM.CubeSkin/web', 'NewLife.Cube.Vue/web/', web_entry['sha']),
    ('src/EFBM.CubeSkin/packages/cube', 'packages/cube/', cube_entry['sha']),
]

old = json.load(open(manifest_path, encoding='utf-8'))
protected = set(old.get('customized', []))
protected.update(['apps/efbm', 'dist', 'UPSTREAM.md', 'upstream-manifest.json'])

new_sources = []
total_changed = 0
for local_root, up_prefix, tree_sha in sources:
    t = tree(tree_sha, True)
    if t.get('truncated'):
        print(f'错误：{up_prefix} 子树被 GitHub 截断，无法升级', file=sys.stderr)
        sys.exit(4)
    # recursive tree 以子树根为基准，返回的已是相对路径（如 core/pages/X.vue），
    # 不能再用 up_prefix 过滤，否则会全判成「删除」。
    upstream = {x['path']: x['sha'] for x in t['tree'] if x['type'] == 'blob'}
    key = 'web' if 'web/' in up_prefix else 'packages/cube'
    previous = next((s['files'] for s in old['sources'] if s['local'].endswith(key)), {})

    added = sorted(set(upstream) - set(previous))
    removed = sorted(set(previous) - set(upstream))
    changed = sorted(p for p in set(upstream) & set(previous) if upstream[p] != previous[p])

    print(f'\n{up_prefix}: {len(upstream)} 个官方文件')
    print(f'  新增 {len(added)}  删除 {len(removed)}  修改 {len(changed)}')
    for p in added[:8]: print('   +', p)
    for p in removed[:8]: print('   -', p)
    for p in changed[:8]:
        print('   M', p, '(本地定制，保留)' if p in protected else '')
    for label, group in [('新增', added), ('删除', removed), ('修改', changed)]:
        if len(group) > 8: print(f'   ... {label}还有 {len(group) - 8} 个')

    total_changed += len(added) + len(removed) + len(changed)
    new_sources.append({
        'local': local_root, 'upstream': up_prefix.rstrip('/'), 'tree': tree_sha,
        'files': upstream,
    })

    if dry:
        continue

    # 下载并覆盖内容变化的文件（跳过定制）；删除上游已移除的文件（跳过定制）
    for p in changed:
        if p in protected: continue
        raw = f'https://raw.githubusercontent.com/{repo}/{commit_sha}/{up_prefix}{p}'
        req = urllib.request.Request(raw, headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        fp = os.path.join(local_root, p.replace('/', os.sep))
        with open(fp, 'wb') as f:
            f.write(data)
        print('  下载', p)
    for p in added:
        raw = f'https://raw.githubusercontent.com/{repo}/{commit_sha}/{up_prefix}{p}'
        req = urllib.request.Request(raw, headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        fp = os.path.join(local_root, p.replace('/', os.sep))
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        with open(fp, 'wb') as f:
            f.write(data)
        print('  新增', p)
    for p in removed:
        if p in protected: continue
        fp = os.path.join(local_root, p.replace('/', os.sep))
        if os.path.exists(fp):
            os.remove(fp)
            print('  删除', p)

if dry:
    print('\n[dry-run] 未写任何文件。')
    sys.exit(0)

old['commit'] = commit_sha
old['commitDate'] = commit['commit']['author']['date']
old['sources'] = new_sources
with open(manifest_path, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(old, f, ensure_ascii=False, indent=2)
    f.write('\n')
print(f'\n基线清单已更新：{commit_sha[:12]}，共 {total_changed} 处变更。')
print('下一步：更新 src/EFBM.CubeSkin/UPSTREAM.md 的基线表与 NuGet 版本号，')
print('        然后按 UPSTREAM.md 重建 dist + dotnet，跑门禁与浏览器抽查。')
PY

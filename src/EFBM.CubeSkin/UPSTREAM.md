# 官方前端基座来源与升级约定

本目录的 `web/` 与 `packages/cube/` **不是本项目原创**，是 [`NewLifeX/NewLife.Cube`](https://github.com/NewLifeX/NewLife.Cube) 仓库官方 Vue 皮肤源码的 vendored 副本。本文记录它从哪来、对应哪个版本、怎么升级。

> ⚠️ **注意辨仓库**：官方还有一个 `NewLifeX/NewLife.CubeVue` 仓库，那是**上一代 Vue2 皮肤**（最后提交 2025-06），不是本项目用的版本。本项目用的是主仓库 `NewLife.Cube/NewLife.Cube.Vue/web/`（Vue3 + Element Plus，元数据驱动微前端），NuGet 包叫 `NewLife.Cube.Vue`。看错仓库会拉到完全不兼容的源码。

## 当前基线

| 项 | 值 |
|---|---|
| 上游仓库 | `NewLifeX/NewLife.Cube` |
| 分支 / commit | `master` / `79f852ba0b453138e214642214352f6e7673f2f9` |
| commit 时间 | 2026-12-02T23:43:25Z |
| `web/` 子树 | `NewLife.Cube.Vue/web/`（486 文件，tree `5673f9d63ea32c084e860e50edd56f53f98f1ec3`） |
| `packages/cube/` 子树 | `packages/cube/`（55 文件，tree `4078b86ccbb36fcbe8ec3d554ad30cd43b051f67`） |
| 对应 NuGet | `NewLife.Cube.Vue 1.1.2026.1202` + `NewLife.Cube 6.17.2026.1202` |
| 拉取日期 | 2026-12-06 |

基线清单：`upstream-manifest.json`（每个官方文件的路径 + 上游 blob SHA）。生成时 541 个文件中 536 个与本地逐字节一致，5 个是本项目定制（见下）。

## 本项目对这些文件的定制

这 5 个文件**故意偏离上游**，升级时不能覆盖：

| 文件 | 定制内容 |
|---|---|
| `.gitignore` | 删掉官方忽略 `dist` 的行，让构建产物入库（`dotnet build` 不依赖 Node） |
| `vite.config.ts` | `outDir: '../wwwroot'` → `dist`，`sourcemap: true` → `false` |
| `configs/config.ts` | 页脚「电动折盒机上报平台 © 2026」、logo 用 `BASE_URL` 拼 `favicon.ico` |
| `configs/microAppConfig.json` | 追加 `efbm` 微应用注册 |
| `public/favicon.ico` | 项目自有图标 |

另外 `web/apps/efbm/`（16 个文件）、`web/dist/`（构建产物）是本项目新增，上游没有，升级时同样不动。

## 版本绑定规则（重要）

**后端 NuGet 升级时必须同步检查前端基座。** 本项目已有"NewLife 全家桶八件套同批升降"约定，但原先只覆盖 .NET 包；现在把前端基线也算进去：

1. 升级 `NewLife.Cube` / `NewLife.Cube.Vue` 等包时，同步查上游仓库 `NewLife.Cube.Vue/web/` 在该版本 tag 附近的提交；
2. 若上游 `core/` 或 `packages/cube/` 有变（meta 结构、工具栏渲染、权限协议尤其敏感），先按下面流程更新基座并重建 dist；
3. 两边必须**同一批提交**落地。只升 NuGet 不升基座 = 静默分叉，而单测与 `e2e-admin.sh` 都不覆盖渲染层，问题会拖到现场才暴露（与历史上 Cube 落后 XCode 一个版本导致 `MissingMethodException` 同类）。

## 检查是否漂移

```bash
bash tools/check-skin-base.sh
```

不联网，纯本地比对 541 个文件的 git blob SHA 与 `upstream-manifest.json`。输出 `0` = 基座干净，`2` = 有官方文件被改/丢失，`3` = 基线清单与实际文件集合不符。CI 在 `test` job 里跑这一步。

## 升级流程

```bash
# 1. 先看上游改了什么（只列 web/ 与 packages/cube/ 的变更）
bash tools/update-skin-base.sh --dry-run <上游commit或tag>

# 2. 确认改动可接受后执行覆盖（自动跳过上面 5 个定制文件与 apps/efbm、dist）
bash tools/update-skin-base.sh <上游commit或tag>

# 3. 重建产物（前端 dist → .NET 嵌入资源）
cd src/EFBM.CubeSkin && CODEBUDDY_SAFE_DELETE_ENABLED=0 pnpm --filter ./web build
cd ../.. && dotnet build src/EFBM.Web/EFBM.Web.csproj -c Release

# 4. 门禁 + 浏览器抽查四页（渲染层 e2e 尚未上 CI，必须人工过一遍）
MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe" bash tools/e2e-admin.sh
dotnet test src/EFBM.Tests/EFBM.Tests.csproj -c Release
```

脚本会重写 `upstream-manifest.json` 的 commit 与哈希基线；同步更新本文件的"当前基线"表和 NuGet 版本号，然后一起提交。

## 为什么不用 git submodule

官方源码与主仓库同库，且本项目已把 486 个文件入库、改过 `vite.config.ts` / `.gitignore`、dist 也入库。切 submodule 要处理定制文件的覆盖层，收益不抵折腾。当前用"基线清单 + 覆盖脚本 + CI 校验"是更轻量的等价方案。

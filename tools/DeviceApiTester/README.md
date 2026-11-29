# EFBM 折盒机接口调试客户端

Windows WinForms 桌面工具，替代 Postman/curl，专门调用折盒机 Android 服务端 `http://{设备IP}:10123` 的 **§4~§8 入站接口**（21 个方法-路径组合）。§9 主动上报是反向接口，不在本工具范围内。

## 启动

- 开发：`dotnet run --project tools/DeviceApiTester/EFBM.DeviceApiTester.csproj`
- 发版：每次 Release 自动附带 `efbm-device-api-tester-<版本>-win-x64.zip`（自包含，解压运行 `EFBM.DeviceApiTester.exe`）。

无界面自检：`EFBM.DeviceApiTester.exe --selftest`（验证接口目录、URL 编码与 cURL 脱敏）。

版本号显示在窗口标题栏与底部状态栏右侧，取自程序集元数据（发版脚本以 `-p:Version` 注入完整 NewLife 版本号，如 `v1.0.2026.1129`），无需手工维护。

## 使用

1. 顶部填设备地址、AppKey、AppSecret（与 EFBM 后台发放、设备「主动上报凭据」为同一套），头名默认 `X-App-Key` / `X-App-Secret`，可覆盖。
2. 左侧顶部下拉框可直接按「编号 + 方法 + 名称」选择接口，下方分组树同步联动；参数框已按接口文档 V1.2 预填示例值，Body 框预填参考 JSON，均可编辑；“恢复示例”一键还原。
3. `Ctrl+Enter` 或“发送请求”；响应页显示 HTTP 状态、耗时与格式化 JSON，cURL 页显示当前请求。
4. “复制 cURL（脱敏）”默认把 AppKey / AppSecret 打码；“复制 cURL（含凭据）”才输出真实值，请谨慎粘贴。

## 配置与日志

- 配置：`%LOCALAPPDATA%\EFBM\DeviceApiTester\config.json`；仅 AppSecret 用 Windows DPAPI（当前用户）加密，不进仓库、不进日志。
- 完整日志：`%LOCALAPPDATA%\EFBM\DeviceApiTester\logs\device-api-yyyyMMdd.log`，含时间、接口、URL、脱敏请求头、请求 Body、HTTP 状态、耗时、响应全文、cURL；界面底部同步展示。
- 接口目录来自内嵌 `endpoints.json`，由 `Doc/折盒机服务端HTTP接口文档.docx` V1.2 提取；设备文档升级时只需更新该数据文件。

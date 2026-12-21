# 本地与 CI 验证入口

> 文档状态：Active<br>
> 面向读者：维护者<br>
> 最后核验：2026-12-21<br>
> 事实源：[CI 工作流](../../.github/workflows/ci.yml)、[构建脚本](../../package.json)

开发环境可按[开发与验证](README.md)运行类型检查、测试、构建和 Electron 验收。修改公开文档时运行 `node scripts/check_public_docs.mjs`。修改配置读写时，加跑旧配置迁移冒烟测试。修改媒体导出时检查实际生成的 MP4，并核对视频时长、画面与音频。

构建本机应用时使用 `npm --prefix desktop run package:verify`。发布标签、签名状态和清单格式见[发布流程](../release/stable-release-runbook.md)。本地构建与测试的成功状态应与发布渠道中的实际产物分别记录。

## 动效预览延迟

在桌面构建完成后，执行 `node desktop/scripts/e2e-cu.mjs --mode=motion`。本机默认要求从开始接收绘制指令到预览画面更新的 P95 不超过 300 毫秒，首帧单独记录。共享的 GitHub Nightly 按工作流中的 `EMPEROR_PERF_BUDGETS=report` 记录并警告超时，报告保存在 `nightly-report/logs/e2e_motion.log`。发布验收应同时查看本机结果与远端延迟。

两种环境均须取得至少 18 次有效预览刷新，核对实际绘制与用户接管、工程重开、成片解码和预览导出的画面一致性。采样不足或内容检查失败会阻止发布。

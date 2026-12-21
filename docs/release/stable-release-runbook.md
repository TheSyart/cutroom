# Stable 发布手册

> 文档状态：Active<br>
> 面向读者：维护者<br>
> 最后核验：2026-12-21<br>
> 事实源：[Stable 工作流](../../.github/workflows/release.yml)、[发布契约](../../scripts/release-contract.mjs)

Stable 标签使用 `v<version>`。按 `.github/workflows/release.yml` 构建 macOS arm64 和 x64 的 DMG 与 ZIP，检查完整的签名状态、产物摘要、SBOM、构建证明与应用冒烟回执。

可从已有本机构建产物运行 `scripts/release-dry-run.mjs` 核对候选包和正文。单架构演练无法代表两种架构的发布结果。实际发布正文从 [stable-release-notes.md](stable-release-notes.md) 渲染，第一段保留初次打开和摘要核对步骤。[发布包不签名](preview-release-runbook.md#发布包不签名)

## 发布顺序

1. 先在主分支验证 CI 和完整的 Nightly。确认 72 小时内的完整运行成功，且没有打开的 `nightly-failure` 问题。
2. 确认版本号和提交，创建并推送指向主分支提交的附注标签。只有明确获准发布时才为这次发布启用仓库变量 `EMPEROR_STABLE_RELEASE_ENABLED=true`，从主分支触发 `release.yml`，传入 `stable_tag` 和 `publish=true`。演练使用 `publish=false`。
3. 核对双架构打包、封签验证、构建证明、发布任务以及公开的 Latest Release。若为本次发布临时打开了发布开关，结束后恢复原值。官网安装包与同版本 GitHub arm64 DMG 应逐字节一致。

构建机按工作流提交准备媒体工具，随后切换到已审核的标签并核对提交号，再安装应用依赖、执行完整检查和打包。若发布期间仅修复了 CI 环境，应分别记录两份提交号。GitHub 构建证明中的工作流提交对应触发发布的主分支版本，`release-manifest.json` 和应用内的 `buildCommit` 对应标签。保留原标签。

## 安装包完整性

打包器的本机完整性封签和开发者身份签名服务于不同的校验。核对打包验证回执，确保说明与本次产物一致。未经签名和公证的版本按[未签名安装说明](unsigned-preview-notice.md)交付。

# 开发与验证

> 文档状态：Active<br>
> 面向读者：桌面与 Core 开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[根脚本](../../package.json)、[桌面脚本](../../desktop/package.json)、[Electron 验收](../../desktop/tests/electron/)

## 运行工程

在 macOS 上使用 Node.js 22 或更新版本。安装依赖后运行启动脚本。原生听写 helper 的完整构建需要对应的 Xcode 和 SDK，具体要求见[根目录安装说明](../../README.md)。

```sh
npm ci
npm --prefix desktop ci
./启动.command
```

Vue 剪辑界面位于 [components/editing](../../desktop/src/renderer/src/components/editing/)，媒体和持久化逻辑位于 [Core editing](../../packages/core/src/editing/)。新增可调用操作时，同步修改 [Core 注册表](../../packages/core/src/api/operations.ts) 并核对桌面来源和数据校验。有关模型配置，见[模型元数据](../design/model-metadata.md)。

## 验证

在根目录运行类型检查、Core 与桌面测试、生产构建。运行真实 Electron 验收前先完成构建。

```sh
npm run typecheck
npm --prefix desktop run typecheck:test
npm test
npm run build
npm run build:marketplace-plugins
node scripts/check_public_docs.mjs
node desktop/tests/electron/migration-smoke/run.mjs
```

`npm run build:marketplace-plugins`（[商店插件构建脚本](../../scripts/build-marketplace-plugins.mjs)）会基于唯一事实源 `skills/` 编译并校验 `dist/marketplace/{antigravity,claude-code,codex}/` 三套可直接上架各大 Agent 商店的标准插件包，自动断言包含全部 10 项 `cutroom-*` 技能且不含任何本机绝对路径。

迁移冒烟测试建立临时主目录、旧版密封凭据和 Chromium 状态，启动桌面程序，检查旧目录、新目录、独立配置以及重启结果。剪辑交互和动效导出的入口分别为 `node desktop/scripts/e2e-cu.mjs --mode=editing` 与 `--mode=motion`。使用本机 ffmpeg/ffprobe 检查导出，区分界面断言和实际文件产物。单元测试与发布打包使用不同的入口。

Preview 构建使用 `desktop/electron-builder.preview.cjs`。发布所需的产物核对见[发布包不签名](../release/preview-release-runbook.md#发布包不签名)与[Stable 流程](../release/stable-release-runbook.md)。

## 验证创作库与混合制作

先按[镜头预览说明](../../scripts/shot-library/README.md)和[动效说明](../../scripts/motion-library/README.md)核对产物。修改官方角色只编辑仓库 `skills/`，固定指令和参考用英文，语言数据单独存放。变更内置目录后重新生成索引。

```sh
node scripts/motion-library/build-index.mjs --check
node --test scripts/shot-library/paths.test.mjs scripts/production-flow.test.mjs
npm test --workspace @emperor/core -- src/bridge/agent-instructions.test.ts src/editing/production src/editing/reuse src/memory/creator.test.ts
```

使用隔离的 `CUTROOM_DATA_DIR` 和 `CUTROOM_TRUSTED_FLOWS`，仅在工程副本内重现协作。先比较同源片段的原版、导出与重渲，再改动一项假设数据。检查横竖版、口播、字幕与结论，保留预演和两端回读。在精剪草稿中另测代次冲突，在普通工程中另测撤销与重做。检索、检查、改写和最终采用要分别核对。详细操作见[混合制作](../architecture/hybrid-production.md)。

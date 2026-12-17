# 剪辑工作区架构

> 文档状态：Active<br>
> 面向读者：开发者<br>
> 最后核验：2026-12-17<br>
> 事实源：[编辑器](../../desktop/src/renderer/src/components/editing/)、[Core operations](../../packages/core/src/api/operations.ts)、[剪辑实现](../../packages/core/src/editing/)

用户从项目首页选择工程目录。工作台按工程绑定成片结构树、素材、单播放器、时间线及持久 Build 会话。渲染进程通过 preload 访问具名 Core 操作；主进程负责系统文件对话框、本机播放、动效/3D 渲染与导出交付。

`videoProject.open` 打开工程并解析布局。界面样式微调、内置 Agent 与外部 MCP 共享同一套工程命令、参数校验、修订号检测与撤销栈。所有硬剪辑、思考与后台软动作统一通过 `video_agent_activity` 事件驱动画布空间演播与顶部灵动岛。

## 内外 Agent 双向会话交接

`chat.submit` 根据已选模型进入本地原生宿主或官方 CLI（Codex、Claude Code、Antigravity、Grok）；外部 MCP 客户端通过 loopback 凭据直连同一工程与 `chatSessionId`（无阻塞弹窗）。为实现「外部 Codex 操作一半 → 切回 Cutroom 面板续操作 → 再切回外部」的双向连贯：

1. **共享工程与操作回执**：每次内置或外部写操作均原子落盘 `timeline.json` 并在同一会话日志写入操作回执（含外部 `mcp/receipt`），UI 实时同步并支持一键撤销。
2. **共享导演备忘录与交接读取**：工程内 `.cutroom/director-notes.json` 记录当前创作目标、风格约束、已达成决策与下一步待办；内置 Agent 与外部 MCP 均可通过 `video_handoff_read`（及 MCP 资源 `cutroom://handoff`）读取完整上下文，并通过 `video_handoff_note` 写回阶段备忘。
3. **同源外部插件包与 MCP 协议自举**：桌面端通过 `model.listExternalAgentPlugins`、`model.installExternalAgentPlugins`、`model.uninstallExternalAgentPlugin` 与 `model.dismissExternalAgentPrompt` 管理 5 大外部宿主（Antigravity、Claude Code、Codex、Cursor、Claude Desktop）的插件包授权装卸与商店版去重；所有外部插件技能由 `skills/` 单源编译为 10 项 `cutroom-*` 命名空间技能（含 `script-writer` 与 `concept-explainer`），配合 `initialize.instructions`、`cutroom_skill`（按 `#ID` 切片拉取参考手册与工程 `.cutroom/skills`）及 `node:http` 长连接防超时重发与重启自动恢复工程绑定，确保外部客户端体验与内置 Agent 一致。

[桥接协调器](../../packages/core/src/bridge/cli-bridge-coordinator.ts) · [外部 MCP 会话](../../packages/core/src/bridge/external-mcp-session.ts) · [插件编译](../../packages/core/src/bridge/external-plugin-compiler.ts) · [外部插件安装](../../packages/core/src/bridge/external-plugin-installer.ts) · [会话存储](../../packages/core/src/session-log/store.ts) · [交接读取工具](../../packages/core/src/editing/handoff-tool.ts)

模型、转写服务与关键帧授权由 Core 管理，媒体存储及配置备份见[存储布局](global-state-store.md)。

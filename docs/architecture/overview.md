# 剪辑工作区架构

> 文档状态：Active<br>
> 面向读者：开发者<br>
> 最后核验：2026-12-05<br>
> 事实源：[编辑器](../../desktop/src/renderer/src/components/editing/)、[Core operations](../../packages/core/src/api/operations.ts)、[剪辑实现](../../packages/core/src/editing/)

用户从项目首页选择工程目录。工作台按工程绑定场景、素材、预览、时间线及持久对话。渲染进程通过 preload 访问具名 Core 操作。主进程负责系统文件对话框、信任来源检查、本机播放及导出入口。

`videoProject.open` 打开工程并解析布局。手动编辑和 Agent 的剪辑工具使用相同的工程命令和修订数据。素材、片段、字幕和动效的引用以工程对象与时间范围表达。精剪在独立草稿中准备修改，经审核后交付，可保留同时发生的手动编辑。

`chat.submit` 根据已选模型进入本地宿主或官方 CLI。Codex、Claude Code、Antigravity（agy）和 Grok 均通过桥接协调器读取当前工程的 `chatSessionId`。每轮桥接从该会话的持久事件中提取用户要求、确认、待办和工程回执，附上当前工程修订。超过内联摘要长度的记录可按原始事件序号分页读取，工程内的制作方案和验收记录也可按路径分页读取。消息与操作回传至画布下方的同一工程对话。[桥接协调器](../../packages/core/src/bridge/cli-bridge-coordinator.ts) · [会话存储](../../packages/core/src/session-log/store.ts) · [交接读取工具](../../packages/core/src/editing/handoff-tool.ts)

模型、转写服务与关键帧授权由 Core 管理，媒体存储及配置备份见[存储布局](global-state-store.md)。

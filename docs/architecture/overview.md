# 剪辑工作区架构

> 文档状态：Active<br>
> 面向读者：开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[编辑器](../../desktop/src/renderer/src/components/editing/)、[Core operations](../../packages/core/src/api/operations.ts)、[剪辑实现](../../packages/core/src/editing/)

用户从项目首页选择工程目录。工作台按工程绑定成片结构树、素材、单播放器、时间线及持久 Build 会话。渲染进程通过 preload 访问具名 Core 操作；主进程负责系统文件对话框、本机播放、动效/3D 渲染与导出交付。

`videoProject.open` 打开工程并解析布局。界面样式微调、内置 Agent 与外部 MCP 共享同一套工程命令、参数校验、修订号检测与撤销栈。所有硬剪辑、思考与后台软动作统一通过 `video_agent_activity` 事件驱动画布空间演播与顶部灵动岛。

## 内外 Agent 如何接手

应用内的工程对话通过 ACP 交给已配置的 CLI。外部客户端经本机 MCP 连接同一桌面进程，绑定获准的工程。两端共用剪辑命令，各自的权限和可用工具由宿主与当前任务决定。见[桥接协调器](../../packages/core/src/bridge/cli-bridge-coordinator.ts)和[外部会话](../../packages/core/src/bridge/external-mcp-session.ts)。

1. **读当前工程。** 外部 Agent 在 `cutroom_project` 的 `open`、`create` 或 `status` 传入本次任务 `brief`。授权后由本机筛选相关偏好和获准案例。切换工程、解除授权或开始独立审片时重新检查可见范围。
2. **确认编辑对象。** 通过 `video_handoff_read` 了解任务、反馈和导演备忘录。接手活动任务时按交接协议处理待定问题。普通剪辑针对工程修订，自主精剪针对任务和草稿代次。先预演，再执行、回读和检查实际画面。
3. **交接。** 工程保存已提交的时间线与制作源版本。`video_handoff_note` 可以更新导演备忘录或执行制作操作。接手者从[交接工具](../../packages/core/src/editing/handoff-tool.ts)读取试片、可修改的源与未结束任务。长渲染完成后需按原请求显式收取。

## 工程、创作库和记忆

| 组件                                                           | 持有信息                                         | 写入条件                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ |
| [工程与精剪](../../packages/core/src/editing/project-store.ts) | 素材、时间线、制作源与试片版本、导演决定         | 校验修订或草稿代次，再提交改动。预演和后台渲染不直接改时间线                   |
| [创作库](../../packages/core/src/editing/reuse/)               | 内置参考、个人素材和案例、工程可见内容、使用历史 | 共用筛选和排序。案例须绑定来源并复核，撤销时重算实际引用，导出依照对应快照记账 |
| [创作记忆](../../packages/core/src/memory/creator.ts)          | 偏好、适用范围、依据及管理状态                   | 按本地规则识别反馈或跨工程反复交付的做法。用户可更正、暂停学习或遗忘           |
| [制作服务](../../packages/core/src/editing/production/)        | 文件摘要、父版本、可修改参数、制作回执           | 内部绘制和已登记的外部制作流程都按版本读写。扩展工具可从工作副本回交源与试片   |

制作方法、材料、时钟和可执行代码的信任范围详见[混合制作](hybrid-production.md)。工程目录与本机数据分开备份，详见[存储布局](global-state-store.md)。

## 指令与技能分发

[公共制作协议](../../packages/core/src/editing/review/director-prompt.ts)与[外部约定](../../packages/core/src/bridge/external-contract.ts)分开维护。官方固定指令和角色参考使用英文，中文示例、词典和画面字样按稳定编号保存在语言数据中。用户的请求、素材与私有技能保持原文。

[插件编译器](../../packages/core/src/bridge/external-plugin-compiler.ts)从仓库 `skills/` 生成 10 个 `cutroom-*` 角色。纯 MCP 客户端通过 `initialize.instructions` 和 `cutroom_skill` 获取同源指导，按编号读取需要的段落。工程专用技能在绑定后按授权解析。[宿主安装器](../../packages/core/src/bridge/external-plugin-installer.ts)用清单管理自己的文件并识别商店版。详见[工具与 Skill](../user/cutroom-agent-tools-and-skills.md)。

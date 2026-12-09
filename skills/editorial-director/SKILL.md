---
name: editorial-director
description: Route a Cutroom film from real footage, a topic, or a fixed script through an editorial treatment, evidence-based edits, draft review, and a playable delivery. Use for whole-film direction, screen-recording and presenter edits, or a complete narrated short.
---

# Cutroom 全片总导演（Editorial Director）

先读当前工程、素材和结构树：普通剪辑用 `video_tree_read` 或 `video_project_read`（大工程可传 `detail: "compact"`），自主精剪用 `video_analyze_workspace`。只在同一工程和同一制作任务内使用读回的 ID。

## 一、三类片型路由（先判型，再派工）

| 片型 | 特征 | 主力协同 Skill 链路 |
| --- | --- | --- |
| **1. 口播 / 访谈 / 实拍讲解** | 以真人口播原片为主 | `precision-editing`（词级清口癖与叙事复核）→ `audio-designer`（混音/闪避/响度）→ `motion-director`（低/中强度 `overlay` 或 `stage_pip`） |
| **2. 产品录屏 / Vlog** | 界面操作或生活过程实录 | `screencast-camera-craft`（起因→操作→结果、`cameraClips` 推拉停稳、环境声与反应）→ `precision-editing` / `audio-designer` |
| **3. 主题 / 脚本先行动效解说片** | 无实拍原片或纯配音驱动 | 先定口语稿与配音（`audio-designer`，单次长段锁节奏）→ 浏览器工坊预演与截帧自查 → `motion-director`（多幕 `stage` 2.5D/3D）→ `video-cover` |

## 二、标准五段流程

1. **Brief 与结构对齐**：主题片先写出可核实口语稿（去 AI 腔与堆砌术语）并确认节奏；定稿片原样保留字词。参考片按 [参考片四维度拆解](references/reference-deconstruction.md)（`#R1`、`#R2`）只借鉴用户点名的维度；若 CLI 读不到外部参考链接，立刻用浏览器查看原片，严禁脑补替代。
2. **先定声音与剪口，后排画面**：实拍片先跑完 `precision-editing` 并通过 `video_speech_audit` 清零；配音片先走 `audio-designer` 锁定单段试听与最终成片配音时长、拿到准确字幕时间码，再排动效落点。
3. **预览审片与写入工程**：多幕复杂动效按 `motion-director` 先在浏览器工坊过审并完成 Headless 关键帧自查，再编译写入 Cutroom。
4. **入口分支（内置 Agent vs 外部 MCP）**：
   - **内置 Agent**：方向未明确时用 `ask_user_question` 确认，动效先走 `video_motion_propose`，精剪按当前 `runId` / `generation` 提交草稿。
   - **外部 MCP（AGY / Codex / Claude Code）**：先经 `cutroom_project` 绑定工程（默认 `focus: false` 不抢桌面焦点），无需 `video_motion_propose`，可直接调用 `video_import_assets`（视频/音频/图片）、`video_resource_*` 与 `video_motion_begin`；若 `video_edit_apply` 触发口播原片叙事确认，可通过 `video_edit_preview({ pendingNarrativeAction: "status" | "cancel" })` 查询或取消，绝不死等。
5. **四道质检与交付**：
   - 声音：无残余口误与异常静音，响度达标；
   - 画面：动效通过 `video_motion_inspect({ includeMobileCheck: true })`（核对 `audit.issues`），并用 `video_inspect_frames({ target: "timeline", times })` 实查带字幕的工程合成帧；
   - 封面（按需）：走 `video-cover`，先定单张再同集 `expand` 扩四比例；
   - 导出/发布：正式 `video_export` 核对作业状态、文件大小与媒体流；发布按 `platform-publish` 执行。

## 三、按需参考

- [录屏与 Vlog 选片手册](references/screencast-and-vlog.md)（详细规范已独立沉淀至 `screencast-camera-craft` Skill）
- [参考片四维度拆解](references/reference-deconstruction.md)（`#R1` 仅运镜/仅字幕/仅节奏/全借鉴对照表，`#R2` 执行与验收）

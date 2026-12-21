# Cutroom AI-Native 产品与工作台设计

## 产品定位与设计哲学

Cutroom 是一款 **AI 原生视频剪辑应用**。创作者选定方向和执行 Agent，Cutroom 提供可共用的工程、专业工具、制作技能和本地创作经验。

1. **内外 Agent 共用一个工程**
   - **应用内**通过 ACP 连接已配置的 CLI Agent。具体模型与媒体能力取决于宿主和本机配置。
   - **应用外**通过标准 MCP 在桌面端授权的工程中工作。两个入口共用工程修订、导演备忘录与制作源。换一个执行者时重新读取可用工具、权限和版本。
2. **以 Agent 为核心，零繁杂视频参数干扰**：
   - 移除传统时间线轨道面板、属性参数检查器与繁杂的编码器/码率/帧率表单。
   - 创作者用自然语言引导、核定关键方向，并轻量调整动效风格、字幕预设与封面。
3. **DS-04 分层液态玻璃（`@thegw/liquidglass-vue`）+ AI 活体光效**：
   - **画布与内容层保真**：静态画布底色、导演 3 层结构树卡片与 16:9 视频视口保持高反差黑白灰中性阶与不透明（暗色曜石石墨、亮色纯净纸白），确保色彩、字幕与画面审片零失真；全端品牌标志与桌面应用图标统一采用平面「暗房光圈花」SVG 矢量体系，打开即直达工作台，无开屏视频等待。
   - **悬浮层原版 WebGL2 液态玻璃**：所有悬浮控制层（顶栏悬浮胶囊与着色主导出、中央灵动岛、画布缩放与结构透视 HUD、底部对话输入座、Takeover 决策卡、工作区初始化卡与 Modal/SettingsModal/Popover/Menu/Toast/Tooltip）统一接入原版 `@thegw/liquidglass-vue`（经由异步分包的 `LiquidGlassLayer.vue` 桥接 `GlassLayer`，保留语义 CSS 与无障碍焦点栈，`styles.css` 元素重置分层至 `@layer base`，`applyTheme` 同步 `html.dark`），并自动遵循 `prefers-reduced-transparency` / `prefers-reduced-motion`。
   - **AI 活体在场感**：彩色仅用于表达「AI 活体在场感」（电光蓝紫实时光标、卡片边框四周柔和涣散彩光、扫描光带、声波纹）与克制的局部语义角标；静止后界面回归纯粹黑白灰与清透玻璃。
4. **全程透明的持续观察感**：
   - 移除分散的 Todo 悬浮板、草稿覆盖率栏与隐藏精剪抽屉，统一为 **「顶部唯一灵动岛（Activity Island）+ 画布节点空间演播」**。
   - 无论是真实剪辑操作，还是思考、读片、听声、检索等后台软动作，都在画布对应节点与顶部灵动岛实时可视化呈现。

## 工作区剪辑面板

| 区域                 | 设计定位与核心能力                                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 项目首页             | 无开屏视频等待，打开即直达剪辑画布或最近项目；新建/切换工程集中在顶栏项目切换器，没有左侧应用导航栏。                                                                               |
| 顶栏与灵动岛         | 左侧返回首页与工程名；**中央唯一灵动岛**实时滚动当前动作、来源（内置 Agent / 外部 MCP）、进度与撤销；右侧导入、交付导出、主题与设置。                                               |
| 导演 3 层结构树      | 默认按人类视角展示「素材与大纲 → 成片总览 → 幕 / 场景卡」，场景卡内含字幕/动效/声音轻角标；展开场景仅露「动效 / 字幕 / 声音」3 子卡；底层原子片段与帧交界默认收进「结构透视」开关。 |
| 轻量样式微调         | 顶栏由「创作库」进入素材、动效、镜头和案例。对话暂选只传达参考意图。节点旁提供字幕预设和封面切换。                                                                                  |
| 单播放器与画中画     | 零重挂载单播放器，支持在总览/幕/场景 16:9 视口内悬停划帧、就地播放或脱出为可拖拽缩放的画中画窗口。                                                                                  |
| 底部工程对话与决策座 | 自然语言对话、手动 `@` 引用画布节点、方向核定 Takeover 卡（提问、叙事结构确认、方案审阅）、多模型套餐与权限选择。                                                                   |

详见[工作区布局](docs/design/layout.md)与[颜色与状态区分](docs/design/color.md)。

## 工程与双向交接语义

```text
MyEdit/
  timeline.json                   # 工程时间线，schemaVersion 2
  assets/                         # 图像、音频等素材副本，以及指向已登记视频原片的链接
  .cutroom/
    workspace.json                # projectId、chatSessionId 和时间线文件名（manifest）
    project.json                  # 工程设置、默认交付设置（含 exportSrt）、封面信息与统计摘要
    director-notes.json           # 内外 Agent 共享的工程级「导演备忘录」（目标/约束/待办）
    analysis/transcripts/         # 素材转写结果
    precision/<runId>/            # 精剪过程草稿、剪辑前快照、审片检查点与预览
    migrations/                   # v1 迁移前的工程备份
```

每个工程绑定唯一持久 Build `chatSessionId`。应用内对话（原生模型或内置 CLI）与外部 MCP 调用共享同一工程目录、同一原子 `expectedRevision` 写入锁、同一撤销栈与同一会话事件日志：

- 外部 MCP 通过 `video_handoff_read` 与只读资源 `cutroom://handoff` 读取面板近期决策与导演备忘录；
- 外部与内置 Agent 均可通过 `video_handoff_note` 更新 `.cutroom/director-notes.json`；
- 外部 MCP 的每次写入回执（`mcp/receipt`）在 Cutroom 顶部灵动岛与行动流中实时可见并支持一键撤销。[工程会话交接](docs/architecture/overview.md)

## 剪辑 Agent 与专用工具

工具定义在 `packages/core/src/editing/tools.ts`、`motion-tools.ts`、`scene3d-tools.ts`、`export-job-tool.ts`、`handoff-tool.ts` 与 `packages/core/src/platforms/tools.ts`，由 `HarnessHost.installVideoProjectTools()` 统一注册，并在内置宿主、官方 CLI 桥接与外部 `cutroom-mcp` 间共享同一套命令与校验。

| 工具组           | 代表工具                                                                                                                           | 职责与 UI 呈现                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 读取与交接       | `video_project_read`、`video_tree_read`、`video_handoff_read`、`video_handoff_note`                                                | 读取工程、结构树与双向导演备忘录；在画布触发扫描/思考脉冲。                                             |
| 结构与剪辑       | `video_structure_apply`、`video_edit_preview`、`video_edit_apply`、`video_edit_history`                                            | 原子编排章节/场景、剪辑片段、调整字幕预设与撤销；结构大改触发叙事确认卡。                               |
| 动效与 3D        | `video_motion_read`、`video_motion_begin/object/inspect/finish`、`video_scene3d_read/edit`                                         | 统一制作与微调 2.5D/3D 动效（`CSS preserve-3d` + `cm.webgl` `THREE`）并抽帧检验；在节点呈现流光绘制环。 |
| 语音、配图与封面 | `video_transcribe`、`video_speech_audit`、`video_synthesize_speech`、`video_generate_image`、`video_generate_sound`、`video_cover` | 转写、听声复检、生成配音/配图/音效与多比例封面；在节点呈现声波纹与显影画布。                            |
| 交付与开放平台   | `video_export`、`video_export_settings`、`platform_list`、`platform_publish`                                                       | 极简成片/纯音频/`.srt` 交付与开放平台注册表能力调用。                                                   |

## 动效风格与样式预设

- **统一创作库**从表达目的进入，允许按来源、手法和载体筛选。镜内运动与跨镜转场均可预览。每个镜头说明适用条件，单图取景只利用原图可见内容。用户暂选的参考随请求交给 Agent，正式制作另行校验授权和工程版本。
- **制作与积累**沿用工程内分层动效，并允许已登记的外部制作流程。案例可关联源版本与静音预览。创作记忆按任务提供偏好和案例依据，允许更正、暂停学习和遗忘。参见[剪辑预览与动效](docs/design/motion.md)和[使用说明](docs/user/creative-library.md)。
- **字幕排版预设**：提供 `简约白字 / 暖黑底卡 / 重点词高亮 / 影院双语` 四套具名预设，UI 样式浮层与 Agent `setCaptionStyle` 复用同一预设定义与撤销栈，不向用户暴露零散字号/描边表单。

## 极简视频、音频与字幕交付

顶栏交付入口收束为 **一屏极简成片交付卡**，不再展示编码器（H.264/HEVC）、帧率或码率参数表单，由引擎按画布规格自动选择最优参数：

| 交付选项           | 行为                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| 成片名称与目录     | 默认写入工程交付目录，自动避重编号；导出完成后支持「在访达中显示」。                                 |
| 交付档位（3 选 1） | `推荐成片（1080P MP4）`、`4K 超清（2160P MP4）`、`仅导出音频（MP3）`。                               |
| 附带 `.srt` 字幕   | 开启 `exportSrt` 后，在交付目录同步输出同名标准 UTF-8 `.srt` 字幕文件（UI 与 `video_export` 共用）。 |
| Cutroom 品牌片尾   | 默认开启 2 秒静音品牌片尾（`brandOutro`），可一键关闭并支持撤销。                                    |

[导出面板](desktop/src/renderer/src/components/editing/EditorExportModal.vue) · [工程默认设置](packages/core/src/editing/project-manifest.ts) · [导出预设](packages/core/src/editing/export-presets.ts) · [渲染实现](packages/core/src/editing/export.ts)

## 自主精剪

自主精剪在后台草稿中完成分析、思路确认、粗剪、试渲染审片与成片原声复检，但对外 **不再暴露“素材已读 % / 草稿代数”等工程审计栏**，所有进度、审片问题时间点、交付预览与撤销入口统一收敛到顶部灵动岛与底部方向核定卡。媒体分析默认使用本机 Whisper，按需切换阿里云 Fun-ASR。

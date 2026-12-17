# Cutroom Agent 工具与 Skill 总览

> 文档状态：Active<br>
> 面向读者：剪辑用户、Skill 作者和工具开发者<br>
> 最后核验：2026-12-17<br>
> 事实源：[工具注册与模式切换](../../packages/core/src/harness/host/host.ts)、[工程工具定义](../../packages/core/src/editing/tools.ts)、[托管 CLI 清单](../../packages/core/src/bridge/cutroom-mcp-host.ts)、[独立 MCP 会话](../../packages/core/src/bridge/external-mcp-session.ts)、[插件编译](../../packages/core/src/bridge/external-plugin-compiler.ts)、[外部插件安装](../../packages/core/src/bridge/external-plugin-installer.ts)、[内置 Skill](../../skills/)

下表列出 Cutroom 内置 Agent 使用的 **56 个视频、资源库、开放平台与抖音只读领域工具**、**4 个宿主会话工具**（合计 60 个）以及 **10 个随包制作 Skill**。每轮实际可见工具随工程状态、运行模式（普通剪辑 vs 自主精剪）与接入入口（内置 Agent / 托管 CLI / 独立 MCP）变化。

## 在工程里修改、审片和移交

1. **修改画面**。在结构树或全屏播放器里引用要改的对象，告诉 Agent 怎样改。修改直接落到工程，可撤销或重做。需要比较创意时，可以明确提出“保留原声，给开场做两种运镜供我选”。
2. **对比版本**。打开外部 Agent 提供的本机审片页。首版可单独播放，返修后默认对照改动前后的整片，旧版仍可选择。局部样片不计入整片版次。
3. **提交意见**。定位到时间点再写批注，核对版本后提交。草稿只保留在当前页面。本人观看确认、独立复审和交付授权分别记录。
4. **打包与恢复**。打开工程菜单中的「管理全部项目」，选择目标工程的打包与恢复操作。跨设备时，先把归档文件夹放在当前工程旁边，再用「打开已有归档」核验。另存副本会新建工程身份，保留历史意见。原工程可核验时，迁移会转移任务执行权。无法证明原工程已交接时，恢复的任务保持暂停。密钥、本机权限和外部运行环境需在接收设备另行配置。

外部 Agent 先用 `cutroom_project` 绑定工程。使用 `video_handoff_read` 的 `production`、`task` 和 `feedback` 视图检查版本及意见，通过 `video_handoff_note` 执行制作与归档操作，再读回结果。选择 `video_export` 的 `review` 动作生成本机审片地址，按返回地址打开即可。工作台与外部 Agent 共用工程版本和操作历史。详见[创作方向与审片约定](../../skills/editorial-director/references/direction-and-review.md)。

## 提示词与上下文真实注入通道

Cutroom 采用三层解耦结构（宿主规则 → 10 角色业务 Skill → 按需 `#ID` 工艺手册），但六类入口在运行时分属不同注入通道：

| 入口文件 / 模块                                                                                       | 实际运行时角色                                       | 注入时机与对象                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `templates/agent/persona.md`                                                                          | **静态 `system` 人格层**                             | 内置 Agent 会话启动时写入固定 system prefix（[assembler.ts](../../packages/core/src/harness/prompt/assembler.ts)）。                                                 |
| `VIDEO_EDITING_PROMPT`（`host-core.ts`）                                                              | **运行时动态上下文快照**（`order: 120`）             | 绑定视频工程时随会话上下文注入（[video-tools-installer.ts](../../packages/core/src/harness/host/video-tools-installer.ts)）。                                        |
| `templates/agent/motion/SKILL.md`                                                                     | **宿主注入动效触发指引**（`order: 122`）             | 随绑定编辑上下文注入，仅作轻量触发索引；完整动效正文仍由 `skill("motion-director")` 按需加载。                                                                       |
| `PRECISION_EDITING_PROMPT`（`precision-runtime.ts`）                                                  | **精剪运行期动态快照**（`order: 121`）               | 仅在自主精剪任务运行中注入，控制阶段门禁与草稿回读。                                                                                                                 |
| `cutroomCliTurnPrompt`（`cli-bridge-coordinator.ts`）                                                 | **托管 CLI 每轮前置指令**                            | 应用内选择 Codex / Claude Code / Antigravity CLI 时注入每轮前缀，并同步 10 个内置 Skill 到工作目录。                                                                 |
| `direct-project` / `make-topic-film`（`external-mcp-session.ts`）                                     | **独立 MCP 提示词模板**（`role: "user"`）            | 外部客户端连接 `cutroom-mcp` 并调用 `prompts/get` 时返回的用户消息模板，不直接改写外部宿主 system prompt。                                                           |
| `EXTERNAL_CUTROOM_MCP_INSTRUCTIONS`（`external-mcp-http.ts`）                                         | **独立 MCP 握手总路由**（`initialize.instructions`） | 任意外部 MCP 客户端握手即自动获得 Step 0 工程绑定契约、10 角色技能速查与 4 条防坑红线。                                                                              |
| `cutroom-*` 外部插件包 + `cutroom_skill`（`external-plugin-compiler.ts` / `external-mcp-session.ts`） | **跨宿主命名空间技能与 `#ID` 切片自举**              | 通过「设置 › 外部 Agent 插件」或官方商店把 10 套 `cutroom-*` 技能装入外部宿主；需要具体工艺配方或绑定工程 `.cutroom/skills` 时调用免绑工程只读工具 `cutroom_skill`。 |

## 按任务找入口

| 你想做什么                                 | 入口                                                                        | 从哪里确认结果                                         |
| ------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------ |
| 改一个剪口、字幕、片段音量或变速           | 普通剪辑，读取工程 → 试算 → 写入 → 回读                                     | 工程版本、对应片段或字幕字段                           |
| 看完整段素材后精剪，去口癖、留原话、对字幕 | `precision-editing`，进入自主精剪、审阅方案、分批编辑、渲染审片             | 当前草稿代次、审片问题、成片画面与原声                 |
| 做口播浮层、全屏图解或主画面加人像小窗     | `motion-director`，盘点素材、确认分镜、逐层制作、检查后提交                 | 时间线上的动效场景、对象、节拍和审片帧                 |
| 给动效补一张插画、透明道具或静帧           | `video_generate_image`，按需使用工程参考图或视频帧                          | 会话中的生成图和素材库中的素材 ID                      |
| 生成或重做视频封面                         | `video-cover` 搭配 `video_cover`                                            | 会话看单次出图，剪辑器「封面」标签查看各比例与历史版本 |
| 对齐参考响度，或把预览切到 720p            | 工程响度使用 `setMasterLoudness` 命令；设备清晰度使用 `video_project_focus` | 响度回读 LUFS 和真峰值；清晰度回读设备保存值           |

## 工具目录

### 工程、时间线、交接与音视频 · 18 个

| 工具                      | 用途                                                                                                                                                                                                                                 | 普通剪辑                 | 自主精剪运行中                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | ---------------------------------------------- |
| `video_project_read`      | 读当前工程、素材、轨道、片段、字幕、参数和版本；可指定 `measureMasterAudio` 实测混音                                                                                                                                                 | 可用                     | 可用；读草稿用 `video_analyze_workspace`       |
| `video_tree_read`         | 读取章节、分幕、时间范围及素材与动效归属。`includeMediaProcess:true` 可查生成与放置状态、失败原因和调用 ID                                                                                                                           | 可用                     | 可读草稿结构                                   |
| `video_structure_apply`   | 原子更新大纲、章节、场景和编排理由（参数为 `ops` 数组，每项以 `op` 区分）                                                                                                                                                            | 可用                     | 隐藏                                           |
| `video_import_assets`     | 把选定的本地视频、音频、图片素材登记到工程                                                                                                                                                                                           | 可用                     | 隐藏                                           |
| `video_reconnect_assets`  | 按文件指纹重连离线视频                                                                                                                                                                                                               | 可用                     | 隐藏                                           |
| `video_handoff_read`      | 用 production 读取制作版本与试拍，用 task、reviews、feedback 核对授权、审片和返修，也可搜索本工程早期对话、决策和操作回执；按 `view: "artifacts"` 按角色发现制作资料、工程谱系与输出回执；按 `documents`/`document` 读 Markdown/JSON | 可用                     | 可用                                           |
| `video_handoff_note`      | 通过 production 管理制作源和分组，用 assessment 记录审片，用 archive 打包、校验或恢复，也可写入跨端共享导演备忘录（`.cutroom/director-notes.json`），可选登记制作资料索引、工程变体谱系或校验登记旧 `导出回执.json`                  | 可用                     | 可用                                           |
| `video_edit_preview`      | 在当前工程试算一条或一批编辑命令，返回前后差异                                                                                                                                                                                       | 可用                     | 可用；试算草稿用 `video_preview_edit`          |
| `video_edit_apply`        | 向当前工程写入一条或一批编辑命令（含 `setNarrationBinding` / `retimeNarrationSegment`）                                                                                                                                              | 可用                     | 由 `video_stage_edit` 批量写草稿               |
| `video_edit_history`      | 撤销或重做本次应用运行期间的工程编辑                                                                                                                                                                                                 | 可用                     | 隐藏                                           |
| `video_project_focus`     | 定位片段、播放头或字幕，打开参数或字幕详情，试听一句字幕，设置或读取预览清晰度                                                                                                                                                       | 可用                     | 可用，可定位当前草稿                           |
| `video_transcribe`        | 转写单个素材，返回带时间的语句、可用的词级时间戳和口播缺陷候选                                                                                                                                                                       | 可用                     | 隐藏；通过精剪分析和审片流程获取语音证据       |
| `video_speech_audit`      | 检查当前时间线保留的原声，找残留口癖、重复、长停顿和字幕不一致                                                                                                                                                                       | 可用                     | 可用；审查已渲染草稿用 `video_review_draft`    |
| `video_inspect_frames`    | 从工程图片、视频源时间或合成时间线（`target: "timeline"`）取帧，供模型看图                                                                                                                                                           | 可用                     | 由精剪读片和证据工具承担                       |
| `video_synthesize_speech` | 在**当前工程内**生成配音（绝不入全局资源库；单次上限 2,000 字），返回词级时间戳、有效参数、忽略项与格式回执，落字幕时优先使用真实时序并自动绑定旁白                                                                                  | 可同步放到音轨并生成字幕 | 可先生成素材，再由 `video_stage_edit` 放入草稿 |
| `video_generate_sound`    | 通过 Seed Audio 1.5 生成音效、环境声、音轨分离或视频配音                                                                                                                                                                             | 可用                     | 可用                                           |
| `video_export`            | 导出当前工程 MP4，按作业查询、列举或取消；回读大小、时长、音视频流和 SHA-256 并写入输出指纹                                                                                                                                          | 可用                     | 查询与回读                                     |
| `video_export_settings`   | 读写工程默认导出参数，`brandOutro` 控制最终视频的 2 秒静音片尾，`exportSrt` 控制伴随字幕                                                                                                                                             | 可用                     | 可用                                           |

### 全局资源库 · 6 个

| 工具                      | 用途                                                                                  | 可用条件       |
| ------------------------- | ------------------------------------------------------------------------------------- | -------------- |
| `video_resource_search`   | 按类型（`voice` / `audio` / `image` / `video`）与关键词检索可复用资源库原件与角色音色 | 普通与精剪     |
| `video_resource_read`     | 读取资源库条目的详细元数据与云端音色绑定                                              | 普通与精剪     |
| `video_resource_use`      | 将资源库条目引入当前工程时间线/素材池                                                 | 普通与精剪     |
| `video_resource_collect`  | 从工程素材提取可复用 SFX/BGM 或 10–20s 角色音色样本入库（单次 TTS 口播不得入库）      | 普通与精剪     |
| `video_resource_remove`   | 移除资源库条目（仅内置 Agent 与托管 CLI）                                             | 普通与精剪     |
| `video_resource_generate` | 生成可复用视觉道具并归档资源库（仅内置 Agent 与托管 CLI）                             | 需生图服务就绪 |

结构剪辑先从候选时间线读取实际字幕，结合原声转写核对引入、指代、问答及结语。重排口播或删除必留段时，预演返回 `narrativeReview`，其中包含候选字幕、源段证据与删改范围。核对后以相同候选提交，由工程会话发起结构确认。普通顺剪去口误可继续直接执行。

图像或旁白生成失败后，可通过 `video_tree_read` 的 `includeMediaProcess:true` 找到失败的 `callId`。纠正参数再生成时，将这个 ID 填入 `retryOf`，同一目标的任务会保留上一次失败的原因。

普通剪辑示例：「把选中片段的原声降到 60%，加 0.2 秒淡入，改完告诉我实际值。」响度示例：「整片对齐 −18.1 LUFS，真峰值限制在 −1 dBTP，改完测一次。」片段音量属于 `updateClip`，整片响度属于 `setMasterLoudness`，两者可以分别回读。[工程工具定义](../../packages/core/src/editing/tools.ts)

### 图片与封面 · 2 个

| 工具                   | 用途                                                                                                                                                                                     | 可用条件                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `video_generate_image` | 生成插画、贴纸、背景和补充画面，自动导入工程，返回可供时间线和动效使用的素材 ID                                                                                                          | 两种模式；生图已开启，至少一个订阅提供方就绪                     |
| `video_cover`          | `get` 查看封面组和版本，`status` 返回轻量摘要与本地文件路径，`generate` 生成，`retry` / `expand` 修改或扩画幅（支持 `background: true` 后台异步），`setMain` 设为工程封面，`export` 导出 | 两种模式；生成和重试依赖生图服务，设主封面和导出需要用户明确要求 |

例如「以上一版竖封面为底，只重做 9:16，保留人物和标题」，Agent 可以指定历史版本作为修改底图。[素材生图](../../packages/core/src/editing/image-generation-tool.ts) · [封面工具](../../packages/core/src/editing/cover-tool.ts)

### 动效制作 · 12 个

| 工具                        | 用途                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `video_motion_read`         | 读实际画布、授权状态（`motionAuthorized` / `motionEnabled`）、已有场景与对象，可查原声时间锚点 |
| `video_scene3d_read`        | 读取 3D 场景的零件、相机、材质和当前参数，返修前先核对                                         |
| `video_scene3d_edit`        | 创建或修改 3D 零件、相机与动效，写入后回读实际场景                                             |
| `video_motion_part_read`    | 按场景和对象列出可编辑部件，读取 ID、角度与持续帧数                                            |
| `video_motion_part_set`     | 修改单一部件的旋转角度、持续时间或两者，回读以工程修订或草稿代次为准                           |
| `video_motion_inspect_film` | 按秒分段采样，区分主体动作、阅读停留、未覆盖和需回看的区间，按返回游标继续读取                 |
| `video_motion_propose`      | 提交分镜、合成形式、覆盖范围与逐幕素材计划                                                     |
| `video_motion_begin`        | 开始制作一个场景，指定浮层、全屏或人像小窗构图                                                 |
| `video_motion_object`       | 添加或替换一个具名对象，指定图形、图层、位置和动作节拍                                         |
| `video_motion_inspect`      | 检查构图、文字大小、小窗和字幕遮挡、静止画面及动作节拍，返回审看画面                           |
| `video_motion_finish`       | 完成提交前检查，将场景写入普通时间线或已批准的精剪草稿                                         |
| `video_motion_cancel`       | 放弃本次尚未提交的场景制作                                                                     |

动效制作不再区分多档强度，统一以 372 种风格目录、双原生 3D 引擎（`CSS preserve-3d` + `cm.webgl` `THREE`）和口播节奏为核心；覆盖范围单独指定，并始终保留工程字幕和原声。需要改变字幕样式、内容、时间或显隐时，单独提出字幕编辑要求。

上述工具适用于普通剪辑和自主精剪。动效图形可由 Agent 主动判断是否需要补图；界面文字、数据和标注可以保留为可编辑图层。[动效工具定义](../../packages/core/src/editing/motion-tools.ts)

### 自主精剪 · 12 个

| 阶段     | 工具                                                   | 用途                                                             |
| -------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| 启动     | `video_start_precision_edit`                           | 从当前会话启动整片精剪，继承用户要求、附件和引用                 |
| 分析     | `video_analyze_workspace`                              | 盘点素材、已有笔记、参考文件、草稿代次；可测草稿响度             |
| 读片     | `video_read_video`                                     | 按源时间或审片时间连续浏览，先粗看，再细看候选剪点               |
| 查证     | `video_read_evidence`                                  | 按指定时间点读取原片或渲染草稿的证据帧，可检查局部细节           |
| 素材笔记 | `video_read_source_notes`、`video_record_source_notes` | 按素材和源时间读取、记录画面、台词、可用片段与证据位置           |
| 方案     | `video_propose_treatment`                              | 提交结构、节奏、必留原话、字幕与动效方案供用户确认               |
| 原声保护 | `video_adjust_speech_anchor`                           | 用词级转写核验重录位置，校准受保护原话的干净起点                 |
| 试算     | `video_preview_edit`                                   | 对指定代次的草稿试算一批命令，比较轨道、片段、字幕和时长变化     |
| 写入     | `video_stage_edit`                                     | 按草稿代次提交粗剪、精剪或返修，支持批量命令和按保留原声生成字幕 |
| 审片     | `video_review_draft`                                   | 渲染整条草稿、复检实际输出音频，并抽查字幕对应画面               |
| 交付     | `video_finish_draft`                                   | 根据审片证据、字幕检查结果与时间点书签交付可编辑草稿             |

第一个工具从普通会话启动精剪，其余 11 个用于已运行的任务。「完全权限」保留剪法确认。「完全托管」由 Agent 根据要求决定剪法、渲染并复核，成功交付后自动采用审过的版本。点「成片总览」打开「新成片」，可播放交付视频或选择「恢复开工前版本」。[精剪工具](../../packages/core/src/editing/precision-tools.ts) · [交付与恢复](../../packages/core/src/editing/edit-run.ts)

### 抖音只读 · 3 个

| 工具                | 用途                                                                           |
| ------------------- | ------------------------------------------------------------------------------ |
| `douyin_video_list` | 查询本人抖音已发布作品，默认五条；返回标题、作品 ID 和续页游标，时间单位为毫秒 |
| `douyin_video_text` | 用作品 ID 读取抖音作品文本；`text` 为 `null` 表示平台未返回文本                |
| `douyin_favorites`  | 查询授权账号的抖音收藏，默认五条；时间单位为微秒，按返回游标续页               |

以上工具只读，不会发帖、上传或修改账号内容；需要本人扫码登录 `douyin-open-cli` 后才可用。[抖音工具](../../packages/core/src/douyin/tools.ts)

### 开放平台 · 2 个

| 工具               | 用途                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `platform_list`    | 列出已注册平台及其本机授权状态、CLI 版本、更新检查结果和 `capabilities`；发布前先读取                   |
| `platform_publish` | 用通用 `video_export` 的本地成片调用平台发布；平台没有发布命令时返回 `unavailable=true`，不伪造上传回执 |

抖音当前只开放只读查询，`platform_list` 会返回 `capabilities.publish=false`。平台发布 Skill 会先检查授权，再让 Agent 用通用 `video_export` 出片；需要手动发布时把成片路径与文案交给用户。[平台工具](../../packages/core/src/platforms/tools.ts) · [发布 Skill](../../skills/platform-publish/SKILL.md)

### 会话辅助 · 4 个

| 工具                | 用途                                                                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ask_user_question` | 以提问卡确认剪法、素材范围、动效形式或其他需要用户决定的事项                                                                                                     |
| `todo_write`        | 更新剪辑步骤、当前进度和整体思路                                                                                                                                 |
| `skill`             | 加载指定 Skill；可按参考文件和条目编号读取内置 Skill 手册（独立外部 MCP 对应免绑工程只读工具 `cutroom_skill`，同时支持 `cutroom-` 别名与工程 `.cutroom/skills`） |
| `web_search`        | 通过 DeepSeek Search 搜索网络；网络搜索开关已打开且有可用密钥时才显示                                                                                            |

## 时间线命令

同一套命令供普通剪辑的试算、写入和自主精剪的批量试算、写入使用。命令是工具的参数，数量单独统计。

| 对象           | 命令                                                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 片段与剪口     | `addClip`、`trimClip`、`splitClip`、`moveClip`、`updateClip`、`deleteClip`、`replaceClipRanges`、`cutSourceRanges`、`rippleDeleteRange`、`assembleRoughCut` |
| 轨道           | `addTrack`、`removeTrack`                                                                                                                                   |
| 字幕           | `addSubtitle`、`updateSubtitle`、`deleteSubtitle`、`replaceSubtitles`、`setCaptionStyle`                                                                    |
| 画布与整片声音 | `updateCanvas`、`setMasterLoudness`                                                                                                                         |
| 镜头           | `addCameraClip`、`updateCameraClip`、`deleteCameraClip`、`convertLegacyZoom`                                                                                |
| 画面标注       | `addAnnotation`、`updateAnnotation`、`deleteAnnotation`                                                                                                     |
| 已有动效       | `setMotionAnchor`、`moveMotionScene`、`trimMotionScene`、`splitMotionScene`、`updateMotionPip`、`setMotionPart`、`deleteMotionObject`、`deleteMotionScene`  |

镜头可绑定主画面、单个视频片段或场景的人物小窗。先读取目标 ID 和时段，修改后回读焦点、倍率或窗口构图。旧工程的局部放大沿用原 ID。

其中 `cutSourceRanges` 使用原素材时间，适合批量清除口播瑕疵；`rippleDeleteRange` 使用时间线时间，影响该区间跨轨内容。新动效场景通过逐对象制作和审片后提交。[命令定义](../../packages/core/src/editing/types.ts) · [Agent 命令筛选](../../packages/core/src/editing/agent-edit-commands.ts)

## 内置 Skill · 10 个制作角色

| Skill                                                                  | 使用场景                               | 内含经验或能力边界                                                                                                                                                   |
| ---------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [script-writer](../../skills/script-writer/SKILL.md)                   | 话题写稿、开头比选与逐段制作稿         | 比较至少三个开头钩子，同步产出纯口播稿与导演制作稿双视图，支持锁定原话与局部改稿差异标注                                                                             |
| [concept-explainer](../../skills/concept-explainer/SKILL.md)           | 复杂概念拆解、误解纠偏与因果演示       | 识别受众误解并按真实语音窗口分级，把复杂机制拆成可验证的因果实验、对比锚点与清晰 payoff                                                                              |
| [editorial-director](../../skills/editorial-director/SKILL.md)         | 整片导演、开场钩子、节奏与参考片拆解   | 按口播/录屏/Vlog/动效解说四类片型统筹 10 角色链路，3 秒钩子与 3–5 秒视听呼吸，按四维度拆解参考片且不串改未指定维度                                                   |
| [precision-editing](../../skills/precision-editing/SKILL.md)           | 口播粗剪、精剪、返修与叙事连贯         | 词级定位 5 类口播瑕疵（语气词/改口/重复/卡顿/长停顿），原子 `cutSourceRanges` 批剪与强制 `video_speech_audit` 清零，严禁倒序跳接与借字拼句                           |
| [subtitle-craft](../../skills/subtitle-craft/SKILL.md)                 | 字幕断句、中英排版、高亮与 `.srt` 交付 | ASR 热词与同音纠错、14–18 字语义断行、按源时间计算 `highlight.words` 定点改词、多画幅安全区与预设样式覆盖                                                            |
| [camera-and-transitions](../../skills/camera-and-transitions/SKILL.md) | 景别/B-roll、J/L-cut、录屏与 Vlog 运镜 | 录屏「起因→操作→结果」与 `cameraClips` 推拉停稳、Vlog 环境声与反应镜头、B-roll 切入与 `stage_pip` 人物小窗编排                                                       |
| [motion-director](../../skills/motion-director/SKILL.md)               | 设计、制作、修改和审看 2.5D/3D 动效    | 浮层、全屏舞台与人像小窗；含视觉红线、多画幅分级审计、按需检索风格索引与核心工艺手册                                                                                 |
| [audio-designer](../../skills/audio-designer/SKILL.md)                 | 配音、音色复刻、音效、混音与响度       | 双云 2026 指定 TTS（豆包复刻 2.0 / 阿里 Qwen-Audio-3.1-TTS-Plus）、显式单位参数与真实词级时序闭环、Seed Audio 1.5 边界、**单次配音绝不入全局资源库**、闪避与响度闭环 |
| [video-cover](../../skills/video-cover/SKILL.md)                       | 生成、扩比例、改版与整理封面           | 7 套高点击风格矩阵、16:9 主图先行再同集 `expand` 扩四比例、真实 Logo/人像参考隔离、文字白名单与像素复核                                                              |
| [platform-publish](../../skills/platform-publish/SKILL.md)             | 检查授权、出片与平台发布编排           | 先读 `platform_list` 授权与能力边界，统一走通用 `video_export` 出片；覆盖 B 站/YouTube/小红书/抖音预检，无发布能力时如实返回 `unavailable`                           |

例如问 Cutroom Agent“怎么把品牌 Logo 做成不穿模的 3D 立体雕塑”，它可以查阅[3D 与 Logo 规范](../../skills/motion-director/references/craft-3d-and-logos.md)，给出 20 层 SVG 挤出与离线内联方案；问“镜头切换和 1080p 运镜范式”则查[原生 1080p 镜头范式](../../skills/motion-director/references/motion-patterns-1080p.md)。完整红线、风格索引与参考手册见[动效导演规范](../../skills/motion-director/SKILL.md)。

工程可以追加自己的 Skill，加载优先级为工程 `.cutroom/skills`、用户 Skill 目录、应用内置目录。另有一份随工程剪辑上下文注入的[动效触发指南](../../templates/agent/motion/SKILL.md)，供 Agent 决定何时加载导演 Skill，未列入内置 Skill 清单。[加载规则](../../packages/core/src/skills/file-loader.ts)

## 三大接入入口能力矩阵（内置 Agent · 托管 CLI · 独立 MCP）

不同入口暴露的工具清单与工作流边界并不相同，执行时须严格以各自入口实际暴露的工具与宿主门禁为准：

| 维度                   | 内置 Agent（59 工具）                                                                                                                                                                     | 托管 CLI（`cli-bridge`，57 工具）                                                   | 独立外部 MCP（`cutroom-mcp`，35 工具）                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **工程选择与绑定**     | 绑定当前工程会话                                                                                                                                                                          | 绑定当前工程会话                                                                    | 通过 `cutroom_project`（`list`/`open`/`create`/`status`，默认 `focus: false`，返回 `key` 与工程 `projectSkills`；重启自动恢复绑定）                                                             |
| **Skill 加载来源**     | 工程 `.cutroom/skills` > 用户 `<stateRoot>/skills` > 内置 `skills/`（`skill` 工具返回来源与摘要）                                                                                         | 自动同步 10 个内置 Skill 到 `.agents/skills` / `.claude/skills`（每轮注入前置指令） | 双轨同源：通过「设置 › 外部 Agent 插件」或商店插件包获得 10 个 `cutroom-*` 技能，并可通过 `initialize.instructions` + `cutroom_skill` 按 `#ID` 切片拉取参考手册及动态继承工程 `.cutroom/skills` |
| **整片自主精剪**       | 支持（单工具调用 `video_start_precision_edit` 启动 12 项精剪流程）                                                                                                                        | 支持（与内置 Agent 相同 12 项精剪工具）                                             | 不开放精剪草稿流程；统一走 `video_project_read` + `video_transcribe` + `video_edit_preview` / `video_edit_apply` + `video_speech_audit`                                                         |
| **动效制作路径**       | `video_motion_read` → `video_motion_propose` → `video_motion_begin` + `video_motion_object` → `video_motion_inspect` → `video_motion_finish`（含 `video_motion_part_*` / `inspect_film`） | 与内置 Agent 相同                                                                   | 直接事务：`video_motion_read` → `video_motion_begin` + `video_motion_object` → `video_motion_inspect` → `video_motion_finish` / `cancel`（不含 `propose` / `part_*` / `inspect_film`）          |
| **离线素材重连**       | 支持 `video_reconnect_assets`                                                                                                                                                             | 支持 `video_reconnect_assets`                                                       | 不含 `video_reconnect_assets`；使用 `video_import_assets` 导入本地媒体，或在应用内重连后经 `video_handoff_read` 续接                                                                            |
| **抖音只读与会话交互** | 含 `douyin_*`、`todo_write`、`ask_user_question`、`skill`、`web_search`                                                                                                                   | 含 `douyin_*`、`todo_write`、`ask_user_question`（不含 `skill`、`web_search`）      | 故意隔离个人 `douyin_*` 与 `todo_write` / `ask_user_question`；通过 `video_handoff_read` / `video_handoff_note` 与应用内双向交接                                                                |

参考事实源：[托管 CLI 清单](../../packages/core/src/bridge/cutroom-mcp-host.ts) · [独立 MCP 会话](../../packages/core/src/bridge/external-mcp-session.ts) · [交接历史](../../packages/core/src/bridge/handoff-history.ts)

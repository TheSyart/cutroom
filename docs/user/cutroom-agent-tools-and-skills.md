# Cutroom Agent 工具与 Skill 总览

> 文档状态：Active<br>
> 面向读者：剪辑用户、Skill 作者和工具开发者<br>
> 最后核验：2026-11-30<br>
> 事实源：[工具注册与模式切换](../../packages/core/src/harness/host/host.ts)、[内置 Skill](../../skills/)

Cutroom 剪辑会话跨模式共有 **38 个工具名**，其中 33 个为视频专用工具，5 个为会话辅助工具。应用内置 **4 个 Skill**。工具负责执行和返回结果，Skill 告诉 Agent 何时使用工具、如何判断结果。下表的数量按工具名去重，一次模型请求只会收到当前模式和配置允许的子集。

## 按任务找入口

| 你想做什么 | 入口 | 从哪里确认结果 |
|---|---|---|
| 改一个剪口、字幕、片段音量或变速 | 普通剪辑，读取工程 → 试算 → 写入 → 回读 | 工程版本、对应片段或字幕字段 |
| 看完整段素材后精剪，去口癖、留原话、对字幕 | `precision-editing`，进入自主精剪、审阅方案、分批编辑、渲染审片 | 当前草稿代次、审片问题、成片画面与原声 |
| 做口播浮层、全屏图解或主画面加人像小窗 | `motion-director`，盘点素材、确认分镜、逐层制作、检查后提交 | 时间线上的动效场景、对象、节拍和审片帧 |
| 给动效补一张插画、透明道具或静帧 | `video_generate_image`，按需使用工程参考图或视频帧 | 会话中的生成图和素材库中的素材 ID |
| 生成或重做视频封面 | `video-cover` 搭配 `video_cover` | 会话看单次出图，剪辑器「封面」标签查看各比例与历史版本 |
| 对齐参考响度，或把预览切到 720p | 工程响度使用 `setMasterLoudness` 命令；设备清晰度使用 `video_project_focus` | 响度回读 LUFS 和真峰值；清晰度回读设备保存值 |

## 工具目录

### 工程、时间线与音视频 · 10 个

| 工具 | 用途 | 普通剪辑 | 自主精剪运行中 |
|---|---|---|---|
| `video_project_read` | 读当前工程、素材、轨道、片段、字幕、参数和版本；可指定 `measureMasterAudio` 实测混音 | 可用 | 可用；读草稿用 `video_analyze_workspace` |
| `video_edit_preview` | 在当前工程试算一条编辑命令，返回前后差异 | 可用 | 可用；试算草稿用 `video_preview_edit` |
| `video_edit_apply` | 向当前工程写入一条编辑命令 | 可用 | 由 `video_stage_edit` 批量写草稿 |
| `video_edit_history` | 撤销或重做本次应用运行期间的工程编辑 | 可用 | 隐藏 |
| `video_project_focus` | 定位片段、播放头或字幕，打开参数或字幕详情，试听一句字幕，设置或读取预览清晰度 | 可用 | 可用，可定位当前草稿 |
| `video_transcribe` | 转写单个素材，返回带时间的语句、可用的词级时间戳和口播缺陷候选 | 可用 | 隐藏；通过精剪分析和审片流程获取语音证据 |
| `video_speech_audit` | 检查当前时间线保留的原声，找残留口癖、重复、长停顿和字幕不一致 | 可用 | 可用；审查已渲染草稿用 `video_review_draft` |
| `video_inspect_frames` | 从工程图片或视频指定源时间取帧，供模型看图 | 可用 | 由精剪读片和证据工具承担 |
| `video_synthesize_speech` | 生成旁白、导入工程，可放到音轨并生成同步字幕 | 可用 | 隐藏 |
| `video_export_settings` | 读写工程默认导出参数，`brandOutro` 控制最终视频的 2 秒静音片尾。可在写入后独立回读 | 可用 | 可用，计划模式只读 |

结构剪辑先从候选时间线读取实际字幕，结合原声转写核对引入、指代、问答及结语。重排口播或删除必留段时，预演返回 `narrativeReview`，其中包含候选字幕、源段证据与删改范围。核对后以相同候选提交，由工程会话发起结构确认。普通顺剪去口误可继续直接执行。

普通剪辑示例：「把选中片段的原声降到 60%，加 0.2 秒淡入，改完告诉我实际值。」响度示例：「整片对齐 −18.1 LUFS，真峰值限制在 −1 dBTP，改完测一次。」片段音量属于 `updateClip`，整片响度属于 `setMasterLoudness`，两者可以分别回读。[工程工具定义](../../packages/core/src/editing/tools.ts)

### 图片与封面 · 2 个

| 工具 | 用途 | 可用条件 |
|---|---|---|
| `video_generate_image` | 生成插画、贴纸、背景和补充画面，自动导入工程，返回可供时间线和动效使用的素材 ID | 两种模式；生图已开启，至少一个订阅提供方就绪 |
| `video_cover` | `get` 查看封面组和版本，`generate` 生成，`retry` 修改指定版本或比例，`setMain` 设为工程封面，`export` 导出 | 两种模式；生成和重试依赖生图服务，设主封面和导出需要用户明确要求 |

例如「以上一版竖封面为底，只重做 9:16，保留人物和标题」，Agent 可以指定历史版本作为修改底图。[素材生图](../../packages/core/src/editing/image-generation-tool.ts) · [封面工具](../../packages/core/src/editing/cover-tool.ts)

### 动效制作 · 9 个

| 工具 | 用途 |
|---|---|
| `video_motion_read` | 读实际画布、授权状态、已有场景与对象，可查原声时间锚点 |
| `video_motion_set_intensity` | 设置工程动效强度（无、低、中、高），返回生效值；切档只控制后续动效制作与指定返修 |
| `video_motion_inspect_film` | 按秒分段采样，区分主体动作、阅读停留、未覆盖和需回看的区间，按返回游标继续读取 |
| `video_motion_propose` | 提交分镜、合成形式、覆盖范围与逐幕素材计划 |
| `video_motion_begin` | 开始制作一个场景，指定浮层、全屏或人像小窗构图 |
| `video_motion_object` | 添加或替换一个具名对象，指定图形、图层、位置和动作节拍 |
| `video_motion_inspect` | 检查构图、文字大小、小窗和字幕遮挡、静止画面及动作节拍，返回审看画面 |
| `video_motion_finish` | 完成提交前检查，将场景写入普通时间线或已批准的精剪草稿 |
| `video_motion_cancel` | 放弃本次尚未提交的场景制作 |

四档控制动效本身的表现程度。无档保留已有画面；低档用局部动作引导注意；中档用主体的变化解释一个过程或关系；高档编排主体、构图与节奏，动作之间有铺垫、重音、交接和停留。覆盖范围单独指定，全片可以使用低档，只有片头五秒也可以使用高档。各档沿用工程字幕和原声。需要改变字幕样式、内容、时间或显隐时，单独提出字幕编辑要求。

上述工具适用于普通剪辑和自主精剪。动效图形可由 Agent 主动判断是否需要补图；界面文字、数据和标注可以保留为可编辑图层。[动效工具定义](../../packages/core/src/editing/motion-tools.ts)

### 自主精剪 · 12 个

| 阶段 | 工具 | 用途 |
|---|---|---|
| 启动 | `video_start_precision_edit` | 从当前会话启动整片精剪，继承用户要求、附件和引用 |
| 分析 | `video_analyze_workspace` | 盘点素材、已有笔记、参考文件、草稿代次；可测草稿响度 |
| 读片 | `video_read_video` | 按源时间或审片时间连续浏览，先粗看，再细看候选剪点 |
| 查证 | `video_read_evidence` | 按指定时间点读取原片或渲染草稿的证据帧，可检查局部细节 |
| 素材笔记 | `video_read_source_notes`、`video_record_source_notes` | 按素材和源时间读取、记录画面、台词、可用片段与证据位置 |
| 方案 | `video_propose_treatment` | 提交结构、节奏、必留原话、字幕与动效方案供用户确认 |
| 原声保护 | `video_adjust_speech_anchor` | 用词级转写核验重录位置，校准受保护原话的干净起点 |
| 试算 | `video_preview_edit` | 对指定代次的草稿试算一批命令，比较轨道、片段、字幕和时长变化 |
| 写入 | `video_stage_edit` | 按草稿代次提交粗剪、精剪或返修，支持批量命令和按保留原声生成字幕 |
| 审片 | `video_review_draft` | 渲染整条草稿、复检实际输出音频，并抽查字幕对应画面 |
| 交付 | `video_finish_draft` | 根据审片证据、字幕检查结果与时间点书签交付可编辑草稿 |

第一个工具是普通会话进入自主精剪的入口，其余 11 个服务于运行中的精剪任务。计划阶段先理解素材并确认方案，草稿写入、审片和交付随任务状态开放。最后一步交付可编辑时间线；成品 MP4 从剪辑器导出。[精剪工具定义](../../packages/core/src/editing/precision-tools.ts) · [模式控制](../../packages/core/src/harness/host/host.ts)

### 会话辅助 · 5 个

| 工具 | 用途 |
|---|---|
| `ask_user_question` | 以提问卡确认剪法、素材范围、动效形式或其他需要用户决定的事项 |
| `todo_write` | 更新剪辑步骤、当前进度和整体思路 |
| `skill` | 加载指定 Skill；可按参考文件和条目编号读取动效配方 |
| `exit_plan_mode` | 提交普通计划供用户审阅，获批后退出计划模式；自主精剪使用自己的方案工具 |
| `web_search` | 通过 DeepSeek Search 搜索网络；网络搜索开关已打开且有可用密钥时才显示 |

## 时间线命令

同一套命令供普通剪辑的试算、写入和自主精剪的批量试算、写入使用。命令是工具的参数，数量单独统计。

| 对象 | 命令 |
|---|---|
| 片段与剪口 | `addClip`、`trimClip`、`splitClip`、`moveClip`、`updateClip`、`deleteClip`、`replaceClipRanges`、`cutSourceRanges`、`rippleDeleteRange`、`assembleRoughCut` |
| 轨道 | `addTrack`、`removeTrack` |
| 字幕 | `addSubtitle`、`updateSubtitle`、`deleteSubtitle`、`replaceSubtitles`、`setCaptionStyle` |
| 画布与整片声音 | `updateCanvas`、`setMasterLoudness` |
| 镜头 | `addCameraClip`、`updateCameraClip`、`deleteCameraClip`、`convertLegacyZoom` |
| 画面标注 | `addAnnotation`、`updateAnnotation`、`deleteAnnotation` |
| 已有动效 | `setMotionAnchor`、`moveMotionScene`、`trimMotionScene`、`splitMotionScene`、`updateMotionPip`、`deleteMotionObject`、`deleteMotionScene` |

镜头可绑定主画面、单个视频片段或场景的人物小窗。先读取目标 ID 和时段，修改后回读焦点、倍率或窗口构图。旧工程的局部放大沿用原 ID。

其中 `cutSourceRanges` 使用原素材时间，适合批量清除口播瑕疵；`rippleDeleteRange` 使用时间线时间，影响该区间跨轨内容。新动效场景通过逐对象制作和审片后提交。[命令定义](../../packages/core/src/editing/types.ts) · [Agent 命令筛选](../../packages/core/src/editing/agent-edit-commands.ts)

## 内置 Skill · 4 个

| Skill | 使用场景 | 内含经验或能力边界 |
|---|---|---|
| [precision-editing](../../skills/precision-editing/SKILL.md) | 口播粗剪、精剪、返修、按原声整理字幕 | 词级定位口癖、改口、重复、卡顿和长停顿；先剪原声，再核对字幕、节奏和保护段 |
| [motion-director](../../skills/motion-director/SKILL.md) | 设计、制作、修改和审看动效 | 浮层、全屏图解、人像小窗；包含 Motion Explainer 的 24 条镜头配方和 24 条图形配方，覆盖镜头运动、拍摄与时间、剪辑与转场、图形入场、速度与材质纵深、转场与强调六组 |
| [video-cover](../../skills/video-cover/SKILL.md) | 生成、改版、整理封面 | 默认分别构图 16:9、9:16、4:3、3:4；支持指定单一比例、精确标题、人物与风格参考、历史版本重做 |
| [skill-creator](../../skills/skill-creator/SKILL.md) | 编写和校验 Skill 的结构与说明 | 随包提供编写指南。指南提到的 `skill_manage` 未进入剪辑会话工具白名单，不能据此推断剪辑 Agent 能直接安装 Skill |

工程可以追加自己的 Skill，加载优先级为工程 `.cutroom/skills`、用户 Skill 目录、应用内置目录。另有一份随工程剪辑上下文注入的[动效触发指南](../../templates/agent/motion/SKILL.md)，供 Agent 决定何时加载导演 Skill，未列为第五个内置 Skill。[加载规则](../../packages/core/src/skills/file-loader.ts)

## 外部 CLI 可以用哪些

经 Cutroom MCP 桥接的外部 CLI 有 **18 个白名单工具**：上表中列入桥接清单的 9 个工程与音视频工具、7 个动效工具，以及 `todo_write`、`ask_user_question`。桥接按当前会话可见工具再取交集。封面、生图、Skill 加载、网络搜索和自主精剪草稿流程使用 Cutroom 内置 Agent。[MCP 白名单](../../packages/core/src/bridge/cutroom-mcp-host.ts)

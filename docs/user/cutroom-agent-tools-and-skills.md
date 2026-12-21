# Cutroom Agent 工具与 Skill 总览

> 文档状态：Active<br>
> 面向读者：剪辑用户、Skill 作者和工具开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[工具注册与模式切换](../../packages/core/src/harness/host/host.ts)、[工程工具定义](../../packages/core/src/editing/tools.ts)、[托管 CLI 清单](../../packages/core/src/bridge/cutroom-mcp-host.ts)、[独立 MCP 会话](../../packages/core/src/bridge/external-mcp-session.ts)、[插件编译](../../packages/core/src/bridge/external-plugin-compiler.ts)、[外部插件安装](../../packages/core/src/bridge/external-plugin-installer.ts)、[内置 Skill](../../skills/)

本页覆盖工程内剪辑、应用内 ACP 连接与独立 MCP 客户端。10 个制作角色共用同一份源文件。能否执行具体操作取决于当前连接、工程授权、任务和已配置服务。

## 在工程里修改、审片和移交

1. **修改画面**。在结构树或全屏播放器里引用要改的对象，告诉 Agent 怎样改。修改直接落到工程，可撤销或重做。需要比较创意时，可以明确提出“保留原声，给开场做两种运镜供我选”。
2. **对比版本**。打开外部 Agent 提供的本机审片页。首版可单独播放，返修后默认对照改动前后的整片，旧版仍可选择。局部样片不计入整片版次。
3. **提交意见**。定位到时间点再写批注，核对版本后提交。草稿只保留在当前页面。本人观看确认、独立复审和交付授权分别记录。
4. **打包与恢复**。打开工程菜单中的「管理全部项目」，选择目标工程的打包与恢复操作。跨设备时，先把归档文件夹放在当前工程旁边，再用「打开已有归档」核验。另存副本会新建工程身份，保留历史意见。原工程可核验时，迁移会转移任务执行权。无法证明原工程已交接时，恢复的任务保持暂停。密钥、本机权限和外部运行环境需在接收设备另行配置。

外部 Agent 先用 `cutroom_project` 绑定工程。使用 `video_handoff_read` 的 `production`、`task` 和 `feedback` 视图检查版本及意见，通过 `video_handoff_note` 执行制作与归档操作，再读回结果。选择 `video_export` 的 `review` 动作生成本机审片地址，按返回地址打开即可。工作台与外部 Agent 共用工程版本和操作历史。详见[创作方向与审片约定](../../skills/editorial-director/references/direction-and-review.md)。

## 各入口如何取得制作指导

公共协议规定读取工程、检索创作库、改写、回看和收纳的时机。角色 Skill 给出专业判断，再按编号读取具体工艺。官方固定指令使用英文。中文示例、发音、口误词形和画面字样另存为语言数据。用户原话与自有技能沿用原文。

| 入口       | 如何取得上下文                                                                                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 应用内对话 | [ACP 协调器](../../packages/core/src/bridge/cli-bridge-coordinator.ts) 为当前轮组合任务、固定指导和相关创作记忆。官方技能同步到受管理的工作目录                                     |
| 自主精剪   | [精剪指令](../../packages/core/src/editing/precision/instructions.ts) 结合任务与草稿代次，写入草稿后通过原有审片和交付流程检查                                                      |
| 外部 MCP   | [握手说明](../../packages/core/src/bridge/external-mcp-http.ts) 给出可用约定。通过 `cutroom_skill` 读取官方角色，绑定后也可读取相应工程的私有技能。客户端请求的提示模板作为消息返回 |
| 已安装插件 | [编译器](../../packages/core/src/bridge/external-plugin-compiler.ts) 从仓库生成带 `cutroom-` 前缀的同源角色与参考文件                                                               |
| 独立审片   | [审片指令](../../packages/core/src/editing/production/review-instructions.ts) 限定所审对象和证据，不注入创作者偏好                                                                  |

外部执行者在 `cutroom_project` 的 `open`、`create` 或 `status` 中附上本次请求 `brief`。获得编辑授权后可以得到相关偏好与允许查看的案例引用。会话切换时按新任务重读。当次要求优先。

## 按任务找入口

| 你想做什么                                 | 入口                                                                                                          | 从哪里确认结果                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 比较同一次评测的原片与新数据               | 从创作库读 EV1、EV2 和案例，再读取 [P1 与 P2](../../skills/motion-director/references/hybrid-production.md)   | 核对实际制作源版本、试片、新结论、声音和字幕           |
| 让观众看清 55 分                           | 按目的和载体检索 [CAM02、CAM16、CAM17、CAM18](../../skills/camera-and-transitions/references/shot-library.md) | 比较真实机位、截图取景、分层强调、前后镜头交接         |
| 只改一句语气                               | 按 [N1 至 N4](../../skills/audio-designer/references/narration.md) 先听原录音，区分语气、读音和停顿问题       | 原词、音色、相邻录音、字幕、重音和两侧接缝             |
| 改一个剪口、字幕、片段音量或变速           | 普通剪辑，读取工程 → 试算 → 写入 → 回读                                                                       | 工程版本、对应片段或字幕字段                           |
| 看完整段素材后精剪，去口癖、留原话、对字幕 | `precision-editing`，进入自主精剪、审阅方案、分批编辑、渲染审片                                               | 当前草稿代次、审片问题、成片画面与原声                 |
| 做口播浮层、全屏图解或主画面加人像小窗     | `motion-director`，盘点素材、确认分镜、逐层制作、检查后提交                                                   | 时间线上的动效场景、对象、节拍和审片帧                 |
| 给动效补一张插画、透明道具或静帧           | `video_generate_image`，按需使用工程参考图或视频帧                                                            | 会话中的生成图和素材库中的素材 ID                      |
| 生成或重做视频封面                         | `video-cover` 搭配 `video_cover`                                                                              | 会话看单次出图，剪辑器「封面」标签查看各比例与历史版本 |
| 对齐参考响度，或把预览切到 720p            | 工程响度使用 `setMasterLoudness` 命令；设备清晰度使用 `video_project_focus`                                   | 响度回读 LUFS 和真峰值；清晰度回读设备保存值           |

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

### 创作库与个人素材

| 工具                      | 用途                                                                                                                                         | 可用条件       |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `video_resource_search`   | 用 `mode=discover` 按表达目的、来源和载体检索素材、动效、镜头或案例。原有按媒体类型的检索仍可用                                              | 普通与精剪     |
| `video_resource_read`     | 用 `detail` 读取已检索条目的版本、适用范围与可用动作，用 `usage` 读取当前工程使用情况。可查素材详情和音色绑定                                | 普通与精剪     |
| `video_resource_use`      | 把可用原件引入工程或按授权准备可直接使用的内容。仅供改写的参考必须由 Agent 按本期素材重做                                                    | 普通与精剪     |
| `video_resource_collect`  | 复核原件与候选，提取合适的声音素材或角色音色。用 `pilotId`、`review`、`caseStudy` 收纳有独立复核依据的案例，包含优质备选。单次口播留在工程内 | 普通与精剪     |
| `video_resource_remove`   | 移除资源库条目（仅内置 Agent 与托管 CLI）                                                                                                    | 普通与精剪     |
| `video_resource_generate` | 生成可复用视觉道具并归档资源库（仅内置 Agent 与托管 CLI）                                                                                    | 需生图服务就绪 |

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

工程以动效授权和本次制作范围为准。内部分层绘制支持 CSS 立体图层和 WebGL，复杂制作可走[外部渲染、验收与回接](../architecture/hybrid-production.md)。更改字幕、音色或原声前检查本次授权。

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

| Skill                                                                  | 使用场景                               | 内含经验或能力边界                                                                                                                                         |
| ---------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [script-writer](../../skills/script-writer/SKILL.md)                   | 话题写稿、开头比选与逐段制作稿         | 比较至少三个开头钩子，同步产出纯口播稿与导演制作稿双视图，支持锁定原话与局部改稿差异标注                                                                   |
| [concept-explainer](../../skills/concept-explainer/SKILL.md)           | 复杂概念拆解、误解纠偏与因果演示       | 识别受众误解并按真实语音窗口分级，把复杂机制拆成可验证的因果实验、对比锚点与清晰 payoff                                                                    |
| [editorial-director](../../skills/editorial-director/SKILL.md)         | 整片导演、开场钩子、节奏与参考片拆解   | 按口播/录屏/Vlog/动效解说四类片型统筹 10 角色链路，3 秒钩子与 3–5 秒视听呼吸，按四维度拆解参考片且不串改未指定维度                                         |
| [precision-editing](../../skills/precision-editing/SKILL.md)           | 口播粗剪、精剪、返修与叙事连贯         | 词级定位 5 类口播瑕疵（语气词/改口/重复/卡顿/长停顿），原子 `cutSourceRanges` 批剪与强制 `video_speech_audit` 清零，严禁倒序跳接与借字拼句                 |
| [subtitle-craft](../../skills/subtitle-craft/SKILL.md)                 | 字幕断句、中英排版、高亮与 `.srt` 交付 | ASR 热词与同音纠错、14–18 字语义断行、按源时间计算 `highlight.words` 定点改词、多画幅安全区与预设样式覆盖                                                  |
| [camera-and-transitions](../../skills/camera-and-transitions/SKILL.md) | 镜内拍法、平面取景、转场与声音接力     | 按主体、载体、运动方向和前后镜头关系选用方法                                                                                                               |
| [motion-director](../../skills/motion-director/SKILL.md)               | 内部绘制与混合制作                     | 按表达目的选择原生图层或外部流程，核对源版本与投影，回接后检查画面、声音和参考来源                                                                         |
| [audio-designer](../../skills/audio-designer/SKILL.md)                 | 配音、音色、音效、混音与响度           | 先设计语气与重音。生成一版后原速听辨，优先针对问题句修正，保留词时间、绑定与相邻录音                                                                       |
| [video-cover](../../skills/video-cover/SKILL.md)                       | 生成、扩比例、改版与整理封面           | 专注电影感真人科技风（5 大视觉支柱 × 3 大构图母型，出镜人物由用户指定）、16:9 主图先行再同集 `expand` 扩全比例、官方 Logo 几何与逐字白名单及像素双尺度复核 |
| [platform-publish](../../skills/platform-publish/SKILL.md)             | 检查授权、出片与平台发布编排           | 先读 `platform_list` 授权与能力边界，统一走通用 `video_export` 出片；覆盖 B 站/YouTube/小红书/抖音预检，无发布能力时如实返回 `unavailable`                 |

例如问「丙现在多得一分了，图和解说怎么一起改」，先从本次数据推导前沿，再读 `motion-director` 的 `references/hybrid-production.md#P2` 和 `audio-designer` 的 `references/narration.md#N4`。需要中文示例时按相同编号读取对应的语言数据。

工程可以追加自己的 Skill，加载优先级为工程 `.cutroom/skills`、用户 Skill 目录、应用内置目录。另有一份随工程剪辑上下文注入的[动效触发指南](../../templates/agent/motion/SKILL.md)，供 Agent 决定何时加载导演 Skill，未列入内置 Skill 清单。[加载规则](../../packages/core/src/skills/file-loader.ts)

## 连接和权限

| 任务             | 应用内和托管 CLI                                 | 独立外部 MCP                                                                                                                                                                          |
| ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 工程             | 当前会话关联的工程                               | 用 `cutroom_project` 列举、打开、新建、查询或释放绑定。接管需遵守当前任务与宿主确认                                                                                                   |
| 素材、镜头和案例 | 支持检索、使用、收纳和按权限管理原件             | 可检索、使用和收纳，不提供个人原件的全局删除                                                                                                                                          |
| 自主精剪         | 通过精剪任务与草稿工具执行                       | 允许托管、已配置匹配工作端且尚无历史任务时，可用 `precision_start` 委派，`precision_status` 查看真实状态。委派期间避免并发编辑                                                        |
| 动效             | 可提案、制作、检查、调整部件                     | 提供 `video_motion_begin`、`video_motion_object`、`video_motion_inspect`、`video_motion_finish`、`video_motion_cancel` 与 `video_motion_inspect_film`。提案与部件专用工具保留在应用内 |
| 混合制作         | 通过交接工具读取或登记源、预演、制作、回接和撤销 | 支持相同制作动作，须检查权限、修订和已登记依赖。具备本地执行能力时也可自行制作并回交                                                                                                  |
| 独立复核         | 按宿主能力启动独立审片                           | 通过 `dispatch_review` 请求宿主启动独立复核。轮询 `review_status` 后另读真实结论，第二个普通连接不具备审片身份                                                                        |
| 交互和外部服务   | 通过宿主提问和反馈，按配置提供平台能力           | 使用客户端自身的提问和进度能力。个人抖音只读工具、离线媒体重连留在应用端                                                                                                              |

完整桌面端的外部接口有 35 项工具，包括绑定前可用的 `cutroom_project` 和 `cutroom_skill`。按当前连接的 `tools/list` 判断实际能力。参见[托管 CLI 清单](../../packages/core/src/bridge/cutroom-mcp-host.ts)、[外部工具清单](../../packages/core/src/bridge/external-contract.ts)和[外部会话](../../packages/core/src/bridge/external-mcp-session.ts)。

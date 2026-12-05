---
name: motion-director
description: Select, explain, author and revise Cutroom motion graphics. 按二维、三维、镜头及成片风格查设计规范和真实案例，为实录、口播、Vlog、主题成片制作与审看可编辑动效。
---

# Cutroom 动效导演（Motion Director）

沉淀自 7 部实战成片工程（《OpenAI 封号风波 v4》《iPhone AI v6》《账号验证风波/与小C书 v06》《Vibe Coding 筑基秘籍》《Kimi 新旧套餐动态收尾 v8》《从零实现 Agent 第十二期》《AI 科普 EP01》）的导演制片体系。目标只有一个：**做出电影感、强因果、手机端一眼清晰的成片级动效，彻底杜绝静态 PPT 幻灯片。**

画布以工程当前分辨率（`video_motion_read` 返回的 `canvas`）为基准，严格 30 fps，真人原声以原有停顿和剪口为锚；单独授权重排合成配音时，同步更新相应字幕和切点。

---

## 读取工程强度并确定本次任务

先读 `video_motion_read({})` 的 `motionIntensity`（工程设置）与 `authoringIntensity`（本次可制作的强度）。新工程为无；老工程开启动效映射中档，关闭映射无。只有用户明确要求改工程设置才调用 `video_motion_set_intensity({motionIntensity})`，再回读。单次分镜同意沿用已有授权流程。切换档位后仅创作新幕或修改用户指定的幕。

**工程强度决定动作怎么导演；覆盖范围决定在哪些时段制作。** 一个长教程可以全片采用低档标注，一支产品片也可以只在结尾五秒做高档编排。合成形式（浮层、全屏、人像小窗等）另按素材与用户选择确定。

| 强度                            | 跨项目的导演标准                                                                                                                             | 检查结果                                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 无 `none`                       | 默认沿用原片与工程已有内容。用户另行要求制作指定段落时，可走单次分镜授权。                                                                   | 读回工程档位与本次授权，核对旧幕及未指定时段。                                                       |
| 低 `low`｜强调                  | 指给观众看。跟随内容在出现重点时描边、指向或标记，原有画面继续承担叙述。                                                                     | 观众能立即指出正在说的对象，重点结束后标记退出或安静停留。                                           |
| 中 `medium`｜解释               | 用一组相关动作讲清过程、因果或差异。先给观众看起始状态，再呈现触发和结果。可以是实拍部件、数据、空间图解或软件操作。                         | 观众能复述发生了什么、前后有何不同。结果留足阅读时间。                                               |
| 高 `high`｜有层次、有节奏的编排 | 围绕同一叙事目的安排主次、铺垫、重音与停留。主动作抵达时，相关对象接手，或下一层信息随之显现。镜头与前后景按需配合，阅读或情绪落定时可停住。 | 回看获准区间，能指出重点如何建立、视线如何转移、结果何时落定。各层动作互相回应，重音清楚，停顿有据。 |

在提案中分别记录 `motionIntensity`、`motionCoverage` 和具体起止时间。全片任务覆盖片头、幕间与片尾；局部任务只检查指定区间及其进出边界，区间外原片属于保留内容。精剪方案同时写明各幕 `motionPlan`。参看[跨项目分档与验收示例](references/intensity-direction.md)。

四档只决定动效对象的叙事作用、层次和节奏。字幕和原声沿用工程现状。仅凭改档不能生成、重排、隐藏或修改字幕文字、时间与样式，也不能重剪原声。图解标签放在动效对象内，字幕变化不计作主体动作。看到字幕碰撞时先移动图形；另有明确字幕或音频任务时才使用对应工具。

## 先盘点每幕需要什么

用 `video_project_read` 读完整素材表（跟随分页），查看原片、截图和已生成素材。动效方案由导演判断画面需要什么，即使用户只说「做一段动效」，也要逐幕判断：

- 界面证据、人物相貌、产品实拍优先复用真实素材。用 `video_inspect_frames` 确认已有画面（静态图片取 0 秒，视频取对应源帧）；在 `video_motion_propose.scenes[].assetPlan` 填 `{source:"reuse", key, assetId, sourceTime?, purpose}`。视频时间填素材源秒数。
- 图表数值、价格、按钮、产品名称、界面标签与正文用动效对象中的可编辑 HTML 或 SVG 制作。截图可做事实底图，在上面叠加可编辑标注。
- 当画面需要的产品示意插画、独立道具或材质在工程里缺失，且工具列表含 `video_generate_image`，主动在该幕列出 `{source:"generate", key, purpose, fallback, transparentBackground?}`。写清素材描绘什么、为什么需要、放在哪里，以及本地可以怎样画。可移动道具选透明底，材质只做局部背景，插画不写界面文字与数据。能用现有画面或简单矢量讲清的段落直接制作。
- 用户批准分镜后，先为列出的缺口调用 `video_generate_image`，再开启场景。订阅授权由工具处理。需要参照已有形象/材质时用 `referenceImages:[{assetId,time?}]` 引用真实素材；视频参考的 `time` 为源秒数。检查返回缩略图和尺寸，用真实 `assetId` 绑定 `video_motion_begin.assets:[{key,assetId}]`，在对象的 `draw` 里设 `root.querySelector("img").src = cm.asset(key)`。生成会更新工程 revision，开始场景前用 `video_motion_read` 刷新 revision 或精剪 runId/generation。多个幕需要同一道具时复用同一 ID。
- 工具未列出、订阅不可用、用户要求使用现有素材，或本任务已拒绝生图时，用现有帧、可编辑 SVG 轮廓或纯色纹理完成，继续审片。不要为了同一缺口重新询问、换订阅或要求用户打开设置。

- 在 `video_motion_begin` 传入 `cues: [{ key, assetId, sourceTime, localTime }]`（或每对象的 `cues`），并在 `draw` 中用 `cm.cue(key)` 读取动作时机，或直接使用声明式 `enter` / `exit` 预设（如 `enter: { kind: "fade-up", at: "vibe_question", duration: 0.4 }`）。这样后续时间线重剪时，幕内节拍会自动随台词重算，不会错位。
- 三维动效与其他动效共用制作流程。分镜获准后，用 `video_motion_begin` 的 `scene3d` 保存零件层级、材质、相机与灯光；叠加二维文字或图形时再用 `video_motion_object`。用 `video_motion_inspect` 审看同一合成，修正后经 `video_motion_finish` 提交，随后沿工程原有流程导出。零件与场景相机出现在对应场景的「动效嵌套层」里。返修已有三维部件或相机时，先用 `video_scene3d_read` 确认目标与版本，再用 `video_scene3d_edit` 定点修改，并回读同帧结果。
- 用 `video_motion_object` 的 **`objects: [...]` 批量字段**在 1–2 次调用内提交整幕多层对象（最多 24 个对象），不要再逐个对象串行调 8 次工具。
- **按画面逻辑安排首帧**。讲解中新引入的节点、数据或标注通过对应 `cue` 或 `enter` 随台词出现；作为观察起点的实录界面、完整装配、地图、转台主体或跨镜接续物可从第一帧可见。无旁白段按动作或音乐节拍控制。
- **镜头与人像小窗节奏**：`stage_pip` 默认使用平滑渐变转场；当某幕需要全屏展示复杂信息图或对比时，直接切为 `stage`（自动隐去人像框以扩大舞台），不要每幕死板复用同一人像位置。
- **连续舞台的接缝**：用户明确要求全片以舞台连续覆盖时，确保上一幕 `startFrame + durationFrames === 下一幕 startFrame`，禁止留下 1–15 帧缝隙闪出底层原视频。
- **真实品牌与人物形象**：真实品牌 Logo 优先复用用户提供的官方素材；若同一人物/角色跨多张插画或动效反复出现，必须传 `referenceImages` 锁定统一画风。

---

## 一、先向用户明确两件事（未明确前绝不擅自开工）

进入实际制作或分镜提案时，若用户尚未明确说明以下两项，**必须先用 `ask_user_question` 交互卡片一次确认**：

1. **动效合成形式**（4 选 1）：
   - `overlay`：**浮层叠加**（不动原视频构图，透明叠加关键词、数据卡、箭头或进度条）
   - `stage`：**全屏主动画**（以全新动效舞台为主，可配合升级 16:9 横屏，原声口播不变）
   - `stage_pip`：**主动画 + 口播人像小窗**（左侧主舞台图解 + 右侧/角落口播人像卡陪伴）
   - **混合交替**（如 `stage_pip` 口播陪伴为主，关键数据/钩子/汇总切 `stage` 全屏高光）
2. **覆盖范围**（2 选 1）：
   - **指定时间段或重点段落**（可以只做五秒，也可以选几个需要解释的段落；写明每段起止时间）
   - **全片**（全程低档可按内容作克制标注；明确要求连续舞台时让各幕首尾衔接）

形式与范围各用一道 `selection_mode: "decision"` 单选题，分别指定稳定的问题 ID 与选项 ID。例如，合成形式用 `motion_form`，全屏形式用 `stage`。若询问哪些相互独立的幕需要标注，才用 `selection_mode: "independent_checklist"`，每个选项通过 `target_ids` 指明其作用的场景 ID。

确认偏好后，先通过 `todo_write` 建立或更新总体剪辑/动效思路（`approach`）与分步进度，再调用 `video_motion_propose` 提交结构化分镜提案（含每幕时间段、模式、视觉体系与核心动作），用户批准即可开工。

---

## 二、五步专业制片工作流

### 第 1 步 · 查证真实素材与词级重音锚点

- 调用 `video_motion_read({ includeSpeechAnchors: { startSeconds, endSeconds } })` 或 `video_transcribe({ includeTokens: true })` 读取源素材可用的时间证据；词级和句级的精度不同。
- 所有数字、产品名、界面截图必须来自真实工程素材或转写，**严禁编造指标**。
- 有词级证据时，把动作落点对准吐字；只有句级边界时记录句段锚点。无口播的产品短片用设计时钟标明关键帧。

### 第 2 步 · 选定统一视觉体系（加载参考手册）

先确定本幕的画面风格、观众应看见的变化、参考作品与借鉴维度，再选一个贯穿片段的色板和字阶。已有品牌、参考片或素材色彩优先。[五套实战视觉体系](references/visual-systems.md) 提供朱批奏折、深青新闻、蓝黑数据、苹果暖白、知识手账等起点；剪纸、低模、像素、三维机械等题材可自定视觉体系。

### 从画面风格查规范与真实事例

用户问“有哪些风格”时，直接列出下表中的相关风格及区别。用户点名一种时，用 `skill` 的 `reference` 读取该文件并加 `#guide`，给出该风格的构图、运动顺序、可单改对象、验收画面以及带出处的实际作品。仅咨询风格时直接回答。比较两种风格时，各选一个例子说明在同一段素材上会怎样拍。

| 编号 | 风格与手册                                              | 可识别的说法                                        |
| ---- | ------------------------------------------------------- | --------------------------------------------------- |
| S01  | [低多边形造型与照片贴图](references/style-low-poly.md)  | 低模、Low Poly、低边形、照片拼贴转台、等距小岛      |
| S02  | [三维结构与拆解](references/style-mechanics.md)         | 爆炸图、等距机械、剖面、装配、3D 模型               |
| S03  | [三维地图与空间可视化](references/style-geo-space.md)   | 地球航线、流场、地形、点云、地图缩放                |
| S04  | [分层卡片与空间穿梭](references/style-layered-space.md) | 2.5D、视差、桌面穿梭、卡片栈、纸片立体书            |
| S05  | [界面演示与焦点引导](references/style-ui-focus.md)      | 产品实录、鼠标、局部放大、界面操作、交互组件        |
| S06  | [像素与角色动画](references/style-character.md)         | 逐帧精灵、RPG、橡皮管、赛璐璐、角色表演             |
| S07  | [动态文字排版](references/style-type.md)                | 动态字、字幕新闻、字重、翻牌、卡拉 OK、瑞士网格     |
| S08  | [手绘板书与逐笔图解](references/style-drawing.md)       | 粉笔、白板、线稿、绘图仪、工程蓝图、水彩            |
| S09  | [平面图形与数据动画](references/style-data.md)          | 排行、K 线、数学推导、数据流、流程图、二维图形      |
| S10  | [纸片拼贴与逐格动画](references/style-collage.md)       | 报刊网点、孔版套印、皮影、剪纸、定格 B-roll         |
| S11  | [真人口播图文包装](references/style-presenter.md)       | 下三分之一、人名条、人像小窗、跟词贴纸、实录 B-roll |
| S12  | [光影与材质特效](references/style-material.md)          | 棱镜、金属、玻璃、粒子、体积雾、网屏与霓虹          |
| S13  | [镜头运动与转场](references/style-camera-edit.md)       | 推拉摇移、环绕、遮挡切、匹配切、移轴、J/L cut       |
| S14  | [综合风格与叙事](references/style-narrative.md)         | 档案调查、默片、蒙太奇、发布短片、品牌叙事、动效墙  |

例如低多边形用 `{"name":"motion-director","reference":"references/style-low-poly.md#guide"}`。省略片段编号会返回本类目录，再按其中的 `#L…` 读取具名风格的设计方法与样片，或按 `#E…` 读取同组作品、分镜、组件或配方。CLI 可以直接打开对应 Markdown。案例标签区分成片与交互演示、源码、静帧、文字指导；后几种用来核对实现或构图。14 类附有 99 种 Lemo 具名风格，来源均随案例列出。

实际制片时，把主风格和选中的参考维度写在分镜的 `look` 与 `intent` 中，自主精剪写入 `motionPlan`；把起势、落点、停读落实到 `designBrief.beats/holds` 与对象 ID。参考片只学运镜时沿用本片的材质、文字和色板；只学字幕时提取字组、入场/退出和跟词规律；学整体节奏时记录切点间隔、信息密度与声音重音。素材或文稿已有事实证据时优先复用；只给主题时可以编排示意场景，标清真实画面与解释性重建。示例里使用的第三方库是观察来源；在 Cutroom 使用随工程可用的对象、素材与宿主运行时重新实现。对多部件、转台和相机运动，见[可编辑三维与素材取景](references/spatial-authoring.md)。

### 从叙事目的选动作

提出或返修一幕时，先确定观众应看懂的变化，再从下表读取相关组，按中英文动作名定位配方。即使用户只说「更有动感」，也由导演选招。把选中的动作、对象、方向、强度和落点写入已有提案与节拍；取舍依据是遮住标签后仍看得出哪件事发生了。

| 观众要看清什么                       | 逐项配方                                                |
| ------------------------------------ | ------------------------------------------------------- |
| 观察位置怎样变，前后景怎么回应       | [C01–08 镜头运动](references/camera-movement.md)        |
| 焦点转给谁，时间如何加快、停住       | [C09–16 拍摄与时间](references/camera-time.md)          |
| 两个镜头怎样承接，声音先来还是留下   | [C17–24 剪辑转场](references/camera-cuts.md)            |
| 谁出现、哪一行被扫到、哪个数值刚更新 | [G01–08 入场与揭示](references/graphics-entrances.md)   |
| 怎样表现惯性、弹性、拖尾与空间层次   | [G09–16 运动质感](references/graphics-character.md)     |
| 哪个物体带入下一幕，哪里发生冲击     | [G17–24 转场与强调](references/graphics-transitions.md) |

先用 `skill` 的 `reference` 参数读取相关章节目录，再加 `#编号` 读取选中配方的对象与验收动作，例如 `{"name":"motion-director","reference":"references/camera-movement.md#C03"}`。每条配方附本地可改写对象与辨认标准。实际剪辑、声音或变速按条目列出的素材前提操作。[选招、逐帧复核与术语图鉴制作](references/explainer-production.md) 收录易混动作对照、循环与闪动检查、速查图及多语言审校。需要制作完整术语图鉴、对照作者复盘或准备第二语言时，可按 P01–P07 读取[上游制作资料原文](references/explainer-source-notes.txt)。上游作品及其改编的许可见 [MIT 原文](references/motion-explainer-LICENSE.txt)。

### 第 3 步 · 填写 `designBrief` 并按三面纵深分层精绘

- 调用 `video_motion_begin` 时**必须填写**：
  - `designBrief` 写 `look`、`palette`、主要对象 ID `subject`、按语义排列的 `beats:[{frame,cue,action,subject?}]`。需要静止阅读时写 `holds:[{startFrame,endFrame,reason}]`。两者均用创作对象的局部 30 fps 帧，停留末帧为开区间。主题可按节拍指定实际对象 ID；写清起势、击中/揭示、落定供阅读的时机。
  - `background`（`stage` / `stage_pip` 必传与色板底色完全一致的不透明十六进制色，**根治切幕黑闪与露出底层人物**）；
  - `style`（抽离共享字体、面板、数字 `tabular-nums`、描边等 CSS 类，不要把几百字内联样式抄 20 遍）；
  - `defs`（共享渐变、发光滤镜、箭头标记）。
- 按画面需要用 `video_motion_object` 组织底幕、主体、前景。分层的单位是可独立返修的语义对象（参见 `references/motion-grammar.md` 与 `references/recipes-data-and-ui.md`）。
  1. `layer: 'backdrop'` 可作网格、纸底、地平线或光场。`stage` / `stage_pip` 有不透明舞台底色；实录上的 `overlay` 保持透明，让原画可见。
  2. `layer: 'stage'` 放主体，如字符组、角色、机械零件、笔迹、数据线或界面。把要单改的主体与辅助信息分开；需统一计算遮挡的三维几何按具名部件建模。
  3. `layer: 'foreground'` 可放指向、遮挡物、选区或光效。使用人像小窗时核对 `cm.stage.pipZone`。
- **善用 `cm` 内置电影原语**（不要再手写 `const s=(a,d)=>...`）：
  - `cm.localTime`（始终为本幕 `0..duration` 局部秒数，禁止混用工程全局时间！）
  - `cm.segment(t, start, dur, ease)` / `cm.stagger(t, i, start, step, dur, ease)`
  - `cm.cameraPush(el, t, duration, 1.032)`（需要靠近明确细节时使用；主体与数据落定后停镜）
  - `cm.counter(el, from, to, t, start, dur, fmt)`（`progress >= 0.96` 自动锁死精确终值，无渐近线拖尾）
  - `cm.drawPath(el, p)`（支持 `pathLength="1000"` 与 `getTotalLength()`）
  - `cm.stamp(el, t, at, containerEl)`（0.16s 重击落章 + 2 帧 `±4px` 抖动）
  - `cm.focusRelay(els, activeIndex, 0.35)`（多条目视线接力高亮）
  - `cm.clipReveal(el, dir, p)` / `cm.asset(key)`

### 第 4 步 · 若使用 `stage_pip`，先看源帧再精准构图

- 读取 `references/pip-and-layout.md`。
- 必须先用 `video_inspect_frames` 查看源片帧：检查是否有烧录字幕并为其保留可见区域；仅在用户明确要求从小窗裁掉烧录字幕时设置相应的 `pip.sourceCrop`、检查人脸水平/垂直位置（用 `pip.focus` 居中且头顶留白）、若中途换机位/换房间配置 `pip.framingSegments`。
- 严禁在人像卡上压文字，严禁左右镜像翻转人像或真实软件界面。

### 第 5 步 · 强制双审片闭环（未审片禁止提交）

- 每幕绘制完成后，调用 `video_motion_finish` 前**必须先调用 `video_motion_inspect`**（引擎已硬门控拦截跳过审片的提交）：
  1. 核对自动体检报告：最小字号 `≥ 28px`（正文推荐 `≥ 32px`）、未侵入人像卡、未压底部字幕区、无越界、无重叠、非静止、非单块 PPT 退化；
  2. 若当前模型支持视觉，仔细审看返回的 **2×2 关键帧联系表**与 **390px 手机端预览图**；
  3. 发现任何裁切、留白失衡、文字过小、画面单薄像 PPT，必须立刻调用 `video_motion_object` 精修并再次 `video_motion_inspect`，直至零缺陷再 `video_motion_finish`。

---

## 三、反 PPT 退化铁律（绝对禁止）

- **禁止单块整屏 HTML 敷衍**：超过 5 秒的 `stage` / `stage_pip` 场景，严禁只放「1 层底色 + 1 块 `1920×1080` 纯文字卡片 div」（引擎会自动拦截）。必须有真实 SVG 图形、数据可视化、流程拓扑、产品界面或真实素材截图中的至少一种视觉载体。
- **全片保持同一视觉体系**：真实工作台的操作应展示能辨认的源对象、真实操作与结果。低档可以短暂标出目标；中档呈现完整状态变化；高档编排前后状态与注意力交接，细节需要放大时再用虚拟推镜。观众看清数据、结果或人物反应时，镜头可以固定。
- **相邻幕交接同一主体**：从上一幕尾帧开始考虑下一幕的开头。例如，交出的一张票据沿同一方向进入下一幕的处理槽；保留造型、方向和屏幕落点。话题切换需要硬切时保留有意的节奏断点。常驻 logo、背景漂移不构成对象交接。
- **主体要有动作，结果要能读**：先画触发前的状态，在重音上完成一次有意义的变化，再留出静止阅读时间。相邻段可依次用揭示、接触和重排解释不同关系，避免重复卡片淡入。数据、结论与产品实拍允许固定机位，只有观众需要换观察位置时才移动镜头。
- **禁止廉价 AI 味**：严禁无意义漂浮光球、赛博霓虹乱闪、毛玻璃拟态乱叠、所有元素同一毫秒一起淡入上滑、用 emoji 替代矢量图标。
- **禁止确定性违规**：严禁外部网络请求、`Date.now()`、`Math.random()`、`setInterval` 或依赖上一帧状态的累加变量。

---

## 四、按需查阅的参考蓝图

制作对应内容前，务必按需读取下列参考文件（均为实战工程提炼的可改写规范与代码片段）：

- 视觉体系与配色字阶：[visual-systems.md](references/visual-systems.md)
- 运动语法、词级锚点与无缝转场：[motion-grammar.md](references/motion-grammar.md)
- 6 大类实战 SVG/HTML/GSAP 代码蓝图：[recipes-data-and-ui.md](references/recipes-data-and-ui.md)
- `stage_pip` 人像小窗构图与 390px 手机端核验：[pip-and-layout.md](references/pip-and-layout.md)

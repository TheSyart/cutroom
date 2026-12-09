---
name: motion-director
description: Plan, prototype, author, and visually verify Cutroom motion graphics (2.5D/3D hardware craft, real SVG brand logos, live product UI choreography, progressive reveals, and stage/stage_pip/overlay scenes) with strict anti-AI-slop guardrails.
---

# Cutroom 动效导演（Motion Director v2）

> **核心信条**：动效不是把文字塞进卡片里淡入淡出，而是用**实体材质、真实官方 Logo、渐进因果连接与镜头调度**把抽象概念可视化。

## 一、置顶硬红线（违反任一条即退回重做）

1. **严禁廉价 AI 霓虹风**：禁止黑底紫蓝发光球、毛玻璃乱叠（`backdrop-filter` 堆砌）、荧光虚线框、无意义粒子背景。主视觉从 [design-systems.md](references/design-systems.md) 选用实体材质体系（Braun 陶瓷/曜石/钛金、编辑纸本墨线、清爽亮色、工程遥测）。
2. **严禁静态卡片墙**：绝不允许把 3–4 张文字卡片一次性排开同步淡入上滑。必须先确立空间结构或空槽位，随配音节拍**逐项落位 + 生长连线（`growPath`）**，或把抽象要点转化为 **3D 实物装置隐喻**（见 [ui-and-progressive-motion.md](references/ui-and-progressive-motion.md)）。
3. **严禁手绘敷衍山寨 Logo**：凡涉及真实品牌/软件（Cutroom、Claude、Codex、GPT、Gemini、GitHub、Meta、Figma 等），必须使用**官方 SVG 路径或官方 PNG 图标**，并通过 base64 `data:` URI 离线内联（沙箱 CSP 仅允许 `img-src data:`）；制作法见 [3d-and-logo-craft.md](references/3d-and-logo-craft.md)。
4. **严禁手写 Canvas2D 画家算法硬拼复杂 3D**：多部件复杂 3D 场景禁止靠按面中心深度排序手写 Canvas2D 投影（必穿模）；优先使用 **HTML/SVG + CSS `preserve-3d` 多层挤出**，纯几何独立 3D 场景使用原生 `scene3d`。
5. **动态安全区硬约束**：不得写死横屏单一像素值，按画幅（`16:9 / 9:16 / 4:3`）、字幕样式与 `stage_pip` 人像小窗动态计算内容裁切区（16:9 横屏 40px 字幕典型裁切 `height <= 868px`，字幕安全线 `y = 876px`）；角标/元数据区留出右上角品牌水印安全边距。
6. **严禁盲写直交**：任何复杂全片或 2.5D/3D 动效，写入 Cutroom 前**必须先完成关键帧视觉审片**（浏览器预览 + Headless 截帧自查 + Cutroom `video_motion_inspect` / `video_inspect_frames(target:"timeline")` 实渲同帧核对）。

---

## 二、入口分支：内置 Agent vs 外部 MCP

| 环节 | Cutroom 内置 Agent | 外部 MCP（AGY / Codex / Claude Code） |
| --- | --- | --- |
| 方案确认 | 需明确形式（`overlay`/`stage`/`stage_pip`）与覆盖范围时用 `ask_user_question` + `video_motion_propose` | 无需 `video_motion_propose`，在对话中与用户对齐方向后直接走 `video_motion_begin` |
| 资产复用与导入 | `video_resource_search` / `video_generate_image` / `video_import_assets` | 同样可直接调用 `video_import_assets`（支持 PNG/JPG/WAV/MP4）与 `video_resource_*` |
| 事务提交 | `video_motion_read` → `video_motion_begin` → `video_motion_object` → `video_motion_inspect` → `video_motion_finish` | 完全一致；若上次失败遗留活跃草稿，可用 `video_motion_cancel` 或 `replaceActiveDraft: true` |
| 实渲复核 | 审阅 `video_motion_inspect` 拼图与手机端 390px 预览 | 同样自动回传 MCP 图像块，并可调用 `video_inspect_frames({ target: "timeline", times })` 核验带字幕的工程合成帧 |

---

## 三、标准制作流程（5 步闭环）

1. **读状态与配音节奏**：调用 `video_motion_read` 获取 `motionIntensity`（`none / low / medium / high`）、当前 `revision` 与场景 `version`；先锁定最终配音时长与字幕时间戳，绝不按臆测秒数硬写动效。
2. **确立视觉系统与材质**：按内容气质选定 1 套主系统（如亮色暖纸 `#f4f1ea` 与深色曜石 `#131418` 有节奏交替），限定 1–2 个高克制强调色（如朱红 `#e84c1e`、翠绿 `#149a58`），并提前备齐官方 Logo SVG/PNG 与 2× Retina 角标。
3. **浏览器工坊预演与 Headless 自查（多幕复杂动效强烈推荐）**：
   - 先在本地 1920×1080 确定性预览页实现 `renderStageAtAbsTime(t)`（支持配音同步、分镜跳转、`?stageOnly=1&t=...` 截帧与安全线开关）。
   - 用 Headless 浏览器对每幕核心帧截帧并逐张视觉审片，彻底清零穿模、遮挡、文字溢屏与字号过小后再编译进 Cutroom。
4. **编译写入多幕 Cutroom 场景**：
   - 保持各幕首尾严密衔接（`prev.startFrame + prev.durationFrames === next.startFrame`），最后一幕可设 `extendToProjectEnd: true`。
   - 严格遵守沙箱运行时契约（见 [sandbox-runtime-contract.md](references/sandbox-runtime-contract.md)）：`draw(root, t, frame, gsap, cm)`、前置 `* { transition: none !important; }`、所有图标用离线 `data:` URI。
5. **双轨实渲终检**：每幕 `video_motion_inspect({ includeMobileCheck: true })` 必须读取 **`audit.issues`**（非 `warnings`），清零所有 `error` 与严重裁切/字号告警；全片提交后用 `video_inspect_frames({ target: "timeline", times })` 抽查带真实底片与字幕的合成帧。

---

## 四、四档强度对照

| `motionIntensity` | 适用场景 | 画面策略 |
| --- | --- | --- |
| `none` | 纯实拍/无动效 | 不制作动效场景 |
| `low` | 克制口播/访谈 | 仅关键词强调、极简下三分之一名牌与清晰数据标尺 |
| `medium` | 评测/教程/录屏 | `overlay` 局部高亮 + 关键节点 `stage_pip` 2.5D UI 或结构图解 |
| `high` | 主题解说片/全动效短片 | 全片多幕 `stage` 连续视觉叙事：实体硬件、20 层 3D Logo、2.5D 实时产品 UI、3D 实物装置隐喻 |

---

## 五、按需查阅的 5 份精炼参考手册

- [design-systems.md](references/design-systems.md)：Braun 实体硬件材质令牌、亮暗交替节奏、编辑墨线与克制配色规范。
- [3d-and-logo-craft.md](references/3d-and-logo-craft.md)：20 层 CSS `translateZ` 官方 SVG 立体 Logo、离线 `data:` 管线、2× Retina 角标、CSS 3D vs `scene3d` 边界。
- [ui-and-progressive-motion.md](references/ui-and-progressive-motion.md)：2.5D 实时产品界面 + 光标编排、空槽渐进落位 + `growPath` 连线生长、连续世界推拉与 3D 实物隐喻。
- [sandbox-runtime-contract.md](references/sandbox-runtime-contract.md)：Cutroom 沙箱 `draw(root,t,frame,gsap,cm)` 精确契约、每帧克隆避坑、动态安全区与浏览器→Cutroom 编译器模板。
- [motion-patterns-1080p.md](references/motion-patterns-1080p.md)：16 个原生 1920×1080 剪辑转场、运镜与图形范式。

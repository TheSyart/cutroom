---
name: screencast-camera-craft
description: Edit product screen recordings and Vlog footage in Cutroom with Cause->Action->Result clip integrity, precise cameraClips zoom/dwell/exit choreography, and continuous room-tone/reaction preservation.
---

# Cutroom 录屏与 Vlog 镜头精剪（Screencast & Vlog Camera Craft）

针对真实软件录屏、产品演示和生活 Vlog 的选片与局部运镜规范。开工前先读 `video_project_read` / `video_tree_read`，并用 `video_inspect_frames` 核对操作按钮与目标画面的真实像素位置。

## 一、录屏「起因 → 操作 → 结果」保留铁律

1. 一段有效演示必须完整保留三个可见节点：**操作前状态（起因）→ 点击或输入动作（操作）→ 界面可见反馈（结果）**，严禁从中间剪断。
2. 能证明动作正在发生的加载/反馈帧应保留；只裁切毫无画面变化的纯死等。
3. 结果出现后保留 **0.6–1.0 秒**停稳读屏时间；若旁白仍在解释，延展到该句结束再切。
4. 多步操作按「一步一个结果」拆段；重复操作保留首次成功演示，失败尝试仅在讲解排错时保留。
5. 返修单个标注或镜头后，必须回读相邻片段、字幕与声音，确认前后因果不断裂。

## 二、局部 `cameraClips` 落幅与停稳帧规范

`addCameraClip` 使用绝对工程秒（`start` / `end`），`target` 支持 `{kind:"main"}`、`{kind:"clip", clipId}` 或 `{kind:"presenter", sceneId}`；`from` / `to` 为起幅与落幅，`enter` / `exit` 为进出运镜时长，`easing` 取 `linear | ease-in | ease-out | ease-in-out`。

- **时序**：在点击前 `0.3–0.5s` 开始推进（`enter: 0.4–0.6s`）；停稳读屏期（`end - exit - (start + enter)`）最短 `0.8s`，推荐 `1.0–1.5s`；结果读清后退出（`exit: 0.3–0.5s`）。
- **构图安全区间**：1080p 界面局部放大建议 `zoom: 1.4–1.8`（超 `2.5×` 文字发虚）；`focusX/focusY ∈ [0, 1]`；需要挪动窗口用归一化 `window {x, y, width, height}`；裁切用 `crop`（单边 `0–0.6`，同轴之和 `≤ 0.85`）。
- **节奏留白**：一个动作只配一次推拉；相邻镜头之间至少留 `0.5s` 原构图缓冲。修改既有镜头用 `updateCameraClip` 的 `patch`。
- **双端验收**：先用 `video_project_read({ cameraIds, cameraTime })` 读回停稳帧状态与 `windowPixels`，再调 `video_inspect_frames({ target: "timeline", times })` 肉眼核对焦点居中、按钮未裁出画外、文字清晰。

## 三、Vlog 环境声与反应镜头规则

- 选片先标注每段环境声是否连续，同一场景尽量沿用连续房间底噪，避免剪口底噪突变。
- 反应镜头保留触发台词/动作后的 **0.8–2.0 秒**有效表情或动作落点；重复反应只留最有力的一次。
- 说话期间出现反应优先保留「说话 + 反应」同框；切走时落在自然语义节拍上。
- 除用户要求外不静音原片环境声；切配乐时留 `0.2–0.4s` 环境床并加 `fadeIn` / `fadeOut` 消除硬切；剪口前后各回听 3 秒验收。

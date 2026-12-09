# Cutroom 动效沙箱运行时契约（Sandbox Runtime Contract）

编写 `video_motion_begin` / `video_motion_object` 前必须逐条核对本契约，避免反复报错与画面闪烁。

---

## 1. 绘制签名与时间基准

- 沙箱调用签名固定为 **`draw(root, t, frame, gsap, cm)`**（第一个形参是 `root`，**不是 `el`**）。
- **时间基准区分**：
  - `t` 等于 `frame / 30`（场景内绝对帧秒数，GSAP 时间线也按 `frame / 30` seek）。
  - `cm.localTime` 等于 `(frame - sourceInFrame) / 30`。
  - 若从外部浏览器工坊编译多幕，统一用 `const absT = sceneStartSec + frame / 30` 驱动确定性渲染函数，保证浏览器预览与 Cutroom 实渲逐帧一致。

## 2. 每帧 DOM 克隆与 CSS 禁区

- 运行时每一帧都会执行 `const root = templates[i].cloneNode(true)` 重建节点树：
  1. **必须在场景 `style` 开头前置 `* { transition: none !important; animation: none !important; }`**，否则 CSS `transition` 会在每帧重绘时造成抖动或状态滞后。
  2. 不要依赖跨帧 DOM 状态（如 `root.dataset.prev` 或闭包缓存 DOM 节点），一切视觉状态必须由 `(t, frame)` **纯函数确定性算出**。
  3. 慎用 `cm.stamp()`：其内部会直接覆写 `containerEl.style.transform`，若容器已有 `cameraPush` 或 3D 倾斜，请在内层子元素应用位移动画。

## 3. 沙箱 CSP 与图片内联

- 绘制沙箱强制执行 `img-src data:`，拒绝一切 `http://`、`https://`、`file://` 与相对路径图片。
- 所有位图必须：① 通过 `video_motion_begin.assets` 绑定工程资产并用 `cm.asset(key)` 读取；或 ② 预缩放为 2× Retina PNG 后以 `data:image/png;base64,...` 内联。
- 单帧绘制有 **8 秒硬超时**（`动效帧绘制超时`）：严禁在 `draw()` 内执行高分辨率巨型 base64 解码或超大模糊滤镜（`blur(>24px)` 全屏叠加）。

## 4. 动态安全区规范（多画幅通用）

不要写死横屏单一坐标，结合工程画幅与字幕样式动态保留安全区（与 Core `motion-pip.ts` 保持一致）：

| 画幅 | 画布尺寸 | 底部字幕安全区保留 | 舞台主内容区裁切建议 |
| --- | --- | --- | --- |
| `16:9` 横屏 | `1920 × 1080` | 底部约 `204px`（安全线 `y ≈ 876`） | 主容器硬裁 `height: 868px; overflow: hidden` |
| `9:16` 竖屏 | `1080 × 1920` | 顶部留 `160px`，底部字幕+平台交互区留 `420px` | 主内容留在 `y ∈ [160, 1500]` |
| `4:3` 横屏 | `1440 × 1080` | 底部约 `204px` | 主容器裁切至 `y <= 868` |
| `stage_pip` 人像小窗 | 任意画幅 | 额外避让 `pip` 预设小窗矩形（默认右侧人像框） | 关键文字与图表全部排入非小窗内容区 |

## 5. 浏览器预览工坊 → Cutroom 编译模板

1. 预览工坊单页提供确定性入口 `window.renderStageAtAbsTime(absT)` 与无边框截帧模式 `?stageOnly=1&t=12.50`。
2. Headless Chrome 批量截关键帧并逐张视觉审查，修复所有穿模、裁切与字号问题。
3. 编译器脚本从过审的 `index.html` 提取 `STAGE_CSS`（前置 `transition: none`）与核心渲染 JS，替换离线 `LOGO_DATA`，按 30fps 切分为首尾相接的多幕（`startFrame`, `durationFrames`, 最后一幕 `extendToProjectEnd: true`）。
4. 每幕按 `video_motion_begin`（明确传 `expectedRevision` + `expectedVersion`；若重跑可传 `replaceActiveDraft: true`）→ `video_motion_object`（带合法 `markers`）→ `video_motion_inspect({ includeMobileCheck: true })` → 核对 **`audit.issues`**（绝非 `warnings`！）→ `video_motion_finish` 提交。
5. 全片提交后调用 `video_inspect_frames({ target: "timeline", times })` 抽查真实带字幕的工程合成帧，与浏览器工坊同帧比对一致即可交付。

# 剪辑预览与动效绘制

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-15<br>
> 事实源：[动效风格选择器](../../desktop/src/renderer/src/components/editing/MotionStylePicker.vue)、[动效导演规范](../../skills/motion-director/SKILL.md)、[动效工具](../../packages/core/src/editing/motion-tools.ts)、[逐幕审片与提交](../../packages/core/src/editing/motion-authoring.ts)、[人像小窗几何](../../packages/core/src/editing/motion-pip.ts)、[动效导出](../../packages/core/src/editing/motion-export.ts)

## 动效授权与 372 种风格体系

工程不再维护多档动效强度（`none / low / medium / high`），而是统一采用简洁的布尔动效授权（`motionEnabled`）配合 11 大系列 372 种动效风格目录：

- **顶栏右侧「动效库」挑选**：创作者可通过顶栏右侧「动效库 | 资源库」胶囊中的 `MotionStylePicker` 向下展开浏览与搜索 372 款风格（含 Cutroom 原生 2.5D/3D、A–G 代码样片、M 动态讲解、Z 中国风、H 杂志版式、L 复合叙事、V/X/K/R/O 等），实时预览并支持最多 3 款叠加组合；选中后在底部输入框上方展示可移除标签，发送时自动注入 `[指定动效风格：...]` 精确切片指令。
- **双原生 3D 引擎**：动效沙盒同时支持 `CSS preserve-3d` 立体图层与离线原生 `window.THREE` + `cm.webgl()` 编程式 WebGL 3D 渲染，并可按口播节奏自然驱动连续动态画面。
- **授权与保留**：Agent 通过 `video_motion_read` 读取当前画布、已有场景与 `motionAuthorized` / `motionEnabled` 授权状态；制作与返修始终保留现有剪口、字幕文字、样式、时序与原声。普通会话的 `video_motion_propose` 支持「同意本次制作」和「同意且本工程后续直接制作」，自主精剪也可在方案里一并确认动效。

## 合成与审片

每幕可用 `overlay` 在原片上透明叠加，或用 `stage` 让动画占据主画面。`stage_pip` 在动画舞台上保留原片小窗，可选侧边人像卡、角落竖卡或圆形头像。提案还可约定画幅和非动效段的底衬。

提交每幕前，对最新绘制结果调用 `video_motion_inspect`。它在采样帧上检查字号、遮挡、重叠和静止等问题。渲染器提供图像且模型可接收时，可查看关键帧联系表和 390 px 手机预览。修订后须再次审片，才能用 `video_motion_finish` 提交。

检查多个场景的衔接时，用 `video_motion_inspect_film` 在约定区间逐秒取样，按结果中的 `nextSecond` 继续翻页。对未覆盖、未验证或主体没有变化的时段，结合原声和实际画面回看，区分有意留白、阅读停留和漏做的动作。导出后的影音同步需要回放成片核对。

在成片结构树中展开场景的「动效嵌套层」，再点「场景合成」下的合成名称，下一列会显示该合成的对象。展开含「可编辑部件」的对象即可查看各个部件。静态画面直接展示，动态画面静音循环，两者都可以放大。整幕预览包含其他对象，部件预览只绘制该部件。以银河恒星盘为例，`video_motion_part_read` 返回旋臂的实际角度和持续帧数，`video_motion_part_set` 能单独改时长并保留角度。每秒 30 帧，120 帧就是 4 秒。普通剪辑按工程修订写入，自主精剪按草稿代次写入。[部件工具](../../packages/core/src/editing/motion-tools.ts) · [结构树层级](../../packages/core/src/editing/editorial-tree.ts) · [场景与部件预览](../../desktop/src/renderer/src/components/editing/MotionScopePreview.vue)

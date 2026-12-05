# 剪辑预览与动效绘制

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-05<br>
> 事实源：[工程强度控件](../../desktop/src/renderer/src/components/editing/EditorAgentDock.vue)、[强度与覆盖范围](../../skills/motion-director/references/intensity-direction.md)、[动效工具](../../packages/core/src/editing/motion-tools.ts)、[逐幕审片与提交](../../packages/core/src/editing/motion-authoring.ts)、[人像小窗几何](../../packages/core/src/editing/motion-pip.ts)、[动效导出](../../packages/core/src/editing/motion-export.ts)

## 工程动效强度

工程的「动效强度」决定新建或明确返修的动效如何表达内容。切换档位会保留现有动效、剪口、字幕文字、样式、时序与原声。Agent 可通过 `video_motion_read` 读取现有场景和强度，按用户要求调用 `video_motion_set_intensity` 修改工程设置。

| 档位             | 对动效制作的约定                                                           |
| ---------------- | -------------------------------------------------------------------------- |
| 无（新工程默认） | 沿用已有画面，常规剪辑不新增动效。用户仍可单独批准一次动效提案。           |
| 低 · 强调        | 用局部动作指出正在谈到的对象，让观众知道看哪里。                           |
| 中 · 解释        | 用可辨认的前后状态，演示一个过程、因果或对象之间的关系。                   |
| 高 · 编排        | 为主次动作安排铺垫、重音、交接与停留，让观众跟得上变化，也有时间读懂结果。 |

提案分别约定强度、覆盖时段和合成方式。全片可以采用低档标注，也可以只在指定的五秒内做高档编排。普通会话的 `video_motion_propose` 支持「同意本次制作」和「同意且本工程后续直接制作」。自主精剪也可在方案里一并确认动效。

## 合成与审片

每幕可用 `overlay` 在原片上透明叠加，或用 `stage` 让动画占据主画面。`stage_pip` 在动画舞台上保留原片小窗，可选侧边人像卡、角落竖卡或圆形头像。提案还可约定画幅和非动效段的底衬。

提交每幕前，对最新绘制结果调用 `video_motion_inspect`。它在采样帧上检查字号、遮挡、重叠和静止等问题。渲染器提供图像且模型可接收时，可查看关键帧联系表和 390 px 手机预览。修订后须再次审片，才能用 `video_motion_finish` 提交。

检查多个场景的衔接时，用 `video_motion_inspect_film` 在约定区间逐秒取样，按结果中的 `nextSecond` 继续翻页。对未覆盖、未验证或主体没有变化的时段，结合原声和实际画面回看，区分有意留白、阅读停留和漏做的动作。导出后的影音同步需要回放成片核对。

在成片结构树中展开场景的「动效嵌套层」，再点「场景合成」下的合成名称，下一列会显示该合成的对象。展开含「可编辑部件」的对象即可查看各个部件。静态画面直接展示，动态画面静音循环，两者都可以放大。整幕预览包含其他对象，部件预览只绘制该部件。以银河恒星盘为例，`video_motion_part_read` 返回旋臂的实际角度和持续帧数，`video_motion_part_set` 能单独改时长并保留角度。每秒 30 帧，120 帧就是 4 秒。普通剪辑按工程修订写入，自主精剪按草稿代次写入。[部件工具](../../packages/core/src/editing/motion-tools.ts) · [结构树层级](../../packages/core/src/editing/editorial-tree.ts) · [场景与部件预览](../../desktop/src/renderer/src/components/editing/MotionScopePreview.vue)

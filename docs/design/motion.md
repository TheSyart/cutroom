# 剪辑预览与动效绘制

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[创作库](../../desktop/src/renderer/src/components/editing/CreativeLibrary.vue)、[动效风格选择器](../../desktop/src/renderer/src/components/editing/MotionStylePicker.vue)、[动效导演规范](../../skills/motion-director/SKILL.md)、[动效工具](../../packages/core/src/editing/motion-tools.ts)、[逐幕审片与提交](../../packages/core/src/editing/motion-authoring.ts)、[人像小窗几何](../../packages/core/src/editing/motion-pip.ts)、[动效导出](../../packages/core/src/editing/motion-export.ts)

## 从表达目的选动效和镜头

在顶栏打开「创作库」，可按名称或编号检索，也可按目的、手法、载体和来源筛选。动效有 376 项，镜头有 19 项。首批 15 个白模演示空间机位，CAM16 至 CAM19 示范截图重新取景、二维分层强调、数字匹配和遮挡转场。镜内运动主要核对主体与取景，跨镜还要核对前后画面的空间关系和动作相位。

- **暂选。** 动效可选至多 3 项，镜头可选 1 项。参考改写型动效、镜头、案例和素材引用随本次消息发出。普通动效风格沿用原有连续选择。只选参考不会写入工程。
- **改写。** EV1 评分柱与 EV2 帕累托前沿保留原版参照。先读制作方法，把本次数据、解说时钟和素材视角带入设计。原片、白模和预览代理各自保留来源。
- **制作。** 内部绘制可用 CSS 立体图层和 `cm.webgl()`。高要求的光影、材质与投影可以走[混合制作](../architecture/hybrid-production.md)，用真实制作源生成试片，按实际时长衔接画面、声音和字幕。
- **授权。** 用 `video_motion_read` 核对工程动效设置和已授权范围。普通会话可通过 `video_motion_propose` 申请当次制作或工程持续授权，自主精剪也可在方案里确认。已有原声、字幕和剪口只按获准任务修改。

## 合成与审片

每幕可用 `overlay` 在原片上透明叠加，或用 `stage` 让动画占据主画面。`stage_pip` 在动画舞台上保留原片小窗，可选侧边人像卡、角落竖卡或圆形头像。提案还可约定画幅和非动效段的底衬。

提交每幕前，对最新绘制结果调用 `video_motion_inspect`。它在采样帧上检查字号、遮挡、重叠和静止等问题。渲染器提供图像且模型可接收时，可查看关键帧联系表和 390 px 手机预览。修订后须再次审片，才能用 `video_motion_finish` 提交。

检查多个场景的衔接时，用 `video_motion_inspect_film` 在约定区间逐秒取样，按结果中的 `nextSecond` 继续翻页。对未覆盖、未验证或主体没有变化的时段，结合原声和实际画面回看，区分有意留白、阅读停留和漏做的动作。导出后的影音同步需要回放成片核对。

在成片结构树中展开场景的「动效嵌套层」，再点「场景合成」下的合成名称，下一列会显示该合成的对象。展开含「可编辑部件」的对象即可查看各个部件。静态画面直接展示，动态画面静音循环，两者都可以放大。整幕预览包含其他对象，部件预览只绘制该部件。以银河恒星盘为例，`video_motion_part_read` 返回旋臂的实际角度和持续帧数，`video_motion_part_set` 能单独改时长并保留角度。每秒 30 帧，120 帧就是 4 秒。普通剪辑按工程修订写入，自主精剪按草稿代次写入。[部件工具](../../packages/core/src/editing/motion-tools.ts) · [结构树层级](../../packages/core/src/editing/editorial-tree.ts) · [场景与部件预览](../../desktop/src/renderer/src/components/editing/MotionScopePreview.vue)

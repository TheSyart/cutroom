# 运动语法、词级锚点与跨幕衔接规范（Motion Grammar）

> 目录：1. 三面空间纵深 · 2. 动作与阅读节拍 · 3. 词级重音锚定 · 4. 精准曲线与时长表 · 5. `cm` 运行时原语速查 · 6. 跨幕无缝衔接与防漏人

---

## 1. 三面空间纵深（拒绝把整幕塞进 1 个 div）

源自《Kimi 新旧套餐 v8》与《OpenAI 封号风波 v4》的成熟分层纪律，每幕按 `layer` 拆清三面：

1. **底幕层（`layer: 'backdrop'`，`bounds: { x: 0, y: 0, width: W, height: H }`）**：
   - 不透明地色 + 细腻空间纹理（低对比 SVG 坐标网格、柔和径向中心光、地平线分割线）；
   - 材质建立空间与主次。数据阅读时保持底幕固定。
2. **主舞台层（`layer: 'stage'`，拆为 2–5 个语义对象）**：
   - 例如：`title-header`（顶部标题+口径标签）、`hero-diagram`（核心 SVG 图解/折线/容量仓/产品界面）、`metric-panel`（数据对照区）、`takeaway-bar`（底部结论条）；
   - **持续主体贯穿**：同幕内多个节拍讲同一概念时，让同一个对象发生真实状态演化（条形生长、数值替换、旧项压暗至 `0.38`、窗口拆分成多格、卡片翻面），**绝不销毁重画切 PPT**。
3. **前景标注层（`layer: 'foreground'`）**：
   - 朱笔圈注、删除线、盖章、焦点箭头。在 `stage_pip` 模式下，前景层绘制在人像小窗之上，但严禁遮挡 `cm.stage.pipZone`。

---

## 2. 按语义组织动作与阅读

1. **交代与蓄势**。先让观众找到主体。例如一个待归档的信封在收件口上方轻轻倾斜，观众能看清它将向哪里去。用 `designBrief.subject` 绑定这个对象的 ID。
2. **触发与击中**。纸件落入收件口时指示灯才切换；把触发、位移与结果写到 `beats` 的 cue 和 action。需要改看另一个对象时通过该 beat 的 subject 覆盖主体。用重排、分裂、接触、揭示等变化解释内容。
3. **落定与阅读**。轨迹稳定后保持对象和镜头静止，留出辨认状态、读完结果的时间，按内容密度填写 `holds`。比如局部 30 fps 的帧 54–90 填 `{startFrame:54,endFrame:90,reason:"读完两项结果"}`，最后展示帧为 89。需要从概览走近一处细节时才使用推镜。

---

## 3. 词级重音锚定（Word-Anchor Discipline）

**铁律**：绝不按「每 3 秒出一个元素」瞎猜时间，也不拿粗略句首当动作点！

1. 先调用 `video_motion_read({ includeSpeechAnchors: { startSeconds, endSeconds } })` 获取本幕时间线窗口内可用的语音时间表。只有句级证据时保留句级精度，无配音时使用设计时钟；
2. 将目标关键词的工程时间线秒数换算为**场景局部秒数**：
   `localAt = wordTimelineSeconds - sceneStartSeconds`
3. 视觉动作稍微提前 `0.03–0.06s` 起手，让重音峰值（落章、数值到位、红叉划出）正好砸在口播重读字上；
4. **永远使用 `cm.localTime`（即 `0 .. duration`）编写 `draw`**！即使场景位于时间线第 `184.57s`，在 `draw` 中 `cm.localTime` 仍然是从 `0` 开始，永远不会发生坐标错位。

---

## 4. 实战曲线与时长速查表

| 动作类型              | 曲线（`cm.ease` / GSAP）    | 推荐时长                     | 细节要点                                                              |
| :-------------------- | :-------------------------- | :--------------------------- | :-------------------------------------------------------------------- |
| 主体入场（卡片/图表） | `cm.ease.expoOut`           | `0.45–0.62s`                 | 位移控制在 `18–32px`，禁用浮夸弹跳                                    |
| 快节奏标签/胶囊入场   | `cm.ease.power3Out`         | `0.24–0.36s`                 | 多项按口播或 `60ms` 错峰（`cm.stagger`）                              |
| 退场 / 清场           | `cm.ease.power3In`          | 入场的 `55%`（`0.24–0.32s`） | 干脆利落，为下一幕留出干净衔接                                        |
| 镜头推近（真实截图）  | `cm.ease.power2InOut`       | `0.90–1.20s`                 | 推近目标区后立刻叠加聚光遮罩 + 朱笔圈注                               |
| 数值灌入 / 柱状生长   | `cm.ease.power2Out`         | `0.90–1.40s`                 | 用 `cm.counter` 在 `96%` 进度锁死终值，**落定后静止 ≥1.2s 供阅读**    |
| SVG 路径/圈注/删除线  | `cm.ease.power2Out`         | `0.42–0.58s`                 | 路径设 `pathLength="1000"`，调 `cm.drawPath(el, p)`                   |
| 印章重击 / 结论砸落   | `cm.stamp(el, lt, at, box)` | `0.16s` (`power4In`)         | `scale 1.6 -> 1` + `rotate -12° -> -6°` + 容器确定性 2 帧 `±4px` 抖动 |

---

## 5. `cm` 运行时原语 API 速查

`draw(root, t, frame, gsap, cm)` 每次按帧纯净重绘，直接可用：

- `cm.localTime`：当前帧对应的场景局部秒数（推荐首选，`const lt = cm.localTime`）。
- `cm.stage`：`{ width, height, fps, duration, mode, contentZone, pipZone, subtitleZone }`。
- `cm.segment(lt, start, dur, easeFn?)`：返回 `[0, 1]` 缓动进度（默认 `cm.ease.expoOut`）。
- `cm.stagger(lt, index, start, step, dur, easeFn?)`：第 `index` 项错峰进度。
- `cm.cameraPush(el, lt, duration, maxScale = 1.032)`：给舞台容器施加从 `1.0` 到 `maxScale` 的平滑慢推。
- `cm.counter(el, from, to, lt, start, dur, fmt?)`：平滑数字滚动并在 `p >= 0.96` 时锁定精确终值 `to`。
- `cm.focusRelay(elements, activeIndex, dimOpacity = 0.38)`：当前项全亮、其余项柔暗。
- `cm.drawPath(svgPathEl, progress)`：自动驱动 `strokeDasharray` / `strokeDashoffset`。
- `cm.clipReveal(el, 'left' | 'right' | 'up' | 'down', progress)`：锐利遮罩揭幕。
- `cm.stamp(el, lt, at, containerEl?)`：重击盖章 + 2 帧冲击抖动。
- `cm.asset(key)`：获取 `video_motion_begin` 中声明的工程真实图片/静帧 data URL。

---

## 6. 跨幕无缝衔接与零漏人规范

1. **每幕 `stage` / `stage_pip` 必传不透明 `background`**：与该幕底色完全一致（如 `#071322`、`#121110`、`#F5F5F7`），绝不让舞台容器在 `lt = 0` 或尾帧做整幕 `opacity: 0` 淡出（否则底层原视频人物会闪出来！）。
2. **连续舞台的接缝**。用户要求在一段或全片连续使用舞台时，相接两幕应满足 `nextScene.startFrame = prevScene.startFrame + prevScene.durationFrames`。在交界前后抽帧，检查底层实拍是否意外闪现。只制作局部时，可按分镜直接交回原片。
3. **交接对象与关系**。上一幕的输入票据变为下一幕的首个归档项时，保留它的造型、颜色、边界处的屏幕位置和运动方向。根据新的构图换算局部位置；抽查边界前、中、后三帧。章节切换允许有意硬切，注明原因。

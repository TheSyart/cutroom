# 2.5D 实时产品 UI、渐进揭示与 3D 实物隐喻

本手册解决“动效做出来像静态 PPT 卡片墙”的顽疾，提供 4 套已验证的高级叙事手法。

---

## 1. 渐进连线生长（`growPath`）：先建骨架，再随台词联通

不要把流程图和连线一次性显示出来，而是按进度 `p ∈ [0, 1]` 让路径真实生长，接通后转为流动信号：

```js
function growPath(d, len, p, stroke = '#149a58', width = 3, dashFlow = 0) {
  const clamped = Math.max(0, Math.min(1, p))
  if (clamped <= 0.001) return ''
  if (clamped < 0.999) {
    const offset = (len * (1 - clamped)).toFixed(1)
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${offset}" />`
  }
  // 接通后切为流动信号脉冲线
  return (
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="0.32" />` +
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="12 10" stroke-dashoffset="${(-dashFlow).toFixed(1)}" />`
  )
}
```

### 反卡片墙标准节拍（Empty Slot → Sequential Drop → Connect → Bus）
1. **t = 0s**：先展示空的虚线物理插槽（`SLOT 01..04`，低对比度骨架），建立空间预期。
2. **随口播节拍**：每念到一个能力点，对应实体模块带微弹跳落入插槽（如 `appearAt: 13.0, 15.2, 16.8, 18.2`）。
3. **落位即联通**：相邻模块落位后立刻触发 `growPath` 生长连接线。
4. **总览回拉**：全部接通后激活底部双向总线或拉远镜展现全局架构。

---

## 2. 2.5D 实时产品界面 + 光标编排（取代丑陋静态截图）

演示软件操作（如 Cutroom 节点画布、顶部灵动岛、外部终端 MCP 调用）时，禁止贴一张模糊静态整屏截图：
- 用结构化 HTML/SVG 重建高保真、克制聚焦的 **2.5D 实时产品窗口**，施加轻度空间透视：
  `transform: perspective(1650px) rotateY(-4deg) rotateX(4deg)`。
- 界面内部只保留当前解说相关的真实控件（如顶栏 revision 递增与撤销闪烁、点阵画布、灵动岛脉冲、节点贝塞尔连线、底部输入框 `@ref` 芯片），文字清晰锐利。
- 配合 `macCursorSvg(x, y, clicking)` 沿缓动轨迹移动至目标按钮，触发 `.click-ripple` 扩散涟漪并联动界面状态变化。
- 演示外部 Agent 操控时，把 **2.5D 打字终端（`.term-window`）** 置于画布一侧，逐字打出真实命令后发射一条 `growPath` 信号弧线直击软件窗口的灵动岛，再触发画布节点实时亮起。

---

## 3. 连续大世界运镜（Continuous Pan & Zoom World）

当需要串讲 3 个并列对象（例如 GPT → Claude → Gemini 三座祭坛或 3 个工具演进）时，不要硬切 3 页孤立幻灯片：
- 构建一个宽画布连续世界（如 `width: 5400px`），把 3 个主体安放在 `x = 960, 2660, 4360`。
- 镜头随台词顺滑横摇（`camX: 960 → 2660 → 4360`），结尾再平滑拉远（`camScale: 1.0 → 0.44`）让三者同框进入全景，并在全景中通过 `growPath` 汇入中心主角。
- 所有前景提示、汇聚轨道均通过同一相机矩阵 `(camX, camScale)` 实时换算屏幕锚点，保证拉远过程零漂移、零穿模。

---

## 4. 用 3D 实物装置隐喻替代要点列表

遇到「4 条规范 / 4 项质检 / 3 大优势」类讲解，**禁止做 4 张文字卡片**，改用 4 个全画幅物理装置依次登场：

| 抽象概念 | 劣质做法（禁止） | 3D 实物隐喻示例（推荐） |
| --- | --- | --- |
| 叙事结构保护 / 原子批剪 | 写「支持原子剪辑、保护主线」的卡片 | 透视 3D 胶片轨道 + 龙门激光切刀精准切红段 + 黄铜护盾弹出锁住核心口播 |
| 删口癖 / 清停顿 / 音轨审校 | 写「自动去除嗯啊和停顿」的卡片 | 33 根倾斜 3D 铝制声波柱状地形 + 顶部钢爪夹出红色口癖柱并自动收拢缝隙 |
| 多层画面合成 / 字幕安全区 | 写「防字幕遮挡」的文字说明 | 等距 3D 爆炸三层画布（`rotateX(46deg) rotateZ(-20deg)`，`translateZ(-82 / 0 / +108px)`）+ 翠绿安全线激光卡尺 |
| 手机端窄屏可读性自检 | 写「支持手机端清晰预览」 | 10 层挤出旋转钛金手机（内嵌 390px 实时预览）+ `2.2×` 光学放大镜 + 4 颗通过绿灯 |

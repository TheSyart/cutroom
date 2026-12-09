# 实体材质视觉体系（Design Systems）

本手册提供经过实片验证的 4 套高质感视觉体系，彻底取代暗底霓虹与平面毛玻璃模板。**单部片子最多采用 1 套主体系（允许同一体系内亮/暗工坊按幕交替）。**

---

## 1. Braun 工业实体硬件（首选，适配科技/AI/产品解说）

灵感源自 Dieter Rams / Teenage Engineering 实体工业面板：用**多层内高光 + 实心挤出厚度边 + 接地环境阴影**建立真实触感。

### 亮暗交替色板
- **亮色工作台（开场/概念/总结）**：底纸 `#f4f1ea`（微暖米白），主墨 `#16171a`，次墨 `#5c606a`，点阵网格 `radial-gradient(rgba(20,22,26,.11) 1.2px, transparent 1.2px)`（`26px` 步距）。
- **暗色精密工坊（代码/终端/产品实操/3D 质检）**：底面 `#131418`（曜石墨灰），主白 `#f4f5f7`，次灰 `#8e95a3`，点阵网格 `rgba(255,255,255,.07)`。
- **克制强调色（最多 2 个）**：信号朱红 `#e84c1e`（痛点/警示/焦点切换）、工程翠绿 `#149a58`（接通/通过/验证成功）；其余全部保持高反差黑白灰中性阶。

### 核心实体材质 CSS 令牌
```css
/* 陶瓷实体面板（亮场） */
.hw-ceramic {
  background: linear-gradient(180deg, #ffffff 0%, #f6f3ec 100%);
  border: 1.5px solid #d5d0c3;
  border-radius: 18px;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.95),
    0 12px 0 #d5d0c3,
    0 24px 44px rgba(20, 22, 26, 0.14);
}

/* 曜石精加工机身（暗场） */
.hw-obsidian {
  background: linear-gradient(180deg, #22252d 0%, #17191f 100%);
  border: 1.5px solid #353945;
  border-radius: 18px;
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.14),
    0 12px 0 #0c0d11,
    0 26px 50px rgba(0, 0, 0, 0.45);
}

/* 拉丝钛金滑轨/台座 */
.hw-titanium {
  background: linear-gradient(135deg, #e5e7ec 0%, #c8cdd6 50%, #dfe2e8 100%);
  border: 1px solid #9da3af;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    0 8px 0 #8a909d;
}

/* 透视地平面（营造 2.5D 物理空间） */
.floor-plane {
  position: absolute;
  inset: 0;
  transform: perspective(1200px) rotateX(68deg);
  transform-origin: center 72%;
}
```

### 亮暗交替节奏原则
- 不要全片沉在黑底里：按叙事转折切换（例如「亮色纸本开场 → 暗色系统演播 → 亮色架构槽位 → 暗色 3D 质检 → 亮色金句收尾」），每次切换配 0.25s 干净明度过渡或物理遮罩硬切（Occlusion Wipe）。

---

## 2. 编辑纸本墨线（Editorial Ink，适配讽刺开场/故事/封面联动）

- 暖象牙纤维纸 `#f4f1ea` + 粗细有致的纯黑墨线 `#15161a` + 刻线阴影（cross-hatching）+ 信号朱红 `#e84c1e` 关键词高亮。
- 适合参数化 SVG 手绘角色（多姿态：跪拜/欢呼/奔跑）+ 棱面石碑/祭坛 + 夸张速度线/尘土云，与封面 `ink-editorial` 风格无缝统一。

---

## 3. 极简白底产品展示（Apple Clean Light，适配软件功能演示）

- 纯白 `#fafafa` + 极细 1px 灰边 `#e4e4e7` + 柔和接触阴影 `0 20px 60px rgba(0,0,0,0.08)`。
- 画面留白 ≥ 45%，单一焦点物体居中，标题字号 ≥ 56px（正文字号严格 ≥ 28px 确保手机端可读）。

---

## 4. 工程遥测数据（Data Telemetry，适配性能/指标对比）

- 深石板 `#111316` 或冷纸 `#f2f4f7`，等宽数字字体（`font-variant-numeric: tabular-nums`），刻度标尺与实测条形图必须随时间真实增长并停稳可读 ≥ 1.2s。

---

## 排版与可读性底线（1920×1080 基准）

| 层级 | 推荐字号 | 绝对底线 | 备注 |
| --- | --- | --- | --- |
| 主标题 / 章节金句 | `64–96px` | `48px` | 粗体，字距 `-0.02em`，单行不超过 14 个汉字 |
| 次级标题 / 节点名 | `34–44px` | `30px` | 保证 390px 手机横屏一眼看清 |
| 标签 / 徽章 / 说明 | `28–32px` | `28px` | 低于 `24px` 会触发可读性告警；注释类文字尽量用图形替代 |
| 品牌角标（右上角） | 高度 `64–76px` | — | 距顶/右 `30–44px`，同侧 `.corner-meta` 需左移让位（如 `right: 294px`） |

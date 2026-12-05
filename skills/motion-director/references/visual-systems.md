# 5 套经实战成片验证的视觉体系（Visual Systems）

这五套色板可作起点。已指定低模、纸片、像素等画面风格时，按对应风格手册确定造型和动作，并从品牌或题材建立统一字阶与色板。

> 目录：1. 朱批奏折 Editorial Ink · 2. 深青新闻 Newsroom Slate · 3. 蓝黑数据 Data Telemetry · 4. 苹果暖白 Apple Product · 5. 知识手账与情绪排版 Editorial Paper & Kinetic · 6. 字阶与手机端红线

整部视频（或同一章节）选一套主视觉体系，通过 `video_motion_begin` 的 `style` 统一声明 CSS 变量与组件类，并用 `background` 锁定不透明地色。

---

## 1. 朱批奏折（Editorial Ink）

**原型工程**：《Vibe Coding 筑基秘籍》（488s，1920×1080，右侧人像卡 + 真实证据截图 + 朱笔圈注印章）
**最适用**：深度观点口播、工程复盘、避坑清单、批注真实文档/截图。

```css
:root {
  --ground: #121110; /* 纯色墨地：禁用大面积暗部渐变防 H.264 色带 */
  --panel: #1c1b19; /* 面板底色，圆角 20px，1px solid #2A2826 */
  --panel-border: #2a2826;
  --ink: #f3eee6; /* 主墨白文字 */
  --muted: #8f8a82; /* 次要说明 */
  --gold: #f2b544; /* 重点金：每屏最多 1 处 */
  --cinnabar: #e5482e; /* 朱红：圈注/删除线/印章，一帧最多 1 个焦点 */
  --jade: #4cc38a; /* 翡翠绿：仅用于通过/对勾 */
}
.panel {
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 20px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}
.seal {
  border: 6px solid var(--cinnabar);
  color: var(--cinnabar);
  font-weight: 900;
  border-radius: 8px;
  background: rgba(18, 17, 16, 0.9);
}
```

---

## 2. 深青新闻（Newsroom Slate）

**原型工程**：《OpenAI 封号风波 v4》（63s，右侧人像卡 + 主工作窗口串联 + SVG 路径叙事）
**最适用**：科技新闻解读、行业事件追踪、多方关系图谱、商业故事。

```css
:root {
  --ground: #12191f; /* 舞台底色；backdrop 层可叠径向中心提亮 #283940 -> #182229 -> #10161B */
  --panel-dark: #1d2930;
  --panel-light: #f9f6ee; /* 强对比暖白证据卡，文字用 --ink-dark */
  --ink-light: #f9f6ee;
  --ink-dark: #172126;
  --muted: #a7b5b9;
  --orange: #eea06b; /* 结论/核心判断 */
  --mint: #88e3c7; /* 流程连线/开放路线 */
  --red: #ff6653; /* 封禁/受阻/警告 */
  --gold: #f9d989;
}
.env-horizon {
  position: absolute;
  left: 96px;
  right: 430px;
  bottom: 154px;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(157, 180, 175, 0.18),
    transparent
  );
}
```

---

## 3. 蓝黑数据（Data Telemetry）

**原型工程**：《Kimi 新旧套餐分析 · 动态收尾 v8》（169s，4K/1080p，全屏数据图表 + 网格柔光 + SVG 折线与容量仓）
**最适用**：硬核评测、多档套餐/算力/价格对比、折线图、比例条形图、系统架构与流道。

```css
:root {
  --ground: #071322; /* 深海蓝黑纯底 */
  --panel: #0a1c2c;
  --panel-border: #335b7a;
  --grid-line: #183044;
  --axis: #30485f;
  --ink: #eef8ff;
  --muted: #9bb3c8;
  --ice: #69c9ff; /* 数据主亮蓝 */
  --ice-soft: #bce8ff;
  --mint: #34d399; /* 增长/正向 */
  --coral: #ff6b5b; /* 下降/划除 */
}
.data-line {
  fill: none;
  stroke: var(--ice);
  stroke-width: 6;
  stroke-linecap: round;
  filter: drop-shadow(0 0 8px rgba(36, 136, 255, 0.35));
}
.data-panel {
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 16px;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
}
```

---

## 4. 苹果暖白（Apple Product）

**原型工程**：《iPhone AI / 苹果智能 v6》（423s，浅色包装 + 手机真实画面局部推近 + 右置人像）
**最适用**：消费电子/软件实测、清晰步骤教学、清新商务对比。
**防翻车铁律**：浅色体系最容易退化成枯燥白底 PPT！必须搭配**精密 SVG 矢量图表 / 设备框架 / 真实界面截图 / 细腻层级投影与结构标尺**，严禁只放白色圆角矩形堆文字。

```css
:root {
  --ground: #f5f5f7;
  --panel: #ffffff;
  --panel-border: #dcdce0;
  --track: #e8e8ed;
  --ink: #1d1d1f;
  --muted: #6e6e73;
  --accent: #0071e3; /* 苹果蓝：主高亮 */
  --cinnabar: #e5482e; /* 删改/下降/警示 */
  --jade: #2e9e6b; /* 保留/正向/提升 */
}
.card {
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 24px;
  box-shadow: 0 12px 32px rgba(29, 29, 31, 0.06);
}
```

---

## 5. 知识手账 & 情绪排版（Editorial Paper & Kinetic）

**原型工程**：《AI 科普 EP01 白板 v9》＋《账号验证风波 / 与小C书 v06》
**最适用**：概念科普、世界地图/关系脑图、强情绪开场钩子、反转吐槽。

- **知识手账（浅暖纸）**：地色 `#FAF6EE`，细点阵/淡格线 `#E7DFCE`，炭墨线条 `#22201E`，手绘荧光强调 `#E8A838` / `#2D6CDF` / `#D6453A`。核心动作是用 `cm.drawPath` 实时流式描绘线稿与连线。
- **情绪排版（高反差戏剧）**：深墨 `#101012` 或米白 `#F4F0E8` 高反差底，超大字重（`900`，`110–180px`）配合确定性微抖动、卡片 3D 翻面（`perspective + rotateY`）、碎裂散开或文字退格（严格按 `t` 切分字符串，绝不用 `setInterval`）。

---

## 6. 1080p 字阶与 390px 手机端红线

| 层级                         | 1920×1080 推荐字号 | 字重      | 强制说明                                                                    |
| :--------------------------- | :----------------- | :-------- | :-------------------------------------------------------------------------- |
| 开场钩子 / 情绪大字          | `88–136px`         | `850–900` | 字距 `-2px`，`line-height: 1.08`                                            |
| 主标题 / 核心结论数字        | `64–96px`          | `800–850` | 数字必开 `font-variant-numeric: tabular-nums`                               |
| 次标题 / 卡片标题 / 表格数据 | `44–56px`          | `650–750` | 表格必用 `table-layout: fixed` 防止数字跳宽                                 |
| 正文标签 / 轴刻度 / 注释     | **`32–42px`**      | `500–650` | **严禁低于 28px**（否则在 390px 手机屏直接糊成一片）                        |
| 底部工程字幕预留区           | 底部 `110–140px`   | —         | 舞台内容底沿控制在 `y <= 920`。大字镜头优先调整字号与位置，给原字幕留出空间 |

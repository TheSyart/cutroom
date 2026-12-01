# 6 大类实战 SVG/HTML/`cm` 代码蓝图（Production Recipes）

> 目录：1. 零基线比例条与发光数据折线 · 2. 因果物理隐喻（阀门/油箱/流道/窗口矩阵） · 3. 真实截图推近与朱笔圈注 · 4. 产品工作台/终端/群聊/双栏划除 · 5. 情绪动力学排版与翻面 · 6. 黄金钩子与可截图汇总总表

以下蓝图全部提炼自 7 个实战标杆工程。创作时按实际主题替换文案、数值、坐标系和视觉体系 Token，**严禁照抄假数据**。

---

## 蓝图 1 · 零基线比例柱状图 & 多点发光折线（源自《Kimi 新旧套餐 v8》）

**要点**：柱长必须按真实数值从 0 线性比例映射（绝不伪造差距）；用 `cm.counter` 保证终值精确不卡在 `1.034`。

```html
<!-- object: id="bars-hero", layer="stage", bounds={x:110,y:210,width:1700,height:660} -->
<div class="world">
  <div class="bar-row" data-ratio="0.056" data-at="1.2" data-to="575">
    <div class="tier">PLUS · ¥99</div>
    <div class="track"><div class="fill"></div></div>
    <div class="val">0 万</div>
  </div>
  <div class="bar-row" data-ratio="0.287" data-at="4.1" data-to="2975">
    <div class="tier">PRO · ¥199</div>
    <div class="track"><div class="fill"></div></div>
    <div class="val">0 万</div>
  </div>
  <div class="bar-row" data-ratio="1.000" data-at="7.4" data-to="10350">
    <div class="tier">MAX · ¥699</div>
    <div class="track"><div class="fill accent"></div></div>
    <div class="val">0 亿</div>
  </div>
</div>
```

```js
const lt = cm.localTime
const rows = [...root.querySelectorAll('.bar-row')]
rows.forEach((row, i) => {
  const at = Number(row.dataset.at)
  const ratio = Number(row.dataset.ratio)
  const to = Number(row.dataset.to)
  const enter = cm.segment(lt, at - 0.15, 0.45, cm.ease.expoOut)
  row.style.opacity = enter.toFixed(3)
  row.style.transform = `translateY(${((1 - enter) * 20).toFixed(1)}px)`
  const grow = cm.segment(lt, at, 1.15, cm.ease.power2InOut)
  row.querySelector('.fill').style.width = `${(ratio * grow * 100).toFixed(2)}%`
  const valEl = row.querySelector('.val')
  cm.counter(valEl, 0, to, lt, at, 1.15, (v) =>
    to >= 10000 ? `${(v / 10000).toFixed(3)} 亿` : `${Math.round(v)} 万`,
  )
})
```

**多点发光折线**（SVG `pathLength="1000"` + 逐点按词点亮）：

- 坐标轴先 `cm.clipReveal` 展开；
- 主折线 `<path class="data-line" pathLength="1000" d="M 120 420 L 680 180 L 1280 190"/>` 用 `cm.drawPath(line, cm.segment(lt, at, 1.2))` 分段绘出；
- 每个数据节点 `<circle>` 与悬浮数值 `<text>` 在对应口播词点弹出，同时给当前节点加柔和脉冲环（`r = 12 + 4 * Math.sin(lt * 4)`）。

---

## 蓝图 2 · 因果物理隐喻：流道 / 阀门 / 油箱 / 等效窗口矩阵（源自《Kimi v8》）

**要点**：抽象规则（如「5 小时阀门 vs 月池油箱」「12.5 个窗口」「3.48 倍扩仓」）绝不能只写成两段话！画出可一眼看懂的 SVG 装置：

- **管道流光**：`<path class="flow" d="M 420 260 H 920" stroke-dasharray="18 22"/>`，在 `draw` 中写 `flow.style.strokeDashoffset = (-lt * 140).toFixed(1)`，形成确定性持续流动感；
- **液位容器**：用 `<clipPath>` 裁切液面矩形，液面高度随 `cm.segment` 上升到准确刻度（如 `34%`），顶部叠一条确定性正弦微浪 `<path>`；
- **等效窗口矩阵（如 12.5 格）**：渲染 13 个圆角单元块，用 `cm.stagger(lt, i, startAt, 0.08, 0.25)` 逐格点亮前 12 格，第 13 格用 `cm.clipReveal(halfFill, 'left', p * 0.5)` 精准停在半格，旁侧大号数字同步落位 `12.5`。

---

## 蓝图 3 · 真实素材截图推近 + 聚光遮罩 + 朱笔圈注 + 盖章（源自《Vibe Coding》）

**要点**：`video_motion_begin` 中通过 `assets: [{ key: 'shot', assetId, sourceTime }]` 挂载真实截图或源视频静帧：

```html
<!-- object: id="evidence-frame", layer="stage" -->
<div class="win">
  <div class="titlebar">
    <span class="dot r"></span><span class="dot y"></span
    ><span class="dot g"></span><b>证据画面</b>
  </div>
  <div class="viewport">
    <img
      class="shot"
      data-asset="shot"
      style="width:100%;height:100%;object-fit:cover;transform-origin:68% 42%"
    />
    <div class="dim-mask"></div>
    <svg class="anno" viewBox="0 0 1200 720">
      <ellipse
        class="ring"
        cx="820"
        cy="300"
        rx="170"
        ry="62"
        pathLength="1000"
        fill="none"
        stroke="#E5482E"
        stroke-width="7"
        stroke-linecap="round"
      />
    </svg>
    <div class="seal">驳回</div>
  </div>
</div>
```

```js
const lt = cm.localTime
const zoom = cm.segment(lt, 0.8, 1.05, cm.ease.power2InOut)
const shot = root.querySelector('.shot')
shot.style.transform = `scale(${(1 + 0.55 * zoom).toFixed(4)})`
root.querySelector('.dim-mask').style.opacity = (zoom * 0.35).toFixed(3)
cm.drawPath(
  root.querySelector('.ring'),
  cm.segment(lt, 1.9, 0.5, cm.ease.power2Out),
)
cm.stamp(root.querySelector('.seal'), lt, 2.75, root.querySelector('.win'))
```

---

## 蓝图 4 · 双栏对照划除 / 终端 / 产品群聊流（源自《OpenAI v4》&《Agent 第十二期》）

- **双栏规则变化（旧 → 新）**：左栏三张规则卡按词点错峰落位；口播念到「取消周限额」瞬间，SVG 朱红斜划删除线以 `cm.drawPath` 干脆划过第 2 张卡并将该卡压暗至 `0.38`，同时右栏只保留继承过来的 2 张卡并亮起主强调边框。
- **终端 / 聊天工作台**：带 macOS 顶栏三点与标题条的深色窗口，逐条消息气泡按口播词点滑入，光标闪烁严格用 `Math.floor(lt * 2) % 2 ? 1 : 0`。
- **持续工作窗口**：把同一工作台作为多节拍主舞台，通过切换内部视图态（正常 → 封禁红盾 → 切换备用方案）完成整段叙事。

---

## 蓝图 5 · 情绪动力学排版 & 卡片翻转（源自《账号验证风波 / 与小C书 v06》）

- **单字/短语重击扩散**：遇到强叹息或转折金句，避开现有字幕区域，在动效对象中绘制超大字 `120–160px` 在词点瞬间 `scale 1.35 -> 1`，叠加 2 帧确定性微抖 `Math.sin(frame * 2.4) * decay * 6`；
- **卡片翻面反转**：外层 `perspective: 1400px`，正反面 `backface-visibility: hidden`，在反转词点用 `rotateY(0deg -> 180deg)` (`0.55s power2InOut`) 把「表面安慰卡」翻成「真实限制面板」。

---

## 蓝图 6 · 黄金钩子 & 结尾可截图总表（源自《Vibe Coding》&《Kimi v8》）

- **开场 3–6 秒黄金钩子**：高对比核心主张 + 2–3 个问题编号徽标按口播接力亮起（`cm.focusRelay`），右侧可配动态账本/关键图形预告，绝不堆满大段小字。
- **结尾汇总表**：采用规范 `<table style="table-layout:fixed;width:100%">`，表头 `40px`、数据格 `46–52px`、高亮推荐行用浅强调底色；按行错峰入场后**留足 ≥2.5 秒完全静止**方便观众截图保存。

---

## 蓝图 7 · 高保真工作台虚拟推镜（Virtual Camera Dolly & Pan）与实操光标动效

**要点**：讲解剪辑工作台、代码编辑器或复杂多面板产品时，**不要 1× 全景静止平铺整块软件线框**！把完整高保真深色工作台放进带圆角裁切（`overflow: hidden; bounds.y + bounds.height <= 900`）的视口容器 `.wb-clip` 中，通过确定性关键帧插值 `applyCam(world, t, keyframes)` 驱动镜头在全景（`1.0×`）与焦点局部（`1.42×–1.60×`）之间平滑推拉与摇移：

```js
function applyCam(el, t, kfs) {
  let x = kfs[0].x,
    y = kfs[0].y,
    s = kfs[0].s
  for (let i = 1; i < kfs.length; i++) {
    const a = kfs[i - 1],
      b = kfs[i]
    if (t >= b.t) {
      x = b.x
      y = b.y
      s = b.s
    } else if (t > a.t) {
      const p = cm.ease.power2InOut((t - a.t) / (b.t - a.t))
      x = a.x + (b.x - a.x) * p
      y = a.y + (b.y - a.y) * p
      s = a.s + (b.s - a.s) * p
      break
    }
  }
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`
}
```

- **三步实操编排**：① 全景 `1.0×` 建立空间方位 → ② `power2InOut` 推镜 `1.5×` 至时间线/右键菜单/决策卡局部，配合矢量光标移动、菜单 `back.out` 弹性弹出、引用胶囊沿弧线飞入输入框 → ③ 推镜至上栏或侧栏时，将移出视口外的底栏平滑淡出（`opacity: 0; visibility: hidden`），避免其未裁切矩形落入底部字幕碰撞检测区。
- **字号与质感红线**：工作台内部所有可见标签与按钮在 `1.0×` 下也保持 `≥ 28px`，配真实波形条、阴影层级与统一暗色暖金强调色，绝不用 2px 灰色线框和单一移动竖线敷衍。

# 3D 建模与真实官方 Logo 制作规范（3D & Logo Craft）

---

## 1. 官方 Logo 获取与离线内联铁律

Cutroom 动效沙箱（`motion-paint-surface.ts`）强制执行严格 CSP：**`img-src data:`**，任何 `/logos/foo.png` 或 `https://...` 外链图片在真实渲染中都会被拦截为空白。

### 标准管线（零破图、零山寨）
1. **矢量优先（SVG Path）**：对纯几何品牌标识（Cutroom、Claude、GPT/OpenAI、Gemini、Codex、GitHub、Meta、Figma），直接提取官方精确 SVG `<path>` 存入 `LOGO_PATHS` 字典，供 3D 立体挤出直接渲染，彻底去掉“白底小方块贴纸感”。
2. **位图图标（PNG/WebP）**：通过本地官方 App 图标、仓库资源或 `video_import_assets` 导入后，编译进 Cutroom 时统一转为离线 `data:image/png;base64,...` 写入 `LOGO_DATA` 映射表。
3. **2× Retina 预缩图防膨胀**：高分辨率角标/水印（如 `1024×341` PNG）若在 1080p 画面只显示 `76px` 高，编译内联前必须按 **2× 显示像素（如 `456×152`）** 预缩放，既避免缩图锯齿，又把 base64 体积从 ~300KB 压到 ~60KB，防止触发动效绘制超时。

---

## 2. 20 层 CSS `translateZ` 立体 SVG 雕塑（`sculptLogo3D`）

这是经 v6 成片实测质感最高、零穿模的真实 3D Logo 渲染方案：

```js
// 在 perspective: 900px; transform-style: preserve-3d 容器内堆叠 18–22 层 SVG 切片
function sculptLogo3D(id, size, opts = {}) {
  const {
    rotY = -22,
    rotX = 12,
    depth = 20,      // 18–22 层实体厚度
    step = 1.2,      // 每层 Z 步距（px）
    frontGrad = ['#f6f7f9', '#cfd5df'],
    sideColor = '#4a505c',
    rimColor = 'rgba(255,255,255,0.65)',
  } = opts
  const spec = LOGO_PATHS[id]
  const slices = []
  for (let i = depth; i >= 1; i--) {
    const shade = (0.42 + (1 - i / depth) * 0.46).toFixed(2)
    slices.push(
      `<svg viewBox="${spec.vb}" style="position:absolute;inset:0;width:100%;height:100%;transform:translateZ(${(-i * step).toFixed(1)}px);filter:brightness(${shade});">` +
        `<path d="${spec.d}" fill="${sideColor}" />` +
      `</svg>`
    )
  }
  const gid = `g_${id}_${Math.round(Math.abs(rotY))}`
  const front =
    `<svg viewBox="${spec.vb}" style="position:absolute;inset:0;width:100%;height:100%;transform:translateZ(0px);">` +
      `<defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%">` +
        `<stop offset="0%" stop-color="${frontGrad[0]}"/><stop offset="100%" stop-color="${frontGrad[1]}"/>` +
      `</linearGradient></defs>` +
      `<path d="${spec.d}" fill="url(#${gid})" stroke="${rimColor}" stroke-width="1.2"/>` +
    `</svg>`
  return (
    `<div style="position:relative;width:${size}px;height:${size}px;perspective:900px;">` +
      `<div style="position:relative;width:100%;height:100%;transform-style:preserve-3d;transform:rotateX(${rotX}deg) rotateY(${rotY}deg);">` +
        slices.join('') + front +
      `</div>` +
      `<div style="position:absolute;left:12%;right:12%;bottom:-14px;height:18px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.32),transparent);filter:blur(4px);"></div>` +
    `</div>`
  )
}
```

- **位图 Logo 硬件底板**：对不适合矢量拆层的彩色位图图标（如 Conductor、T3、Orca、AGY、ChatCut），使用 7–10 层圆角硬件底板（`border-radius: 22%` + `translateZ` 金属侧边 + 顶部玻璃微反光）承托 `<img>`，与立体 SVG Logo 视觉统一。

---

## 3. 3D 技术选型边界（避免穿模）

| 方案 | 适用场景 | 约束与避坑 |
| --- | --- | --- |
| **HTML/SVG + CSS `preserve-3d`**（主力推荐） | 立体 Logo、2.5D 产品窗口、等距爆炸图、3D 实体手机、机械装置 | 浏览器合成器原生深度缓冲，文字锐利、与 2D 标注自然交错、极少穿模；注意避免父元素意外加 `overflow:hidden` 拍平 `preserve-3d` |
| **Cutroom 原生 `scene3d`（Three.js）** | 独立纯几何 3D 场景（立方体阵列、旋转环、低模地形） | `scene3d` 仅支持 6 种基础几何体，且固定渲染在 `#stage` 之下，无法与 2D DOM 深度穿插；修改先 `video_scene3d_read` 再 `video_scene3d_edit` |
| **手写 Canvas2D 画家算法排序** | **禁用**（除极简单凸体） | 按面均值深度排序在多部件/凹槽/轨道场景必然 Z-fighting 穿模，严禁用于主视觉 |

---

## 4. 2.5D 群体角色与深度环防穿模技巧

当画面出现环绕石碑/核心物体的人物或道具群体时：
- 按椭圆轨道分配角度 `theta`，计算深度缩放 `depthScale = lerp(0.74, 1.08, (Math.sin(theta) + 1) / 2)`。
- 显式拆分为 **后层（`sin(theta) < 0`，置于中心石碑/Logo 后方）** 与 **前层（`sin(theta) >= 0`，置于中心石碑/Logo 前方）** 两个独立 DOM 容器。
- 角度增加 `+0.5` 相位偏移，避免任何角色恰好卡在 Logo 镂空处或石碑正中造成视觉穿模；底部汇聚连线/滑轨的锚点必须按当前世界缩放 `camScale` 动态计算屏幕坐标 `altarBaseY = Math.round(worldTop + baseOffset * camScale)`。

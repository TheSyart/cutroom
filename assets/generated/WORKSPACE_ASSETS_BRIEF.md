# Cutroom 工作台视觉素材生产规范（DS-03）

> 适用范围：取消原 `ProjectHome` 首页、改为「启动直达工作页」后的配套视觉素材。
> 视觉体系：**DS-03 极简黑白灰 + 克制的电光蓝紫活体微光（`--ai-live`）**，不再使用旧版暖影金（Warm Gold）或复古米白纸色。

---

## 1. 需要生成的素材清单（共 2 组 · 4 张 WebP）

| 序号 | 目标文件（相对仓库根目录）                                       | 用途与展示位置                         | 比例 & 目标分辨率     | 体积上限 | 主题                  |
| :--- | :--------------------------------------------------------------- | :------------------------------------- | :-------------------- | :------- | :-------------------- |
| 1a   | `desktop/src/renderer/src/assets/workspace-init-hero-dark.webp`  | 空白工作台「开剪就绪卡片」顶部横幅     | `16:6` · `1600 × 600` | ≤ 90 KB  | 暗色（Obsidian Dark） |
| 1b   | `desktop/src/renderer/src/assets/workspace-init-hero-light.webp` | 空白工作台「开剪就绪卡片」顶部横幅     | `16:6` · `1600 × 600` | ≤ 90 KB  | 亮色（Studio Paper）  |
| 2a   | `desktop/src/renderer/src/assets/project-empty-cover-dark.webp`  | 项目管理弹窗「无首帧封面工程」默认封面 | `16:9` · `960 × 540`  | ≤ 55 KB  | 暗色（Obsidian Dark） |
| 2b   | `desktop/src/renderer/src/assets/project-empty-cover-light.webp` | 项目管理弹窗「无首帧封面工程」默认封面 | `16:9` · `960 × 540`  | ≤ 55 KB  | 亮色（Studio Paper）  |

> **说明**：首次启动的 4 步全屏指引采用「真实工作台界面聚光灯高亮（Spotlight）」方案，无需额外绘制引导大图。

---

## 2. 色彩与构图红线（DS-03）

### 色彩锚点

- **暗色主题底色**：深曜石墨 `#0B0B0D`（画布）、`#131316`（面板）、`#1B1B1F`（抬升层），前景中性灰白 `#F5F5F7` / `#AEAEB8`。
- **亮色主题底色**：纯净纸白 `#F5F5F7`（画布）、`#FFFFFF`（卡片）、`#EAEAF0`（微抬升），前景石墨黑 `#121214` / `#565660`。
- **AI 活体彩光点缀（仅作轻柔环境涣散微光，占比 < 15%）**：电光蓝 `#4F8CFF`、柔和紫 `#9370FF`、清透青 `#2DD4BF`。

### 严格禁止项（Avoid）

- **禁止任何文字、字母、数字、Logo 水印或 UI 按钮**（所有文案由前端真实渲染）。
- **禁止暖金色、琥珀黄、复古牛皮纸米黄、高饱和赛博朋克多色杂烩**。
- **禁止传统多轨 NLE 杂乱时间线截图、密密麻麻旋钮/波形/推子**。
- **禁止画面边缘出现硬切黑框或白边**（四周边缘应平滑融入对应的暗色 `#131316` 或亮色 `#FFFFFF` 卡片底色）。

### 安全区与视觉焦点

- **Group 1（`16:6` 横幅）**：主体构图集中在**右侧 60% 或居中偏右**，底部留出 25% 柔和过渡区，方便前端叠加极简文字标题或无遮挡呈现；画面冷静、通透、低噪点。
- **Group 2（`16:9` 空封面）**：画面四周角部保持干净（前端会在左上角放分辨率/标签、右下角放时长角标），主体几何意象集中在中央 `60%` 区域。

---

## 3. 可直接复制的生图提示词（Prompts）

### Group 1a：`workspace-init-hero-dark.webp`（暗色 · 16:6 · `1600×600`）

**English Prompt（推荐）**：

> Ultra-minimalist architectural 3D studio editorial artwork for an AI-native video editing workspace, wide 16:6 panoramic composition. Deep matte obsidian graphite background (#131316) seamlessly fading to edges. Floating translucent frosted dark glass cinema frame plates arranged in calm geometric depth along an invisible director flow, connected by ultra-fine silver hairline curves. A subtle, ethereal diffused electric sapphire-blue and soft violet ambient aurora glow (#4F8CFF to #9370FF) gently radiating behind the central glass plate. Crisp monochrome studio lighting, Dieter Rams and Apple Pro Display hardware aesthetic, refined micro-grain, calm negative space on the left third, zero text, zero letters, zero UI buttons, no warm gold, no clutter, photorealistic octane render.

**中文提示词（备用）**：

> 极简主义 3D 工业设计质感宽幅横幅（16:6），面向 AI 原生视频剪辑工作台。深曜石墨灰哑光背景（#131316）向四周边缘平滑过渡。画面中悬浮着几片半透明深色磨砂玻璃电影画幅片层，沿导演叙事流呈克制的空间纵深排布，以极细银灰弧线轻柔串联。中央主片层背后透出一抹克制、通透的电光蓝紫涣散极光微光（#4F8CFF 渐变 #9370FF）。高反差黑白灰工作室布光，苹果工业设计质感，左侧三分之一留白干净，严禁出现任何文字、数字、按钮或暖金色元素。

---

### Group 1b：`workspace-init-hero-light.webp`（亮色 · 16:6 · `1600×600`）

**English Prompt（推荐）**：

> Ultra-minimalist architectural 3D studio editorial artwork for an AI-native video editing workspace, wide 16:6 panoramic composition. Pure crisp alabaster studio paper white background (#FFFFFF fading into #F5F5F7) seamlessly blending to edges. Floating satin-white and smoked frosted-glass cinema frame plates arranged in serene geometric depth, subtle graphite hairlines connecting them with soft diffused ambient occlusion shadows. A whisper-soft translucent electric blue and pale violet iridescent prism glow (#4F8CFF and #9370FF at low saturation) caressing the edge of the central glass plate. Bright daylight gallery studio lighting, Dieter Rams and Apple hardware aesthetic, clean negative space on the left third, zero text, zero letters, zero UI controls, no warm beige or gold, crisp photorealistic render.

**中文提示词（备用）**：

> 极简主义 3D 工作室质感宽幅横幅（16:6），面向 AI 原生视频剪辑工作台。纯净纸白背景（#FFFFFF 过渡至 #F5F5F7），边缘自然融白。画面中悬浮着缎面纯白与微烟灰磨砂玻璃电影画幅片层，以克制的几何纵深排布，配有柔和环境光影与极细石墨灰连线。中央玻璃片层边缘映出一缕极克制的清透电光蓝紫棱镜微光（低饱和）。明亮美术馆级漫反射布光，左侧三分之一留白，严禁任何文字、按钮、暖米黄或金色元素。

---

### Group 2a：`project-empty-cover-dark.webp`（暗色 · 16:9 · `960×540`）

**English Prompt（推荐）**：

> Minimalist 16:9 thumbnail cover illustration for an empty video project card in a dark monochrome creative studio app. Matte charcoal obsidian surface (#16161A) with subtle soft radial depth. Centered sculptural frosted dark-glass cinema aperture and minimal film frame silhouette with razor-sharp specular rim light, accompanied by a tiny faint electric blue-violet refraction gleam (#4F8CFF) on one edge. Clean uncluttered corners for badge overlays, calm monochrome aesthetic, zero text, zero icons, no gold, high-craft studio render.

**中文提示词（备用）**：

> 极简 16:9 暗色工程默认封面图。深炭灰哑光背景（#16161A）带柔和径向景深。画面正中是一枚精雕深色磨砂玻璃电影画框与光圈抽象几何体，轮廓有锐利银白高光边缘，一侧带极微弱的电光蓝紫折射微光。四角保持干净留白以便前端叠加角标，严禁文字、图标或暖金色。

---

### Group 2b：`project-empty-cover-light.webp`（亮色 · 16:9 · `960×540`）

**English Prompt（推荐）**：

> Minimalist 16:9 thumbnail cover illustration for an empty video project card in a light monochrome creative studio app. Soft cool studio paper surface (#F2F2F6) with gentle directional gallery light. Centered sculptural frosted-glass and matte anodized aluminum cinema frame silhouette casting a delicate soft shadow, with a faint clean prism shimmer of soft electric blue-violet (#4F8CFF) along one bevel. Completely clean uncluttered corners for badge overlays, pure high-craft Apple industrial minimalism, zero text, zero icons, no warm beige or gold.

**中文提示词（备用）**：

> 极简 16:9 亮色工程默认封面图。冷调纯净纸灰表面（#F2F2F6），柔和美术馆侧光。画面正中是一枚磨砂玻璃与哑光阳极氧化铝质感的极简电影画框几何体，投下轻柔细腻阴影，切角边缘带一缕极淡的电光蓝紫棱镜微光。四角完全干净留白，严禁文字、图标、暖米黄或金色。

---

## 4. 后期裁切与 WebP 压缩命令（macOS）

生成高清 PNG 后，可用 `ffmpeg` 或 `cwebp` 一键规范分辨率并压缩到体积预算内：

```bash
# Group 1：1600×600 (16:6)
ffmpeg -i raw-init-dark.png -vf "scale=1600:600:force_original_aspect_ratio=increase,crop=1600:600" -c:v libwebp -quality 84 -compression_level 6 desktop/src/renderer/src/assets/workspace-init-hero-dark.webp
ffmpeg -i raw-init-light.png -vf "scale=1600:600:force_original_aspect_ratio=increase,crop=1600:600" -c:v libwebp -quality 84 -compression_level 6 desktop/src/renderer/src/assets/workspace-init-hero-light.webp

# Group 2：960×540 (16:9)
ffmpeg -i raw-cover-dark.png -vf "scale=960:540:force_original_aspect_ratio=increase,crop=960:540" -c:v libwebp -quality 84 -compression_level 6 desktop/src/renderer/src/assets/project-empty-cover-dark.webp
ffmpeg -i raw-cover-light.png -vf "scale=960:540:force_original_aspect_ratio=increase,crop=960:540" -c:v libwebp -quality 84 -compression_level 6 desktop/src/renderer/src/assets/project-empty-cover-light.webp
```

压缩后验证体积预算：

```bash
ls -lh desktop/src/renderer/src/assets/workspace-init-hero-*.webp desktop/src/renderer/src/assets/project-empty-cover-*.webp
npm --prefix desktop run bundle:budget
```

---

## 5. 随 `ProjectHome` 下线而退役的旧素材清单（共 6 个文件）

以下 6 个文件此前仅由 `ProjectHome.vue` 引用，随首页移除一并清理，同时可释放约 290 KB 渲染包体积：

- `desktop/src/renderer/src/assets/cutroom-console-wide-dark.webp`
- `desktop/src/renderer/src/assets/cutroom-console-wide-light.webp`
- `desktop/src/renderer/src/assets/cutroom-console-compact-dark.webp`
- `desktop/src/renderer/src/assets/cutroom-console-compact-light.webp`
- `desktop/src/renderer/src/assets/cutroom-wordmark-hero-dark.svg`
- `desktop/src/renderer/src/assets/cutroom-wordmark-hero-light.svg`

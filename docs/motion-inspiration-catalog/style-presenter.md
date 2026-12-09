# 真人口播图文包装

下三分之一、人名条、人像小窗、跟词贴纸、实录 B-roll。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 真人口播图文包装的设计规范与三个真实事例

**选用条件**　信息跟随讲话进入，同时保留人脸、口型与原声节奏。

- **造型**　从真实源帧标出脸、手势、烧录字幕和视线；将标签放在可用负空间，必要时调整图解舞台比例。
- **动作**　在关键词上落标或印章，话意落定后退出；切补画时留原声带路，重回人像应接在同一语义段。
- **返修**　人像窗口、原声、字幕轨、强调对象分离。合成旁白已授权重排时，按新音频同步字幕锚点和相邻切点；真人口播保留自然停顿。
- **验收**　看含手势的起始、中段和末帧，检查人眼、嘴和烧录字幕均可见；听回切点，词尾与吸气完整。

**在 Cutroom 试做**　让两项注解随自然停顿错时入场，避开人物脸部。 读取 `references/graphics-entrances.md#G02`。

**真实事例**

- Leaf · 剪辑与动效实验 · 作品片段 · [红章卡在“割”字并移开人眼](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBMRoboAA_yg2.jpg)。作者记录落点在 4.28 秒；返修把印章移到纸条。
- SeeCut · 样片 · [同源口播精剪成片](https://github.com/YeJe-cpu/SeeCut/releases/tag/demo-v1)。人物全屏和小窗切换，配有证据截图、卡片和圈注。
- Leaf · 剪辑与动效实验 · 作品片段 · [真人胸前贴纸](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。人物保留在画面中，贴纸的落点避开面部。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### E01-01 · HyperFrames · Blend Difference 至 Matrix Decode

- 动效组件 · [Blend Difference](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-blend-difference) · [演示](https://hyperframes.heygen.com/catalog/components/caption-blend-difference)。文字特效。
- 动效组件 · [Camera Follow Captions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-camera-follow) · [演示](https://hyperframes.heygen.com/catalog/components/caption-camera-follow)。动态字幕、相机运动、字体排版。可调 强调色、Framing、Smear
- 动效组件 · [Clip Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-clip-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/caption-clip-wipe)。动态字幕、擦除、逐步显现。
- 动效组件 · [Editorial Emphasis](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-editorial-emphasis) · [演示](https://hyperframes.heygen.com/catalog/components/caption-editorial-emphasis)。动态字幕、字体排版。
- 动效组件 · [Emoji Pop](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-emoji-pop) · [演示](https://hyperframes.heygen.com/catalog/components/caption-emoji-pop)。动态字幕。
- 动效组件 · [Glitch RGB](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-glitch-rgb) · [演示](https://hyperframes.heygen.com/catalog/components/caption-glitch-rgb)。动态字幕。
- 动效组件 · [Gradient Fill](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-gradient-fill) · [演示](https://hyperframes.heygen.com/catalog/components/caption-gradient-fill)。动态字幕、渐变。
- 动效组件 · [Highlight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-highlight) · [演示](https://hyperframes.heygen.com/catalog/components/caption-highlight)。动态字幕。
- 动效组件 · [Kinetic Slam](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-kinetic-slam) · [演示](https://hyperframes.heygen.com/catalog/components/caption-kinetic-slam)。动态字幕、字体排版。
- 动效组件 · [Matrix Decode](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-matrix-decode) · [演示](https://hyperframes.heygen.com/catalog/components/caption-matrix-decode)。动态字幕。

### E01-02 · HyperFrames · Neon Accent 至 Lower Third — Bold Block

- 动效组件 · [Neon Accent](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-neon-accent) · [演示](https://hyperframes.heygen.com/catalog/components/caption-neon-accent)。动态字幕、辉光。
- 动效组件 · [Neon Glow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-neon-glow) · [演示](https://hyperframes.heygen.com/catalog/components/caption-neon-glow)。动态字幕、辉光。
- 动效组件 · [Parallax Layers](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-parallax-layers) · [演示](https://hyperframes.heygen.com/catalog/components/caption-parallax-layers)。动态字幕、视差、三维、景深。
- 动效组件 · [Particle Burst](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-particle-burst) · [演示](https://hyperframes.heygen.com/catalog/components/caption-particle-burst)。动态字幕、粒子。
- 动效组件 · [Pill Karaoke](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-pill-karaoke) · [演示](https://hyperframes.heygen.com/catalog/components/caption-pill-karaoke)。动态字幕。
- 动效组件 · [Texture](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-texture) · [演示](https://hyperframes.heygen.com/catalog/components/caption-texture)。动态字幕、纹理、遮罩。可调 texture
- 动效组件 · [Weight Shift](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caption-weight-shift) · [演示](https://hyperframes.heygen.com/catalog/components/caption-weight-shift)。动态字幕、极简、字体排版。
- 镜头模块 · [Lower Third — Accent Underline](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-accent-underline) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-accent-underline)。人物信息条、叠层、访谈、极简。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — BILD Style](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lower-third-bild) · [演示](https://hyperframes.heygen.com/catalog/blocks/lower-third-bild)。人物信息条、叠层。1920 × 1080 · 8 秒 · 可调 TXT_MAIN_1_Line、TXT_SUB
- 镜头模块 · [Lower Third — Bold Block](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-bold-block) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-bold-block)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒

### E01-03 · HyperFrames · Lower Third — Clean Bar 至 News Ticker

- 镜头模块 · [Lower Third — Clean Bar](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-clean-bar) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-clean-bar)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Color Block](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-color-block) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-color-block)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Dark Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-dark-card) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-dark-card)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Kicker Name](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-kicker-name) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-kicker-name)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Mask Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-mask-reveal) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-mask-reveal)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Side Rule](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-side-rule) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-side-rule)。人物信息条、叠层、访谈、极简。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Soft Pill](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-soft-pill) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-soft-pill)。人物信息条、叠层、访谈、极简。1920 × 1080 · 4.8 秒
- 镜头模块 · [Lower Third — Stack Bars](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-stack-bars) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-stack-bars)。人物信息条、叠层、访谈。1920 × 1080 · 4.8 秒
- 镜头模块 · [Neon Border](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lt-neon-border) · [演示](https://hyperframes.heygen.com/catalog/blocks/lt-neon-border)。人物信息条、辉光、循环。1920 × 1080 · 4.8 秒 · 可调 Name、Role、强调色、Movement
- 镜头模块 · [News Ticker](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/news-ticker) · [演示](https://hyperframes.heygen.com/catalog/blocks/news-ticker)。人物信息条、叠层。1920 × 1080 · 7 秒

### E01-04 · HyperFrames · YouTube Lower Third

- 镜头模块 · [YouTube Lower Third](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-lower-third) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-lower-third)。叠层。1920 × 1080 · 4.5 秒

### E02-01 · Leaf · 剪辑与动效实验 · 多轨数字人口播 至 红章卡在“割”字并移开人眼

- 作品片段 · [多轨数字人口播](https://x.com/i/article/2127389238341849089)。人物、透明字幕、贴纸、配乐和音效分别入轨后对齐。
- 作品片段 · [真人胸前贴纸](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。人物保留在画面中，贴纸的落点避开面部。
- 作品片段 · [红章卡在“割”字并移开人眼](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBMRoboAA_yg2.jpg)。作者记录落点在 4.28 秒；返修把印章移到纸条。

### E03-01 · OpenMotion · 双角色、代码和录屏混剪 至 实拍开箱剪辑对照

- 参考片 · [双角色、代码和录屏混剪](https://github.com/JuneYaooo/rea-video/blob/main/docs/cases/dual_role/report_en.md) · [演示](https://raw.githubusercontent.com/JuneYaooo/rea-video/main/docs/cases/videos/dual_role.mp4)。项目引用的外部参考片，附原始案例分析。
- 参考片 · [实拍开箱剪辑对照](https://github.com/JuneYaooo/rea-video/blob/main/docs/cases/unboxing/report_en.md) · [演示](https://raw.githubusercontent.com/JuneYaooo/rea-video/main/docs/cases/videos/unboxing.mp4)。项目引用的外部参考片，附原始案例分析。

### E04-01 · RAEA · 人脸画框 至 动态字幕

- 源码案例 · [人脸画框 · parts/brand/face-frame](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/face-frame.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [动态字幕 · parts/brand/captions](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/captions.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [动态字幕 · parts/reel/captions](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/reel/captions.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E05-01 · Remotion · 透明背景订阅提示条

- 样片 · [透明背景订阅提示条](https://www.remotion.dev/prompts/transparent-call-to-action-overlay)。用可叠加在视频上的底部横条展示频道头像与订阅信息，观察按钮和文字如何跟随入场。

### E06-01 · SeeCut · 同源口播原片 至 同源口播精剪成片

- 样片 · [同源口播原片](https://github.com/YeJe-cpu/SeeCut/releases/tag/demo-v1)。数字人正对镜头讲话，作为同一段精剪成片的基线。
- 样片 · [同源口播精剪成片](https://github.com/YeJe-cpu/SeeCut/releases/tag/demo-v1)。人物全屏和小窗切换，配有证据截图、卡片和圈注。

### E07-01 · iArt Motion Skills · 一个想法的短片 至 直播讲员与经文章节

- 口播实作 · [一个想法的短片 · One Idea](https://github.com/iart-ai/talking-head-skills/blob/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/examples/one-idea/README.md) · [演示](https://raw.githubusercontent.com/iart-ai/talking-head-skills/eac1f6b01467f6f95d8ab7602310ba0ff67ed91b/examples/one-idea/film.mp4)。由生成的讲者出镜约五秒，随后切到有配音的步骤图文；作者提供完整成片、分镜数据与原始镜头。
- 口播实作 · [复利口播与动态图表 · Compound Interest](https://github.com/iart-ai/b-roll-skills/blob/bcd56742a8a99edaa699a6f7bc5a45922a8ec567/examples/compound-interest/README.md) · [演示](https://raw.githubusercontent.com/iart-ai/b-roll-skills/bcd56742a8a99edaa699a6f7bc5a45922a8ec567/showcase.gif)。模拟口播画面旁建立本金和利率卡，讲到关键数字时切换成增长曲线与比较图。
- 口播实作 · [飞往各行星要多久 · Travel Times to the Planets](https://github.com/iart-ai/b-roll-skills/blob/bcd56742a8a99edaa699a6f7bc5a45922a8ec567/examples/travel-times/README.md)。讲到地月航程、火星及木星时，对应显示飞行路径、轨道形状和时长条。
- 实例源码 · [播客主持人与嘉宾 · Off the Record](https://github.com/iart-ai/lower-thirds-skills/blob/58d3623da95a2c97a4890a2d3f6d9d67e040b3d7/examples/podcast/index.html)。红线先横向划出米白色人名条，姓名与斜体职务再浮现。示例内含主持人与嘉宾两张卡。
- 实例源码 · [直播姓名牌 · PixelPilot](https://github.com/iart-ai/lower-thirds-skills/blob/58d3623da95a2c97a4890a2d3f6d9d67e040b3d7/examples/twitch-stream/index.html)。青色霓虹描出斜切深色面板，姓名带色散砸入，退出时像电视关机。
- 实例源码 · [直播讲员与经文章节 · Rooted](https://github.com/iart-ai/lower-thirds-skills/blob/58d3623da95a2c97a4890a2d3f6d9d67e040b3d7/examples/church-livestream/index.html)。深棕色衬底上先画金线，再升起姓名或经文章节，共用同一温和的动效。

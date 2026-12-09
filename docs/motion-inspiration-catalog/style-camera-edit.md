# 镜头运动与转场

推拉摇移、环绕、遮挡切、匹配切、移轴、J/L cut。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 镜头运动与转场的设计规范与三个真实事例

**选用条件**　通过观察位置或剪口改变注意力，并建立前后镜的空间或节奏关系。

- **造型**　写起幅、落幅、焦点、连续参照物与运动轴。真实画面用可用画幅、源机位或替代剪口；知识示意可建可改变机位的空间。
- **动作**　根据要揭示的细节安排起势、经过、到位与保持；遮挡切落在遮挡最大的一帧，匹配切对齐轮廓、轴线或动作相位。
- **返修**　原片的推拉、屏幕 3D 变换用工程镜头命令；幕内虚拟相机和转场遮罩按动效对象组织；声音先入或滞留在剪辑层执行。
- **验收**　逐帧对照切口两侧，方向不意外翻转；拖回中点构图相同；真绕拍能看到原来遮住的侧面，二维裁切不能补出新机位。

**在 Cutroom 试做**　把两张素材的轮廓与中心对齐，检查切点两侧。 读取 `references/camera-cuts.md#C18`。

**真实事例**

- Video ShotCraft · 镜头配方 · [前景遮挡隐形切 · invisible-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/transition-hidden-cut.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/invisible-cut.mp4?v=1790980736890)。一张大卡横扫遮满镜头，趁完全遮挡换页，再让卡片飞出。
- Video ShotCraft · 镜头配方 · [俯仰揭示 · tilt-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/overhead-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/tilt-reveal.mp4?v=1790980736840)。将平躺的页面逐渐抬正并推近，最后轻微越过目标再落稳。
- Lemo-Opuscar · 样片 · [移轴微缩《玩具城早高峰》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/tilt-shift/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/tilt-shift.mp4)。从高处看早高峰，用移轴景深和延时运动让城市看起来像桌面模型。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L03 · 实时倒计时分屏 / Live Countdown Split-screen

**制作与验收**　让所有分屏引用同一倒数时钟，事件切点与数字过零分开控制。检查任意跳帧均能读到正确余时，零点结束动作只发生一次。

**实片**　[实时倒计时分屏《自己倒数》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/countdown/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/countdown.mp4)。发射前的实时时钟贯穿画面，直播视角逐渐排成九宫格，到点火时再合拢。

### L04 · 城市交响曲 / City Symphony

**制作与验收**　以城市一天的时序组织街道、交通与人流，让相似方向或重复动作跨地点接续。检查快切段仍能认出空间与时刻变化。

**实片**　[城市交响曲《纽约的一天》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/city-symphony/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/city-symphony.mp4)。将纽约的车流和行人剪成有节奏的延时网格，并排对照旧影像与当代街道。

### L23 · 浮世绘 / Ukiyo-e

**制作与验收**　将浪、人物、山景拆成套色木版层，以近快远慢的平移揭示空间；版纹固定在版上，远山是稳定方位参照。

**实片**　[浮世绘《走向远山》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/ukiyoe/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/ukiyoe.mp4)。镜头沿木版画长卷前移，以巨浪和远山组织旅人的行程。

### L33 · 刮版画长镜头 / Scratchboard Long Take

**制作与验收**　先设计一条连续可走通的版画空间路线，让遮挡物和地标依次经过；同一点来回 seek 时，路标位置与版纹一致。

**实片**　[刮版画长镜头《三十三只》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/printed-long-take/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/printed-long-take.mp4)。镜头在刮版画质感的北海道河谷连续穿行，以丹顶鹤的数量推动叙述。

### L41 · 扁平尺度漫游 / Scale Zoom Explainer

**制作与验收**　跨尺度移动时保留可追踪的共同形状，把上一层细节变成下一层整体；每跨一级留尺度参照，防止失去方位。

**实片**　[扁平尺度漫游《一路往下缩》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/flat-space-explainer/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/flat-space-explainer.mp4)。平面几何随镜头从银河逐级缩进病毒尺度，角落的量尺跟着数量级改变。

### L64 · 后室录像带 / Liminal Found Footage

**制作与验收**　先建稳定的走廊透视与灯距，再加有限的手持偏移和模拟录像质感；绕过拐角前用地标维持方位。

**实片**　[后室录像带《夜班入职培训》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/backrooms/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/backrooms.mp4)。以夜班员工手持摄像机的视角，穿过日光灯下重复延伸的办公空间。

### L80 · 移轴微缩 / Tilt-Shift Miniature

**制作与验收**　先选符合比例的俯视机位，再以窄焦面与景深过渡营造微缩；路上运动按一致时间尺度，不让焦带误移。

**实片**　[移轴微缩《玩具城早高峰》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/tilt-shift/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/tilt-shift.mp4)。从高处看早高峰，用移轴景深和延时运动让城市看起来像桌面模型。

### L85 · 蜡笔立体世界 / Crayon World 3D

**制作与验收**　以蜡笔颗粒贴在空间表面，角色与摄影机共用深度关系；穿行时纹理随物体移动，前后遮挡可回看。

**实片**　[蜡笔立体世界《蝴蝶》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/crayon-world/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/crayon-world.mp4)。以第一视角穿过逐帧重画的蜡笔村庄，沿三维轨迹落到老人花园里的花上。

### L89 · 显微镜下 / Under the Microscope

**制作与验收**　先标尺度与观察范围，再切换倍率或取样点；视野圆、载物台和标尺独立，改变倍率时标尺同步。

**实片**　[显微镜下《量出来的蓝》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/microscope/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/microscope.mp4)。从玻片一路连续推近到细胞核，再在显微图像上划区比较两处蓝色。

### E01-01 · Bang Motion · 产品微距 至 连续动作解释片

- 叙事指导 · [产品微距 · Product macro](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L62)。依次对焦产品细节，直到片尾才展示完整外形。
- 叙事指导 · [前后对照 · Before / after](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L60)。移动分界线对照优化前后的结果，并切换展示的功能。
- 叙事指导 · [标志化为舞台 · Logo as stage](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L68)。镜头进入标志内部的几何空间，退出时才看见标志全貌。
- 叙事指导 · [连续一镜 · One continuous shot](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L57)。镜头始终在同一个空间行进，每个新位置开启一段内容。
- 风格指导 · [暗调电影片头 · Cinematic dark](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L81)。在粒子与局部辉光构成的暗场中向前推进。
- 风格示意图 · [连续动作解释片 · Continuous action](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/05-continuous-action.jpg)。围绕持续运动的主体换视角，将数字和路线嵌入同一个世界。

### E02-01 · EffectCraft · 空间切线轨迹 至 缓动曲线对照

- 源码案例 · [空间切线轨迹](https://github.com/storytold/effectcraft/blob/ed525612b7e0714d1b1d9303263df9a3eb8654f7/examples/ae-spatial-tangents.jsx)。用独立脚本比较空间路径切线。
- 源码案例 · [缓动曲线对照](https://github.com/storytold/effectcraft/blob/ed525612b7e0714d1b1d9303263df9a3eb8654f7/examples/ae-ease-oracle.jsx)。对照关键帧速度与缓动采样的样例脚本。

### E03-01 · Emil Kowalski Skills · 原生屏幕转场 至 非均匀分组错时

- 代码配方 · [原生屏幕转场 · Screen transitions (Expo Router)](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L310)。通过 Expo Router 配置导航堆栈和原生页面过渡。
- 代码配方 · [复杂界面交叉切换 · Sequence: morph between two rich states with a crossfade](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L212)。单独处理进出图层，使两个内容密集的视图交接。
- 代码配方 · [容器缩放与视图交接 · Together: crossfade views in a resizing container](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L112)。让容器高度变化与内部视图交叉淡化同步进行。
- 代码配方 · [引导共享元素路径 · Carry: steer a shared layout animation through its parent](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L220)。移动承载共享元素的外容器以控制视觉轨迹。
- 代码配方 · [模糊交叉换景 · Masking a crossfade that won't settle](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L292)。在两种状态交叉时添加短暂虚焦，弱化重叠边缘。
- 代码配方 · [非均匀分组错时 · Overlap: Motion variants with a non-uniform stagger](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L46)。通过 Motion 变体为同组子项安排非均匀的进入时间。

### E04-01 · HyperFrames · Avatar Group Hover 至 Curtain Reveal

- 动效组件 · [Avatar Group Hover](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/avatar-group-hover) · [演示](https://hyperframes.heygen.com/catalog/components/avatar-group-hover)。可调 尺寸、Overlap、强调色
- 动效组件 · [Badge Pop](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/badge-pop) · [演示](https://hyperframes.heygen.com/catalog/components/badge-pop)。可调 数量、强调色、Surface
- 动效组件 · [Beat Timeline](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/beat-timeline) · [演示](https://hyperframes.heygen.com/catalog/components/beat-timeline)。可调 Beat count、Interval、Labels
- 动效组件 · [Camera Punch-In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/yt-camera-move) · [演示](https://hyperframes.heygen.com/catalog/components/yt-camera-move)。相机运动。
- 动效组件 · [Camera Rig Depth Stack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/camera-rig-depth-stack) · [演示](https://hyperframes.heygen.com/catalog/components/camera-rig-depth-stack)。官方场景 camera-rig-depth-stack
- 动效组件 · [Camera Shake](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/camera-shake) · [演示](https://hyperframes.heygen.com/catalog/components/camera-shake)。相机运动。可调 Shake profile、Intensity multiplier、Frequency multiplier、Include rotation (roll + tilt/pan)
- 动效组件 · [Card Resize](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/card-resize) · [演示](https://hyperframes.heygen.com/catalog/components/card-resize)。可调 Surface、强调色、Elevation
- 动效组件 · [Chromatic Aberration Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/chromatic-aberration-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/chromatic-aberration-wipe)。可调 方向、强调色、Aberration
- 动效组件 · [Colorama Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/colorama-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/colorama-wipe)。逐步显现、擦除、渐变、模糊。
- 动效组件 · [Curtain Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/curtain-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/curtain-reveal)。转场。可调 Curtain tone、Pelmet、Spotlight

### E04-02 · HyperFrames · Cut the Curve 至 Iris Reveal

- 动效组件 · [Cut the Curve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cut-the-curve) · [演示](https://hyperframes.heygen.com/catalog/components/cut-the-curve)。转场。可调 Subject、方向、Cut fraction、Cut blur
- 动效组件 · [Directional Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/directional-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/directional-wipe)。可调 色板、Corner
- 动效组件 · [Drift Hold](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/drift-hold) · [演示](https://hyperframes.heygen.com/catalog/components/drift-hold)。相机运动。可调 文字、强度
- 动效组件 · [Fade Through](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/fade-through) · [演示](https://hyperframes.heygen.com/catalog/components/fade-through)。转场。可调 Wash、幅度、Shape
- 动效组件 · [Focus Rack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/focus-rack) · [演示](https://hyperframes.heygen.com/catalog/components/focus-rack)。相机运动、景深、视差。可调 Card A label、Card B label、强调色
- 动效组件 · [Grid Pixelate Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/grid-pixelate-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/grid-pixelate-wipe)。转场、擦除、网格。
- 动效组件 · [Halftone Dissolve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/halftone-dissolve) · [演示](https://hyperframes.heygen.com/catalog/components/halftone-dissolve)。转场、纹理。可调 Dot size、方向、Dissolve at、强调色
- 动效组件 · [Icon Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/icon-swap) · [演示](https://hyperframes.heygen.com/catalog/components/icon-swap)。可调 Tone、尺寸、Shape、Blur
- 动效组件 · [Input Feedback](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/input-feedback) · [演示](https://hyperframes.heygen.com/catalog/components/input-feedback)。可调 Status、Value、Hint
- 动效组件 · [Iris Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/iris-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/iris-reveal)。转场。可调 Iris origin X、Iris origin Y、Open start、Register

### E04-03 · HyperFrames · Match Cut 至 Paper Collage Reveal

- 动效组件 · [Match Cut](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/match-cut) · [演示](https://hyperframes.heygen.com/catalog/components/match-cut)。转场。可调 强调色、Scene A label、Scene B label
- 动效组件 · [Menu Morph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/menu-morph) · [演示](https://hyperframes.heygen.com/catalog/components/menu-morph)。形状变换。可调 Actions、Tone、尺寸
- 动效组件 · [Micro Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/micro-transitions) · [演示](https://hyperframes.heygen.com/catalog/components/micro-transitions)。转场。可调 Badge、Tooltip、Badge tone、Travel
- 动效组件 · [Morph Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/morph-swap) · [演示](https://hyperframes.heygen.com/catalog/components/morph-swap)。转场、形状变换。可调 Swap start、Register、强调色、Exit
- 动效组件 · [Number Pop In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/number-pop-in) · [演示](https://hyperframes.heygen.com/catalog/components/number-pop-in)。可调 Value、Unit、Lift、Tone
- 动效组件 · [Ordered Dither Pass](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ordered-dither-pass) · [演示](https://hyperframes.heygen.com/catalog/components/ordered-dither-pass)。纹理、转场。可调 Matrix、方向、Levels、强调色
- 动效组件 · [Page Slide](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/page-slide) · [演示](https://hyperframes.heygen.com/catalog/components/page-slide)。可调 Outgoing label、Incoming label、强调色、Corner
- 动效组件 · [Pan Stations](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/pan-stations) · [演示](https://hyperframes.heygen.com/catalog/components/pan-stations)。相机运动。可调 Station count、Station labels、Dwell
- 动效组件 · [Panel Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/panel-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/panel-reveal)。逐步显现。可调 标题、宽度、Tone、Reveal
- 动效组件 · [Paper Collage Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/paper-collage-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/paper-collage-reveal)。逐步显现、转场。可调 Panels、Paper tone、Spread

### E04-04 · HyperFrames · Parallax Device Dive 至 Tabs Slide Indicator

- 动效组件 · [Parallax Device Dive](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/parallax-device-dive) · [演示](https://hyperframes.heygen.com/catalog/components/parallax-device-dive)。相机运动、视差、转场。可调 强调色、App title
- 动效组件 · [Parallax Unzoom](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/parallax-unzoom) · [演示](https://hyperframes.heygen.com/catalog/components/parallax-unzoom)。转场、逐步显现、视差、网格。
- 动效组件 · [Parallax Zoom](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/parallax-zoom) · [演示](https://hyperframes.heygen.com/catalog/components/parallax-zoom)。转场、视差、网格。
- 动效组件 · [Pull Back Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/pull-back-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/pull-back-reveal)。相机运动、逐步显现。可调 Detail text、标题、强调色
- 动效组件 · [Push In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/push-in) · [演示](https://hyperframes.heygen.com/catalog/components/push-in)。相机运动。可调 文字、强度
- 动效组件 · [Rubber Band Bumper](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/rubber-band-bumper) · [演示](https://hyperframes.heygen.com/catalog/components/rubber-band-bumper)。转场。可调 方向、强调色
- 动效组件 · [Scroll Camera Story](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/scroll-camera-story) · [演示](https://hyperframes.heygen.com/catalog/components/scroll-camera-story)。相机运动、视差。可调 Sections、Travel、Cues、强调色
- 动效组件 · [Skeleton Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/skeleton-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/skeleton-reveal)。逐步显现。可调 Name、Detail、Tone
- 动效组件 · [Success Check](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/success-check) · [演示](https://hyperframes.heygen.com/catalog/components/success-check)。可调 Tint、尺寸、Ring、Spin
- 动效组件 · [Tabs Slide Indicator](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/tabs-slide-indicator) · [演示](https://hyperframes.heygen.com/catalog/components/tabs-slide-indicator)。可调 强调色、宽度、Shape、Labels

### E04-05 · HyperFrames · Text Match Cut 至 Beat Freeze Cut

- 动效组件 · [Text Match Cut](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/text-match-cut) · [演示](https://hyperframes.heygen.com/catalog/components/text-match-cut)。转场、字体排版。可调 Outgoing text、Incoming text、模式、Gradient sweep
- 动效组件 · [Text Stagger](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/text-stagger) · [演示](https://hyperframes.heygen.com/catalog/components/text-stagger)。错时进场。可调 文字、尺寸、Tone、强调色
- 动效组件 · [Text State Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/text-state-swap) · [演示](https://hyperframes.heygen.com/catalog/components/text-state-swap)。可调 From text、To text、位移、Tone
- 动效组件 · [Tilt Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/tilt-card) · [演示](https://hyperframes.heygen.com/catalog/components/tilt-card)。可调 Eyebrow、标题、Glow、强调色
- 动效组件 · [Torn Paper Rip](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/torn-paper-rip) · [演示](https://hyperframes.heygen.com/catalog/components/torn-paper-rip)。转场、纹理。可调 方向、Paper tone、Roughness
- 动效组件 · [Type Match Cut](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/type-match-cut) · [演示](https://hyperframes.heygen.com/catalog/components/type-match-cut)。转场、字体排版。可调 文字、强调色
- 动效组件 · [Whip Pan Cut](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/whip-pan-cut) · [演示](https://hyperframes.heygen.com/catalog/components/whip-pan-cut)。转场、运动模糊。可调 方向、Whip start、强调色、Exit
- 动效组件 · [Zoom Through Transition](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/zoom-through-transition) · [演示](https://hyperframes.heygen.com/catalog/components/zoom-through-transition)。可调 Outgoing label、Incoming label、Depth、强调色
- 镜头模块 · [3D Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-3d) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-3d)。转场。1920 × 1080 · 11 秒
- 镜头模块 · [Beat Freeze Cut](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/beat-freeze-cut) · [演示](https://hyperframes.heygen.com/catalog/blocks/beat-freeze-cut)。转场。1920 × 1080 · 6 秒

### E04-06 · HyperFrames · Blur Transitions 至 Dolly Zoom (Vertigo Shot

- 镜头模块 · [Blur Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-blur) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-blur)。转场。1920 × 1080 · 20 秒
- 镜头模块 · [Camcorder HUD](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/camcorder-hud) · [演示](https://hyperframes.heygen.com/catalog/blocks/camcorder-hud)。相机运动、叠层。1920 × 1080 · 4 秒
- 镜头模块 · [Chromatic Radial Split](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/chromatic-radial-split) · [演示](https://hyperframes.heygen.com/catalog/blocks/chromatic-radial-split)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Cinematic Zoom](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/cinematic-zoom) · [演示](https://hyperframes.heygen.com/catalog/blocks/cinematic-zoom)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Cover Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-cover) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-cover)。转场。1920 × 1080 · 21 秒
- 镜头模块 · [Cross Warp Morph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/cross-warp-morph) · [演示](https://hyperframes.heygen.com/catalog/blocks/cross-warp-morph)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Destruction Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-destruction) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-destruction)。转场。1920 × 1080 · 14 秒
- 镜头模块 · [Dissolve Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-dissolve) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-dissolve)。转场。1920 × 1080 · 24 秒
- 镜头模块 · [Distortion Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-distortion) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-distortion)。转场。1920 × 1080 · 21 秒
- 镜头模块 · [Dolly Zoom (Vertigo Shot)](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/camera-dolly-zoom) · [演示](https://hyperframes.heygen.com/catalog/blocks/camera-dolly-zoom)。相机运动、景深、三维。1920 × 1080 · 4 秒 · 可调 方向、幅度、Camera-to-subject distance at the start of the move、缓动

### E04-07 · HyperFrames · Domain Warp Dissolve 至 Mechanical Transitions

- 镜头模块 · [Domain Warp Dissolve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/domain-warp-dissolve) · [演示](https://hyperframes.heygen.com/catalog/blocks/domain-warp-dissolve)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Editorial Flash Overlay](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/editorial-flash-overlay) · [演示](https://hyperframes.heygen.com/catalog/blocks/editorial-flash-overlay)。光线、转场、叠层。1920 × 1080 · 4 秒
- 镜头模块 · [Flash Through White](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/flash-through-white) · [演示](https://hyperframes.heygen.com/catalog/blocks/flash-through-white)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Frost Sequence Camera Orbit](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/frost-sequence-camera-orbit) · [演示](https://hyperframes.heygen.com/catalog/blocks/frost-sequence-camera-orbit)。三维运动、粒子。1920 × 1080 · 22.5 秒
- 镜头模块 · [Glitch](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/glitch) · [演示](https://hyperframes.heygen.com/catalog/blocks/glitch)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Gravitational Lens](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/gravitational-lens) · [演示](https://hyperframes.heygen.com/catalog/blocks/gravitational-lens)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Grid Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-grid) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-grid)。转场。1920 × 1080 · 11 秒
- 镜头模块 · [Light Leak](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/light-leak) · [演示](https://hyperframes.heygen.com/catalog/blocks/light-leak)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Light Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-light) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-light)。转场。1920 × 1080 · 21 秒
- 镜头模块 · [Mechanical Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-mechanical) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-mechanical)。转场。1920 × 1080 · 15 秒

### E04-08 · HyperFrames · Organic Light Leak Overl 至 Swirl Vortex

- 镜头模块 · [Organic Light Leak Overlay](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/organic-light-leak-overlay) · [演示](https://hyperframes.heygen.com/catalog/blocks/organic-light-leak-overlay)。转场、叠层。1920 × 1080 · 4 秒
- 镜头模块 · [Other Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-other) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-other)。转场。1920 × 1080 · 20 秒
- 镜头模块 · [Push Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-push) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-push)。转场。1920 × 1080 · 24 秒
- 镜头模块 · [Rack Focus](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/rack-focus) · [演示](https://hyperframes.heygen.com/catalog/blocks/rack-focus)。着色器、相机运动、景深。1920 × 1080 · 6 秒 · 可调 Near focal distance、Far focal distance、Focal length、Aperture (f-number)
- 镜头模块 · [Radial Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-radial) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-radial)。转场。1920 × 1080 · 20 秒
- 镜头模块 · [Ridged Burn](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ridged-burn) · [演示](https://hyperframes.heygen.com/catalog/blocks/ridged-burn)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Ripple Waves](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ripple-waves) · [演示](https://hyperframes.heygen.com/catalog/blocks/ripple-waves)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Scale Transitions](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/transitions-scale) · [演示](https://hyperframes.heygen.com/catalog/blocks/transitions-scale)。转场。1920 × 1080 · 15 秒
- 镜头模块 · [SDF Iris](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/sdf-iris) · [演示](https://hyperframes.heygen.com/catalog/blocks/sdf-iris)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Swirl Vortex](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/swirl-vortex) · [演示](https://hyperframes.heygen.com/catalog/blocks/swirl-vortex)。转场、着色器。1920 × 1080 · 4 秒

### E04-09 · HyperFrames · Text Clone Wall Transiti 至 Whip Pan

- 镜头模块 · [Text Clone Wall Transition](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-clone-wall-transition) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-clone-wall-transition)。转场、字体排版、擦除。1920 × 1080 · 2.4 秒
- 镜头模块 · [Thermal Distortion](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/thermal-distortion) · [演示](https://hyperframes.heygen.com/catalog/blocks/thermal-distortion)。转场、着色器。1920 × 1080 · 4 秒
- 镜头模块 · [Whip Pan](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/whip-pan) · [演示](https://hyperframes.heygen.com/catalog/blocks/whip-pan)。转场、着色器。1920 × 1080 · 4 秒

### E05-01 · Lemo-Opuscar · 《翼》 至 《鸟人》

- 分镜 · [《翼》 · 默片 3D 空战 · 正色片黑白 + 琥珀染色](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-1) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=12.917,17.917)（12.917–17.917 秒）。从双翼机的机头机位跟拍云间飞行，以光圈开场与穿云白场衔接默片镜头。
- 分镜 · [《宾虚》 · 3D 大竞技场战车赛 · 65mm 史诗](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-32) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=101.250,106.250)（101.25–106.25 秒）。在三维竞技场里调度战车起跑与追逐，以低角度扬尘和宽银幕质感表现速度。
- 分镜 · [《西区故事》 · 特艺七彩 3D 舞台](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-34) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=108.750,113.750)（108.75–113.75 秒）。从屋顶和街区网格的俯拍下降到舞者身边，以红橙晚霞和城市立面搭出舞台。
- 分镜 · [《音乐之声》 · 绘本感 3D 阿尔卑斯航拍](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-38) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=121.250,123.750)（121.25–123.75 秒）。高空穿云后沿阿尔卑斯山势下降，最终把视线交给山顶转圈的人物。
- 分镜 · [《法国贩毒网》 · 高架铁下追车 · 16mm 颗粒 3D](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-44) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=136.250,138.750)（136.25–138.75 秒）。沿高架铁轨下方的三维街道追车，用偏冷的颗粒画面和机位转向维持动势。
- 分镜 · [《骗中骗》 · 《星期六晚邮报》插画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-46) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=143.750,146.250)（143.75–146.25 秒）。在杂志封面质感的下注厅里一镜推近，从赔率板和柜台全景抵达核心人物。
- 分镜 · [《洛奇》 · 费城台阶日出 3D · 35mm 调色](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-49) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=151.250,156.250)（151.25–156.25 秒）。用晨光、长影与环绕升镜串起费城练拳和跑台阶的段落，呈现七十年代胶片质地。
- 分镜 · [《走出非洲》 · 3D 双翼机飞越东非裂谷](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-58) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=176.250,178.750)（176.25–178.75 秒）。镜头贴着湖面追随黄色双翼机，机身掠过时带起火烈鸟群与远处的暖雾。
- 分镜 · [《美国丽人》 · 郊区对称电影画面 + DV 录像](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-72) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=217.917,220.417)（217.917–220.417 秒）。在饱和而对称的郊区住宅和带录像标记的低清 DV 之间切换，以画质区分两种视角。
- 分镜 · [《鸟人》 · 3D 后台走廊长镜头](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-87) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=258.750,261.250)（258.75–261.25 秒）。镜头倒退着跟随后台演员，在狭窄走廊转弯穿行，最后冲进时代广场的亮光。

### E05-02 · Lemo-Opuscar · 《瞬息全宇宙》 至 800 星

- 分镜 · [《瞬息全宇宙》 · 光线步进多元宇宙跳切](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-95) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=281.250,287.917)（281.25–287.917 秒）。在不同渲染风格的世界间跳切，以反复出现的眼睛贴纸保持动作和视线的联系。
- 分镜 · [《一战再战》 · 3D 起伏公路追车 · 长焦压缩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-98) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=293.750,298.750)（293.75–298.75 秒）。以超长焦压缩起伏公路，让追逐中的车辆在层层坡顶间出现和消失。
- 感谢片 · [300 星 · 点灯人](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars300) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars300.mp4)。连续跟随 Clawd 点亮不同画风的星星，最后拉远揭示三百颗星构成的数字。
- 感谢片 · [800 星 · 反打](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars800) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars800.mp4)。从光束中的观影者切向观众席，在胶片烧穿后的反打镜头中揭开八百个座位上的名字。

### E06-01 · OpenMotion / Open Design · Black Friday | Bold Type 至 Macro Match-cut Rhythm

- 参考片 · [Black Friday | Bold Type and Ring Transitions](https://open-design.ai/templates/black-friday-bold-type-and-ring-transitions-motion-design/) · [演示](https://r.open-design.ai/files/e264aba4ad5628021d144278f217a010f5d0f8a8f7cbf9ea89699436285e2a47)。Promotional Ads · 文字动画、图形动画
- 模板 · [Macro Match-cut Rhythm](https://open-design.ai/templates/macro-match-cut-rhythm-motion-design/) · [演示](https://r.open-design.ai/files/f93d5b1681cf9f81d9a70cc7320afc22bdf9cb880556795ba0ec2e0078ef7c10)。Anthropic · 片头与背景 · 实拍剪辑

### E07-01 · RAEA · 屏幕震动 至 相机环绕

- 源码案例 · [屏幕震动 · games/screenshake](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/screenshake.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [相机环绕 · games/camera-orbit](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/camera-orbit.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E08-01 · React Bits · Dolly Gallery 至 Ravine

- Pro 组件 · [Dolly Gallery · Pro](https://pro.reactbits.dev/docs/components/dolly-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/dolly-gallery.webp)。进入按纵深铺开的层层图片。
- Pro 组件 · [Ember Reveal · Pro](https://pro.reactbits.dev/docs/components/ember-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/ember-reveal.webp)。烧蚀的洞口逐渐扩展，露出下一张图。
- Pro 组件 · [Frame Scrub · Pro](https://pro.reactbits.dev/docs/components/frame-scrub) · [演示](https://reactbits.dev/rbp/showcase/components/frame-scrub.webp)。滚动进度直接控制图片序列的播放位置。
- Pro 组件 · [Glitter Warp · Pro](https://pro.reactbits.dev/docs/components/glitter-warp) · [演示](https://reactbits.dev/rbp/showcase/components/glitter-warp.webp)。闪烁星点构成高速穿梭隧道。
- Pro 组件 · [Lightspeed · Pro](https://pro.reactbits.dev/docs/components/lightspeed) · [演示](https://reactbits.dev/rbp/showcase/components/lightspeed.webp)。星点拉成长线，模拟跃入超空间。
- Pro 组件 · [Long Exposure · Pro](https://pro.reactbits.dev/docs/components/long-exposure) · [演示](https://reactbits.dev/rbp/showcase/components/long-exposure.webp)。夜间道路上的车灯被拖成长曝光光轨。
- Pro 组件 · [Neural Tunnel · Pro](https://pro.reactbits.dev/docs/components/neural-tunnel) · [演示](https://reactbits.dev/rbp/showcase/components/neural-tunnel.webp)。发光神经束沿无尽隧道脉动。
- Pro 组件 · [Passage Gallery · Pro](https://pro.reactbits.dev/docs/components/passage-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/passage-gallery.webp)。镜头滑入照片排成的隧道。
- Pro 组件 · [Portal · Pro](https://pro.reactbits.dev/docs/components/portal) · [演示](https://reactbits.dev/rbp/showcase/components/portal.webp)。发光传送门可点击穿越，光线随加速拉长。
- Pro 组件 · [Ravine · Pro](https://pro.reactbits.dev/docs/components/ravine) · [演示](https://reactbits.dev/rbp/showcase/components/ravine.webp)。镜头在暗色峡谷中持续向前飞行。

### E08-02 · React Bits · Scroll Portal 至 Scroll Expand

- Pro 组件 · [Scroll Portal · Pro](https://pro.reactbits.dev/docs/components/scroll-portal) · [演示](https://reactbits.dev/rbp/showcase/components/scroll-portal.webp)。连续滚动穿过一层套一层的画框。
- Pro 组件 · [Star Swipe · Pro](https://pro.reactbits.dev/docs/components/star-swipe) · [演示](https://reactbits.dev/rbp/showcase/components/star-swipe.webp)。条状光迹向前汇聚形成跃迁。
- Pro 组件 · [Vortex · Pro](https://pro.reactbits.dev/docs/components/vortex) · [演示](https://reactbits.dev/rbp/showcase/components/vortex.webp)。无尽的粒子隧道持续旋转。
- 组件 · [Galaxy](https://reactbits.dev/backgrounds/galaxy) · [演示](https://reactbits.dev/assets/video/galaxy.mp4)。在星场中持续飞行，可触发跃迁与排斥粒子的交互。
- 组件 · [Hyperspeed](https://reactbits.dev/backgrounds/hyperspeed) · [演示](https://reactbits.dev/assets/video/hyperspeed.mp4)。夜间公路光轨延伸至远方，长按进入超高速穿梭。
- 组件 · [Light Tunnel](https://reactbits.dev/backgrounds/light-tunnel) · [演示](https://reactbits.dev/assets/video/lighttunnel.mp4)。光纤组成旋转隧道，彗星状光迹向纵深飞驰。
- 组件 · [Lightfall](https://reactbits.dev/backgrounds/lightfall) · [演示](https://reactbits.dev/assets/video/lightfall.mp4)。光束沿曲面隧道下落，长按可将其拉成长尾。
- 组件 · [Line Spiral](https://reactbits.dev/backgrounds/line-spiral) · [演示](https://reactbits.dev/assets/video/linespiral.mp4)。细光线盘入无尽隧道，点击会发出沿线传播的光波。
- 组件 · [Morph Slider](https://reactbits.dev/components/morph-slider) · [演示](https://reactbits.dev/assets/video/morphslider.mp4)。借位移扭曲把一张照片融入下一张。
- 组件 · [Scroll Expand](https://reactbits.dev/animations/scroll-expand) · [演示](https://reactbits.dev/assets/video/scrollexpand.mp4)。圆角媒体框随滚动扩大，直至铺满视口。

### E09-01 · Remotion · 手机模型从画面下方升起

- 样片 · [手机模型从画面下方升起](https://www.remotion.dev/prompts/apple-style-device-rise-animation)。将大型手机样机从底边抬升到中心，让上移距离与屏幕占比决定发布片的节奏。

### E10-01 · Transitions.dev · Page side-by-side

- 转场 · [Page side-by-side](https://transitions.dev/transitions/page-side-by-side/) · [演示](https://transitions.dev/detail.html?t=page-side-by-side)。前进与返回时，新旧页面并排横向交换位置。

### E11-01 · Video ShotCraft · 三连特写 至 虚焦接力

- 归档镜头 · [三连特写 · wright-triple-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/montage-rhythm-moves/WrightTripleCut.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/wright-triple-cut.mp4)。同一动作以三个短特写连续硬切，最后切回全景交代结果。
- 归档镜头 · [冲脸硬切 · smash-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/trailer-grammar-moves/SmashCut.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/smash-cut.mp4)。卡片与背景加速逼向镜头，突然硬切到静止全景。
- 归档镜头 · [慢推压迫 · slow-push-in](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/camera/tension-camera-moves/SlowPushIn.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/slow-push-in.mp4)。镜头缓慢加速逼近，周边暗角逐渐加深，然后硬切到亮场。
- 归档镜头 · [斜角滚正 · dutch-roll-to-level](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/camera/tension-camera-moves/DutchRollToLevel.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/dutch-roll-to-level.mp4)。机位先以倾斜地平线承载问题，解决方案出现时回弹至水平。
- 归档镜头 · [时钟扫描擦除 · clock-wipe](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/wipe-transitions/ClockWipe.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/clock-wipe.mp4)。以画面中心为轴旋扫一圈，扇形遮罩把旧页替换为新页。
- 归档镜头 · [暗场直航 · shot-transitions-4](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/shot-transitions/DarkTunnelTransition.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/shot-transitions-4.mp4)。旧画面沿方向退出，镜头短暂直穿暗场，随后迎上新的画面。
- 归档镜头 · [滑动变焦 · dolly-zoom](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/camera/depth-layer-moves/DollyZoomReal.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/dolly-zoom.mp4)。保持主体大小与位置，让背景不断膨胀，制造推轨变焦的压迫感。
- 归档镜头 · [立方体旋页 · cube-rotate](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/page-turn-transitions/CubeRotate.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/cube-rotate.mp4)。相邻两页贴在立方体相邻面上，侧转时一面渐暗，另一面转亮。
- 归档镜头 · [色块阶跃吞屏 · color-block-step-wipe](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/color-block-step-wipe/ColorBlockStepWipe.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/color-block-step-wipe.mp4)。单色色块分几次跳变扩张，覆盖全屏或带着卡片从角落推进。
- 归档镜头 · [虚焦接力 · shot-transitions-5](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/shot-transitions/FocusHandoffTransition.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/shot-transitions-5.mp4)。前景逐渐脱焦，后景反向变清晰，利用焦点转移交接两个区块。

### E11-02 · Video ShotCraft · 递进硬切串 至 前景遮挡隐形切

- 归档镜头 · [递进硬切串 · beat-cut-accelerando](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/beat-cut-moves/BeatCutAccelerando.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/beat-cut-accelerando.mp4)。同组视图的切换间隔不断缩短，再突然停到主画面。
- 归档镜头 · [高速掠过与变速停留 · speed-ramp](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/speed-ramp-freeze/SpeedRampReal.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/speed-ramp.mp4)。卡片流先快速掠过，临近重点时骤然减速，重点离开后恢复加速。
- 归档镜头 · [黑场字卡交接 · shot-transitions-6](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/shot-transitions/BlackCardTransition.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/shot-transitions-6.mp4)。先由旧画面淡入黑场，再逐词打印暗场字卡，最后切入下一段。
- 归档镜头 · [黑场蓄爆 · drop-blackout-slam](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/montage-rhythm-moves/DropBlackoutSlam.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/drop-blackout-slam.mp4)。动作中突然插入无声黑场，再用震屏和亮环砸入主画面。
- 归档镜头 · [黑帧频闪倒数 · strobe-black-frames](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/rhythm-interrupt-moves/StrobeBlackFrames.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/strobe-black-frames.mp4)。间隔不断缩短的短黑帧制造频闪，到最后一次切出放大画面。
- 镜头配方 · [侧立透视滑行 · steep-tilt-glide](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/steep-tilt-glide.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/steep-tilt-glide.mp4?v=1790980736877)。页面以陡角侧立，沿自身平面滑过固定镜头；悬浮文字逐渐落回页面。
- 镜头配方 · [俯仰揭示 · tilt-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/overhead-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/tilt-reveal.mp4?v=1790980736840)。将平躺的页面逐渐抬正并推近，最后轻微越过目标再落稳。
- 镜头配方 · [冲撞变焦 · crash-zoom-punch](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/crash-zoom-punch.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/crash-zoom-punch.mp4?v=1790980736794)。由全景急推至目标特写，撞停或回弹表现冲击。
- 镜头配方 · [冻结环绕 · bullet-time-freeze-orbit](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/tension-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/bullet-time-freeze-orbit.mp4?v=1790980736880)。图表运动在中途冻结，相机绕悬空平面巡看，回正后继续播放。
- 镜头配方 · [前景遮挡隐形切 · invisible-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/transition-hidden-cut.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/invisible-cut.mp4?v=1790980736890)。一张大卡横扫遮满镜头，趁完全遮挡换页，再让卡片飞出。

### E11-03 · Video ShotCraft · 双门裂开 至 无人机俯冲落点

- 镜头配方 · [双门裂开 · barn-door-split](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/page-turn-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/barn-door-split.mp4?v=1790980736842)。旧画面像两扇门向两侧滑开，新页从裂口迎上。
- 镜头配方 · [吊臂升起揭示 · crane-rise-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/crane-rise-reveal.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/crane-rise-reveal.mp4?v=1790980736793)。相机从数据行近景升高后撤，逐渐露出整块仪表盘。
- 镜头配方 · [圆心匹配光圈切 · circle-match-iris](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/circle-match-iris.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/circle-match-iris.mp4?v=1790980736789)。从旧页圆形元素中心扩张光圈，与下一页圆图表对齐完成切换。
- 镜头配方 · [字腔穿越 · letterform-zoom](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/transition-travel.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/letterform-zoom.mp4?v=1790980736893)。把巨型章节标题当作入口，镜头钻入字形内部抵达下一景。
- 镜头配方 · [对撞开屏 · versus-slam](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/transition-hidden-cut.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/versus-slam.mp4?v=1790980736891)。两个斜边半屏对冲，碰撞一帧闪白、震屏并盖上对决标记。
- 镜头配方 · [底推换章 · bottom-push-stack-wipe](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/bottom-push-stack-wipe.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/bottom-push-stack-wipe.mp4?v=1790980736775)。整章连同底色向上推，下一章从屏幕底边接替。
- 镜头配方 · [拉远孤立 · pull-back-isolation](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/tension-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/pull-back-isolation.mp4?v=1790980736881)。从亮卡特写向后拉，邻卡按远近逐张熄灭，留下暗场中的主角。
- 镜头配方 · [推进流白 · flash-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/shot-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/flash-cut.mp4?v=1784437314733)。镜头前推时白光覆盖切点，亮度恢复后露出下一页。
- 镜头配方 · [故障条带错位 · glitch-displace](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/tear-streak-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/glitch-displace.mp4?v=1790980736879)。将画面撕成多条水平噪声带，利用条带错位抖动完成硬切。
- 镜头配方 · [无人机俯冲落点 · drone-dive-landing](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/space-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/drone-dive-landing.mp4?v=1790980736871)。从接近垂直的高处向下俯冲，临近主卡减速停在特写。

### E11-04 · Video ShotCraft · 甩镜转场 至 金田式透视甩正

- 镜头配方 · [甩镜转场 · whip-pan](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/shot-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/whip-pan.mp4?v=1790980736865)。相机横向猛甩，在运动模糊最重的一刻换到新场景。
- 镜头配方 · [百叶窗切条 · blinds-slice](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/wipe-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/blinds-slice.mp4?v=1790980736911)。百叶窗式叶片依次翻面，整波扫过后画面由前页换成后页。
- 镜头配方 · [穿窗转场 · mask-wipe](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/shot-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/mask-wipe.mp4?v=1790980736866)。把旧页中的一张卡放大成窗口，让新内容从其内部接管画面。
- 镜头配方 · [线条接力转场 · line-carry-transition](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/line-carry-transition.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/line-carry-transition.mp4?v=1790980736827)。一条进度线伸出旧画面，镜头跟着横移，线条转弯围成新场景的边框。
- 镜头配方 · [贴面游走 · graze-face-tour](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/graze-face-tour.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/graze-face-tour.mp4?v=1790980736816)。相机低角度掠过界面，把侧栏和列表当地形；文字随镜头运动落回页面。
- 镜头配方 · [跳切递进推近 · jump-cut-punch-in](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/rhythm-interrupt-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/jump-cut-punch-in.mp4?v=1790980736855)。在同一构图中连续硬切至更近取景，三级跳切逐步逼近目标。
- 镜头配方 · [连闪定格 · paparazzi-flash](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/beat-cut-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/paparazzi-flash.mp4?v=1790980736770)。用快门白闪把同一幅画面从全景切到局部，再落到近景。
- 镜头配方 · [金田式透视甩正 · kanada-perspective-snap](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/slam-entrance-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/kanada-perspective-snap.mp4?v=1790980736867)。强透视斜着甩入的主体迅速摆正，末段回弹时长影也跟着校准。

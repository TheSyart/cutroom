# 动态文字排版

动态字、字幕新闻、字重、翻牌、卡拉 OK、瑞士网格。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 动态文字排版的设计规范与三个真实事例

**选用条件**　用字的层级、节拍和排列传达重音或信息的先后。

- **造型**　固定基线、列宽与主次字阶；数字等宽。中文按词义分组，行尾保留标点关系。逐字符效果仍要能读出完整短语。
- **动作**　先成词再强调；字距、字重、遮罩等择一主变化。数牌在翻页边缘交接下一值，数值落定后给完整读数。
- **返修**　词组、字形遮罩、基线、字幕锚点分离；真正改字幕时走授权字幕工具，纯视觉词卡作为动效对象。
- **验收**　关闭声音也能读到主句；换长词或中文标点不溢出，数字终值与原始信息一致。

**在 Cutroom 试做**　替换语义重音和字组，保留完整短语的阅读拍。 读取 `references/graphics-entrances.md#G08`。

**真实事例**

- Lemo-Opuscar · 样片 · [瑞士动态排版《海报的五条规则》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/swiss-motion/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/swiss-motion.mp4)。让音乐会海报逐步自行排版，随着每条规则落位，观众能看到网格怎样约束文字。
- Video ShotCraft · 镜头配方 · [填色随读 · karaoke-fill-sync](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-rhythm-sync.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/karaoke-fill-sync.mp4?v=1790980736900)。按语速逐词从左到右填亮，下划线指示正在读到的位置。
- Leaf · 剪辑与动效实验 · 作品片段 · [机械翻页数字牌](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。分瓣式翻页牌组合成时间或读数。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L01 · 字幕新闻 / Caption News

**制作与验收**　新闻事实拆成可独立读完的短句，数量、单位和期间一起出现。实录与字幕分层，下一组数出现前留出对比时间；静音核对读数顺序。

**实片**　[字幕新闻《蜜蜂账本》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/caption-news/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/caption-news.mp4)。蜂箱存量与损失量随大字幕依次出现，新闻数字即使静音也能读懂。

### L08 · 电视新闻包装 / Broadcast News Package

**制作与验收**　频道标、标题、下三分之一和滚动信息分区，主标题到位后才开始次要信息。切新闻条目时保留固定识别元素，互相避让。

**实片**　[电视新闻包装《本周 AI 四件事》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/news-package/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/news-package.mp4)。以电视台标、标题条和翻牌价格表串起四条 AI 新闻，整屏图表补充规格。

### L36 · 瑞士动态排版 / Swiss Motion Graphics

**制作与验收**　先立列网格和字阶，以对齐、字重、留白建立阅读次序；字行沿网格进出，落定时检查基线和数字对齐。

**实片**　[瑞士动态排版《海报的五条规则》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/swiss-motion/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/swiss-motion.mp4)。让音乐会海报逐步自行排版，随着每条规则落位，观众能看到网格怎样约束文字。

### L37 · 60s 间谍片头 / 60s Spy Title Sequence

**制作与验收**　用剪影、圆形视窗和字标建立秘密档案感，以遮罩开合换主体；关键名字落定一拍后再让视窗穿过。

**实片**　[60s 间谍片头《天鹅绒密码》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/spy-titles/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/spy-titles.mp4)。间谍的剪影在演职员字幕间追逐钥匙，几何碎片随铜管重音拼成片名。

### L42 · 文字闪切 / Text Flash Cuts

**制作与验收**　按语义重音切换少量短词，重复构图维持阅读锚点；把整句与关键信息留到可读的停留帧，检查局部明暗突变。

**实片**　[文字闪切《身后》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/text-flash-cuts/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/text-flash-cuts.mp4)。以红黑白字卡短促穿插信件、电话和楼梯，把「别回头」组织成反复出现的节奏。

### L62 · CRT 字符终端 / CRT ASCII Terminal

**制作与验收**　固定等宽字符网格，以字符密度映射亮度；扫描线、光标、余辉各自可调，关键字停稳后仍能辨认字形。

**实片**　[CRT 字符终端《静海日志》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/ascii-crt/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/ascii-crt.mp4)。以等宽字符的疏密在荧光屏上构图，唤醒的月球基地 AI 最终用字符画回应。

### E01-01 · Bang Motion · 纯动字叙事 至 色块海报与动字

- 叙事指导 · [纯动字叙事 · Pure typography](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L58)。将词语作为主角，通过拆分、重排和最终组成标志推动叙述。
- 风格指导 · [浅色编辑排版 · Editorial light](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L83)。白底配细线和衬线标题，以平静的滑入和描线衔接段落。
- 风格指导 · [黑白硬边网格 · Brutalist mono](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L86)。硬网格配等宽字，色块换位并穿插光标闪动。
- 风格示意图 · [色块海报与动字 · Poster color-block](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/02-kinetic-colorblock.jpg)。巨幅文字裁到画框边缘，纯色色块按节奏切入。

### E02-01 · HyperFrames · ASCII Render Pass 至 Kinetic Center Build

- 动效组件 · [ASCII Render Pass](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ascii-render-pass) · [演示](https://hyperframes.heygen.com/catalog/components/ascii-render-pass)。纹理。可调 Charset、Grid、Resolve at、强调色
- 动效组件 · [Avatar Cloud](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/avatar-cloud) · [演示](https://hyperframes.heygen.com/catalog/components/avatar-cloud)。评价展示。可调 Avatar count、Show links、标签
- 动效组件 · [Background Emphasis Type](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/mk-emphasis-type) · [演示](https://hyperframes.heygen.com/catalog/components/mk-emphasis-type)。字体排版、极简。
- 动效组件 · [Bottom Up Letters](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/bottom-up-letters) · [演示](https://hyperframes.heygen.com/catalog/components/bottom-up-letters)。逐步显现。可调 Split unit、方向、Travel
- 动效组件 · [Caret Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/caret-swap) · [演示](https://hyperframes.heygen.com/catalog/components/caret-swap)。字体排版。可调 From text、To text、Font size、Font weight
- 动效组件 · [Char Slam Explode](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/char-slam-explode) · [演示](https://hyperframes.heygen.com/catalog/components/char-slam-explode)。字体排版。可调 文字、强调色、Spread
- 动效组件 · [Cursor Glyph Trail](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-glyph-trail) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-glyph-trail)。光标。可调 Glyphs (deprecated)、密度、Path、Fade
- 动效组件 · [Extended Keyframe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/extended-keyframe) · [演示](https://hyperframes.heygen.com/catalog/components/extended-keyframe)。运动模糊。
- 动效组件 · [Headline Slam](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/headline-slam) · [演示](https://hyperframes.heygen.com/catalog/components/headline-slam)。字体排版。可调 文字、Accent word index、强调色、Shadow
- 动效组件 · [Kinetic Center Build](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/kinetic-center-build) · [演示](https://hyperframes.heygen.com/catalog/components/kinetic-center-build)。逐步显现。可调 文字、Font size、Entry offset、颜色

### E02-02 · HyperFrames · Kinetic Type Swap 至 Per-Word Crossfade

- 动效组件 · [Kinetic Type Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/kinetic-type-swap) · [演示](https://hyperframes.heygen.com/catalog/components/kinetic-type-swap)。逐步显现。可调 Prefix、Options、Suffix、Cues
- 动效组件 · [Line Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/line-swap) · [演示](https://hyperframes.heygen.com/catalog/components/line-swap)。可调 Line A、Line B、Swap at、Underline word
- 动效组件 · [Line-by-Line Slide](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/line-by-line-slide) · [演示](https://hyperframes.heygen.com/catalog/components/line-by-line-slide)。字体排版。可调 尺寸、Tone、密度、方向
- 动效组件 · [Logo Brand Close](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/logo-brand-close) · [演示](https://hyperframes.heygen.com/catalog/components/logo-brand-close)。字体排版。可调 Wordmark、Tagline、URL、强调色
- 动效组件 · [Logo Sting](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/logo-sting) · [演示](https://hyperframes.heygen.com/catalog/components/logo-sting)。逐步显现。可调 Wordmark、强调色
- 动效组件 · [Marker Highlight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/marker-highlight) · [演示](https://hyperframes.heygen.com/catalog/components/marker-highlight)。字体排版。可调 文字、Emphasis word、样式、Draw at
- 动效组件 · [Morph Text](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/morph-text) · [演示](https://hyperframes.heygen.com/catalog/components/morph-text)。文字特效、字体排版、形状变换。
- 动效组件 · [Particle Text Dissolve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/particle-text-dissolve) · [演示](https://hyperframes.heygen.com/catalog/components/particle-text-dissolve)。粒子。可调 文字、方向、密度、强调色
- 动效组件 · [Per Word Rise](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/per-word-rise) · [演示](https://hyperframes.heygen.com/catalog/components/per-word-rise)。字体排版、错时进场、逐步显现。可调 文字、Split、Cues、强调色
- 动效组件 · [Per-Word Crossfade](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/per-word-crossfade) · [演示](https://hyperframes.heygen.com/catalog/components/per-word-crossfade)。字体排版。可调 文字、Drift、Blur、Tone

### E02-03 · HyperFrames · Perspective Marquee 至 Stitched Text Draw

- 动效组件 · [Perspective Marquee](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/perspective-marquee) · [演示](https://hyperframes.heygen.com/catalog/components/perspective-marquee)。字体排版。可调 Tilt、Travel、Tone、Words
- 动效组件 · [Pointer Circle + Countdown](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/yt-circle-pointer) · [演示](https://hyperframes.heygen.com/catalog/components/yt-circle-pointer)。标注、叠层。
- 动效组件 · [RGB Glitch Text](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/rgb-glitch-text) · [演示](https://hyperframes.heygen.com/catalog/components/rgb-glitch-text)。字体排版。可调 文字、强度、Tone
- 动效组件 · [Scan Band](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/scan-band) · [演示](https://hyperframes.heygen.com/catalog/components/scan-band)。字体排版。可调 Wordmark、Band angle
- 动效组件 · [Scramble Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/scramble-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/scramble-reveal)。逐步显现。可调 文字、强调色、样式、Exit
- 动效组件 · [Shimmer Sweep](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/shimmer-sweep) · [演示](https://hyperframes.heygen.com/catalog/components/shimmer-sweep)。微光扫过。
- 动效组件 · [Slot Machine Roll](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/slot-machine-roll) · [演示](https://hyperframes.heygen.com/catalog/components/slot-machine-roll)。字体排版。可调 Result、方向、尺寸、Tone
- 动效组件 · [Social Proof Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/social-proof-card) · [演示](https://hyperframes.heygen.com/catalog/components/social-proof-card)。评价展示。可调 Brand、Proof line、CTA、Feature 1
- 动效组件 · [Staggered Fade Up](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/staggered-fade-up) · [演示](https://hyperframes.heygen.com/catalog/components/staggered-fade-up)。字体排版。可调 方向、位移、Tone、Words
- 动效组件 · [Stitched Text Draw](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/stitched-text-draw) · [演示](https://hyperframes.heygen.com/catalog/components/stitched-text-draw)。可调 文字、Stitch、强调色、Exit

### E02-04 · HyperFrames · Streaming Text 至 Tracking In

- 动效组件 · [Streaming Text](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/streaming-text) · [演示](https://hyperframes.heygen.com/catalog/components/streaming-text)。文字特效、聊天消息。可调 尺寸、Tone
- 动效组件 · [Strikethrough Replace](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/strikethrough-replace) · [演示](https://hyperframes.heygen.com/catalog/components/strikethrough-replace)。字体排版。可调 Origin、Thickness、Tint、Tone
- 动效组件 · [SVG Mask Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/svg-mask-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/svg-mask-reveal)。遮罩、逐步显现。可调 文字、Reveal progress、Edge feather
- 动效组件 · [Text Shimmer](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/text-shimmer) · [演示](https://hyperframes.heygen.com/catalog/components/text-shimmer)。微光扫过。可调 文字、强调色、Sweep start
- 动效组件 · [Texture Mask Text](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/texture-mask-text) · [演示](https://hyperframes.heygen.com/catalog/components/texture-mask-text)。文字特效、纹理、遮罩。
- 动效组件 · [Ticker Takeover](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ticker-takeover) · [演示](https://hyperframes.heygen.com/catalog/components/ticker-takeover)。字体排版、逐步显现。可调 Options、Final word、强调色
- 动效组件 · [Titlecard Calm](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/titlecard-calm) · [演示](https://hyperframes.heygen.com/catalog/components/titlecard-calm)。字体排版、标题卡。可调 标题、Kicker
- 动效组件 · [Titlecard Lockup](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/titlecard-lockup) · [演示](https://hyperframes.heygen.com/catalog/components/titlecard-lockup)。字体排版、标题卡。可调 Wordmark、标签、Kicker、Rule
- 动效组件 · [Top-Down Letters](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/top-down-letters) · [演示](https://hyperframes.heygen.com/catalog/components/top-down-letters)。字体排版。可调 文字、位移、Tone
- 动效组件 · [Tracking In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/tracking-in) · [演示](https://hyperframes.heygen.com/catalog/components/tracking-in)。逐步显现、字体排版。可调 Tracking、Rise、Tone

### E02-05 · HyperFrames · Typewriter 至 Comment Cards

- 动效组件 · [Typewriter](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/typewriter) · [演示](https://hyperframes.heygen.com/catalog/components/typewriter)。字体排版。可调 文字、Tone、Caret
- 动效组件 · [Variable Axis Type](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/variable-axis-type) · [演示](https://hyperframes.heygen.com/catalog/components/variable-axis-type)。字体排版。可调 文字、轴向、From value、To value
- 动效组件 · [Variable Font Flex](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/variable-font-flex) · [演示](https://hyperframes.heygen.com/catalog/components/variable-font-flex)。可调 文字、轴向、Stagger、强调色
- 动效组件 · [Vox Annotate](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/vox-annotate) · [演示](https://hyperframes.heygen.com/catalog/components/vox-annotate)。字体排版、标注。可调 文字、Keyword、Note、样式
- 动效组件 · [Wordmark Tiles](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/wordmark-tiles) · [演示](https://hyperframes.heygen.com/catalog/components/wordmark-tiles)。字体排版、逐步显现。可调 文字、Columns、Wave stagger
- 场景范例 · [Kinetic Type](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/kinetic-type)。1920 × 1080 · 15 秒
- 场景范例 · [Vignelli](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/vignelli)。1080 × 1920 · 10 秒
- 镜头模块 · [Canopy Part Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/canopy-part-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/canopy-part-title)。三维运动、标题卡。1920 × 1080 · 12 秒
- 镜头模块 · [Chromatic Fringe Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-prism-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-prism-title)。字体排版、标题卡。1920 × 1080 · 6 秒
- 镜头模块 · [Comment Cards](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-comment-card) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-comment-card)。叠层。1920 × 1080 · 8 秒

### E02-06 · HyperFrames · Extruded Logo 至 Wireframe Portal Title

- 镜头模块 · [Extruded Logo](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/extruded-logo) · [演示](https://hyperframes.heygen.com/catalog/blocks/extruded-logo)。标题卡。1920 × 1080 · 5 秒
- 镜头模块 · [Glass Shard Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/glass-shard-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/glass-shard-title)。三维运动、标题卡。1920 × 1080 · 12.16 秒
- 镜头模块 · [HeyGen Avatar Promo Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/heygen-avatar-promo-card) · [演示](https://hyperframes.heygen.com/catalog/blocks/heygen-avatar-promo-card)。1080 × 1920 · 10 秒
- 镜头模块 · [Logo Intro Sequence](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-logo-intro) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-logo-intro)。1920 × 1080 · 6 秒
- 镜头模块 · [Scanline Board Background](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-lcd-background) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-lcd-background)。背景、纹理。1920 × 1080 · 10 秒
- 镜头模块 · [Split-Flap Board](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/split-flap-board) · [演示](https://hyperframes.heygen.com/catalog/blocks/split-flap-board)。逐步显现。1920 × 1080 · 3.5 秒 · 可调 Board text、Flap alphabet (drum order)、Seconds per flap、Per-cell start stagger
- 镜头模块 · [Vertical Media Filler](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/yt-vertical-fill) · [演示](https://hyperframes.heygen.com/catalog/blocks/yt-vertical-fill)。1920 × 1080 · 8 秒
- 镜头模块 · [VFX Text Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-text-cursor) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-text-cursor)。着色器、光标。1920 × 1080 · 8 秒
- 镜头模块 · [Wireframe Portal Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/wireframe-portal-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/wireframe-portal-title)。三维运动、标题卡、字体排版。1920 × 1080 · 8 秒

### E03-01 · HyperFrames Launches · Texture launch video

- 发布片 · [Texture launch video](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/texture-launch-video) · [演示](https://hyperframes.dev/viewer/b92c24b4-5143-4bce-85ce-408be4c3c4ec)。可查看独立发布片工程的分镜、场景或公开成片。

### E04-01 · Leaf · 剪辑与动效实验 · KEYFRAMES 文字与红色机器避让 至 瑞士动态大字

- 作品片段 · [KEYFRAMES 文字与红色机器避让](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBKJTbQAApu3b.jpg)。返修标题右侧间距，放大卡片后将光标移出重点区域。
- 作品片段 · [朱红章节数字 01](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。转入新章节时整屏切朱红底，章节号占据画面。
- 作品片段 · [机械翻页数字牌](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。分瓣式翻页牌组合成时间或读数。
- 作品片段 · [瑞士动态大字](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。高对比的红白文字逐行占据画面。

### E05-01 · Lemo-Opuscar · 《左拉传》 至 《勇敢的心》

- 分镜 · [《左拉传》 · 报纸活字印刷 + 线刻插图](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-10) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=39.583,42.083)（39.583–42.083 秒）。从报纸头版与木活字标题切入，以旧纸和密集铅字衬托线刻人物。
- 分镜 · [《失去的周末》 · 打字机字符画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-18) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=66.250,68.750)（66.25–68.75 秒）。让街景逐行由打字机敲出，字符疏密形成透视与灰度，主角以橙色色带区分。
- 分镜 · [《国王班底》 · 南方竞选木活字海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-22) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=76.250,78.750)（76.25–78.75 秒）。将竞选广场和候选人排成木活字海报，以错位套印与肖像网点强化现场感。
- 分镜 · [《勇敢的心》 · 泥金手抄本 · 贴金细密画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-68) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=203.750,206.250)（203.75–206.25 秒）。从贴金首字母里的面孔开始，把蓝、朱红和金箔的手抄本形式带到战役画面中。

### E06-01 · Motion Canvas · Motion Canvas 标志动画

- 源码实例 · [Motion Canvas 标志动画](https://github.com/motion-canvas/examples/tree/master/examples/logo)。独立的品牌动画场景，仓库保留标志动画的时间编排与源代码。

### E07-01 · OpenMotion · EVA 动态排版返修

- 重制样片 · [EVA 动态排版返修](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/typography-eva) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/typography-eva/synchronized-comparison.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。

### E08-01 · OpenMotion / Open Design · Agentcard | Black-and-Go 至 Black Friday | Color-blo

- 参考片 · [Agentcard | Black-and-Gold Type and Card Launch](https://open-design.ai/templates/agentcard-black-and-gold-type-and-card-launch-motion-design/) · [演示](https://r.open-design.ai/files/288a5e8e09e55b724347bb3d8168ae5a48b584a548c29ed78f8d201952634f59)。Agentcard · 产品发布 · 界面动画、文字动画
- 参考片 · [Black Friday | Adobe — Illustrated A Monogram](https://open-design.ai/templates/black-friday-adobe-illustrated-a-monogram-motion-design/) · [演示](https://r.open-design.ai/files/bc151a78742f2d104485df6d9c3af009594e5f1a726362539cdb02fb7d5e14b1)。Adobe · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Angled Fluorescent Labels](https://open-design.ai/templates/black-friday-angled-fluorescent-labels-motion-design/) · [演示](https://r.open-design.ai/files/79d303f974d053aebadf837bcc25ba322ba67076b193d4bf766a2e3839cc6553)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Black and Silver Product Reveal](https://open-design.ai/templates/black-friday-black-and-silver-product-reveal-motion-design/) · [演示](https://r.open-design.ai/files/d9fad455fbfe232e73786ee74460b27c7e6481e95a7afc285c12b30b9ec89faf)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Black and Yellow Countdown](https://open-design.ai/templates/black-friday-black-and-yellow-countdown-motion-design/) · [演示](https://r.open-design.ai/files/d8ab7ea38195b51574647e4a833518b85039730ed286783883a3d40c583d6926)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Black and Yellow Product Cards](https://open-design.ai/templates/black-friday-black-and-yellow-product-cards-motion-design/) · [演示](https://r.open-design.ai/files/f8f16077e002a319eabe6c1d87186b01c9d78702bd45b1e5dc66ac9fe8d4efb4)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Blue and Yellow Type with Portraits](https://open-design.ai/templates/black-friday-blue-and-yellow-type-with-portraits-motion-design/) · [演示](https://r.open-design.ai/files/969bc9b774bee3264d4ba6bcb5fda85a367700560025d05b0a386f251ff18192)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Blue Liquid Electronics Offers](https://open-design.ai/templates/black-friday-blue-liquid-electronics-offers-motion-design/) · [演示](https://r.open-design.ai/files/9f179e36cf4ba75b9f14a6ed7da5c57634c2da72953fd61ee327251b7f367ea7)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Bundle Cards and Fashion Offers](https://open-design.ai/templates/black-friday-bundle-cards-and-fashion-offers-motion-design/) · [演示](https://r.open-design.ai/files/5ffd751675e8f2a5a7293cad219aff7dc5da1896565670b9267652870b06a69f)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Color-block Electronics Price Cards](https://open-design.ai/templates/black-friday-color-block-electronics-price-cards-motion-design/) · [演示](https://r.open-design.ai/files/07cec9bede0b5c7523eadefc5be966aa9758484aa24d5f1e407a0384943aaa87)。Promotional Ads · 文字动画、图形动画

### E08-02 · OpenMotion / Open Design · Black Friday | Comic Bub 至 Black Friday | Monochrom

- 参考片 · [Black Friday | Comic Bubbles and Sale Cards](https://open-design.ai/templates/black-friday-comic-bubbles-and-sale-cards-motion-design/) · [演示](https://r.open-design.ai/files/a3a379bb6171e1d9bcf86b19388bd016852a30ac431ce5c5b932cad70bb9c5d6)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Cyber Monday Fluorescent Social Cards](https://open-design.ai/templates/black-friday-cyber-monday-fluorescent-social-cards-motion-design/) · [演示](https://r.open-design.ai/files/b9c72c8b0d6a159f90cf8c6791d6cced66b98f5a925b3dfc72c5fc3454db7225)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Cyber Monday Neon Countdown](https://open-design.ai/templates/black-friday-cyber-monday-neon-countdown-motion-design/) · [演示](https://r.open-design.ai/files/3e254887a03125aac98330dbff200d0710bea2a6c1abd11859c630ac86f8b6f7)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Designmodo — Handwritten Discount Overlay](https://open-design.ai/templates/black-friday-designmodo-handwritten-discount-overlay-motion-design/) · [演示](https://r.open-design.ai/files/0364d4bc8e16b09d0e41c1b018b036d7228df7edf6fa7486d8beb262bb9ec600)。Designmodo · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Diagonal Color-stripe Sale Banner](https://open-design.ai/templates/black-friday-diagonal-color-stripe-sale-banner-motion-design/) · [演示](https://r.open-design.ai/files/24cc669bc2b967d619c6ccf20dc4bd14a5ebe0b1564cb7fbed7186f3fde51e55)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Fluorescent Sale Tickers](https://open-design.ai/templates/black-friday-fluorescent-sale-tickers-motion-design/) · [演示](https://r.open-design.ai/files/55ff5d20886f24dbf6b649b254277145f77f4c52dcf972dbc42a3a6b8a664ac9)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Kuro Minimal Digital Product Sale](https://open-design.ai/templates/black-friday-kuro-minimal-digital-product-sale-motion-design/) · [演示](https://r.open-design.ai/files/6c7a51065524e45974b6f56c5dd92c2ba3ff9883d1dd413461733cc89fdccec1)。Kuro · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Last-day Rotating Type Card](https://open-design.ai/templates/black-friday-last-day-rotating-type-card-motion-design/) · [演示](https://r.open-design.ai/files/e9cd78349c9421fd7dc9e58de53db446a2fd310c945dc6cc191a50410b09c31e)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Magenta Sale with Hanging Tags](https://open-design.ai/templates/black-friday-magenta-sale-with-hanging-tags-motion-design/) · [演示](https://r.open-design.ai/files/7f6c47f8470e52c933471780bda08644777e29d480f67bde590fd28f82f03a5f)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Monochrome Repeated Type](https://open-design.ai/templates/black-friday-monochrome-repeated-type-motion-design/) · [演示](https://r.open-design.ai/files/f0687547d34c7ff8cf79ede626e9e70eba73a6f5517e9677a82550b035d11019)。Promotional Ads · 文字动画、图形动画

### E08-03 · OpenMotion / Open Design · Black Friday | Moss — St 至 Black Friday | Red Circu

- 参考片 · [Black Friday | Moss — Street Poster Type Warp](https://open-design.ai/templates/black-friday-moss-street-poster-type-warp-motion-design/) · [演示](https://r.open-design.ai/files/8fc6fd671ce41151751a01440233ce1f393b59544ba16a0098e014c7c3fd34b5)。Moss · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Neon Ring Sale Title](https://open-design.ai/templates/black-friday-neon-ring-sale-title-motion-design/) · [演示](https://r.open-design.ai/files/b4e49eb3d1256c2feae27327f9c3e95aa622096dd17109f376f0b167497c64f9)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Neon Shopping Bag and Product](https://open-design.ai/templates/black-friday-neon-shopping-bag-and-product-motion-design/) · [演示](https://r.open-design.ai/files/f60f1674b1ad239a9796226305b89396b96d8195c030431f8d4fc2d9bd9cd279)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Product Specs and Sale Prices](https://open-design.ai/templates/black-friday-product-specs-and-sale-prices-motion-design/) · [演示](https://r.open-design.ai/files/03be4787f34f01ec7d2979cac47d75726fd7ab10c95253a0b9e9de4f0ad5df7c)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Purple and Orange Product Launch](https://open-design.ai/templates/black-friday-purple-and-orange-product-launch-motion-design/) · [演示](https://r.open-design.ai/files/65c0daf35df1683ef0f727d637ac9c3077283c248522fb12ee683eb26b4ec284)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Purple and Orange Shopping Grid](https://open-design.ai/templates/black-friday-purple-and-orange-shopping-grid-motion-design/) · [演示](https://r.open-design.ai/files/4c1f122fa34834d23c9f7ea2a5444fac0750797a8817c880ff048881674984e2)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Purple and Yellow Fashion Tickers](https://open-design.ai/templates/black-friday-purple-and-yellow-fashion-tickers-motion-design/) · [演示](https://r.open-design.ai/files/4a5b28aff0c7d82fdeeb61d16c45f314b9498fb883c2632d3a9694e9e9cb4d37)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Purple E-commerce Typography](https://open-design.ai/templates/black-friday-purple-e-commerce-typography-motion-design/) · [演示](https://r.open-design.ai/files/8cd6e2324c5bef21397e7dc7bfb6a57955b387e459dd87efff9b862a40242392)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Purple Stamps and Product Triptych](https://open-design.ai/templates/black-friday-purple-stamps-and-product-triptych-motion-design/) · [演示](https://r.open-design.ai/files/412401e22e677ce4410749aaed64aaee0a1807fc8476635c2a0b9d0792ddf345)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Red Circular Price Badges](https://open-design.ai/templates/black-friday-red-circular-price-badges-motion-design/) · [演示](https://r.open-design.ai/files/f6d7cf11d713b7af1ccc36fb855918ad00d5bbff9456b8a246ee8295325ffe88)。Promotional Ads · 文字动画、图形动画

### E08-04 · OpenMotion / Open Design · Black Friday | Red Neon 至 Black Friday | UI8 — Bou

- 参考片 · [Black Friday | Red Neon Sale](https://open-design.ai/templates/black-friday-red-neon-sale-motion-design/) · [演示](https://r.open-design.ai/files/bc57c2802a2b0819222f18919dcd490f38c6fe578c6008e2a23acdd38a4fc62a)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Red-and-Black Type and Product Gallery](https://open-design.ai/templates/black-friday-red-and-black-type-and-product-gallery-motion-design/) · [演示](https://r.open-design.ai/files/db39c512052baa52018d589d0f0ef68d8acd69789c5938531ac1c4b84a5fa05e)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Roku — Streaming Subscription Offers](https://open-design.ai/templates/black-friday-roku-streaming-subscription-offers-motion-design/) · [演示](https://r.open-design.ai/files/f964991e7c91c497524216ec1078a213ab2a959ba449830b6a1d9ba58dac681a)。Roku · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | SALE Tiles and Discount Sidebar](https://open-design.ai/templates/black-friday-sale-tiles-and-discount-sidebar-motion-design/) · [演示](https://r.open-design.ai/files/9e1925f7a1d4b168fe32de4b2ec9d13006178a8efd6d06ecc37ec59238eb85f1)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Sneaker Footage and Sale Cards](https://open-design.ai/templates/black-friday-sneaker-footage-and-sale-cards-motion-design/) · [演示](https://r.open-design.ai/files/1fb865978f320035ccef379cded5ff1351c8d4505af88e033996a769b8958213)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | SodaPDF — PDF Features and Black Friday Offer](https://open-design.ai/templates/black-friday-sodapdf-pdf-features-and-black-friday-offer-motion-design/) · [演示](https://r.open-design.ai/files/3f7ea971ceeacfd52a330ca28b13f049c2e7c6ec5ab060342fe84d1d52689184)。SodaPDF · Promotional Ads · 界面动画、文字动画
- 参考片 · [Black Friday | Tempo — Fitness Equipment Offer](https://open-design.ai/templates/black-friday-tempo-fitness-equipment-offer-motion-design/) · [演示](https://r.open-design.ai/files/62dfa6f3e1a874196796eae2178f0531459ae582b8414b14c9b2eb3538f2f168)。Tempo · Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Text-led SaaS Promotion](https://open-design.ai/templates/black-friday-text-led-saas-promotion-motion-design/) · [演示](https://r.open-design.ai/files/0813adc7a9b33a49f5614a4a9b6b652f82187d556f563774f612175e60398655)。HILO Video · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Ucraft — Cyber Monday Shopping Bag](https://open-design.ai/templates/black-friday-ucraft-cyber-monday-shopping-bag-motion-design/) · [演示](https://r.open-design.ai/files/c58c85fa42d9f3acbd1f981a602aca181a545e14095a9de5232d76f9894d2808)。Ucraft · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | UI8 — Bouncing Type and Price Reveal](https://open-design.ai/templates/black-friday-ui8-bouncing-type-and-price-reveal-motion-design/) · [演示](https://r.open-design.ai/files/aa038affb425b2255acac8ad135529a8c3aa37d2a87ca12d5ac4e4ed5d166439)。UI8 · Promotional Ads · 文字动画、图形动画

### E08-05 · OpenMotion / Open Design · Black Friday | Vertical 至 A large version reveal b

- 参考片 · [Black Friday | Vertical Product Poster Collection](https://open-design.ai/templates/black-friday-vertical-product-poster-collection-motion-design/) · [演示](https://r.open-design.ai/files/ffdf8c88d8d0d3f8b22432ceff771bea91e2ce32ddbfc34409b3c04837fe9b73)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | WSS — Hoodie and Multi-buy Offer](https://open-design.ai/templates/black-friday-wss-hoodie-and-multi-buy-offer-motion-design/) · [演示](https://r.open-design.ai/files/b0bfe6907474b142cca6f7081485e16318631d685acb09324c8ea0c9a7636b26)。WSS · Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | WSS — Red Sale Type Stack](https://open-design.ai/templates/black-friday-wss-red-sale-type-stack-motion-design/) · [演示](https://r.open-design.ai/files/9ff7870f53630f64d96c2ca8c14270aabd0778f091d6c3e807d1683882c53bc0)。WSS · Promotional Ads · 文字动画、图形动画
- 参考片 · [Cyber Monday | Liquid Shapes and Product Price Tags](https://open-design.ai/templates/cyber-monday-liquid-shapes-and-product-price-tags-motion-design/) · [演示](https://r.open-design.ai/files/58d548e6eb23ab631b66fef31ea48621c2e99d3b3751ba23fe9760cbb4a3c3ee)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Klarstein | Colorful Appliances for Black Friday](https://open-design.ai/templates/klarstein-colorful-appliances-for-black-friday-motion-design/) · [演示](https://r.open-design.ai/files/f7a2cd545a8eda2a30aac384750bc89bccfa5ac8bd3d23e29780ebb7fb842b9b)。Klarstein · Promotional Ads · 文字动画、图形动画
- 模板 · [A collaborative graph writes its own title](https://open-design.ai/templates/a-collaborative-graph-writes-its-own-title-motion-design/) · [演示](https://r.open-design.ai/files/4c68e0f58e625510434d3e7b8367dabe29511d23504e4c4f054479008328c1f6)。Krea · Feature Overview · 界面动画、图形动画
- 模板 · [A continuous zoom demonstrates vector clarity](https://open-design.ai/templates/a-continuous-zoom-demonstrates-vector-clarity-motion-design/) · [演示](https://r.open-design.ai/files/66efe152c1656dca79916099d62b405a3eaef75bca9f46a4e86b57d2640b9efe)。Ideogram · 品牌 Promotion · 文字动画、图形动画
- 模板 · [A cube opens to reveal a letter](https://open-design.ai/templates/a-cube-opens-to-reveal-a-letter-motion-design/) · [演示](https://r.open-design.ai/files/b9be09b4c13d15b4a2138ebc5da606460ecb0d60139c0b26e85e596d40e58528)。Harvey · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [A frontier horizon](https://open-design.ai/templates/a-frontier-horizon-motion-design/) · [演示](https://r.open-design.ai/files/9bef71e52e47affa6728952baa3e0e090c686649dea8cc15b1456a9349d56e50)。OpenAI · 片头与背景 · 文字动画、图形动画
- 模板 · [A large version reveal becomes a toggle](https://open-design.ai/templates/a-large-version-reveal-becomes-a-toggle-motion-design/) · [演示](https://r.open-design.ai/files/b05fea5a7d603254df3ca181ffa37bb7d96c79c78af7b903b63ec5afc75509fa)。Suno · 产品发布、片头与背景 · 文字动画、图形动画、三维动画

### E08-06 · OpenMotion / Open Design · A people search becomes 至 Compressed countdown flo

- 模板 · [A people search becomes a directory](https://open-design.ai/templates/a-people-search-becomes-a-directory-motion-design/) · [演示](https://r.open-design.ai/files/302ab0a44e2d31f99f341133d7a1a6129387c04f363be823b69c968a0a81097e)。Firecrawl · 产品发布、Promotional Ads · 文字动画、图形动画
- 模板 · [A serif typeface as an engineering specimen](https://open-design.ai/templates/a-serif-typeface-as-an-engineering-specimen-motion-design/) · [演示](https://r.open-design.ai/files/d4c87895712e55b12892847fb7337524926f22999241b5e703c325da91340f12)。Vercel · Concept 知识讲解 · 文字动画、图形动画
- 模板 · [A stable name for changing models](https://open-design.ai/templates/a-stable-name-for-changing-models-motion-design/) · [演示](https://r.open-design.ai/files/8553d043f5450ad0835964e993a3ff588d80d5f7053e954ba2a7661caab61a9d)。Vercel · Feature Overview、Concept 知识讲解 · 界面动画、文字动画
- 模板 · [A voice announcement over moving color](https://open-design.ai/templates/a-voice-announcement-over-moving-color-motion-design/) · [演示](https://r.open-design.ai/files/914182aec193ef543150814969158fd9fc23a20f8097cb48b1d2411f6713c280)。xAI / Grok · 品牌 Promotion、片头与背景 · 文字动画
- 模板 · [A world connected by computational fragments](https://open-design.ai/templates/a-world-connected-by-computational-fragments-motion-design/) · [演示](https://r.open-design.ai/files/916196c337a97d1be0f1db89cdc85835a526d9b6edf36e44c08f7c2a3afc2cbe)。Kimi · 品牌 Promotion、片头与背景 · 文字动画、图形动画、实拍剪辑
- 模板 · [Aesthetic design partner](https://open-design.ai/templates/aesthetic-design-partner-motion-design/) · [演示](https://r.open-design.ai/files/4809294d3cc0fe08f51909002ccf415d64d1334609088bd67d5dcac52851e1b7)。先用不同画面建立风格，再通过实际交互展示这些效果如何实现。 Lovable · 产品发布 · 界面动画、文字动画、图形动画、三维动画
- 模板 · [An engineered racing identity](https://open-design.ai/templates/an-engineered-racing-identity-motion-design/) · [演示](https://r.open-design.ai/files/3cd6a87aa65a43d16a29d08f364aa69e7639c8074c4e7958d22091f001c8eb08)。Anduril · Promotional Ads、片头与背景 · 文字动画、图形动画
- 模板 · [Business growth milestones](https://open-design.ai/templates/business-growth-milestones-motion-design/) · [演示](https://r.open-design.ai/files/a96dc6a87b41ff0a3c28a270441d9af67c6efb11b4b405575d06fd78813eca25)。Higgsfield · 产品发布、品牌 Promotion · 界面动画、文字动画、图形动画
- 模板 · [Butterfly — Pond](https://open-design.ai/templates/butterfly-pond-motion-design/) · [演示](https://r.open-design.ai/files/7408edd4d8cef03e5914b379c039a33ce4b90666ba976c6220fd2932da21fcde)。Butterfly · 品牌 Promotion · 界面动画、文字动画、图形动画
- 模板 · [Compressed countdown flow](https://open-design.ai/templates/compressed-countdown-flow-motion-design/) · [演示](https://r.open-design.ai/files/e897e645d223b4d8f9e99a463ead166ebea362bf81644251bf32e0b07892f974)。Polymarket · Feature Overview、Concept 知识讲解 · 界面动画

### E08-07 · OpenMotion / Open Design · Connections become a lar 至 Goodnotes — Goodnotes

- 模板 · [Connections become a large tool ecosystem](https://open-design.ai/templates/connections-become-a-large-tool-ecosystem-motion-design/) · [演示](https://r.open-design.ai/files/426b3a2ed4d7c42715aae6314f18ea78be779c0b8f7fb73b2e9ad32cfe54a3aa)。Replit · 品牌 Promotion · 界面动画、文字动画、图形动画
- 模板 · [Countdown numeral system](https://open-design.ai/templates/countdown-numeral-system-motion-design/) · [演示](https://r.open-design.ai/files/ff4259a50980a5bd951c648b918d4bdd172ad7d1f5ff5a6156477765db43f51b)。Modyfi · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Demand becomes a desktop release](https://open-design.ai/templates/demand-becomes-a-desktop-release-motion-design/) · [演示](https://r.open-design.ai/files/4994945e52e3d9cf100caad1974d4e6c4483fce5de8972968066adcff56a8699)。OpenAI · 产品发布 · 界面动画、文字动画
- 模板 · [Domain dot transformations](https://open-design.ai/templates/domain-dot-transformations-motion-design/) · [演示](https://r.open-design.ai/files/042f5cf245f0d421a765a26bceda063c2f6e006ca6489988d2626f8d1274f40f)。Identity Digital · 品牌 Promotion、片头与背景 · 界面动画、文字动画、图形动画
- 模板 · [Extruded manifesto loop](https://open-design.ai/templates/extruded-manifesto-loop-motion-design/) · [演示](https://r.open-design.ai/files/669726cd4bec70ccb9af31f9d1aa7b603e6130d7095085e52af15a70eb3158c6)。Comfy · 品牌 Promotion、片头与背景 · 文字动画、图形动画、三维动画
- 模板 · [Figma — CONFIG](https://open-design.ai/templates/figma-config-motion-design/) · [演示](https://r.open-design.ai/files/ad8b35fb230af1a05b337b0840f95f02187852aa4ae3b5b8bcdf3abfb4e9a0bf)。Figma · Promotional Ads · 文字动画、图形动画
- 模板 · [Figma — MAKEATHON](https://open-design.ai/templates/figma-makeathon-motion-design/) · [演示](https://r.open-design.ai/files/84dc4fc7a4f68b7c747faf72cc6f149a933a86d45e1cbd5a3b87b89208d8625d)。Figma · Promotional Ads · 文字动画、图形动画
- 模板 · [Figma — Q1 2026](https://open-design.ai/templates/figma-q1-2026-motion-design/) · [演示](https://r.open-design.ai/files/1969ef236785290735fb27c30a1cfa2e3058764b49195735b5a88caacf434836)。Figma · 品牌 Promotion · 文字动画、图形动画
- 模板 · [Funding and product suite](https://open-design.ai/templates/funding-and-product-suite-motion-design/) · [演示](https://r.open-design.ai/files/51ffe20a794b0df44bf4aac01fb04c7224aeb9c8e2e32360aa14915bafaadf6c)。ElevenLabs · 品牌 Promotion · 界面动画、文字动画、图形动画
- 模板 · [Goodnotes — Goodnotes](https://open-design.ai/templates/goodnotes-goodnotes-motion-design/) · [演示](https://r.open-design.ai/files/865bd18802333be9bc1f8eae6b0dfbe509eae05252fef4077192a96c604126ae)。Goodnotes · 品牌 Promotion · 文字动画、图形动画

### E08-08 · OpenMotion / Open Design · IBM — think 至 Material-shifting model

- 模板 · [IBM — think](https://open-design.ai/templates/ibm-think-motion-design/) · [演示](https://r.open-design.ai/files/8315d307299d99eee5a4aff62db1d2283a1ea4995a11e57baadc8e94552813f6)。IBM · 片头与背景 · 文字动画、图形动画、三维动画
- 模板 · [IBM — watsonx](https://open-design.ai/templates/ibm-watsonx-motion-design/) · [演示](https://r.open-design.ai/files/e439a45a1200f37f0de7917488dd98cc866c7ff3a7567692a8d452844851849b)。IBM · 品牌 Promotion、片头与背景 · 界面动画、文字动画、图形动画、三维动画
- 模板 · [Information fragments resolve into intelligence](https://open-design.ai/templates/information-fragments-resolve-into-intelligence-motion-design/) · [演示](https://r.open-design.ai/files/6b333daa11dd220a95d588e68e9b28faa2f6c8dd96ace6f418b5babd0efc80b0)。Harvey · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Ink becomes networks and knowledge](https://open-design.ai/templates/ink-becomes-networks-and-knowledge-motion-design/) · [演示](https://r.open-design.ai/files/87dbaa7b2640470ff074ae654a69cc4533ef21e30172374eb63648bfdf9b72b6)。Kimi · 品牌 Promotion、Concept 知识讲解 · 文字动画、图形动画
- 模板 · [Installing the product name](https://open-design.ai/templates/installing-the-product-name-motion-design/) · [演示](https://r.open-design.ai/files/a15f99e29f823ce04c94d2d2eed3e4854a9b6d13b41ea577093e4975d26fab74)。Anthropic · 产品发布 · 文字动画、图形动画
- 模板 · [Kinetic manifesto 15s](https://open-design.ai/templates/kinetic-manifesto-15s-motion-design/) · [演示](https://r.open-design.ai/files/c9eedb6b83b863b2e7c9efd7dd4139831271a32fe98e15cd1ac5e186ec90f614)。TIDAL · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Kinetic manifesto 60s](https://open-design.ai/templates/kinetic-manifesto-60s-motion-design/) · [演示](https://r.open-design.ai/files/014bdbcfb0ed472ae730a88216a3a86694508bbfc63fe36e373819dae722ae40)。TIDAL · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Linear — Orbit](https://open-design.ai/templates/linear-orbit-motion-design/) · [演示](https://r.open-design.ai/files/ef2408d56e114cdde9ccd81e7e3e6c021a22fbe7ccd2faa586c94d32558788cb)。从单个字形的构造拉远到完整标题，标题虚化后，日期和网址出现在前景。 Linear · Promotional Ads · 文字动画、图形动画
- 模板 · [Luminous product announcement](https://open-design.ai/templates/luminous-product-announcement-motion-design/) · [演示](https://r.open-design.ai/files/806ccb24703a5584279358765d9d34ef1d21240f3843c0cdb3f211766c3f8187)。Cohere · 产品发布、片头与背景 · 文字动画、三维动画
- 模板 · [Material-shifting model mark](https://open-design.ai/templates/material-shifting-model-mark-motion-design/) · [演示](https://r.open-design.ai/files/f5b921cad56d5942172c1ad9b3e02363593b5909fc07c1c69eef0199778b1511)。Alibaba · 品牌 Promotion、片头与背景 · 界面动画、文字动画、图形动画、三维动画

### E08-09 · OpenMotion / Open Design · Material-to-wordmark rev 至 Status words resolve int

- 模板 · [Material-to-wordmark reveal](https://open-design.ai/templates/material-to-wordmark-reveal-motion-design/) · [演示](https://r.open-design.ai/files/e3d4561fa282e239986810c31c448b27521ddfb60470f5c532d0e574820573ad)。Comfy · 品牌 Promotion、片头与背景 · 文字动画、图形动画、三维动画
- 模板 · [Multi-material Numeral](https://open-design.ai/templates/multi-material-numeral-motion-design/) · [演示](https://r.open-design.ai/files/53855405108b8e42c354280bcea9d3fe0e46e50610e3a9a494dca3f25ca344b8)。Anthropic · 产品发布 · 文字动画、图形动画
- 模板 · [Notion — Notion Skills](https://open-design.ai/templates/notion-notion-skills-motion-design/) · [演示](https://r.open-design.ai/files/d110657fba55e04b3c2a7bc07a9976ac5a98d99f535d40c81e7578e4202d34f0)。Notion · Feature Overview · 界面动画、文字动画
- 模板 · [Orbiting brand shapes](https://open-design.ai/templates/orbiting-brand-shapes-motion-design/) · [演示](https://r.open-design.ai/files/8dc8fb8a8b3703ec6bab7e1a59a82601c6679747d401ad08f574edbd7a4de96a)。Lovable · 品牌 Promotion、片头与背景 · 文字动画、图形动画、三维动画
- 模板 · [Parallel Web Systems — Agents and context](https://open-design.ai/templates/parallel-web-systems-agents-and-context-motion-design/) · [演示](https://r.open-design.ai/files/b89cafbfbf3aa0de98d58a5e892150cbab009fe063ea97ad89e93de3762b0138)。Parallel Web Systems · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Red wordmark reveal](https://open-design.ai/templates/red-wordmark-reveal-motion-design/) · [演示](https://r.open-design.ai/files/24110676c3bb62beb91c8c87ff327e3d7aae942b3d4af1cee270beacda0113a6)。Palantir · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Resend — INBOXES](https://open-design.ai/templates/resend-inboxes-motion-design/) · [演示](https://r.open-design.ai/files/cf55c3582b7b6d52182482391dcf2ef8f91a206d08d99bbcf262644f73672e08)。Resend · 产品发布 · 文字动画
- 模板 · [Security data from scale to result](https://open-design.ai/templates/security-data-from-scale-to-result-motion-design/) · [演示](https://r.open-design.ai/files/1d9faf1222aea7969505e429748d3260a05354aa017d213d6b51b4e7fe40a097)。Firecrawl · 品牌 Promotion · 文字动画、图形动画
- 模板 · [Slack — slack](https://open-design.ai/templates/slack-slack-motion-design/) · [演示](https://r.open-design.ai/files/8a3c76257e369383ab48a6c4a4b309c04f62dbcdcdb819539051ee7e7109a1d1)。Slack · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Status words resolve into a wordmark](https://open-design.ai/templates/status-words-resolve-into-a-wordmark-motion-design/) · [演示](https://r.open-design.ai/files/9f8a8ae0a2c9441ff3af6b83b1f57a31fcbecb8def8dc8e48a15bcc356ce1827)。HeyGen · 品牌 Promotion、片头与背景 · 界面动画、文字动画、图形动画

### E08-10 · OpenMotion / Open Design · The web as living memory 至 Wonderful — $550M

- 模板 · [The web as living memory](https://open-design.ai/templates/the-web-as-living-memory-motion-design/) · [演示](https://r.open-design.ai/files/a13fda11ffdf77f30646169b0f0cbd8d5aeaf4fc8c740b58cf5edfb9693d7d26)。Parallel Web Systems · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Triptych on an Arc](https://open-design.ai/templates/triptych-on-an-arc-motion-design/) · [演示](https://r.open-design.ai/files/b398303341c5d61d77decf491ea462b1c793a2924d9faba47c9d74092b2cf8dd)。Anthropic · 产品发布、片头与背景 · 文字动画、图形动画
- 模板 · [Typeface to currency](https://open-design.ai/templates/typeface-to-currency-motion-design/) · [演示](https://r.open-design.ai/files/4c4cbe450fda5616e7f5649a63c946e65fa1888bc961e677c226f95350b93a08)。Wise · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Typography reflow](https://open-design.ai/templates/typography-reflow-motion-design/) · [演示](https://r.open-design.ai/files/4adfba61d495d4bb8381ee0e0b918c00102c9c2d07e2e2853705d889d61b500e)。Modyfi · 品牌 Promotion、片头与背景 · 文字动画
- 模板 · [Wonderful — $550M](https://open-design.ai/templates/wonderful-550m-motion-design/) · [演示](https://r.open-design.ai/files/c2ac78ff304aafc0e32d286fa44de904e4801044d1842a085f726169e1dc9026)。Wonderful · 品牌 Promotion · 界面动画、文字动画、图形动画

### E09-01 · React Bits · 3D Letter Swap 至 Glitch Text

- Pro 组件 · [3D Letter Swap · Pro](https://pro.reactbits.dev/docs/components/3d-letter-swap) · [演示](https://reactbits.dev/rbp/showcase/components/3d-letter-swap.webp)。字母在悬停时沿三维轴翻面换字。
- Pro 组件 · [3D Text Reveal · Pro](https://pro.reactbits.dev/docs/components/3d-text-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/3d-text-reveal.webp)。滚动页面时，文字像印在三维滚筒上一样翻转。
- Pro 组件 · [ASCII Ripple · Pro](https://pro.reactbits.dev/docs/components/ascii-ripple) · [演示](https://reactbits.dev/rbp/showcase/components/ascii-ripple.webp)。文字随指针形成水面波纹。
- Pro 组件 · [Bending Marquee · Pro](https://pro.reactbits.dev/docs/components/bending-marquee) · [演示](https://reactbits.dev/rbp/showcase/components/bending-marquee.webp)。文字跑马灯沿弧线弯曲滚动。
- Pro 组件 · [Blur Highlight · Pro](https://pro.reactbits.dev/docs/components/blur-highlight) · [演示](https://reactbits.dev/rbp/showcase/components/blur-highlight.webp)。段落由模糊变清晰，同时高亮重点短语。
- Pro 组件 · [Cipher Reveal · Pro](https://pro.reactbits.dev/docs/components/cipher-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/cipher-reveal.webp)。随机乱码逐字解码出标题。
- Pro 组件 · [Domino Lettering · Pro](https://pro.reactbits.dev/docs/components/domino-lettering) · [演示](https://reactbits.dev/rbp/showcase/components/domino-lettering.webp)。字母像多米诺骨牌依次倒下再重建。
- Pro 组件 · [Elastic Lettering · Pro](https://pro.reactbits.dev/docs/components/elastic-lettering) · [演示](https://reactbits.dev/rbp/showcase/components/elastic-lettering.webp)。抓住标题可像橡皮筋一样拉伸和甩动。
- Pro 组件 · [Ghost Type · Pro](https://pro.reactbits.dev/docs/components/ghost-type) · [演示](https://reactbits.dev/rbp/showcase/components/ghost-type.webp)。标题边输入边显示预测补全文字。
- Pro 组件 · [Glitch Text · Pro](https://pro.reactbits.dev/docs/components/glitch-text) · [演示](https://reactbits.dev/rbp/showcase/components/glitch-text.webp)。指针经过时文字发生数字故障。

### E09-02 · React Bits · Glyph Lottery 至 Signal Type

- Pro 组件 · [Glyph Lottery · Pro](https://pro.reactbits.dev/docs/components/glyph-lottery) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-lottery.webp)。字符像老虎机滚轮旋转并逐位锁定标题。
- Pro 组件 · [Gravity Letters · Pro](https://pro.reactbits.dev/docs/components/gravity-letters) · [演示](https://reactbits.dev/rbp/showcase/components/gravity-letters.webp)。标题由字符沙组成，切下部分会掉落、破碎并重新汇合。
- Pro 组件 · [Luminous Type · Pro](https://pro.reactbits.dev/docs/components/luminous-type) · [演示](https://reactbits.dev/rbp/showcase/components/luminous-type.webp)。移动聚光灯使原本暗淡的字面变亮。
- Pro 组件 · [Mesh Lettering · Pro](https://pro.reactbits.dev/docs/components/mesh-lettering) · [演示](https://reactbits.dev/rbp/showcase/components/mesh-lettering.webp)。丝绸质感的标题随微风摆动，指针接触会鼓起。
- Pro 组件 · [Orbital Type · Pro](https://pro.reactbits.dev/docs/components/orbital-type) · [演示](https://reactbits.dev/rbp/showcase/components/orbital-type.webp)。文字环带包裹着可用手转动的球体。
- Pro 组件 · [Particle Text · Pro](https://pro.reactbits.dev/docs/components/particle-text) · [演示](https://reactbits.dev/rbp/showcase/components/particle-text.webp)。字符由粒子组成，指针经过时粒子散开。
- Pro 组件 · [Ribbon Type · Pro](https://pro.reactbits.dev/docs/components/ribbon-type) · [演示](https://reactbits.dev/rbp/showcase/components/ribbon-type.webp)。文字印在立体缎带上，随带面扭转起伏。
- Pro 组件 · [Rising Ink · Pro](https://pro.reactbits.dev/docs/components/rising-ink) · [演示](https://reactbits.dev/rbp/showcase/components/rising-ink.webp)。靠近指针的字母从纸面向上凸起。
- Pro 组件 · [Shatter Type · Pro](https://pro.reactbits.dev/docs/components/shatter-type) · [演示](https://reactbits.dev/rbp/showcase/components/shatter-type.webp)。玻璃碎片拼成标题，经过时龟裂、点击后碎开。
- Pro 组件 · [Signal Type · Pro](https://pro.reactbits.dev/docs/components/signal-type) · [演示](https://reactbits.dev/rbp/showcase/components/signal-type.webp)。标题像霓虹招牌一样闪动点亮。

### E09-03 · React Bits · Smoke Type 至 Typographic Wall

- Pro 组件 · [Smoke Type · Pro](https://pro.reactbits.dev/docs/components/smoke-type) · [演示](https://reactbits.dev/rbp/showcase/components/smoke-type.webp)。烟雾逐个凝结成标题字母。
- Pro 组件 · [Speeding Text · Pro](https://pro.reactbits.dev/docs/components/speeding-text) · [演示](https://reactbits.dev/rbp/showcase/components/speeding-text.webp)。数字或词语切换时带速度模糊。
- Pro 组件 · [Spring Lettering · Pro](https://pro.reactbits.dev/docs/components/spring-lettering) · [演示](https://reactbits.dev/rbp/showcase/components/spring-lettering.webp)。字母像装有弹簧一样向指针倾斜。
- Pro 组件 · [Staggered Text · Pro](https://pro.reactbits.dev/docs/components/staggered-text) · [演示](https://reactbits.dev/rbp/showcase/components/staggered-text.webp)。字符、单词或整行依次入场，形成错时排版。
- Pro 组件 · [Stipple Type · Pro](https://pro.reactbits.dev/docs/components/stipple-type) · [演示](https://reactbits.dev/rbp/showcase/components/stipple-type.webp)。大理石墨纹般的标题可被搅动、打散成点。
- Pro 组件 · [Text Cube · Pro](https://pro.reactbits.dev/docs/components/text-cube) · [演示](https://reactbits.dev/rbp/showcase/components/text-cube.webp)。三维文字立方体随指针转向。
- Pro 组件 · [Text Morph · Pro](https://pro.reactbits.dev/docs/components/text-morph) · [演示](https://reactbits.dev/rbp/showcase/components/text-morph.webp)。词语逐字变形，共有字母滑向新位置。
- Pro 组件 · [Text Path · Pro](https://pro.reactbits.dev/docs/components/text-path) · [演示](https://reactbits.dev/rbp/showcase/components/text-path.webp)。文字沿弯曲的路径流动。
- Pro 组件 · [Text Scatter · Pro](https://pro.reactbits.dev/docs/components/text-scatter) · [演示](https://reactbits.dev/rbp/showcase/components/text-scatter.webp)。悬停使字母散开，移开后落回原位。
- Pro 组件 · [Typographic Wall · Pro](https://pro.reactbits.dev/docs/components/typographic-wall) · [演示](https://reactbits.dev/rbp/showcase/components/typographic-wall.webp)。持续扰动的字符墙逐行解出词语。

### E09-04 · React Bits · Vapor Type 至 Falling Text

- Pro 组件 · [Vapor Type · Pro](https://pro.reactbits.dev/docs/components/vapor-type) · [演示](https://reactbits.dev/rbp/showcase/components/vapor-type.webp)。词语从蒸气中凝结，再随气流漂走。
- Pro 组件 · [Wave Lettering · Pro](https://pro.reactbits.dev/docs/components/wave-lettering) · [演示](https://reactbits.dev/rbp/showcase/components/wave-lettering.webp)。多行文字像海浪起伏，在虚焦与实焦间变化。
- 组件 · [ASCII Text](https://reactbits.dev/text-animations/ascii-text) · [演示](https://reactbits.dev/assets/video/asciitext.mp4)。ASCII 字符组成的文字起伏倾斜，移动或点击可扰动字形。
- 组件 · [Blur Text](https://reactbits.dev/text-animations/blur-text) · [演示](https://reactbits.dev/assets/video/blurtext.mp4)。模糊字形逐渐对焦，文字由虚变实。
- 组件 · [Circular Text](https://reactbits.dev/text-animations/circular-text) · [演示](https://reactbits.dev/assets/video/circulartext.mp4)。字符首尾围成圆环，圆环可持续旋转。
- 组件 · [Curved Loop](https://reactbits.dev/text-animations/curved-loop) · [演示](https://reactbits.dev/assets/video/curvedloop.mp4)。文字沿弯曲路径循环移动，也可用指针拖动。
- 组件 · [Decrypted Text](https://reactbits.dev/text-animations/decrypted-text) · [演示](https://reactbits.dev/assets/video/decryptedtext.mp4)。随机字符循环跳动，逐步解码为目标文字。
- 组件 · [Depth Text](https://reactbits.dev/text-animations/depth-text) · [演示](https://reactbits.dev/assets/video/depthtext.mp4)。多层字形形成挤出深度，随指针产生视差。
- 组件 · [Echo Text](https://reactbits.dev/text-animations/echo-text) · [演示](https://reactbits.dev/assets/video/echotext.mp4)。重叠字影拖在文字后方，最后收拢为一个词。
- 组件 · [Falling Text](https://reactbits.dev/text-animations/falling-text) · [演示](https://reactbits.dev/assets/video/fallingtext.mp4)。文字解体坠落成一堆，可以拖拽和抛动，再飞回原位。

### E09-05 · React Bits · Fold Text 至 Scroll Reveal

- 组件 · [Fold Text](https://reactbits.dev/text-animations/fold-text) · [演示](https://reactbits.dev/assets/video/foldtext.mp4)。每行字像有折痕的纸一样展开铺平。
- 组件 · [Fuzzy Text](https://reactbits.dev/text-animations/fuzzy-text) · [演示](https://reactbits.dev/assets/video/fuzzytext.mp4)。字形边缘抖动发毛，悬停可改变抖动强度。
- 组件 · [Glitch Text](https://reactbits.dev/text-animations/glitch-text) · [演示](https://reactbits.dev/assets/video/glitchtext.mp4)。RGB 通道错开，配合画面撕裂和字形抖动。
- 组件 · [Gradient Text](https://reactbits.dev/text-animations/gradient-text) · [演示](https://reactbits.dev/assets/video/gradienttext.mp4)。颜色带、渐变网格或扇形色域在文字内部运行。
- 组件 · [Masked Heading](https://reactbits.dev/text-animations/masked-heading) · [演示](https://reactbits.dev/assets/video/maskedheading.mp4)。色彩网格或图像透过标题字形显现，逐词揭开。
- 组件 · [Particle Text](https://reactbits.dev/text-animations/particle-text) · [演示](https://reactbits.dev/assets/video/particletext.mp4)。粒子聚成文字，触发后散开并重新拼合。
- 组件 · [Rotating Text](https://reactbits.dev/text-animations/rotating-text) · [演示](https://reactbits.dev/assets/video/rotatingtext.mp4)。以三维翻转或旋转换入下一段短语。
- 组件 · [Scrambled Text](https://reactbits.dev/text-animations/scrambled-text) · [演示](https://reactbits.dev/assets/video/scrambledtext.mp4)。指针靠近的文字发生局部扰动和错乱。
- 组件 · [Scroll Float](https://reactbits.dev/text-animations/scroll-float) · [演示](https://reactbits.dev/assets/video/scrollfloat.mp4)。文字随页面滚动做轻微浮动与视差位移。
- 组件 · [Scroll Reveal](https://reactbits.dev/text-animations/scroll-reveal) · [演示](https://reactbits.dev/assets/video/scrollreveal.mp4)。滚动推进时，文字逐渐显现并变清晰。

### E09-06 · React Bits · Scroll Velocity 至 Text Pressure

- 组件 · [Scroll Velocity](https://reactbits.dev/text-animations/scroll-velocity) · [演示](https://reactbits.dev/assets/video/scrollvelocity.mp4)。文字跑马灯的速度和扭曲幅度跟随滚动速度变化。
- 组件 · [Shiny Text](https://reactbits.dev/text-animations/shiny-text) · [演示](https://reactbits.dev/assets/video/shinytext.mp4)。柔和光带扫过字面，也可形成类似镀铬的反光。
- 组件 · [Shuffle](https://reactbits.dev/text-animations/shuffle) · [演示](https://reactbits.dev/assets/video/shuffle.mp4)。字符先随机洗牌，再落到目标文字上。
- 组件 · [Split Flap Text](https://reactbits.dev/text-animations/split-flap-text) · [演示](https://reactbits.dev/assets/video/splitflaptext.mp4)。模拟车站机械翻牌，字符逐格翻到新内容。
- 组件 · [Split Text](https://reactbits.dev/text-animations/split-text) · [演示](https://reactbits.dev/assets/video/splittext.mp4)。沿字符或单词拆分文字，错开各自的入场时间。
- 组件 · [Stroke Text](https://reactbits.dev/text-animations/stroke-text) · [演示](https://reactbits.dev/assets/video/stroketext.mp4)。先绘出字形轮廓，再填满内部色块。
- 组件 · [Tech Text](https://reactbits.dev/text-animations/tech-text) · [演示](https://reactbits.dev/assets/video/techtext.mp4)。指针扫过时，标志文字转成带间隙的矢量轮廓。
- 组件 · [Text Cursor](https://reactbits.dev/text-animations/text-cursor) · [演示](https://reactbits.dev/assets/video/textcursor.mp4)。文字或表情沿指针足迹盖印，或连成字母丝带。
- 组件 · [Text Loop](https://reactbits.dev/text-animations/text-loop) · [演示](https://reactbits.dev/assets/video/textloop.mp4)。循环文字沿弯曲的 SVG 轨道无缝流动。
- 组件 · [Text Pressure](https://reactbits.dev/text-animations/text-pressure) · [演示](https://reactbits.dev/assets/video/textpressure.mp4)。指针所处位置控制附近字符的伸缩与形变。

### E09-07 · React Bits · Text Type 至 Warp Text

- 组件 · [Text Type](https://reactbits.dev/text-animations/text-type) · [演示](https://reactbits.dev/assets/video/texttype.mp4)。配合闪动光标逐字输入，可调节打字节奏。
- 组件 · [True Focus](https://reactbits.dev/text-animations/true-focus) · [演示](https://reactbits.dev/assets/video/truefocus.mp4)。词语依次清晰，其余词保持虚焦。
- 组件 · [Variable Proximity](https://reactbits.dev/text-animations/variable-proximity) · [演示](https://reactbits.dev/assets/video/variableproximity.mp4)。字符与指针的距离决定字形样式的连续变化。
- 组件 · [Warp Text](https://reactbits.dev/text-animations/warp-text) · [演示](https://reactbits.dev/assets/video/warptext.mp4)。指针附近的文字发生弯折与折射。

### E10-01 · Remotion · Cursor Agent Skills 发布字卡 至 黄仁勋科技人物片头

- 样片 · [Cursor Agent Skills 发布字卡](https://www.remotion.dev/prompts/cursor-agent-skills-announcement)。让每页标题逐字出现、停顿，再接下一张字卡，用固定的打字节奏发布功能。
- 样片 · [几何形状变成 REMOTION 字标](https://www.remotion.dev/prompts/shape-to-words-transformation)。一排彩色图形跳起并旋转，各自变形成一个字母，落下后拼成完整品牌名。
- 样片 · [多光标拼搭复古像素字](https://www.remotion.dev/prompts/3d-retro-pixel-font)。四支彩色光标飞入并分工点亮字块，把品牌文字像多人协作一样拼出来。
- 样片 · [开发工具的动态文字广告](https://www.remotion.dev/prompts/the-kinetic-marketing)。将快速标题、漂浮的三维 React 标志与渐变背景叠合，做成开发工具短促的广告片头。
- 样片 · [黄仁勋科技人物片头](https://www.remotion.dev/prompts/cinematic-tech-intro)。用大号姓名、人物形象与科技感排版，组成节奏紧凑的人物出场。

### E11-01 · Transitions.dev · Pro gradient text 至 Streaming text

- Pro 转场 · [Pro gradient text](https://transitions.dev/transitions/pro-gradient-text/) · [演示](https://transitions.dev/detail.html?t=pro-gradient-text)。多彩光晕绕字形运行，改变字面的渐变。
- 交互示例 · [像素生成标题 · Pixel text](https://transitions.dev/skills/transitions-ui-generation/demo-text-pixel.html)。作者提供独立页面，可重播像素化标题的生成。
- 交互示例 · [描边生成标题 · Text variant](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/03-text.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-text.html)。沿字形轮廓追踪流动点阵，再逐个填入字符。
- 交互示例 · [细线生成小字 · Small text](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/04-small-text.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-text.html)。虚点线沿小字的行方向前进，经过之处文字显现。
- 代码配方 · [Text morph](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-dev/33-text-morph.md)。共有前缀和后缀保持原位，只对有变化的字母做交叉模糊，容器宽度随字长调整。
- 代码配方 · [Text swap soft](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-dev/34-text-swap-soft.md)。文字在原位交叉模糊，宽度随新值平滑改变，适合图例与金额。
- 转场 · [Input clear with dissolve](https://transitions.dev/transitions/input-clear-with-dissolve/) · [演示](https://transitions.dev/detail.html?t=input-clear-with-dissolve)。清空输入时，文字逐词溶解消失。
- 转场 · [Reasoning stream](https://transitions.dev/transitions/reasoning-stream/) · [演示](https://transitions.dev/detail.html?t=reasoning-stream)。推理过程在两行可视窗口内向上滚动。
- 转场 · [Shimmer text](https://transitions.dev/transitions/shimmer-text/) · [演示](https://transitions.dev/detail.html?t=shimmer-text)。遮罩内的渐变高光扫过字面。
- 转场 · [Streaming text](https://transitions.dev/transitions/streaming-text/) · [演示](https://transitions.dev/detail.html?t=streaming-text)。文本流中的单词经轻微模糊过渡逐个变清晰。

### E11-02 · Transitions.dev · Text states swap 至 Thinking states

- 转场 · [Text states swap](https://transitions.dev/transitions/text-states-swap/) · [演示](https://transitions.dev/detail.html?t=text-states-swap)。新旧文本交叉切换，文字在交接时短暂模糊。
- 转场 · [Texts reveal](https://transitions.dev/transitions/texts-reveal/) · [演示](https://transitions.dev/detail.html?t=texts-reveal)。两行字错开起点向上浮现。
- 转场 · [Thinking states](https://transitions.dev/transitions/thinking-states/) · [演示](https://transitions.dev/detail.html?t=thinking-states)。状态行微微闪光，随后替换成下一条思考状态。

### E12-01 · Video ShotCraft · 乱码解码 至 利益词接力

- 归档镜头 · [乱码解码 · scramble-decode](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/type-entrance-moves/ScrambleDecode.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/scramble-decode.mp4)。乱码由左到右依次解码，锁定时用短暂反色和底部进度条反馈。
- 归档镜头 · [乱码锁定 · scramble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/scramble/Scramble.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/scramble.mp4)。等宽乱码快速跳动，再从左至右逐字锁定，锁定处短暂闪亮。
- 归档镜头 · [代码块揭示 · typing-code-block](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/typing-code-block/TypingCodeBlock.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/typing-code-block.mp4)。同一代码段并排对照，一侧按行浮现，另一侧按字符保留语法色地打出。
- 归档镜头 · [字距呼吸展开 · tracking-expand](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/type-assembly-moves/TrackingExpandReveal.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/tracking-expand.mp4)。彼此叠压的模糊字母缓缓拉开字距，同时变清晰。
- 归档镜头 · [底色闪砸字 · cel-flash-stomp](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/cel-flash-stomp/CelFlashStomp.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/cel-flash-stomp.mp4)。大词逐拍像图章一样落下，落定时底色闪动，文字保持稳固。
- 归档镜头 · [终端打字引爆 · terminal-typewriter](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/typewriter-moves/TerminalTypewriter.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/terminal-typewriter.mp4)。终端逐字输入命令，回车时镜头猛推，再硬切到仪表盘。
- 归档镜头 · [翻牌屏标题 · split-flap-title](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/typography/split-flap-title/SplitFlapFlip.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/split-flap-title.mp4)。每个字符由上下半页机械翻牌构成，向右依次翻到最终文字。
- 镜头配方 · [三行霓虹跑马灯 · neon-triple-marquee](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/neon-triple-marquee.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/neon-triple-marquee.mp4?v=1790980736836)。三排空心霓虹字沿斜拍的墙面反向滚动，相位错开点亮并逐行断电。
- 镜头配方 · [乱码轮播 · glitch-cycle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/glitch-cycle.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/glitch-cycle.mp4?v=1790980736809)。固定字槽内的文字在乱码和可读词之间循环，切换时出现色散与错位。
- 镜头配方 · [利益词接力 · word-relay-geometry](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/word-relay-geometry.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/word-relay-geometry.mp4?v=1790980736913)。关键词轮换时分别配上旋转虚线、收拢实线圆和金属扫光。

### E12-02 · Video ShotCraft · 双词合拢 至 标题降格标签

- 镜头配方 · [双词合拢 · text-column-converge](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/text-column-converge.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/text-column-converge.mp4?v=1790980736884)。左右两列词先原地轮换，结尾向中央合拢，才读出完整短语。
- 镜头配方 · [填色随读 · karaoke-fill-sync](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-rhythm-sync.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/karaoke-fill-sync.mp4?v=1790980736900)。按语速逐词从左到右填亮，下划线指示正在读到的位置。
- 镜头配方 · [字符坠落 · letter-drop-physics](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-entrance-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/letter-drop-physics.mp4?v=1790980736898)。字符受重力落下，撞地弹跳后略带歪斜，最后同步回正。
- 镜头配方 · [字距结晶字标 · letterspace-materialize](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/letterspace-materialize.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/letterspace-materialize.mp4?v=1790980736824)。拉开字距的字母同时开始描边，所有笔画同步写完组成品牌字标。
- 镜头配方 · [字重脉冲 · font-weight-pump](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-rhythm-sync.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/font-weight-pump.mp4?v=1790980736899)。每个节拍瞬间加粗字形，再逐渐恢复，重拍时文字额外撑宽。
- 镜头配方 · [括号拉幕 · brace-expand](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/brace-expand.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/brace-expand.mp4?v=1790980736776)。成对花括号从中间弹开，像两片幕布逐渐揭出标题。
- 镜头配方 · [文字砂化凝聚 · grain-dissolve](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/grain-dissolve.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/grain-dissolve.mp4?v=1790980736815)。一行文字散成颗粒，再向中心凝聚为更大的发光短字标。
- 镜头配方 · [文字蒙版 · text-as-mask](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/text-as-mask.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/text-as-mask.mp4?v=1790980736883)。大标题当作镂空窗口，字内露出移动界面，随后放大字形进入全屏。
- 镜头配方 · [文档打字揭示 · document-typewriter-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/document-typewriter-reveal.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/document-typewriter-reveal.mp4?v=1790980736800)。光标写出整页文档，侧栏与历史记录陆续填入，相机后撤展示完整窗口。
- 镜头配方 · [标题降格标签 · title-demote-to-label](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/title-demote-to-label.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/title-demote-to-label.mp4?v=1790980736888)。大标题从中央缩小移到左上角变成章节标签，下方内容随之展开。

### E12-03 · Video ShotCraft · 沿线流入 至 词槽轮换

- 镜头配方 · [沿线流入 · text-on-path](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-assembly-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/text-on-path.mp4?v=1790980736897)。字符沿弧线依次滑入，运动方向贴着路径切线，最后摆正排成一行。
- 镜头配方 · [渐变充能词 · gradient-word-sweep](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/gradient-word-sweep.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/gradient-word-sweep.mp4?v=1790980736814)。一束彩光逐字扫过关键词，亮度在前沿最强，填满后保留电弧和呼吸光。
- 镜头配方 · [漂移合拢 · drift-assembly](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-assembly-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/drift-assembly.mp4?v=1790980736896)。分散的字从不同方向靠拢，模糊逐渐消除，成词后整体轻微呼吸。
- 镜头配方 · [空心字点亮 · outline-word-fill](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/outline-word-fill.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/outline-word-fill.mp4?v=1790980736838)。空心词与周围虚线圆缩回中心，描边提亮后瞬间填成实心字。
- 镜头配方 · [竖向词条滚轮 · vertical-word-roll-blur-cycle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/vertical-word-roll-blur-cycle.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/vertical-word-roll-blur-cycle.mp4?v=1790980736906)。句尾词条竖向滚动，邻词模糊褪色，每个词进入中心时才转为强调色。
- 镜头配方 · [胶囊滚轮挤开 · pill-chip-slot-cycle-handled](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/pill-chip-slot-cycle-handled.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/pill-chip-slot-cycle-handled.mp4?v=1790980736847)。句中胶囊像滚轮一样换词，宽度随内容变化，两侧文字被自然推开。
- 镜头配方 · [胶片词接力 · word-relay-filmstrip](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/word-relay-filmstrip.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/word-relay-filmstrip.mp4?v=1790980736912)。左列页面卡每次推进一格，右侧大词同拍更换，焦点卡与词保持对齐。
- 镜头配方 · [节拍列表换色 · beat-step-list-theme-cycle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/beat-step-list-theme-cycle.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/beat-step-list-theme-cycle.mp4?v=1790980736771)。词表在胶囊中逐拍滚动，焦点词和整屏底色一同切换。
- 镜头配方 · [表盘数字扫过 · countdown-arc-scatter](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/countdown-arc-scatter.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/countdown-arc-scatter.mp4?v=1790980736792)。一弧数字旋转刹停，顶部数字移到标题开头，其他数字模糊散开。
- 镜头配方 · [词槽轮换 · pill-slot-cycle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/pill-slot-cycle.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/pill-slot-cycle.mp4?v=1790980736848)。句干保持固定，仅让尾部徽章里的功能词逐个滚入和滚出。

### E12-04 · Video ShotCraft · 词语纵深隧道 至 骨架装配落字

- 镜头配方 · [词语纵深隧道 · flying-words](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/flying-words.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/flying-words.mp4?v=1790980736803)。关键词分布在椭圆形文字隧道里，从远处不断迎面飞来。
- 镜头配方 · [误删重打 · error-retype](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/typewriter-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/error-retype.mp4?v=1790980736901)。光标打出一个词，停顿后退格删除，再更快地输入替代词。
- 镜头配方 · [逐字裂升 · split-text-stagger](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/type-assembly-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/split-text-stagger.mp4?v=1790980736895)。每个字符都从自己的遮罩内向上弹出，稍作过冲后回到同一基线。
- 镜头配方 · [逐词模糊入场 · blur-slide](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/blur-slide.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/blur-slide.mp4?v=1790980736774)。标题按词上移和变清晰，前一句尚未收稳时副标题已经开始入场。
- 镜头配方 · [首词推近组句 · lead-word-zoom-assemble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/lead-word-zoom-assemble.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/lead-word-zoom-assemble.mp4?v=1790980736823)。首词以特大字号出现，再缩到句首；后续单词从相邻位置依次滑入。
- 镜头配方 · [骨架装配落字 · assemble-then-type-flyin](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/assemble-then-type-flyin.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/assemble-then-type-flyin.mp4?v=1790980736765)。组件先飞入网格搭起页面骨架，标题和小标注随后从空间中旋转就位。

### E13-01 · iArt Motion Skills · 动态工作室片头 至 首屏分行排版

- 官方演示 · [动态工作室片头 · Studio Sizzle](https://github.com/iart-ai/motion-skills/blob/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/motion-skills/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f/showcase.gif)。以大字的入场和替换串起创作、动画与交付，最后落到品牌名称。
- 官方演示 · [文字运动研究 · A Study in Motion](https://github.com/iart-ai/kinetic-typography-skills/blob/2b79c81230c6647a344844f9ed53b6fa07f3f1f9/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/kinetic-typography-skills/2b79c81230c6647a344844f9ed53b6fa07f3f1f9/showcase.gif)。使用短词的升降、快慢和接力排版来表现动作本身。
- 实例源码 · [首屏分行排版 · Hero Timeline](https://github.com/iart-ai/web-animation-skills/blob/ed3a045192679b24d32090ee7a983871311ababd/skills/gsap-web/examples/hero-timeline.js)。先显示眉题，再逐行揭出标题；副标题、操作区和视觉元素错开发动。

### E14-01 · vibe-motion/skills · 终端提示词打字

- 官方演示 · [终端提示词打字 · Claude Typer](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/claude-typer/SKILL.md) · [演示](https://img.laosunwendao.com/skill-uploads/3dbc047456374640bd00a078e22a5008.gif)。把输入的文字逐步敲在 Claude Code 风格的命令行界面中。

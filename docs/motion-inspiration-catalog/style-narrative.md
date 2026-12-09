# 综合风格与叙事

档案调查、默片、蒙太奇、发布短片、品牌叙事、动效墙。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 综合风格与叙事的设计规范与三个真实事例

**选用条件**　当成片的辨识度来自跨镜的叙述规则时，用整体结构组织不同画面手法。

- **造型**　先定义贯穿的母题、画幅、字卡、证据与复现示意的区分；默片靠动作与字卡交替，档案调查保留时间、出处和证据标记。
- **动作**　安排建立、提出问题、揭示、回扣四类功能；母题在不同镜头接力，快段后留一次可读或可听的落点。
- **返修**　把镜头、共用母题、字幕、旁白和音效分开编号；只学整体节奏时抽取镜头时长、停留和密度关系，换成本片素材。
- **验收**　静音看能找出信息交接，闭眼听能跟上语义；抽掉装饰，观众仍能回答开头的问题。引用档案画面时可追溯原出处。

**在 Cutroom 试做**　拆开画面与声音的交接时机，给下一个地点提前建立听觉线索。 读取 `references/camera-cuts.md#C23`。

**真实事例**

- Leaf · 剪辑与动效实验 · 作品片段 · [20 格动效墙 · 完整成片](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。一张 5 × 4 的墙先给出总览，再点开棱镜、黄底拼贴、终端与时间线。
- Lemo-Opuscar · 样片 · [1920s 默片《逃跑的面包》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/silent-film/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/silent-film.mp4)。滚走的面包引出追逐，用字幕卡和钢琴伴奏让银灰色默片交代故事转折。
- Lemo-Opuscar · 特别放映 · [OPUSCAR 98 · 98 年最佳影片](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4)。Clawd 串起 1927 至 2025 年的 98 部最佳影片。整片 6 分 31 秒，同一角色在各片段中切换媒材和镜头语言。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L02 · 1920s 新闻影片 / 1920s Newsreel

**制作与验收**　用固定画幅、片头字卡和同一颗粒尺度建立新闻短片年代感；先放事件再上概括，片门轻微抖动保持可复现。事实日期与仿旧包装分层。

**实片**　[1920s 新闻影片《膝盖警报》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/newsreel/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/newsreel.mp4)。报纸旋转入场，接上老新闻素材，用爵士年代的播报口吻讲查尔斯顿舞。

### L21 · 中国水墨 / Chinese Ink Wash

**制作与验收**　让浓淡墨分出人物、山体和远景，留白承担雾与距离。先让主体运动，再让墨迹扩散，静止时轮廓仍可识别。

**实片**　[中国水墨《剑客与江》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/ink-wash/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/ink-wash.mp4)。用墨迹交代山水与动作，让过江和挥剑自然接续在一张宣纸上。

### L32 · 丝印旅行海报 / Silkscreen Travel Poster

**制作与验收**　限定色版与套印顺序，把最重要轮廓放在最后一层；切换场景时复用海报网格，主标题在最终色块上可读。

**实片**　[丝印旅行海报《绕远路回家》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/silkscreen-poster/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/silkscreen-poster.mp4)。沿票根记录的距离切换旅行海报，每座城市由套色油墨与留白边缘构成。

### L63 · 1920s 默片 / 1920s Silent Film

**制作与验收**　让表演的铺垫、停顿与反应成立后插入字卡；片门、颗粒、字卡独立，关键笑点在无声回看时仍清楚。

**实片**　[1920s 默片《逃跑的面包》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/silent-film/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/silent-film.mp4)。滚走的面包引出追逐，用字幕卡和钢琴伴奏让银灰色默片交代故事转折。

### E01-01 · Bang Motion · 片头模板 至 视觉新闻解释片

- HTML 起始模板 · [片头模板 · Starter Opener HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-opener.html)。带相机运动的产品片头，以连续世界和时间轴组织画面。
- HTML 起始模板 · [视觉新闻 · Jurnalisme Visual HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer-jurnalisme.html)。照片、荧光笔与注释层依时间轴组织，可替换为真实报道素材。
- 叙事指导 · [一动作解决问题 · Problem → gone](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L59)。由混乱开场，一次产品动作清除杂乱，显现最终画面。
- 叙事指导 · [品牌系统展示 · Brand system showcase](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L70)。标志、字形、吉祥物、贴纸和色板依次成为下一幕的起点。
- 叙事指导 · [场景内问答 · Diegetic question → answer](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L66)。问题出现在场景中的物体上，镜头移向产品执行答案的地方。
- 叙事指导 · [物体隐喻 · Object metaphor](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L63)。让同一物体不断变形，以其物理变化解释抽象服务。
- 叙事指导 · [物品接力 · Object relay](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L69)。同一物品在服务流程的不同角色和地点之间接力。
- 方法示意图 · [风格组合示意 · …and many more](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/12-more-combinations.jpg)。用三组候选组合展示如何选择视觉方向、开场概念与渲染语言。
- 风格示意图 · [视觉新闻解释片 · Visual journalism](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/09-visual-journalism.jpg)。在暗底上组合带来源标签的照片、荧光笔标记与虚线注释。

### E02-01 · Brag · 出租车的出租车 至 鱼类飞行学校

- 样片 · [出租车的出租车 · taxi-for-taxis](https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/examples/taxi-for-taxis) · [演示](https://raw.githubusercontent.com/latent-spaces/brag/06379432a9243c951dfcc051153be18d2d261044/examples/taxi-for-taxis/brag.mp4)。虚构产品的发布短片；同一目录保留介绍、页面和最终视频。
- 样片 · [给蛇骑的自行车 · bicycles-for-snakes](https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/examples/bicycles-for-snakes) · [演示](https://raw.githubusercontent.com/latent-spaces/brag/06379432a9243c951dfcc051153be18d2d261044/examples/bicycles-for-snakes/brag.mp4)。虚构产品的发布短片；同一目录保留介绍、页面和最终视频。
- 样片 · [聊天机器人的心理咨询师 · psychologists-for-chatbots](https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/examples/psychologists-for-chatbots) · [演示](https://raw.githubusercontent.com/latent-spaces/brag/06379432a9243c951dfcc051153be18d2d261044/examples/psychologists-for-chatbots/brag.mp4)。虚构产品的发布短片；同一目录保留介绍、页面和最终视频。
- 样片 · [马匹约会应用 · horse-tinder](https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/examples/horse-tinder) · [演示](https://raw.githubusercontent.com/latent-spaces/brag/06379432a9243c951dfcc051153be18d2d261044/examples/horse-tinder/brag.mp4)。虚构产品的发布短片；同一目录保留介绍、页面和最终视频。
- 样片 · [鱼类飞行学校 · fish-flight-school](https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/examples/fish-flight-school) · [演示](https://raw.githubusercontent.com/latent-spaces/brag/06379432a9243c951dfcc051153be18d2d261044/examples/fish-flight-school/brag.mp4)。虚构产品的发布短片；同一目录保留介绍、页面和最终视频。

### E03-01 · HyperFrames · Arc Motion Path 至 Overwhelm Surround

- 动效组件 · [Arc Motion Path](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/arc-motion-path) · [演示](https://hyperframes.heygen.com/catalog/components/arc-motion-path)。官方场景 arc-motion-path
- 动效组件 · [ASCII Trail Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ascii-trail-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/ascii-trail-reveal)。逐步显现、网格。可调 标签、强调色、Trail width
- 动效组件 · [Beat Accent](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/beat-accent) · [演示](https://hyperframes.heygen.com/catalog/components/beat-accent)。可调 文字、Flash color、强度
- 动效组件 · [Echo Trail](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/echo-trail) · [演示](https://hyperframes.heygen.com/catalog/components/echo-trail)。可调 Echoes、Delta、Path、强调色
- 动效组件 · [Gloss Sweep](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/gloss-sweep) · [演示](https://hyperframes.heygen.com/catalog/components/gloss-sweep)。可调 文字、强调色、Sweep angle
- 动效组件 · [Grid Card Assemble](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/grid-card-assemble) · [演示](https://hyperframes.heygen.com/catalog/components/grid-card-assemble)。网格、错时进场。可调 Items、Layout、Columns、Cues
- 动效组件 · [Keyframe Scrub Stack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/keyframe-scrub-stack) · [演示](https://hyperframes.heygen.com/catalog/components/keyframe-scrub-stack)。官方场景 keyframe-scrub-stack
- 动效组件 · [Locked Nucleus Orbit](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/locked-nucleus-orbit) · [演示](https://hyperframes.heygen.com/catalog/components/locked-nucleus-orbit)。逐步显现、环绕。可调 标签、强调色、Satellites
- 动效组件 · [Modal Morph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/modal-morph) · [演示](https://hyperframes.heygen.com/catalog/components/modal-morph)。可调 From scale、Expand at、Register、强调色
- 动效组件 · [Overwhelm Surround](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/overwhelm-surround) · [演示](https://hyperframes.heygen.com/catalog/components/overwhelm-surround)。可调 数量、Center label、强度

### E03-02 · HyperFrames · Pendulum Swing 至 Product Promo

- 动效组件 · [Pendulum Swing](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/pendulum-swing) · [演示](https://hyperframes.heygen.com/catalog/components/pendulum-swing)。逐步显现。可调 Pivot、振幅、方向、Tone
- 动效组件 · [Radial Surround](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/radial-surround) · [演示](https://hyperframes.heygen.com/catalog/components/radial-surround)。可调 Center label、Chips、Close in、Cues
- 动效组件 · [Slit Scan Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/slit-scan-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/slit-scan-reveal)。可调 轴向、Spread、Resolve at、强调色
- 动效组件 · [Split Tilt Cards](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/split-tilt-cards) · [演示](https://hyperframes.heygen.com/catalog/components/split-tilt-cards)。可调 Left label、Right label、Left badge、Right badge
- 动效组件 · [Spring Pop](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/spring-pop) · [演示](https://hyperframes.heygen.com/catalog/components/spring-pop)。逐步显现。可调 Overshoot、Starting scale、文字
- 动效组件 · [Stagger Lattice](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/stagger-lattice) · [演示](https://hyperframes.heygen.com/catalog/components/stagger-lattice)。官方场景 stagger-lattice
- 动效组件 · [SVG Stroke Trace](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/svg-stroke-trace) · [演示](https://hyperframes.heygen.com/catalog/components/svg-stroke-trace)。逐步显现。可调 Path、Stroke width、强调色、Exit
- 动效组件 · [X Follow Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/x-follow-card) · [演示](https://hyperframes.heygen.com/catalog/components/x-follow-card)。官方场景 x-follow-card
- 场景范例 · [Play Mode](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/play-mode)。1920 × 1080 · 10 秒
- 场景范例 · [Product Promo](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/product-promo)。1920 × 1080 · 20 秒

### E03-03 · HyperFrames · Swiss Grid 至 Shatter

- 场景范例 · [Swiss Grid](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/swiss-grid)。1920 × 1080 · 10 秒
- 镜头模块 · [Anamorphic Streak Flare](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-anamorphic-flare) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-anamorphic-flare)。背景。1920 × 1080 · 10 秒 · 可调 强度、High-pass threshold、Streak length gain、Streak tint
- 镜头模块 · [Apple Money Count](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/apple-money-count) · [演示](https://hyperframes.heygen.com/catalog/blocks/apple-money-count)。1920 × 1080 · 5 秒
- 镜头模块 · [Blue Sweater Intro Video](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/blue-sweater-intro-video) · [演示](https://hyperframes.heygen.com/catalog/blocks/blue-sweater-intro-video)。1920 × 1080 · 12 秒
- 镜头模块 · [Magnetic](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-magnetic) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-magnetic)。1920 × 1080 · 15 秒
- 镜头模块 · [North Korea Locked Down](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/north-korea-locked-down) · [演示](https://hyperframes.heygen.com/catalog/blocks/north-korea-locked-down)。地图、标注。1920 × 1080 · 7 秒
- 镜头模块 · [Portal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-portal) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-portal)。1920 × 1080 · 10 秒
- 镜头模块 · [Reddit Post Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/reddit-post) · [演示](https://hyperframes.heygen.com/catalog/blocks/reddit-post)。叠层。1920 × 1080 · 5 秒
- 镜头模块 · [Rounded Media Grid](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-placeholder-grid) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-placeholder-grid)。网格、极简。1920 × 1080 · 8 秒
- 镜头模块 · [Shatter](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-shatter) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-shatter)。1920 × 1080 · 12 秒

### E03-04 · HyperFrames · Spotify Now Playing 至 X Post Card

- 镜头模块 · [Spotify Now Playing](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/spotify-card) · [演示](https://hyperframes.heygen.com/catalog/blocks/spotify-card)。叠层。1080 × 1920 · 5 秒
- 镜头模块 · [Thread Message Stack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/thread-message-stack) · [演示](https://hyperframes.heygen.com/catalog/blocks/thread-message-stack)。1920 × 1080 · 8 秒
- 镜头模块 · [X Post Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/x-post) · [演示](https://hyperframes.heygen.com/catalog/blocks/x-post)。叠层。1920 × 1080 · 5 秒

### E04-01 · Leaf · 剪辑与动效实验 · 20 格动效墙

- 作品片段 · [20 格动效墙 · 完整成片](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。一张 5 × 4 的墙先给出总览，再点开棱镜、黄底拼贴、终端与时间线。

### E05-01 · Lemo-Opuscar · 《青山翠谷》 至 OPUSCAR 98

- 分镜 · [《青山翠谷》 · 威尔士山谷水粉](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-14) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=53.750,56.250)（53.75–56.25 秒）。从山顶的水仙向下俯瞰，用黄绿水粉的亮部与煤渣山的暗部拉开山谷层次。
- 分镜 · [《一个美国人在巴黎》 · 杜飞水彩芭蕾](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-24) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=81.250,83.750)（81.25–83.75 秒）。让舞者绕广场喷泉旋转，以轻快的墨线和略微错位的水彩色块画出巴黎。
- 分镜 · [《码头风云》 · 本·沙恩社会现实主义](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-27) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=88.750,91.250)（88.75–91.25 秒）。将等待派工的人群挤在码头门口，以颤动线条和错开的蛋彩色块描画工人。
- 分镜 · [《阿拉伯的劳伦斯》 · Terpning 史诗海报水粉](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-35) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=113.750,116.250)（113.75–116.25 秒）。让沙漠晨光从热浪间升起，以冷蓝天空对照琥珀色沙地，保留史诗海报的粗笔触。
- 分镜 · [《汤姆·琼斯》 · 手工上色讽刺铜版画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-36) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=116.250,118.750)（116.25–118.75 秒）。将餐桌旁两人画成手工着色的讽刺铜版人物，在刻线和对白气泡间推进喜剧。
- 分镜 · [《窈窕淑女》 · Bob Peak 时装插画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-37) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=118.750,121.250)（118.75–121.25 秒）。帽檐从暗处抬起显出人物，用飞白墨线和粉色水彩将服装轮廓溶进白纸。
- 分镜 · [《飞越疯人院》 · 霍珀式美国写实油画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-48) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=148.750,151.250)（148.75–151.25 秒）。用病房的平整淡墙和硬边晨光安排人物，一镜跟随水疗台打破室内秩序。
- 分镜 · [《末代皇帝》 · 工笔重彩 · 绢本宫廷画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-60) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=181.250,183.750)（181.25–183.75 秒）。从黄色绸帘进入宫殿和朝拜队列，以绢本工笔的细线与重彩表现登基仪式。
- 分镜 · [《为黛西小姐开车》 · 洛克威尔式油画插画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-62) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=186.250,188.750)（186.25–188.75 秒）。跟随老式汽车穿过亚特兰大社区，午后树影、红砖与行人用温暖的杂志油画呈现。
- 特别放映 · [OPUSCAR 98 · 98 年最佳影片](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4)。Clawd 串起 1927 至 2025 年的 98 部最佳影片。整片 6 分 31 秒，同一角色在各片段中切换媒材和镜头语言。

### E06-01 · Motion Canvas · Motion Canvas 一周年

- 样片 · [Motion Canvas 一周年](https://github.com/motion-canvas/examples/tree/master/examples/anniversary) · [演示](https://youtu.be/4kjEwvrDKlg)。以一周年回顾做叙事框架，项目提供周年片的开场和缩略图场景。

### E07-01 · OpenMotion · Codex Originals 至 机翼构造

- 参考片 · [Codex Originals · 品牌参考](https://openai.com/codex-originals/) · [演示](https://images.ctfassets.net/kftzwdyauwt9/530Ae7RFCNqlS1b7cTFYKn/2294e3fe2ef826029f1d31bdb0ce46bf/06_groupshot-sharp.webp?fm=webp&q=90&w=3840)。官方清单收录的品牌片参考。
- 重制样片 · [Anthropic 品牌重制](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/anthropic) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/anthropic/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [DeepSeek 品牌重制](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/deepseek) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/deepseek/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [Kimi 品牌重制](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/kimi) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/kimi/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [Stripe 品牌重制](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/stripe) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/brand-studies/stripe/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [动作习作](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/motion-studies) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/motion-studies/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [动作习作 · 片尾版本](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/motion-studies) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/motion-studies/signoff.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [参考片揭示](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/reference-reveal) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/reference-reveal/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [参考片揭示 · 图解剪辑版](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/reference-reveal) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/reference-reveal/graph-cut.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。
- 重制样片 · [机翼构造](https://github.com/nexu-io/openmotion/tree/69f15883f73694b7506282e4662cc071b6923b45/examples/wing-construction) · [演示](https://raw.githubusercontent.com/nexu-io/openmotion/69f15883f73694b7506282e4662cc071b6923b45/examples/wing-construction/film.mp4)。仓库保留重制工程与实际渲染；可对照该版本的画面与时间安排。

### E08-01 · OpenMotion / Open Design · A cast of voices 至 Many possible futures

- 模板 · [A cast of voices](https://open-design.ai/templates/a-cast-of-voices-motion-design/) · [演示](https://r.open-design.ai/files/2343290fd91c8f9ec666b5a91dd62dcb7b646dbeb41b77be9b792447ac684619)。OpenAI · Feature Overview · 实拍剪辑
- 模板 · [A prize motivates participation](https://open-design.ai/templates/a-prize-motivates-participation-motion-design/) · [演示](https://r.open-design.ai/files/562e2dc5780b3eb0df7e8dcde7c166ae8850d543b7a76543b8cffeae4e8f32dd)。xAI / Grok · Promotional Ads · 实拍剪辑
- 模板 · [Many possible futures](https://open-design.ai/templates/many-possible-futures-motion-design/) · [演示](https://r.open-design.ai/files/b5d2fbbd66100bcd28ec2aacb0a3630a212abeefa842edc512bf020be7d943a4)。OpenAI · 品牌 Promotion · 实拍剪辑

### E09-01 · RAEA · 片尾卡 至 组合短片

- 源码案例 · [片尾卡 · parts/brand/end-card](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/end-card.tsx)。片尾收束画面，容纳品牌与文字。
- 源码案例 · [组合短片 · parts/reel/index](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/reel/index.tsx)。组合该组场景，查看它们在短片中的先后关系。

### E10-01 · Remotion · Disc Depot 唱片店宣传片 至 地产投资短片包装

- 样片 · [Disc Depot 唱片店宣传片](https://www.remotion.dev/prompts/music-cd-store-promo)。从黑底提问进入暖色品牌展示，配合唱片店标志介绍购买音乐的场景。
- 样片 · [地产投资短片包装](https://www.remotion.dev/prompts/real-estate-investing)。以短镜头组织房产素材，叠加标题、动效和转场，突出建筑与环境。

### E11-01 · Transitions.dev · 自动编排混合图文

- 交互示例 · [自动编排混合图文 · Auto](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/SKILL.md#variants) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-editorial.html)。按字号与媒体类型为同一版面的标题、小字和照片选用不同生成效果。

### E12-01 · Video ShotCraft · 卡片与画面节奏交替 至 Gallery 开场片

- 归档镜头 · [卡片与画面节奏交替 · card-footage-cadence](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/trailer-grammar-moves/CardFootageCadence.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/card-footage-cadence.mp4)。黑底字卡与带微小运动的界面素材按越来越长的段落交替播放。
- 归档镜头 · [字标彩蛋收尾 · logo-sting-button](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/outro/edit-hook-moves/LogoStingButton.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/logo-sting-button.mp4)。品牌标志已经定版时，突然再切入一个极短的片尾彩蛋。
- 社区成片 · [Github介绍片](https://github.com/Vincentwei1021/video-shotcraft/issues/124) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-124.mp4?v=42633933804)。为代码托管平台 GitHub 制作的介绍片。
- 社区成片 · [Sparse Internal Control of Language Models · NeurIPS 2026](https://github.com/Vincentwei1021/video-shotcraft/issues/130) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-130.mp4?v=42634525229)。论文介绍短片，用图文讲解冻结语言模型的稀疏内部控制与六轴评估协议。
- 镜头配方 · [发布会合影收场 · outro-group-photo-launch](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/outro-group-photo-launch.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/outro-group-photo-launch.mp4?v=1790980736839)。全片元素从各方聚到标志周围，在舞台灯光和金尘中形成合影。
- 镜头配方 · [四宫并行蒙太奇 · quad-split-parallel-scenes](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/quad-split-parallel-scenes.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/quad-split-parallel-scenes.mp4?v=1790980736851)。四宫格里并行播放打字、推近、排字与界面交互，各格错开重拍。
- 镜头配方 · [预告片冷开场 · trailer-bumper](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/trailer-grammar-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/trailer-bumper.mp4?v=1790980736889)。先用连续短镜抢拍，插入安静黑场，再让片头标题登场。
- 项目成片 · [Gallery 开场片 · one library to craft your film](https://vincentwei1021.github.io/video-shotcraft/showcase.html#showcase-title-26) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-gallery-intro.mp4?v=1788281136318)。用 ShotCraft 自己的镜头、分镜与声音设计剪成的画廊开场片。

### E13-01 · iArt Motion Skills · 四片同屏 至 只让你改一行代码

- 官方合辑 · [四片同屏 · Made in iArt with DeepSeek](https://github.com/iart-ai/motion-skills/blob/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f/README.md#or-let-iart-run-it) · [演示](https://raw.githubusercontent.com/iart-ai/motion-skills/e8ba1f4eb2bcca3d1639d7545b9cd2bcfe4a3c6f/iart-showcase.gif)。将四个创作结果并置，可同时观察棱镜光谱、字形、招贴和办公主题画面的变化。
- 官方演示 · [广告节奏短片 · Ad Creative](https://github.com/iart-ai/ad-video-skills/blob/cc8071678f4225ee7bdccc4506f2468722bb3515/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/ad-video-skills/cc8071678f4225ee7bdccc4506f2468722bb3515/showcase.gif)。用大字、促销标贴和购买按钮沿快节奏连续切换。
- 官方演示 · [独立工作室 · Independent Studio](https://github.com/iart-ai/freelance-motion-skills/blob/9f294eb6df73cde7e2dea235f42275df11a16466/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/freelance-motion-skills/9f294eb6df73cde7e2dea235f42275df11a16466/showcase.gif)。把简报、创作、交付、报酬和验收状态串成工作室宣传短片。
- 官方演示 · [竖屏短视频包装 · Short Form](https://github.com/iart-ai/tiktok-video-skills/blob/88e7152fc2710fa16852d013959cfd988a8adc8b/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/tiktok-video-skills/88e7152fc2710fa16852d013959cfd988a8adc8b/showcase.gif)。将社交互动控件、等待字卡与倒计时组合为短视频片头。
- 官方演示 · [视频频道片头片尾 · Press Play](https://github.com/iart-ai/youtube-video-skills/blob/7838388571a3a6301bf5633e91941f9dfed0abfd/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/youtube-video-skills/7838388571a3a6301bf5633e91941f9dfed0abfd/showcase.gif)。把播放控件、订阅按钮和通知图标排成频道开场与结尾。
- 实例源码 · [只让你改一行代码 · I Only Asked You to Fix One Line](https://github.com/iart-ai/javascript-animation-skills/blob/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/examples/i-only-asked-you-to-fix-one-line/index.html) · [演示](https://raw.githubusercontent.com/iart-ai/javascript-animation-skills/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/showcase.gif)。程序员只要求修一个错字，智能体却连夜建出整座城市；代码同时生成画面与配乐。

### E14-01 · vibe-motion/skills · 汉堡王

- 品牌成片 · [汉堡王 · Flame Shift](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/brand-launch-video-star/assets/burger-king-flame-shift.gif) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/brand-launch-video-star/assets/burger-king-flame-shift.gif)。用快切、火焰主题和汉堡王的品牌视觉制作消费品发布短片。

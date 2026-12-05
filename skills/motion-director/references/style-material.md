# 光影与材质特效

棱镜、金属、玻璃、粒子、体积雾、网屏与霓虹。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 光影与材质特效的设计规范与三个真实事例

**选用条件**　用高光、透射或粒子运动说明表面和空间特性，让主体轮廓持续可辨。

- **造型**　先定主光方向、材料的粗糙度和透光范围；文字、物体边缘、反射和背景独立。烟雾与多层粒子建立近远尺度。
- **动作**　扫光沿同一条表面走，反射随法线变化；发光从光源到受光物有方向。粒子用索引与局部时间计算轨迹。
- **返修**　灯位、色带、折射范围、粒子场和遮罩分别调；回到事实画面时收回遮罩。
- **验收**　暗部与亮部仍保留轮廓，手机预览能读字；检查亮暗交替和高光峰值，重复 seek 没有粒子跳变。

**在 Cutroom 试做**　以物体轮廓限制扫光轨迹，在亮度峰值检查轮廓。 读取 `references/graphics-transitions.md#G22`。

**真实事例**

- Leaf · 剪辑与动效实验 · 作品片段 · [棱镜折射与标题](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。彩色光束穿过棱镜，中央叠加标题。
- Lemo-Opuscar · 样片 · [玻璃质感产品《Aura：听见光》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/glass-product/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/glass-product.mp4)。让灯条在透明和磨砂的耳机表面扫过，呈现色散与焦散，再随音乐把部件合拢。
- Lemo-Opuscar · 样片 · [热成像《冬夜，一栋楼的体温》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/thermal-camera/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/thermal-camera.mp4)。用伪彩热像环看冬夜居民楼，通过窗、管线和改造前后的温度差异组织镜头。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L11 · 油画厚涂 / Impasto Oil Painting

**制作与验收**　厚涂以方向明确的色块和笔触脊线塑造体积，沿形体铺色后再掠光；改主光时笔触位置不漂移。

**实片**　[油画厚涂《雨的颜色》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/impasto/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/impasto.mp4)。在灰色广场上撑开第一把红伞，再用厚厚的刮刀色块给整个雨景上色。

### L26 · 彩色玻璃窗 / Stained Glass

**制作与验收**　用深色铅条分隔色玻璃，让透射光过窗而不抹掉轮廓；分离窗格、入射方向和落在地面的色块。

**实片**　[彩色玻璃窗《东窗之龙》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/stained-glass/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/stained-glass.mp4)。让一天中移动的阳光依次点亮窗格，每束光接续一段花窗里的故事。

### L27 · 金箔彩绘 / Gilded Illumination

**制作与验收**　金箔保留静止纹样，扫光只改变反射强弱；正文与装饰边框分开，亮部离开后仍能读清图案与文字。

**实片**　[金箔彩绘《借来的光》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/gilded-illumination/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/gilded-illumination.mp4)。矿物色平涂画面中，随光线移动的金箔高光连接女孩送还太阳之光的旅途。

### L65 · 胶片直刻 / Scratch Film

**制作与验收**　将刮痕定义为胶片表面独立笔迹，用刻线的方向与密度承接动作；色块闪动逐帧检查，关键轮廓保持。

**实片**　[胶片直刻《夜里往上游》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/scratch-film/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/scratch-film.mp4)。将鱼和水流画成透光的胶片刮痕，逐帧变化的线条把单条鱼带入整群迁移的场面。

### L66 · 双重曝光 / Double Exposure

**制作与验收**　前景剪影提供蒙版，第二层画面沿独立方向流动；保留轮廓外负空间，并让重要信息避开两层高反差交叠区。

**实片**　[双重曝光《山海》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/double-exposure/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/double-exposure.mp4)。把自然风景放进动物剪影，内外画面错速移动，最后从鲸身内的港湾接到海岸。

### L72 · 1-bit 点阵 / 1-bit Dither

**制作与验收**　只用两种输出色，通过固定阈值或网点密度表现明度；控制图案相位，缓移时不让整屏噪点游动。

**实片**　[1-bit 点阵《月亮的传真》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/one-bit-dither/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/one-bit-dither.mp4)。用两色抖动点阵表现三维明暗，再把月面影像逐行送到传真纸上。

### L74 · 萤火光点 / Firefly Pointillism

**制作与验收**　固定光点身份、相位和空间分布，靠点群密度勾出形状；点亮的传播方向承载信息，避免全场同时闪灭。

**实片**　[萤火光点《你亮，我就亮》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/firefly-pointillism/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/firefly-pointillism.mp4)。成千光点在黑底聚成动物、人物与字，用聚散和明灭串起女孩与萤火虫的对话。

### L77 · 霓虹灯管 / Neon Tubes

**制作与验收**　按实际弯管路径建连续灯芯与较宽的外辉光，按段亮起；关灯后仍留玻璃轮廓，过曝不能吞字腔。

**实片**　[霓虹灯管《夜宵》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/neon-tubes/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/neon-tubes.mp4)。让霓虹猫在雨夜招牌之间追鱼，用灯管闪动、湿墙和水面反光串起场景。

### L82 · 玻璃质感产品 / Glass Product Render

**制作与验收**　先立产品厚度、轮廓与暗背景，再在边缘安排高光和透过的背景折射。主轮廓能在有光和无光两态辨识。

**实片**　[玻璃质感产品《Aura：听见光》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/glass-product/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/glass-product.mp4)。让灯条在透明和磨砂的耳机表面扫过，呈现色散与焦散，再随音乐把部件合拢。

### L92 · 雷达扫描纪录片 / Radar Sweep Documentary

**制作与验收**　用低调光影托住证据与人物，先交代信息来源再收紧画幅；保留证据的完整读数以及事实与示意的区别。

**实片**　[雷达扫描纪录片《狂风里接住登月直播》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/dark-documentary/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/dark-documentary.mp4)。雷达光束和逐渐消失的回波描绘天线、高程与风暴，讲述帕克斯接收登月直播的经过。

### L93 · 热成像 / Thermal Camera

**制作与验收**　固定温标、色标与正常参照区域，让热点随被摄对象移动；切换伪彩前后同一点温度对应同一值。

**实片**　[热成像《冬夜，一栋楼的体温》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/thermal-camera/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/thermal-camera.mp4)。用伪彩热像环看冬夜居民楼，通过窗、管线和改造前后的温度差异组织镜头。

### E01-01 · Bang Motion · 写实金属与大理石 至 颗粒渐变片头

- 渲染指导 · [写实金属与大理石 · Logam/marmer realistis](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L546)。物理材质与景深塑造金属、石料等产品的表面。
- 渲染指导 · [暗场霓虹线 · Garis neon di gelap](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L547)。以暗底发光轮廓与层叠曲线构成空间。
- 渲染指导 · [玻璃与发光球 · Kaca / bola bercahaya](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L544)。透明材质、折射与发光内核用于光球、入口和引导标记。
- 渲染指导 · [高光三维 · Glossy 3D](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L543)。高亮塑料、勾边光与环境反射强调体积。
- 风格指导 · [暗底金属微光 · Luxury dark](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L88)。以慢速运动和扫光突出金铜色细节与材质纵深。
- 风格指导 · [模拟信号复古 · Retro / analog](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L85)。褪色画面叠加颗粒与扫描线，通过故障、顿挫变焦和定格换拍。
- 风格示意图 · [颗粒渐变片头 · Grainy gradient](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/01-grainy-gradient.jpg)。光球领着镜头穿过带颗粒的发光层叠形状。

### E02-01 · Blender Skills · 毯子落到床面 至 4K 混凝土墙材质

- 样片 · [毯子落到床面](https://el4cteo.github.io/blender-skills/comparison/#blanket) · [演示](https://el4cteo.github.io/blender-skills/comparison/media/blanket-skill.mp4)。并排播放两次布料模拟，观察毯子下落时的折叠、接触与最终垂坠。
- 静帧对比 · [4K 混凝土墙材质](https://el4cteo.github.io/blender-skills/comparison/#concrete)。拖动对比线观察同一混凝土墙的材质，分别查看完整渲染、局部放大与细节机位。

### E03-01 · EffectCraft · 阶梯色带

- 源码案例 · [阶梯色带 · Posterize Bands](https://github.com/storytold/effectcraft/blob/ed525612b7e0714d1b1d9303263df9a3eb8654f7/examples/plugins/posterize-bands/src/lib.rs)。用插件对画面色阶进行分段处理。

### E04-01 · HyperFrames · Aurora Drift 至 Grain Field

- 动效组件 · [Aurora Drift](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/aurora-drift) · [演示](https://hyperframes.heygen.com/catalog/components/aurora-drift)。背景、渐变。可调 强调色、Mood
- 动效组件 · [Beat Pulse Background](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/beat-pulse-background) · [演示](https://hyperframes.heygen.com/catalog/components/beat-pulse-background)。背景。可调 Beats、强调色、强度
- 动效组件 · [Blur In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/blur-in) · [演示](https://hyperframes.heygen.com/catalog/components/blur-in)。文字特效。可调 尺寸、Tone、Align
- 动效组件 · [Blur Out Up](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/blur-out-up) · [演示](https://hyperframes.heygen.com/catalog/components/blur-out-up)。字体排版。可调 方向、位移、Blur、Tone
- 动效组件 · [Confetti](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/confetti) · [演示](https://hyperframes.heygen.com/catalog/components/confetti)。官方场景 confetti
- 动效组件 · [Echo Smear](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/echo-smear) · [演示](https://hyperframes.heygen.com/catalog/components/echo-smear)。运动模糊。
- 动效组件 · [Feathered Spotlight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/yt-feather-highlight) · [演示](https://hyperframes.heygen.com/catalog/components/yt-feather-highlight)。叠层。
- 动效组件 · [Focus Blur Resolve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/focus-blur-resolve) · [演示](https://hyperframes.heygen.com/catalog/components/focus-blur-resolve)。字体排版。可调 Tone、尺寸、Blur
- 动效组件 · [Grade Split Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/grade-split-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/grade-split-reveal)。逐步显现。可调 Look、Split point、Edge、Labels
- 动效组件 · [Grain Field](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/grain-field) · [演示](https://hyperframes.heygen.com/catalog/components/grain-field)。背景、纹理。可调 密度、强调色

### E04-02 · HyperFrames · Grain Overlay 至 Soft Blur In

- 动效组件 · [Grain Overlay](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/grain-overlay) · [演示](https://hyperframes.heygen.com/catalog/components/grain-overlay)。纹理、叠层。
- 动效组件 · [Ink Bleed Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ink-bleed-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/ink-bleed-reveal)。纹理、逐步显现。可调 Blobs、强调色、Exit
- 动效组件 · [Inline Highlight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/inline-highlight) · [演示](https://hyperframes.heygen.com/catalog/components/inline-highlight)。可调 Tint、Thickness、Origin
- 动效组件 · [Light Sweep Pass](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/light-sweep-pass) · [演示](https://hyperframes.heygen.com/catalog/components/light-sweep-pass)。叠层、光线。可调 Angle、Sweep start、幅度、强调色
- 动效组件 · [Mesh Gradient Background](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/mesh-gradient-bg) · [演示](https://hyperframes.heygen.com/catalog/components/mesh-gradient-bg)。官方场景 mesh-gradient-bg
- 动效组件 · [Motion Blur](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/motion-blur) · [演示](https://hyperframes.heygen.com/catalog/components/motion-blur)。运动模糊。
- 动效组件 · [Outline Draw](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/outline-draw) · [演示](https://hyperframes.heygen.com/catalog/components/outline-draw)。遮罩。可调 进度、Stroke thickness、半径
- 动效组件 · [Particle Image Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/particle-image-reveal) · [演示](https://hyperframes.heygen.com/catalog/components/particle-image-reveal)。粒子、逐步显现。可调 密度、方向、强调色、Exit
- 动效组件 · [Shutter Slam](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/shutter-slam) · [演示](https://hyperframes.heygen.com/catalog/components/shutter-slam)。运动模糊。
- 动效组件 · [Soft Blur In](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/soft-blur-in) · [演示](https://hyperframes.heygen.com/catalog/components/soft-blur-in)。逐步显现、模糊。可调 位移、方向、Blur

### E04-03 · HyperFrames · Spotlight Card 至 Color Wheel

- 动效组件 · [Spotlight Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/spotlight-card) · [演示](https://hyperframes.heygen.com/catalog/components/spotlight-card)。官方场景 spotlight-card
- 动效组件 · [Vignette](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/vignette) · [演示](https://hyperframes.heygen.com/catalog/components/vignette)。叠层。
- 场景范例 · [Warm Grain](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/warm-grain)。1920 × 1080 · 10 秒
- 镜头模块 · [Aurora](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/aurora) · [演示](https://hyperframes.heygen.com/catalog/blocks/aurora)。背景、光线。1920 × 1080 · 2 秒
- 镜头模块 · [Blob](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/blob) · [演示](https://hyperframes.heygen.com/catalog/blocks/blob)。背景、渐变。1920 × 1080 · 2 秒
- 镜头模块 · [Chrome Orb](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/chrome-orb) · [演示](https://hyperframes.heygen.com/catalog/blocks/chrome-orb)。1920 × 1080 · 2 秒
- 镜头模块 · [Code Highlight Sweep](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-highlight) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-highlight)。代码动画。1920 × 1080 · 5 秒
- 镜头模块 · [Code Particle Assemble](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-particle-assemble) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-particle-assemble)。代码动画、粒子。1920 × 1080 · 8 秒
- 镜头模块 · [Code Shader Dissolve](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-shader-dissolve) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-shader-dissolve)。代码动画、着色器。1920 × 1080 · 7 秒
- 镜头模块 · [Color Wheel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/color-wheel) · [演示](https://hyperframes.heygen.com/catalog/blocks/color-wheel)。背景、渐变、颜色。1920 × 1080 · 2 秒

### E04-04 · HyperFrames · Cosmic Orb 至 Gooey Split

- 镜头模块 · [Cosmic Orb](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/cosmic-orb) · [演示](https://hyperframes.heygen.com/catalog/blocks/cosmic-orb)。着色器、背景、三维。1920 × 1080 · 10 秒 · 可调 Nebula hue、强调色、Spin rate、Star density
- 镜头模块 · [Falling Lines](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/falling-lines) · [演示](https://hyperframes.heygen.com/catalog/blocks/falling-lines)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Flowing Gradient](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/flowing-gradient) · [演示](https://hyperframes.heygen.com/catalog/blocks/flowing-gradient)。背景、渐变、颜色。1920 × 1080 · 2 秒
- 镜头模块 · [Fractal Noise](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/fractal-noise) · [演示](https://hyperframes.heygen.com/catalog/blocks/fractal-noise)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Frost](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/frost) · [演示](https://hyperframes.heygen.com/catalog/blocks/frost)。1920 × 1080 · 2 秒
- 镜头模块 · [Gabor Noise](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/gabor-noise) · [演示](https://hyperframes.heygen.com/catalog/blocks/gabor-noise)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Glass Hero](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/glass-hero) · [演示](https://hyperframes.heygen.com/catalog/blocks/glass-hero)。标题卡。1920 × 1080 · 5 秒
- 镜头模块 · [Godrays](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/godrays) · [演示](https://hyperframes.heygen.com/catalog/blocks/godrays)。背景、光线。1920 × 1080 · 2 秒
- 镜头模块 · [Goo](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/goo) · [演示](https://hyperframes.heygen.com/catalog/blocks/goo)。三维。1920 × 1080 · 2 秒
- 镜头模块 · [Gooey Split](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/gooey-split) · [演示](https://hyperframes.heygen.com/catalog/blocks/gooey-split)。运动模糊、形状变换。1920 × 1080 · 4.7 秒

### E04-05 · HyperFrames · Halftone Field 至 Liquid Glass Notificatio

- 镜头模块 · [Halftone Field](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/halftone-field) · [演示](https://hyperframes.heygen.com/catalog/blocks/halftone-field)。着色器、背景、纹理。1920 × 1080 · 10 秒 · 可调 频率、速度、Cell size、Gamma (midtone crush)
- 镜头模块 · [Heatmap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/heatmap) · [演示](https://hyperframes.heygen.com/catalog/blocks/heatmap)。辉光。1920 × 1080 · 2 秒
- 镜头模块 · [Hologram](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hologram) · [演示](https://hyperframes.heygen.com/catalog/blocks/hologram)。1920 × 1080 · 2 秒
- 镜头模块 · [Holographic](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/holographic) · [演示](https://hyperframes.heygen.com/catalog/blocks/holographic)。1920 × 1080 · 2 秒
- 镜头模块 · [iOS 26 Liquid Glass Home Screen](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ios26-liquid-glass) · [演示](https://hyperframes.heygen.com/catalog/blocks/ios26-liquid-glass)。三维。1920 × 1080 · 15 秒
- 镜头模块 · [Lens Flare](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lens-flare) · [演示](https://hyperframes.heygen.com/catalog/blocks/lens-flare)。背景、光线、辉光。1920 × 1080 · 2 秒
- 镜头模块 · [Light Edge](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/light-edge) · [演示](https://hyperframes.heygen.com/catalog/blocks/light-edge)。光线、辉光。1920 × 1080 · 2 秒
- 镜头模块 · [Liquid Background](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-liquid-background) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-liquid-background)。背景。1920 × 1080 · 12 秒
- 镜头模块 · [Liquid Glass](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-liquid-glass) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-liquid-glass)。1920 × 1080 · 20 秒
- 镜头模块 · [Liquid Glass Notification](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/liquid-glass-notification) · [演示](https://hyperframes.heygen.com/catalog/blocks/liquid-glass-notification)。1920 × 1080 · 8 秒

### E04-06 · HyperFrames · Liquid Glass Widgets 至 Obsidian

- 镜头模块 · [Liquid Glass Widgets](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/liquid-glass-widgets) · [演示](https://hyperframes.heygen.com/catalog/blocks/liquid-glass-widgets)。1920 × 1080 · 8 秒
- 镜头模块 · [Liquid Metal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/liquid-metal) · [演示](https://hyperframes.heygen.com/catalog/blocks/liquid-metal)。1920 × 1080 · 2 秒
- 镜头模块 · [Logo Outro](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/logo-outro) · [演示](https://hyperframes.heygen.com/catalog/blocks/logo-outro)。品牌包装。1920 × 1080 · 6 秒
- 镜头模块 · [macOS Tahoe Liquid Glass Desktop](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/macos-tahoe-liquid-glass) · [演示](https://hyperframes.heygen.com/catalog/blocks/macos-tahoe-liquid-glass)。三维。1920 × 1080 · 15 秒
- 镜头模块 · [Marble](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/marble) · [演示](https://hyperframes.heygen.com/catalog/blocks/marble)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Mesh Gradient](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mesh-gradient) · [演示](https://hyperframes.heygen.com/catalog/blocks/mesh-gradient)。背景、渐变、颜色。1920 × 1080 · 2 秒
- 镜头模块 · [Minimal Gradient Background](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-background) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-background)。背景、渐变、极简。1920 × 1080 · 10 秒
- 镜头模块 · [Nebula](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/nebula) · [演示](https://hyperframes.heygen.com/catalog/blocks/nebula)。1920 × 1080 · 2 秒
- 镜头模块 · [NYC Paris Flight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/nyc-paris-flight) · [演示](https://hyperframes.heygen.com/catalog/blocks/nyc-paris-flight)。地图。1920 × 1080 · 6 秒
- 镜头模块 · [Obsidian](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/obsidian) · [演示](https://hyperframes.heygen.com/catalog/blocks/obsidian)。1920 × 1080 · 2 秒

### E04-07 · HyperFrames · Oscilloscope Trace 至 Starfield

- 镜头模块 · [Oscilloscope Trace](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/oscilloscope-trace) · [演示](https://hyperframes.heygen.com/catalog/blocks/oscilloscope-trace)。1920 × 1080 · 6 秒 · 可调 Waveform、频率、振幅、Phosphor persistence (tau)
- 镜头模块 · [Plasma](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/plasma) · [演示](https://hyperframes.heygen.com/catalog/blocks/plasma)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Plastic](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/plastic) · [演示](https://hyperframes.heygen.com/catalog/blocks/plastic)。1920 × 1080 · 2 秒
- 镜头模块 · [Prism](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/prism) · [演示](https://hyperframes.heygen.com/catalog/blocks/prism)。背景、光线。1920 × 1080 · 2 秒
- 镜头模块 · [Ripples](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ripples) · [演示](https://hyperframes.heygen.com/catalog/blocks/ripples)。背景、纹理。1920 × 1080 · 2 秒
- 镜头模块 · [Sine Wave](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/sine-wave) · [演示](https://hyperframes.heygen.com/catalog/blocks/sine-wave)。背景、辉光。1920 × 1080 · 2 秒
- 镜头模块 · [Snow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/snow) · [演示](https://hyperframes.heygen.com/catalog/blocks/snow)。叠层、粒子。1920 × 1080 · 6 秒 · 可调 密度、速度
- 镜头模块 · [Spiral](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/spiral) · [演示](https://hyperframes.heygen.com/catalog/blocks/spiral)。背景。1920 × 1080 · 2 秒
- 镜头模块 · [Spiral Galaxy](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/spiral-galaxy) · [演示](https://hyperframes.heygen.com/catalog/blocks/spiral-galaxy)。粒子、背景。1920 × 1080 · 10 秒 · 可调 Star count、Arm count、Rotation rate、Core brightness
- 镜头模块 · [Starfield](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/starfield) · [演示](https://hyperframes.heygen.com/catalog/blocks/starfield)。叠层、粒子。1920 × 1080 · 6 秒 · 可调 密度、Tone、速度

### E04-08 · HyperFrames · Strands 至 Word-Sweep Highlight

- 镜头模块 · [Strands](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/strands) · [演示](https://hyperframes.heygen.com/catalog/blocks/strands)。背景、光线。1920 × 1080 · 2 秒
- 镜头模块 · [Stripes](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/stripes) · [演示](https://hyperframes.heygen.com/catalog/blocks/stripes)。背景。1920 × 1080 · 2 秒
- 镜头模块 · [Sun Burst](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/sun-burst) · [演示](https://hyperframes.heygen.com/catalog/blocks/sun-burst)。背景、光线。1920 × 1080 · 2 秒
- 镜头模块 · [Swirl](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/swirl) · [演示](https://hyperframes.heygen.com/catalog/blocks/swirl)。背景、渐变。1920 × 1080 · 2 秒
- 镜头模块 · [Thin Film](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/thin-film) · [演示](https://hyperframes.heygen.com/catalog/blocks/thin-film)。1920 × 1080 · 2 秒
- 镜头模块 · [Voronoi](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/voronoi) · [演示](https://hyperframes.heygen.com/catalog/blocks/voronoi)。背景。1920 × 1080 · 2 秒
- 镜头模块 · [Water](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/water) · [演示](https://hyperframes.heygen.com/catalog/blocks/water)。1920 × 1080 · 2 秒
- 镜头模块 · [Waveform](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/waveform) · [演示](https://hyperframes.heygen.com/catalog/blocks/waveform)。1920 × 1080 · 2 秒
- 镜头模块 · [Weight Wave](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/weight-wave) · [演示](https://hyperframes.heygen.com/catalog/blocks/weight-wave)。字体排版。1920 × 1080 · 6 秒 · 可调 文字、颜色、Background、Weight (rest)
- 镜头模块 · [Word-Sweep Highlight](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-callout-highlight) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-callout-highlight)。字体排版、动态字幕、极简。1920 × 1080 · 8 秒

### E04-09 · HyperFrames · Worley Noise

- 镜头模块 · [Worley Noise](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/worley-noise) · [演示](https://hyperframes.heygen.com/catalog/blocks/worley-noise)。背景、纹理。1920 × 1080 · 2 秒

### E05-01 · HyperFrames Launches · Liquid brand refraction

- 发布片 · [Liquid brand refraction](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/liquid-brand-refraction)。可查看独立发布片工程的分镜、场景或公开成片。

### E06-01 · Leaf · 剪辑与动效实验 · 发光粒子星团 至 漂浮玻璃碎片

- 作品片段 · [发光粒子星团](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。点状粒子在黑底围出一个发光的团簇。
- 作品片段 · [棱镜折射与标题](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。彩色光束穿过棱镜，中央叠加标题。
- 作品片段 · [液态银色球体](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。高光沿不规则的金属轮廓移动。
- 作品片段 · [渐变波形山脊](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。多层渐变波面起伏并相互遮挡。
- 作品片段 · [漂浮玻璃碎片](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。带彩色描边的碎片分布在暗色空间。

### E07-01 · Lemo-Opuscar · 《西线无战事》 至 《日月精忠》

- 分镜 · [《西线无战事》 · 珂勒惠支式反战木刻](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-3) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=21.250,24.583)（21.25–24.583 秒）。镜头横扫战壕，刀刻白线勾出表情，橙色主角像印上木刻的另一块色版。
- 分镜 · [《壮志千秋》 · 1889 棕褐蛋白印相全景](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-4) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=24.583,27.083)（24.583–27.083 秒）。从骑手近景拉到篷车队伍，用暖褐色蛋白印相和轻微横向拖影处理奔跑场面。
- 分镜 · [《乱世佳人》 · Technicolor 厚涂油画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-12) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=44.583,51.250)（44.583–51.25 秒）。在塔拉庄园的黑色剪影后铺开金红晚霞，用厚涂笔触表现彩色登场。
- 分镜 · [《蝴蝶梦》 · 哥特炭笔画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-13) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=51.250,53.750)（51.25–53.75 秒）。沿车道穿过炭笔树林，橡皮般擦出的月光和雾逐渐显露曼德利庄园。
- 分镜 · [《卡萨布兰卡》 · 好莱坞片厂柔光黑白](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-16) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=58.750,63.750)（58.75–63.75 秒）。运镜穿过咖啡馆的吊扇与烟雾，让百叶窗影、柔焦和眼神光重现黑白片厂质感。
- 分镜 · [《与我同行》 · 逆光哥特彩色玻璃窗](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-17) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=63.750,66.250)（63.75–66.25 秒）。沿彩色玻璃窗上的飘带和图案移动，铅条分隔人物，投影把彩光带到教堂地面。
- 分镜 · [《王子复仇记》 · 黑白 3D 雾中城堡](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-21) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=73.750,76.250)（73.75–76.25 秒）。在三维海岬城堡间调度镜头，白浪、浓雾和湿石面组成高反差的黑白空间。
- 分镜 · [《乱世忠魂》 · 高调海滩黑白银幕](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-26) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=86.250,88.750)（86.25–88.75 秒）。从海岸上空摇到浪边，借压暗的天空、明亮浪沫和湿沙倒影区分黑白灰阶。
- 分镜 · [《君子好逑》 · 50 年代电视显像管录像](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-28) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=91.250,93.750)（91.25–93.75 秒）。让观众隔着客厅里的老电视观看节目，扫描线、凸屏光晕和雪花交代影像介质。
- 分镜 · [《日月精忠》 · 霍尔拜因都铎肖像油画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-39) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=123.750,126.250)（123.75–126.25 秒）。用脸部、金链与衣料的特写进入都铎肖像，罩染高光与旧光油纹理保留画面层次。

### E07-02 · Lemo-Opuscar · 《炎热的夜晚》 至 《角斗士》

- 分镜 · [《炎热的夜晚》 · 三色 Risograph 夜景](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-40) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=126.250,128.750)（126.25–128.75 秒）。手电扫过车站，以三色孔版的油墨密度表现光照，套色边缘带有轻微偏移。
- 分镜 · [《教父》 · 伦勃朗顶光明暗油画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-45) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=138.750,143.750)（138.75–143.75 秒）。从书房暗处缓缓拉出，只用头顶暖光和厚涂亮边塑造人物面孔。
- 分镜 · [《教父2》 · 手工上色棕褐老照片](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-47) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=146.250,148.750)（146.25–148.75 秒）。横摇甲板上的移民人群，叠加轻微船身起伏，将影像处理成局部手工上色的旧照片。
- 分镜 · [《猎鹿人》 · 安德鲁·怀斯蛋彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-51) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=158.750,161.250)（158.75–161.25 秒）。从烟囱林立的小镇移向山地，以交叉短笔、灰绿与草黄模拟干燥的蛋彩表面。
- 分镜 · [《普通人》 · 秋日透明水彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-53) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=163.750,166.250)（163.75–166.25 秒）。由灰蓝湖面摇向秋景，用透明水彩的水痕与纸白表现黎明倒映的阳光。
- 分镜 · [《甘地传》 · 拉贾斯坦手工木刻印花布](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-55) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=168.750,171.250)（168.75–171.25 秒）。沿海边队伍横移，把人物和旗帜处理成棉布上的木刻印花，染料沿经纬线扩散。
- 分镜 · [《不可饶恕》 · 雷明顿西部油画 · 晚霞与雨夜](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-65) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=193.750,196.250)（193.75–196.25 秒）。由金红平原晚霞转入蓝绿雨夜，用厚涂笔触和暖色窗光区分两个空间。
- 分镜 · [《辛德勒的名单》 · 黑白胶片 · 唯一的红大衣](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-66) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=196.250,198.750)（196.25–198.75 秒）。在粗颗粒的冷灰街景里保留红色大衣与橙色主角，用局部色彩引导观众视线。
- 分镜 · [《莎翁情史》 · 希利亚德伊丽莎白细密画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-71) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=215.417,217.917)（215.417–217.917 秒）。从挂坠里的细密肖像靠近，羊皮纸、水彩、金色题字一同构成宫廷微型画面。
- 分镜 · [《角斗士》 · 罗马地面马赛克](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-73) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=220.417,222.917)（220.417–222.917 秒）。用石子与玻璃嵌片排列斗兽场画面，轮廓边的嵌片顺形转向，金箔随光闪动。

### E07-03 · Lemo-Opuscar · 《芝加哥》 至 《健听女孩》

- 分镜 · [《芝加哥》 · 福斯舞台：红黑聚光剪影](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-75) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=225.417,227.917)（225.417–227.917 秒）。在红黑舞台上逐间点亮牢房，以硬边聚光和人物剪影安排探戈表演。
- 分镜 · [《撞车》 · 洛杉矶夜景光轨 + 飘雪](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-78) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=235.417,237.917)（235.417–237.917 秒）。沿立交桥夜间车流向下摇，以车灯光轨、湿地反光和灯下的雪表现洛杉矶冬夜。
- 分镜 · [《老无所依》 · 3D 西德州荒原黄昏（迪金斯光）](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-80) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=240.417,242.917)（240.417–242.917 秒）。在西德州三维荒原上以低机位迎向落日，让逆光长影与低饱和色彩压住追逐的气氛。
- 分镜 · [《国王的演讲》 · 斑驳墙 + 金色广播间](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-83) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=247.917,250.417)（247.917–250.417 秒）。从诊室斑驳的冷色墙面转入琥珀色广播间，再把视线落到话筒与细小声波上。
- 分镜 · [《艺术家》 · 2011 精致默片黑白](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-84) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=250.417,253.750)（250.417–253.75 秒）。从剧院楼梯的推镜开始，用明亮灰阶、轻微闪烁与装饰边框字幕卡表现默片质感。
- 分镜 · [《为奴十二年》 · 显影中的银版老照片](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-86) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=256.250,258.750)（256.25–258.75 秒）。让铜框里的银版照片从空白单侧显影，小提琴和站立的人物依次浮现。
- 分镜 · [《月光男孩》 · 月光蓝调油画肖像](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-89) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=263.750,266.250)（263.75–266.25 秒）。贴近海面跟随人物，把肖像的形体转译为带方向的油画笔触，以青绿、品红和蓝塑形。
- 分镜 · [《水形物语》 · 3D 水下青绿焦散](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-90) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=266.250,268.750)（266.25–268.75 秒）。在淹没的浴室和水箱间移动，青绿色焦散、气泡和顶部光束交代水下空间。
- 分镜 · [《无依之地》 · 魔幻时刻色粉画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-93) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=276.250,278.750)（276.25–278.75 秒）。贴着平原地平线跟随房车旁的人物，天空从金黄转紫，保留色粉笔的松软颗粒。
- 分镜 · [《健听女孩》 · 鲸牙骨雕（Scrimshaw）](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-94) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=278.750,281.250)（278.75–281.25 秒）。镜头推入桌上的刻纹鲸牙，沿渔船和家人的细线雕刻展开海岸故事。

### E07-04 · Lemo-Opuscar · 《奥本海默》 至 3000 星

- 分镜 · [《奥本海默》 · 3D 粒子火球 · IMAX 颗粒](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-96) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=287.917,291.250)（287.917–291.25 秒）。由黎明前的钢塔移向粒子火球，再用波形与轨道图像连接火光和量子幻象。
- 分镜 · [《阿诺拉》 · 雪夜霓虹](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-97) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=291.250,293.750)（291.25–293.75 秒）。从海滨摩天轮与烟花推进，让霓虹招牌的彩光沿湿木板和飘雪延伸。
- 感谢片 · [3000 星 · 全家福](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars3000) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars3000.mp4)。将 25 种画风的 Clawd 排到同一张合影里，再让暗房显影带出照片和点星者名单。

### E08-01 · Motion Canvas · 延迟光照图解

- 样片 · [延迟光照图解](https://github.com/motion-canvas/examples/tree/master/examples/deferred-lighting) · [演示](https://youtu.be/R6vQ9VmMz2w)。将颜色、法线、阴影和照明层拆开，再观察各层合成画面的过程。

### E09-01 · OpenMotion / Open Design · Black Friday | Bold Disc 至 Living waveform poster

- 参考片 · [Black Friday | Bold Discounts and Glowing Buttons](https://open-design.ai/templates/black-friday-bold-discounts-and-glowing-buttons-motion-design/) · [演示](https://r.open-design.ai/files/6980fac994a5a1667f96b80dce65dc7c147750c2b292bb2d9213c10055d608bd)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Gradient Products and Corner Discounts](https://open-design.ai/templates/black-friday-gradient-products-and-corner-discounts-motion-design/) · [演示](https://r.open-design.ai/files/efa028ed2b35bed3f51a5e5444d114dfd24d11043be74ac095bfeaff629b33dc)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Spotlight Product and Glowing CTA](https://open-design.ai/templates/black-friday-spotlight-product-and-glowing-cta-motion-design/) · [演示](https://r.open-design.ai/files/fca9e1b1098515b5412192b157a54196ccd342d70a9df18c17dcb26b3f53e28c)。Promotional Ads · 文字动画、图形动画
- 模板 · [A flight through sun and moon](https://open-design.ai/templates/a-flight-through-sun-and-moon-motion-design/) · [演示](https://r.open-design.ai/files/e8ee059bcfd008f3eb05f46d65c0472fd578af029ba90b5df84ca6a62c40a180)。OpenAI · 产品发布 · 文字动画、图形动画、三维动画
- 模板 · [A new identity assembled from particles](https://open-design.ai/templates/a-new-identity-assembled-from-particles-motion-design/) · [演示](https://r.open-design.ai/files/1109536a6668680697475afb24da30d6ffc587fb1d03a0aa119dd99405e1da3e)。Google · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [A product launch connected by blue light](https://open-design.ai/templates/a-product-launch-connected-by-blue-light-motion-design/) · [演示](https://r.open-design.ai/files/ba8da3f154c37fb36463089b4644efa497e9a22ed90f3d656399942dea4b9c53)。蓝光贯穿分支操作和编辑结果，最后把界面元素变为玻璃符号。 Framer · 产品发布 · 界面动画
- 模板 · [A sentence drawn by glass light](https://open-design.ai/templates/a-sentence-drawn-by-glass-light-motion-design/) · [演示](https://r.open-design.ai/files/82812625f09a43e3aaaad487bba7d26f38f8c6500d0b66572a5f571c77ec709b)。Framer · 品牌 Promotion、片头与背景 · 文字动画、图形动画、三维动画
- 模板 · [Figma — Q2 Highlights](https://open-design.ai/templates/figma-q2-highlights-motion-design/) · [演示](https://r.open-design.ai/files/bc955c724862bc7a377785ec61c3393a7cd81df00d04bba5f1b86aa4c445ce3e)。Figma · 品牌 Promotion · 文字动画
- 模板 · [Gradient brand statements](https://open-design.ai/templates/gradient-brand-statements-motion-design/) · [演示](https://r.open-design.ai/files/d9b2033306a9964b4051b051f2f51e432de901ba8c5281ec6b2a5b0245e0ea66)。Faculty · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Living waveform poster](https://open-design.ai/templates/living-waveform-poster-motion-design/) · [演示](https://r.open-design.ai/files/385a9b521847c08833f75e737224e8d7f081e4e52e94f8b3ad8a7ebad541d100)。Deezer · 品牌 Promotion、片头与背景 · 文字动画、图形动画

### E09-02 · OpenMotion / Open Design · Movement reveals pattern 至 Two glowing windows

- 模板 · [Movement reveals patterned glass](https://open-design.ai/templates/movement-reveals-patterned-glass-motion-design/) · [演示](https://r.open-design.ai/files/21922e55482cb6ab64e56b6c7a34414cb2fbe5077bab8730e12cc7f85200c970)。Nothing · 品牌 Promotion、产品展示、片头与背景 · 实拍剪辑
- 模板 · [Particle phrase](https://open-design.ai/templates/particle-phrase-motion-design/) · [演示](https://r.open-design.ai/files/4ef44e441800177b931cf708962a33a574e8bbde7bcb3450bb9e96ffe2ef6d2b)。Uniqode · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [Sound-wave heart](https://open-design.ai/templates/sound-wave-heart-motion-design/) · [演示](https://r.open-design.ai/files/c9f8cc579dab396dc1bf06aecb3dee8f205cd95444cbb97240253ffd615881be)。Deezer · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Two glowing windows](https://open-design.ai/templates/two-glowing-windows-motion-design/) · [演示](https://r.open-design.ai/files/42315d6fbdf91058a557b159ed247b9cd57cc736e264b88d12296da75d4dbd3a)。Framer · 品牌 Promotion · 三维动画

### E10-01 · RAEA · 体积云 至 雾效与辉光

- 源码案例 · [体积云 · volumes/cloud](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/volumes/cloud.tsx)。用体积渲染构成有厚度的云层。
- 源码案例 · [体积烟雾 · volumes/smoke](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/volumes/smoke.tsx)。用体积效果显示三维烟雾。
- 源码案例 · [凝结尾迹 · volumes/contrail](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/volumes/contrail.tsx)。在三维空间里绘出凝结尾迹。
- 源码案例 · [场景照明 · games/lighting](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/lighting.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [尾迹 · objects/wake](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/objects/wake.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [物理材质 · games/pbr](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/pbr.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [表面磨损 · materials/wear/wear](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/materials/wear/wear.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [雾效与辉光 · games/fog-bloom](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/fog-bloom.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E11-01 · React Bits · Agentic Ball 至 Blinking Dots

- Pro 组件 · [Agentic Ball · Pro](https://pro.reactbits.dev/docs/components/agentic-ball) · [演示](https://reactbits.dev/rbp/showcase/components/agentic-ball.webp)。光亮三维球体内部有缓慢旋转的流纹。
- Pro 组件 · [Arc Cursor · Pro](https://pro.reactbits.dev/docs/components/arc-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/arc-cursor.webp)。闪烁电弧紧随指针移动。
- Pro 组件 · [ASCII Stream · Pro](https://pro.reactbits.dev/docs/components/ascii-stream) · [演示](https://reactbits.dev/rbp/showcase/components/ascii-stream.webp)。字符流沿着明亮光带移动。
- Pro 组件 · [ASCII Tiles · Pro](https://pro.reactbits.dev/docs/components/ascii-tiles) · [演示](https://reactbits.dev/rbp/showcase/components/ascii-tiles.webp)。发光 ASCII 字符组成玻璃质感方片。
- Pro 组件 · [Ascii Waves · Pro](https://pro.reactbits.dev/docs/components/ascii-waves) · [演示](https://reactbits.dev/rbp/showcase/components/ascii-waves.webp)。ASCII 字符随波面起伏。
- Pro 组件 · [Aura Blob · Pro](https://pro.reactbits.dev/docs/components/aura-blob) · [演示](https://reactbits.dev/rbp/showcase/components/aura-blob.webp)。发光软团周围环绕变化光晕。
- Pro 组件 · [Aurora Beam · Pro](https://pro.reactbits.dev/docs/components/aurora-beam) · [演示](https://reactbits.dev/rbp/showcase/components/aurora-beam.webp)。一束极光横扫画面。
- Pro 组件 · [Aurora Blur · Pro](https://pro.reactbits.dev/docs/components/aurora-blur) · [演示](https://reactbits.dev/rbp/showcase/components/aurora-blur.webp)。柔焦极光在背景中发亮。
- Pro 组件 · [Axial Beam · Pro](https://pro.reactbits.dev/docs/components/axial-beam) · [演示](https://reactbits.dev/rbp/showcase/components/axial-beam.webp)。柔和光束从画框外向上抬升。
- Pro 组件 · [Blinking Dots · Pro](https://pro.reactbits.dev/docs/components/blinking-dots) · [演示](https://reactbits.dev/rbp/showcase/components/blinking-dots.webp)。成片光点依次亮起并熄灭。

### E11-02 · React Bits · Blinking Squares 至 Concentric Tides

- Pro 组件 · [Blinking Squares · Pro](https://pro.reactbits.dev/docs/components/blinking-squares) · [演示](https://reactbits.dev/rbp/showcase/components/blinking-squares.webp)。小方格在网格中轻微闪烁。
- Pro 组件 · [Blurred Rays · Pro](https://pro.reactbits.dev/docs/components/blurred-rays) · [演示](https://reactbits.dev/rbp/showcase/components/blurred-rays.webp)。竖向柔光束在不同色调间闪烁。
- Pro 组件 · [Chroma Blinds · Pro](https://pro.reactbits.dev/docs/components/chroma-blinds) · [演示](https://reactbits.dev/rbp/showcase/components/chroma-blinds.webp)。彩色斜纹向指针方向弯折。
- Pro 组件 · [Chroma Current · Pro](https://pro.reactbits.dev/docs/components/chroma-current) · [演示](https://reactbits.dev/rbp/showcase/components/chroma-current.webp)。彩色光流沿发光点阵移动。
- Pro 组件 · [Chroma Halo · Pro](https://pro.reactbits.dev/docs/components/chroma-halo) · [演示](https://reactbits.dev/rbp/showcase/components/chroma-halo.webp)。柔软墨团在指针后方向外晕开。
- Pro 组件 · [Chroma Waves · Pro](https://pro.reactbits.dev/docs/components/chroma-waves) · [演示](https://reactbits.dev/rbp/showcase/components/chroma-waves.webp)。柔光波浪随色散闪耀。
- Pro 组件 · [Circuit Flash · Pro](https://pro.reactbits.dev/docs/components/circuit-flash) · [演示](https://reactbits.dev/rbp/showcase/components/circuit-flash.webp)。点阵场上叠加追踪框、射线与实时坐标。
- Pro 组件 · [Cloud Atlas · Pro](https://pro.reactbits.dev/docs/components/cloud-atlas) · [演示](https://reactbits.dev/rbp/showcase/components/cloud-atlas.webp)。蓬松云团可被指针像风一样推开。
- Pro 组件 · [Color Loops · Pro](https://pro.reactbits.dev/docs/components/color-loops) · [演示](https://reactbits.dev/rbp/showcase/components/color-loops.webp)。多重色环从中心向外循环。
- Pro 组件 · [Concentric Tides · Pro](https://pro.reactbits.dev/docs/components/concentric-tides) · [演示](https://reactbits.dev/rbp/showcase/components/concentric-tides.webp)。发光细弧挤压成明亮的沙漏形。

### E11-03 · React Bits · Contour Tide 至 Fog Sphere

- Pro 组件 · [Contour Tide · Pro](https://pro.reactbits.dev/docs/components/contour-tide) · [演示](https://reactbits.dev/rbp/showcase/components/contour-tide.webp)。颗粒海洋沿波浪不断翻滚。
- Pro 组件 · [Cursor Wave · Pro](https://pro.reactbits.dev/docs/components/cursor-wave) · [演示](https://reactbits.dev/rbp/showcase/components/cursor-wave.webp)。几何网格随指针经过产生波纹。
- Pro 组件 · [Dappled Light · Pro](https://pro.reactbits.dev/docs/components/dappled-light) · [演示](https://reactbits.dev/rbp/showcase/components/dappled-light.webp)。光穿过摇摆树叶，在墙面留下斑驳树影。
- Pro 组件 · [Dot Shift · Pro](https://pro.reactbits.dev/docs/components/dot-shift) · [演示](https://reactbits.dev/rbp/showcase/components/dot-shift.webp)。发光点阵持续变换位置。
- Pro 组件 · [Dotted Waves · Pro](https://pro.reactbits.dev/docs/components/dotted-waves) · [演示](https://reactbits.dev/rbp/showcase/components/dotted-waves.webp)。点阵沿连续波浪上下起伏。
- Pro 组件 · [Eclipse · Pro](https://pro.reactbits.dev/docs/components/eclipse) · [演示](https://reactbits.dev/rbp/showcase/components/eclipse.webp)。暗色圆盘遮住渐变色光冕。
- Pro 组件 · [Fading Stars · Pro](https://pro.reactbits.dev/docs/components/fading-stars) · [演示](https://reactbits.dev/rbp/showcase/components/fading-stars.webp)。星点从画外上升，身后的拖尾渐淡。
- Pro 组件 · [Falling Rays · Pro](https://pro.reactbits.dev/docs/components/falling-rays) · [演示](https://reactbits.dev/rbp/showcase/components/falling-rays.webp)。光脉冲沿扇形射线向下行进。
- Pro 组件 · [Flame Paths · Pro](https://pro.reactbits.dev/docs/components/flame-paths) · [演示](https://reactbits.dev/rbp/showcase/components/flame-paths.webp)。火舌随阵风起落、骤然增亮。
- Pro 组件 · [Fog Sphere · Pro](https://pro.reactbits.dev/docs/components/fog-sphere) · [演示](https://reactbits.dev/rbp/showcase/components/fog-sphere.webp)。柔软雾气在球形空间中回旋。

### E11-04 · React Bits · Glass Coins 至 Glue Dots

- Pro 组件 · [Glass Coins · Pro](https://pro.reactbits.dev/docs/components/glass-coins) · [演示](https://reactbits.dev/rbp/showcase/components/glass-coins.webp)。发光玻璃币连续翻面，首尾循环。
- Pro 组件 · [Glass Cursor · Pro](https://pro.reactbits.dev/docs/components/glass-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/glass-cursor.webp)。玻璃指针折射下方图像。
- Pro 组件 · [Glass Flow · Pro](https://pro.reactbits.dev/docs/components/glass-flow) · [演示](https://reactbits.dev/rbp/showcase/components/glass-flow.webp)。透过流动的竖纹玻璃观察图像或视频。
- Pro 组件 · [Glass Keys · Pro](https://pro.reactbits.dev/docs/components/glass-keys) · [演示](https://reactbits.dev/rbp/showcase/components/glass-keys.webp)。玻璃键帽受指针触发，依次按下、起波并点亮。
- Pro 组件 · [Glass Reveal · Pro](https://pro.reactbits.dev/docs/components/glass-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/glass-reveal.webp)。玻璃透镜使两张图像在局部叠现。
- Pro 组件 · [Glass Tiles · Pro](https://pro.reactbits.dev/docs/components/glass-tiles) · [演示](https://reactbits.dev/rbp/showcase/components/glass-tiles.webp)。彩色玻璃砖随光线闪动。
- Pro 组件 · [Glimmer Wrap · Pro](https://pro.reactbits.dev/docs/components/glimmer-wrap) · [演示](https://reactbits.dev/rbp/showcase/components/glimmer-wrap.webp)。细小亮点漂移，在接住光线时闪耀。
- Pro 组件 · [Glowing Ridges · Pro](https://pro.reactbits.dev/docs/components/glowing-ridges) · [演示](https://reactbits.dev/rbp/showcase/components/glowing-ridges.webp)。彩色光脊像折叠丝绸一样翻涌。
- Pro 组件 · [Glowing Wave · Pro](https://pro.reactbits.dev/docs/components/glowing-wave) · [演示](https://reactbits.dev/rbp/showcase/components/glowing-wave.webp)。一道单独的光浪滚过画面。
- Pro 组件 · [Glue Dots · Pro](https://pro.reactbits.dev/docs/components/glue-dots) · [演示](https://reactbits.dev/rbp/showcase/components/glue-dots.webp)。圆点像胶水一样吸附、拉伸后分离。

### E11-05 · React Bits · Glyph Ember 至 Halftone Vortex

- Pro 组件 · [Glyph Ember · Pro](https://pro.reactbits.dev/docs/components/glyph-ember) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-ember.webp)。ASCII 火苗从白热字符基底中升起。
- Pro 组件 · [Glyph Orb · Pro](https://pro.reactbits.dev/docs/components/glyph-orb) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-orb.webp)。字符条纹组成行星，在远处光源下缓缓转动。
- Pro 组件 · [Glyph Sonar · Pro](https://pro.reactbits.dev/docs/components/glyph-sonar) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-sonar.webp)。声呐扫过字符场，点亮成群漂移的目标。
- Pro 组件 · [Glyph Tide · Pro](https://pro.reactbits.dev/docs/components/glyph-tide) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-tide.webp)。ASCII 字符构成不断涨落的潮水。
- Pro 组件 · [Gradient Bars · Pro](https://pro.reactbits.dev/docs/components/gradient-bars) · [演示](https://reactbits.dev/rbp/showcase/components/gradient-bars.webp)。竖向渐变条随波浪错位移动。
- Pro 组件 · [Gradient Blob · Pro](https://pro.reactbits.dev/docs/components/gradient-blob) · [演示](https://reactbits.dev/rbp/showcase/components/gradient-blob.webp)。柔和渐变色团随指针形变。
- Pro 组件 · [Grain Mass · Pro](https://pro.reactbits.dev/docs/components/grain-mass) · [演示](https://reactbits.dev/rbp/showcase/components/grain-mass.webp)。层叠粒子像翻动的丝绸一样流动。
- Pro 组件 · [Grain Wave · Pro](https://pro.reactbits.dev/docs/components/grain-wave) · [演示](https://reactbits.dev/rbp/showcase/components/grain-wave.webp)。颗粒色带在暗处波动。
- Pro 组件 · [Grid Rise · Pro](https://pro.reactbits.dev/docs/components/grid-rise) · [演示](https://reactbits.dev/rbp/showcase/components/grid-rise.webp)。指针下方的方片抬高并荡出波纹。
- Pro 组件 · [Halftone Vortex · Pro](https://pro.reactbits.dev/docs/components/halftone-vortex) · [演示](https://reactbits.dev/rbp/showcase/components/halftone-vortex.webp)。印刷网点旋成涡流。

### E11-06 · React Bits · Halftone Wave 至 Metallic Swirl

- Pro 组件 · [Halftone Wave · Pro](https://pro.reactbits.dev/docs/components/halftone-wave) · [演示](https://reactbits.dev/rbp/showcase/components/halftone-wave.webp)。半色调点阵随噪声缓慢起伏。
- Pro 组件 · [Hexagonal Vault · Pro](https://pro.reactbits.dev/docs/components/hexagonal-vault) · [演示](https://reactbits.dev/rbp/showcase/components/hexagonal-vault.webp)。六边形网格受跟随指针的柔光照亮。
- Pro 组件 · [Horizon Bloom · Pro](https://pro.reactbits.dev/docs/components/horizon-bloom) · [演示](https://reactbits.dev/rbp/showcase/components/horizon-bloom.webp)。晨光从暗色行星边缘升起。
- Pro 组件 · [Interference Ribbons · Pro](https://pro.reactbits.dev/docs/components/interference-ribbons) · [演示](https://reactbits.dev/rbp/showcase/components/interference-ribbons.webp)。密集的细光丝成束扭转漂移。
- Pro 组件 · [Light Droplets · Pro](https://pro.reactbits.dev/docs/components/light-droplets) · [演示](https://reactbits.dev/rbp/showcase/components/light-droplets.webp)。光条像雨滴般自上而下滑落。
- Pro 组件 · [Liquid Ascii · Pro](https://pro.reactbits.dev/docs/components/liquid-ascii) · [演示](https://reactbits.dev/rbp/showcase/components/liquid-ascii.webp)。ASCII 字符绘出摇晃的水面。
- Pro 组件 · [Liquid Bars · Pro](https://pro.reactbits.dev/docs/components/liquid-bars) · [演示](https://reactbits.dev/rbp/showcase/components/liquid-bars.webp)。高光液态色条随波浪起伏。
- Pro 组件 · [Liquid Lines · Pro](https://pro.reactbits.dev/docs/components/liquid-lines) · [演示](https://reactbits.dev/rbp/showcase/components/liquid-lines.webp)。细长光纹像液体般流动。
- Pro 组件 · [Luminous Filaments · Pro](https://pro.reactbits.dev/docs/components/luminous-filaments) · [演示](https://reactbits.dev/rbp/showcase/components/luminous-filaments.webp)。发光纤维从高亮源头向外散开。
- Pro 组件 · [Metallic Swirl · Pro](https://pro.reactbits.dev/docs/components/metallic-swirl) · [演示](https://reactbits.dev/rbp/showcase/components/metallic-swirl.webp)。液态金属旋转形成涡流。

### E11-07 · React Bits · Minimal Ripple 至 Prismatic Slats

- Pro 组件 · [Minimal Ripple · Pro](https://pro.reactbits.dev/docs/components/minimal-ripple) · [演示](https://reactbits.dev/rbp/showcase/components/minimal-ripple.webp)。同心波纹从圆心不断向外传播。
- Pro 组件 · [Mosaic Waves · Pro](https://pro.reactbits.dev/docs/components/mosaic-waves) · [演示](https://reactbits.dev/rbp/showcase/components/mosaic-waves.webp)。波浪穿过位置变化的马赛克块。
- Pro 组件 · [Mosaic · Pro](https://pro.reactbits.dev/docs/components/mosaic) · [演示](https://reactbits.dev/rbp/showcase/components/mosaic.webp)。马赛克方片覆盖移动的波形或视频。
- Pro 组件 · [Neon Reveal · Pro](https://pro.reactbits.dev/docs/components/neon-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/neon-reveal.webp)。霓虹灯管点亮，露出下方内容。
- Pro 组件 · [Neural Flash · Pro](https://pro.reactbits.dev/docs/components/neural-flash) · [演示](https://reactbits.dev/rbp/showcase/components/neural-flash.webp)。发光纤维瞬间迸发，模拟神经信号。
- Pro 组件 · [Neural Float · Pro](https://pro.reactbits.dev/docs/components/neural-float) · [演示](https://reactbits.dev/rbp/showcase/components/neural-float.webp)。柔和神经纤维在暗处漂移。
- Pro 组件 · [Nexus Rays · Pro](https://pro.reactbits.dev/docs/components/nexus-rays) · [演示](https://reactbits.dev/rbp/showcase/components/nexus-rays.webp)。多道激光由发光核心放射开来。
- Pro 组件 · [Perspective Grid · Pro](https://pro.reactbits.dev/docs/components/perspective-grid) · [演示](https://reactbits.dev/rbp/showcase/components/perspective-grid.webp)。网格持续向地平线延伸。
- Pro 组件 · [Pond Image · Pro](https://pro.reactbits.dev/docs/components/pond-image) · [演示](https://reactbits.dev/rbp/showcase/components/pond-image.webp)。一张照片被指针像水面一样搅动。
- Pro 组件 · [Prismatic Slats · Pro](https://pro.reactbits.dev/docs/components/prismatic-slats) · [演示](https://reactbits.dev/rbp/showcase/components/prismatic-slats.webp)。彩色液体透过竖纹玻璃产生折射。

### E11-08 · React Bits · Radial Liquid 至 Shader Waves

- Pro 组件 · [Radial Liquid · Pro](https://pro.reactbits.dev/docs/components/radial-liquid) · [演示](https://reactbits.dev/rbp/showcase/components/radial-liquid.webp)。液态波纹从中心向外扩散。
- Pro 组件 · [Retro Lines · Pro](https://pro.reactbits.dev/docs/components/retro-lines) · [演示](https://reactbits.dev/rbp/showcase/components/retro-lines.webp)。波状线条向复古地平线后退。
- Pro 组件 · [Ring Field · Pro](https://pro.reactbits.dev/docs/components/ring-field) · [演示](https://reactbits.dev/rbp/showcase/components/ring-field.webp)。细尘组成起伏的环，从暗色中心向外漂移。
- Pro 组件 · [Rising Lines · Pro](https://pro.reactbits.dev/docs/components/rising-lines) · [演示](https://reactbits.dev/rbp/showcase/components/rising-lines.webp)。光线从发亮的地平线上升。
- Pro 组件 · [Rising Particles · Pro](https://pro.reactbits.dev/docs/components/rising-particles) · [演示](https://reactbits.dev/rbp/showcase/components/rising-particles.webp)。发光粒子缓缓向上漂升。
- Pro 组件 · [Rolling Blinds · Pro](https://pro.reactbits.dev/docs/components/rolling-blinds) · [演示](https://reactbits.dev/rbp/showcase/components/rolling-blinds.webp)。竖向百叶光幕连续扫过画面。
- Pro 组件 · [Rotating Stars · Pro](https://pro.reactbits.dev/docs/components/rotating-stars) · [演示](https://reactbits.dev/rbp/showcase/components/rotating-stars.webp)。星轨环绕中心旋转。
- Pro 组件 · [Rubber Fluid · Pro](https://pro.reactbits.dev/docs/components/rubber-fluid) · [演示](https://reactbits.dev/rbp/showcase/components/rubber-fluid.webp)。高光橡胶般的色褶缓慢漂移。
- Pro 组件 · [Satin Ridges · Pro](https://pro.reactbits.dev/docs/components/satin-ridges) · [演示](https://reactbits.dev/rbp/showcase/components/satin-ridges.webp)。起伏缎面上的高光随褶皱移动。
- Pro 组件 · [Shader Waves · Pro](https://pro.reactbits.dev/docs/components/shader-waves) · [演示](https://reactbits.dev/rbp/showcase/components/shader-waves.webp)。流动色波的波面平滑交叠。

### E11-09 · React Bits · Shadow Bars 至 Star Burst

- Pro 组件 · [Shadow Bars · Pro](https://pro.reactbits.dev/docs/components/shadow-bars) · [演示](https://reactbits.dev/rbp/showcase/components/shadow-bars.webp)。一组竖条交替投出流动的明暗。
- Pro 组件 · [Silk Waves · Pro](https://pro.reactbits.dev/docs/components/silk-waves) · [演示](https://reactbits.dev/rbp/showcase/components/silk-waves.webp)。丝绸褶皱般的波浪流动。
- Pro 组件 · [Simple Swirl · Pro](https://pro.reactbits.dev/docs/components/simple-swirl) · [演示](https://reactbits.dev/rbp/showcase/components/simple-swirl.webp)。柔光旋涡可用手势拨动并惯性旋转。
- Pro 组件 · [Spectral Clouds · Pro](https://pro.reactbits.dev/docs/components/spectral-clouds) · [演示](https://reactbits.dev/rbp/showcase/components/spectral-clouds.webp)。漂移的光谱色彩照亮云层。
- Pro 组件 · [Spectral Drape · Pro](https://pro.reactbits.dev/docs/components/spectral-drape) · [演示](https://reactbits.dev/rbp/showcase/components/spectral-drape.webp)。发光点组成帷幕，在三维空间中折叠。
- Pro 组件 · [Spectral Tiles · Pro](https://pro.reactbits.dev/docs/components/spectral-tiles) · [演示](https://reactbits.dev/rbp/showcase/components/spectral-tiles.webp)。磨砂玻璃砖受下方移动光源照亮。
- Pro 组件 · [Spiral Funnel · Pro](https://pro.reactbits.dev/docs/components/spiral-funnel) · [演示](https://reactbits.dev/rbp/showcase/components/spiral-funnel.webp)。细光丝绕旋转漏斗向上盘升。
- Pro 组件 · [Square Matrix · Pro](https://pro.reactbits.dev/docs/components/square-matrix) · [演示](https://reactbits.dev/rbp/showcase/components/square-matrix.webp)。LED 方格依次发光形成波浪。
- Pro 组件 · [Squircle Shift · Pro](https://pro.reactbits.dev/docs/components/squircle-shift) · [演示](https://reactbits.dev/rbp/showcase/components/squircle-shift.webp)。发光圆角方形网格持续移位、变形。
- Pro 组件 · [Star Burst · Pro](https://pro.reactbits.dev/docs/components/star-burst) · [演示](https://reactbits.dev/rbp/showcase/components/star-burst.webp)。星屑从同一点向外喷射。

### E11-10 · React Bits · Stardust Cursor 至 Warp Twister

- Pro 组件 · [Stardust Cursor · Pro](https://pro.reactbits.dev/docs/components/stardust-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/stardust-cursor.webp)。星尘沿流体尾波飘散，点击冒出一团尘雾。
- Pro 组件 · [Stipple Gradient · Pro](https://pro.reactbits.dev/docs/components/stipple-gradient) · [演示](https://reactbits.dev/rbp/showcase/components/stipple-gradient.webp)。缓慢折叠的渐变色被细密蓝噪声处理为点描。
- Pro 组件 · [Swirl Blend · Pro](https://pro.reactbits.dev/docs/components/swirl-blend) · [演示](https://reactbits.dev/rbp/showcase/components/swirl-blend.webp)。多色流纹像丝绸一样卷绕混合。
- Pro 组件 · [Synaptic Shift · Pro](https://pro.reactbits.dev/docs/components/synaptic-shift) · [演示](https://reactbits.dev/rbp/showcase/components/synaptic-shift.webp)。神经形光丝脉动交错。
- Pro 组件 · [Tech Wall · Pro](https://pro.reactbits.dev/docs/components/tech-wall) · [演示](https://reactbits.dev/rbp/showcase/components/tech-wall.webp)。移动光带扫过发光面板组成的墙。
- Pro 组件 · [Terminal Rain · Pro](https://pro.reactbits.dev/docs/components/terminal-rain) · [演示](https://reactbits.dev/rbp/showcase/components/terminal-rain.webp)。发光字符沿不同深度的列向下坠落。
- Pro 组件 · [Thinking Dots · Pro](https://pro.reactbits.dev/docs/components/thinking-dots) · [演示](https://reactbits.dev/rbp/showcase/components/thinking-dots.webp)。一团漂浮阴影下的点阵逐个鼓起。
- Pro 组件 · [Twilight Lines · Pro](https://pro.reactbits.dev/docs/components/twilight-lines) · [演示](https://reactbits.dev/rbp/showcase/components/twilight-lines.webp)。暖色光沿柔和线条脉动扫过。
- Pro 组件 · [Voxel Arc · Pro](https://pro.reactbits.dev/docs/components/voxel-arc) · [演示](https://reactbits.dev/rbp/showcase/components/voxel-arc.webp)。方体像素构成弯曲地平面，像海浪一样起伏。
- Pro 组件 · [Warp Twister · Pro](https://pro.reactbits.dev/docs/components/warp-twister) · [演示](https://reactbits.dev/rbp/showcase/components/warp-twister.webp)。尘埃与薄雾沿管道扭转。

### E11-11 · React Bits · Watercolor 至 Crystalized Ball

- Pro 组件 · [Watercolor · Pro](https://pro.reactbits.dev/docs/components/watercolor) · [演示](https://reactbits.dev/rbp/showcase/components/watercolor.webp)。两种颜色像水彩一样渗透混合。
- 组件 · [Acid Squares](https://reactbits.dev/backgrounds/acid-squares) · [演示](https://reactbits.dev/assets/video/acidsquares.mp4)。光滑方片起伏成浪，两束游移色光掠过表面。
- 组件 · [Aero Shards](https://reactbits.dev/backgrounds/aero-shards) · [演示](https://reactbits.dev/assets/video/aeroshards.mp4)。厚玻璃碎片在多个深度平面穿行，边缘接住光线。
- 组件 · [Antigravity](https://reactbits.dev/backgrounds/antigravity) · [演示](https://reactbits.dev/assets/video/antigravity.mp4)。悬浮粒子随指针聚成光环，点击后向外迸散。
- 组件 · [Aurora](https://reactbits.dev/backgrounds/aurora) · [演示](https://reactbits.dev/assets/video/aurora.mp4)。柔和极光掠过画面上方，并向指针轻微偏移。
- 组件 · [Beams](https://reactbits.dev/backgrounds/beams) · [演示](https://reactbits.dev/assets/video/beams.mp4)。光滑带状体在暗处起伏，反射跟随指针移动的亮光。
- 组件 · [Blob Cursor](https://reactbits.dev/animations/blob-cursor) · [演示](https://reactbits.dev/assets/video/blobcursor.mp4)。液态指针随移动拉伸，点击时甩出小液滴。
- 组件 · [Border Glow](https://reactbits.dev/components/border-glow) · [演示](https://reactbits.dev/assets/video/borderglow.mp4)。渐变光边朝指针方向移动，越靠近边缘越明亮。
- 组件 · [Color Bends](https://reactbits.dev/backgrounds/color-bends) · [演示](https://reactbits.dev/assets/video/colorbends.mp4)。色带连续弯折，颜色随流动交错变化。
- 组件 · [Crystalized Ball](https://reactbits.dev/animations/crystalized-ball) · [演示](https://reactbits.dev/assets/video/crystalizedball.mp4)。玻璃球内漂浮微尘，球体边缘闪动电光。

### E11-12 · React Bits · Dark Veil 至 Ghost Cursor

- 组件 · [Dark Veil](https://reactbits.dev/backgrounds/dark-veil) · [演示](https://reactbits.dev/assets/video/darkveil.mp4)。暗色空间内的丝状光幕随指针弯曲漂移。
- 组件 · [Decay Card](https://reactbits.dev/components/decay-card) · [演示](https://reactbits.dev/assets/video/decaycard.mp4)。指针经过时图像局部撕裂、融化，随后恢复。
- 组件 · [Dot Field](https://reactbits.dev/backgrounds/dot-field) · [演示](https://reactbits.dev/assets/video/dotfield.mp4)。指针成为透镜，将渐变点阵局部放大、挤压或旋转。
- 组件 · [Electric Border](https://reactbits.dev/animations/electric-border) · [演示](https://reactbits.dev/assets/video/electricborder.mp4)。电弧沿元素边框游走，靠近指针的一侧迸出火星。
- 组件 · [Electric Logo](https://reactbits.dev/animations/electric-logo) · [演示](https://reactbits.dev/assets/video/electriclogo.mp4)。电光勾勒标志外形，电弧不时跃出轮廓。
- 组件 · [Ferrofluid](https://reactbits.dev/backgrounds/ferrofluid) · [演示](https://reactbits.dev/assets/video/ferrofluid.mp4)。光滑磁流体表面成片长出尖峰，指针可提起环状尖冠。
- 组件 · [Floating Lines](https://reactbits.dev/backgrounds/floating-lines) · [演示](https://reactbits.dev/assets/video/floatinglines.mp4)。细光线成束漂移，遇到指针分开，点击时卷曲。
- 组件 · [Fluid Glass](https://reactbits.dev/components/fluid-glass) · [演示](https://reactbits.dev/assets/video/fluidglass.mp4)。三维玻璃物体跟随指针，折射其后的标题、照片或视频。
- 组件 · [Flux Lines](https://reactbits.dev/backgrounds/flux-lines) · [演示](https://reactbits.dev/assets/video/fluxlines.mp4)。磁流体中的光线不断翻涌，指针像磁铁一样卷起局部线束。
- 组件 · [Ghost Cursor](https://reactbits.dev/animations/ghost-cursor) · [演示](https://reactbits.dev/assets/video/ghostcursor.mp4)。发光烟雾跟随指针，在上升过程中向两侧卷散。

### E11-13 · React Bits · Ghost Fibers 至 Halftone Reveal

- 组件 · [Ghost Fibers](https://reactbits.dev/backgrounds/ghost-fibers) · [演示](https://reactbits.dev/assets/video/ghostfibers.mp4)。发光纤维束在景深虚化中扭转、折叠、漂移。
- 组件 · [Glare Hover](https://reactbits.dev/animations/glare-hover) · [演示](https://reactbits.dev/assets/video/glarehover.mp4)。一道高光按指针移动方向掠过物体表面。
- 组件 · [Glass Icons](https://reactbits.dev/components/glass-icons) · [演示](https://reactbits.dev/assets/video/glassicons.mp4)。透明玻璃图标折射背后的颜色。
- 组件 · [Glass Surface](https://reactbits.dev/components/glass-surface) · [演示](https://reactbits.dev/assets/video/glasssurface.mp4)。圆角面板或标志形玻璃表面扭曲后方内容。
- 组件 · [Gradient ASCII](https://reactbits.dev/backgrounds/gradient-ascii) · [演示](https://reactbits.dev/assets/video/gradientascii.mp4)。将柔和渐变光映射成 ASCII 字符，指针经过时字符重排。
- 组件 · [Gradient Blinds](https://reactbits.dev/backgrounds/gradient-blinds) · [演示](https://reactbits.dev/assets/video/gradientblinds.mp4)。渐变百叶随聚光方向轻摆并转向光源。
- 组件 · [Gradient Waves](https://reactbits.dev/backgrounds/gradient-waves) · [演示](https://reactbits.dev/assets/video/gradientwaves.mp4)。缎面光浪从朦胧地平线滚来，点击使浪峰抬升。
- 组件 · [Grainient](https://reactbits.dev/backgrounds/grainient) · [演示](https://reactbits.dev/assets/video/grainient.mp4)。带细噪点的渐变持续流动，可用指针搅动颜色。
- 组件 · [Grid Distortion](https://reactbits.dev/backgrounds/grid-distortion) · [演示](https://reactbits.dev/assets/video/griddistortion.mp4)。图像分成网格块，指针扰动后缓慢归位。
- 组件 · [Halftone Reveal](https://reactbits.dev/animations/halftone-reveal) · [演示](https://reactbits.dev/assets/video/halftonereveal.mp4)。照片先呈现印刷网点，指针下的圆点扩展为原图。

### E11-14 · React Bits · Heatwave 至 Line Waves

- 组件 · [Heatwave](https://reactbits.dev/backgrounds/heatwave) · [演示](https://reactbits.dev/assets/video/heatwave.mp4)。热弧从同一点上升，点击扩散出一层热浪。
- 组件 · [Holo Card](https://reactbits.dev/components/holo-card) · [演示](https://reactbits.dev/assets/video/holocard.mp4)。卡片倾斜时，全息箔层上的闪点和色带随角度变化。
- 组件 · [Holo Mosaic](https://reactbits.dev/backgrounds/holo-mosaic) · [演示](https://reactbits.dev/assets/video/holomosaic.mp4)。全息马赛克随视角产生流动的彩光、闪点和翻转。
- 组件 · [Iridescence](https://reactbits.dev/backgrounds/iridescence) · [演示](https://reactbits.dev/assets/video/iridescence.mp4)。液态虹彩表面出现移动褶皱，可随指针搅动。
- 组件 · [Laser Flow](https://reactbits.dev/animations/laser-flow) · [演示](https://reactbits.dev/assets/video/laserflow.mp4)。光束落到内容表面，光流沿边角向下倾泻。
- 组件 · [Letter Glitch](https://reactbits.dev/backgrounds/letter-glitch) · [演示](https://reactbits.dev/assets/video/letterglitch.mp4)。字符场缓慢闪烁、重排和彩色故障，点击加剧撕裂。
- 组件 · [Light Pillar](https://reactbits.dev/backgrounds/light-pillar) · [演示](https://reactbits.dev/assets/video/lightpillar.mp4)。扭转光柱在入场时点亮，随指针倾斜并在点击时增强。
- 组件 · [Light Rays](https://reactbits.dev/backgrounds/light-rays) · [演示](https://reactbits.dev/assets/video/lightrays.mp4)。体积光从画面边缘照入，指针引导光束并投下阴影。
- 组件 · [Lightning](https://reactbits.dev/backgrounds/lightning) · [演示](https://reactbits.dev/assets/video/lightning.mp4)。分叉闪电向指针弯折，点击可指定落点。
- 组件 · [Line Waves](https://reactbits.dev/backgrounds/line-waves) · [演示](https://reactbits.dev/assets/video/linewaves.mp4)。细线排成丝绸般的波浪，光带在其间移动。

### E11-15 · React Bits · Liquid Chrome 至 Noise

- 组件 · [Liquid Chrome](https://reactbits.dev/backgrounds/liquid-chrome) · [演示](https://reactbits.dev/assets/video/liquidchrome.mp4)。液态铬带在暗池中旋转，指针扫过时产生波纹和倒光。
- 组件 · [Liquid Ether](https://reactbits.dev/backgrounds/liquid-ether) · [演示](https://reactbits.dev/assets/video/liquidether.mp4)。发光流体被指针搅动，流动速度决定颜色。
- 组件 · [Magic Rings](https://reactbits.dev/backgrounds/magic-rings) · [演示](https://reactbits.dev/assets/video/magicrings.mp4)。一组发光圆环向外脉动，点击时突然增亮。
- 组件 · [Meta Balls](https://reactbits.dev/animations/meta-balls) · [演示](https://reactbits.dev/assets/video/metaballs.mp4)。液态球互相融合、拉伸再分开，指针推动其中一个球。
- 组件 · [Metallic Paint](https://reactbits.dev/animations/metallic-paint) · [演示](https://reactbits.dev/assets/video/metallicpaint.mp4)。液态铬质感在标志或文字表面流动。
- 组件 · [Micro Slats](https://reactbits.dev/backgrounds/micro-slats) · [演示](https://reactbits.dev/assets/video/microslats.mp4)。细小板条沿透视平面起伏，波峰扫过高光。
- 组件 · [Molten Metal](https://reactbits.dev/backgrounds/molten-metal) · [演示](https://reactbits.dev/assets/video/moltenmetal.mp4)。炽白芯部周围的丝状金属光纹旋转，点击引发闪耀。
- 组件 · [Neon Glyphs](https://reactbits.dev/backgrounds/neon-glyphs) · [演示](https://reactbits.dev/assets/video/neonglyphs.mp4)。发光字符悬在多层三维平面上，边缘伴有色散。
- 组件 · [Neon Logo](https://reactbits.dev/animations/neon-logo) · [演示](https://reactbits.dev/assets/video/neonlogo.mp4)。标志变成霓虹热力图，指针扫过时局部熔开。
- 组件 · [Noise](https://reactbits.dev/animations/noise) · [演示](https://reactbits.dev/assets/video/noise.mp4)。叠加胶片颗粒、灰尘、纸纤维或电视雪花。

### E11-16 · React Bits · Orb 至 Ripple Distortion

- 组件 · [Orb](https://reactbits.dev/backgrounds/orb) · [演示](https://reactbits.dev/assets/video/orb.mp4)。彩色圆环缓慢呼吸，一束光绕环旋转并响应指针。
- 组件 · [Particles](https://reactbits.dev/backgrounds/particles) · [演示](https://reactbits.dev/assets/video/particles.mp4)。三维粒子场缓慢漂移，粒子可闪烁并用星座线相连。
- 组件 · [Pattern Waves](https://reactbits.dev/backgrounds/pattern-waves) · [演示](https://reactbits.dev/assets/video/patternwaves.mp4)。由点、线或字符组成的网面起伏，光影像丝绸掠过。
- 组件 · [Plasma](https://reactbits.dev/backgrounds/plasma) · [演示](https://reactbits.dev/assets/video/plasma.mp4)。绸面般的等离子光褶在暗处旋转并跟随指针。
- 组件 · [Plasma Wave](https://reactbits.dev/backgrounds/plasma-wave) · [演示](https://reactbits.dev/assets/video/plasmawave.mp4)。两条高亮等离子带互相缠绕，白热芯部映出柔光。
- 组件 · [Prism](https://reactbits.dev/backgrounds/prism) · [演示](https://reactbits.dev/assets/video/prism.mp4)。可旋转的光谱棱镜改变光形、色彩与运动轨迹。
- 组件 · [Prismatic Burst](https://reactbits.dev/backgrounds/prismatic-burst) · [演示](https://reactbits.dev/assets/video/prismaticburst.mp4)。多彩棱镜光束向外迸发，点击将光浪继续推出。
- 组件 · [Profile Card](https://reactbits.dev/components/profile-card) · [演示](https://reactbits.dev/assets/video/profilecard.mp4)。资料卡随指针倾斜，全息箔光在图案下方游移。
- 组件 · [Reflective Card](https://reactbits.dev/components/reflective-card) · [演示](https://reactbits.dev/assets/video/reflectivecard.mp4)。金属卡片映照相机画面或循环视频，倾斜时高光跟随移动。
- 组件 · [Ripple Distortion](https://reactbits.dev/animations/ripple-distortion) · [演示](https://reactbits.dev/assets/video/rippledistortion.mp4)。指针在图像上推开水纹位移，留下逐渐衰减的尾波。

### E11-17 · React Bits · Ripple Grid 至 Spotlight Card

- 组件 · [Ripple Grid](https://reactbits.dev/backgrounds/ripple-grid) · [演示](https://reactbits.dev/assets/video/ripplegrid.mp4)。网格像水面一样起波，波峰经过时线条弯曲并发光。
- 组件 · [Scanner](https://reactbits.dev/backgrounds/scanner) · [演示](https://reactbits.dev/assets/video/scanner.mp4)。扫描光掠过干涉纹，辅以显像管质感和点击脉冲。
- 组件 · [Shape Blur](https://reactbits.dev/animations/shape-blur) · [演示](https://reactbits.dev/assets/video/shapeblur.mp4)。指针经过的位置局部失焦，标志边缘像镜头拉焦般变软。
- 组件 · [Side Rays](https://reactbits.dev/backgrounds/side-rays) · [演示](https://reactbits.dev/assets/video/siderays.mp4)。光束从侧面或角落扇形照入，随指针轻微偏转。
- 组件 · [Silk](https://reactbits.dev/backgrounds/silk) · [演示](https://reactbits.dev/assets/video/silk.mp4)。丝绸褶皱缓慢流动，光泽转向指针，点击产生涟漪。
- 组件 · [Sliced Waves](https://reactbits.dev/backgrounds/sliced-waves) · [演示](https://reactbits.dev/assets/video/slicedwaves.mp4)。透视空间里的彩色光浪被切成一排发光条带。
- 组件 · [Soft Aurora](https://reactbits.dev/backgrounds/soft-aurora) · [演示](https://reactbits.dev/assets/video/softaurora.mp4)。使用三维噪声与渐变色谱模拟柔和极光。
- 组件 · [Specular Button](https://reactbits.dev/components/specular-button) · [演示](https://reactbits.dev/assets/video/specularbutton.mp4)。玻璃按钮的高光边缘跟随指针滑动。
- 组件 · [Splash Cursor](https://reactbits.dev/animations/splash-cursor) · [演示](https://reactbits.dev/assets/video/splashcursor.mp4)。移动时卷动墨色流体，点击产生飞溅。
- 组件 · [Spotlight Card](https://reactbits.dev/components/spotlight-card) · [演示](https://reactbits.dev/assets/video/spotlightcard.mp4)。柔和聚光沿卡面移动，也可扫亮相邻卡片边缘。

### E11-18 · React Bits · Star Border 至 Web Threads

- 组件 · [Star Border](https://reactbits.dev/animations/star-border) · [演示](https://reactbits.dev/assets/video/starborder.mp4)。星光沿按钮或卡片的真实轮廓移动，留下光尾。
- 组件 · [Strands](https://reactbits.dev/animations/strands) · [演示](https://reactbits.dev/assets/video/strands.mp4)。半透明玻璃球中盘绕着多束光丝，交会处向外鼓起。
- 组件 · [Threads](https://reactbits.dev/backgrounds/threads) · [演示](https://reactbits.dev/assets/video/threads.mp4)。细丝顺势流动，指针经过时从中间分开。
- 组件 · [Waves](https://reactbits.dev/backgrounds/waves) · [演示](https://reactbits.dev/assets/video/waves.mp4)。密集线条像织物一样摆动，受指针干扰后弹回。
- 组件 · [Web Threads](https://reactbits.dev/backgrounds/web-threads) · [演示](https://reactbits.dev/assets/video/webthreads.mp4)。发光丝线从交汇点向外编织，点击让光脉冲沿线传递。

### E12-01 · Remotion · 网页元素的故障扰动 至 金属字标旋转与故障闪动

- 样片 · [网页元素的故障扰动](https://www.remotion.dev/prompts/glitch-effect-html-in-canvas)。将故障渲染效果施加到网页合成画面，观察图像在正常显示与扰动间切换。
- 样片 · [老显像管里的终端](https://www.remotion.dev/prompts/vintage-screen-effect-html-in-canvas)。让命令行画面穿过模拟 CRT 凸面屏的着色效果，文字也随屏幕表面弯曲。
- 样片 · [金属字标旋转与故障闪动](https://www.remotion.dev/prompts/spinning-glitching-svg-logo-turned-3d)。将平面 SVG 标志挤出为带金属反射的立体物体，旋转时插入故障扰动。

### E13-01 · Transitions.dev · Delete with smoky dissol 至 Organic shimmer

- Pro 转场 · [Delete with smoky dissolve](https://transitions.dev/transitions/delete-with-smoky-dissolve/) · [演示](https://transitions.dev/detail.html?t=delete-with-smoky-dissolve)。删除对象时，其轮廓消散为烟雾。
- Pro 转场 · [Organic shimmer](https://transitions.dev/transitions/organic-shimmer/) · [演示](https://transitions.dev/detail.html?t=organic-shimmer)。波浪状扫光越过表面，边缘随之发亮。

### E14-01 · Video ShotCraft · 光晕绽放 至 比分砸入

- 归档镜头 · [光晕绽放 · halation-bloom](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/light-play-moves/HalationBloom.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/halation-bloom.mp4)。标题撞停时底层模糊亮度骤增，形成一圈光晕，再衰减到柔光。
- 归档镜头 · [气泡群幕布 · bubble-swarm-takeover](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/bubble-swarm-takeover/BubbleSwarmTakeover.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/bubble-swarm-takeover.mp4)。珠光气泡从四周涨大遮满屏幕，散开时已经进入新页。
- 镜头配方 · [光斑飞线接力 · orb-flyline-relay](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/glow-flyline-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/orb-flyline-relay.mp4?v=1790980736812)。弧线抵达卡片时光斑同步涨亮，光点和卡片接力传递能量。
- 镜头配方 · [冲击爆点套件 · impact-burst-kit](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/slam-entrance-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/impact-burst-kit.mp4?v=1790980736869)。冲击波向外扩张，被波前扫过的邻卡按各自距离依次弹开。
- 镜头配方 · [冲白降维切换 · white-flash-logo-simplify-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/white-flash-logo-simplify-cut.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/white-flash-logo-simplify-cut.mp4?v=1790980736910)。金属字标中心炸出过曝白闪，亮度降下来时同处已换成平面版标志。
- 镜头配方 · [动漫打击帧 · anime-impact](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/impact-feedback.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/anime-impact.mp4?v=1790980736821)。猛推落点叠加短促负片、放射线和红青色散，随后恢复原画。
- 镜头配方 · [单点扫光 · sheen-sweep](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/light-play-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/sheen-sweep.mp4?v=1790980736826)。一条倾斜高光掠过深色卡面，并在圆角边缘被裁切。
- 镜头配方 · [暗场光斑呼吸 · glow-orb-ambient](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/glow-flyline-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/glow-orb-ambient.mp4?v=1790980736810)。柔焦光斑在暗面上漂移，临近卡片的边缘随距离亮起。
- 镜头配方 · [极光升腾反黑 · aurora-bloom-bg-flip](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/aurora-bloom-bg-flip.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/aurora-bloom-bg-flip.mp4?v=1790980736766)。柔焦色斑从画面底部升起，背景骤暗时旧文案模糊退去，新句再浮现。
- 镜头配方 · [比分砸入 · score-slam](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/slam-entrance-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/score-slam.mp4?v=1790980736868)。放大的比分卡砸落，着地点同步扬尘、泛起冲击环并带动震屏。

### E14-02 · Video ShotCraft · 渐变参数变奏 至 醒睡扫过

- 镜头配方 · [渐变参数变奏 · gradient-transition](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/gradient-transition.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/gradient-transition.mp4?v=1790980736813)。通过分别改变色标、中心和角度，让背景在线性、径向与圆锥渐变之间切换。
- 镜头配方 · [琥珀漏光烧切 · light-leak-burn](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/transition-hidden-cut.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/light-leak-burn.mp4?v=1790980736892)。琥珀色漏光斜扫覆盖旧页，趁曝光最高时换景，再散去光晕。
- 镜头配方 · [聚光主角卡 · spotlight-hero-card](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/spotlight-hero-card.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/spotlight-hero-card.mp4?v=1790980736873)。体积光束在暗页上搜索，停到主卡后推近，卡片悬起并被光带描边。
- 镜头配方 · [聚光扫字 · spotlight-sweep](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/light-play-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/spotlight-sweep.mp4?v=1790980736825)。摆动的锥形聚光灯来回扫过暗字，光束覆盖的部分逐次亮起。
- 镜头配方 · [角落匀速显影 · corner-spotlight-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/spotlight-sweep-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/corner-spotlight-reveal.mp4?v=1790980736876)。聚光从左上角匀速扩张，所到区域逐步显影，直至照亮全屏。
- 镜头配方 · [贴边泛光横摇 · slide-spotlight-pan](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/spotlight-sweep-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/slide-spotlight-pan.mp4?v=1790980736875)。高光绕过面板角落贴着顶边走，面板反向滑动形成横摇感。
- 镜头配方 · [醒睡扫过 · glow-wake-sleep-panel](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/spotlight-sweep-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/glow-wake-sleep-panel.mp4?v=1790980736874)。发光边缘从左到右激活暗面板，经过的内容显影，尾段渐暗。

### E15-01 · iArt Motion Skills · 粒子场

- 官方演示 · [粒子场 · Enter the Field](https://github.com/iart-ai/webgl-animation-skills/blob/0041933813688c357804f7b13dcb85095c5a3210/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/webgl-animation-skills/0041933813688c357804f7b13dcb85095c5a3210/showcase.gif)。以发光粒子和空间层次展开图形引擎主题的视觉演示。

### E16-01 · vibe-motion/skills · 克拉尼粒子宇宙网 至 黑白转彩色

- 官方演示 · [克拉尼粒子宇宙网 · 3D Chladni](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/3d-chladni-render/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/3d-chladni-render/assets/3d-chladni-cosmic.gif)。粒子围出发光的三维声沙形态，旋转、灯光和形态变化一起呈现空间结构。
- 官方演示 · [悬灯摆动扫字](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/light-spotlight-render/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/light-spotlight-render/assets/demo.gif)。聚光灯在文字前方摆动，光束经过处逐渐可读。
- 官方演示 · [猫学长印花线帘](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/printed-curtain-render/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/printed-curtain-render/assets/maoxuezhang-printed-curtain.gif)。图案织在线帘的材质坐标中，拉动、挤压或拨开独立丝线时，印花随之折叠变形。
- 官方演示 · [黑白转彩色 · Colorize](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/colorize/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/colorize/assets/demo.gif)。色彩自左而右扫回画面，中心旋焦与动感模糊同步衰减，留下柔和光晕。

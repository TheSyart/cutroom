# 像素与角色动画

逐帧精灵、RPG、橡皮管、赛璐璐、角色表演。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 像素与角色动画的设计规范与三个真实事例

**选用条件**　用姿态和视线让人物完成一个可辨认的动作。

- **造型**　像素画使用整数网格、最近邻采样、固定调色板和脚底锚点；手绘卡通分头、躯干、手、道具，保持轮廓与体积。
- **动作**　以准备姿势、接触姿势、越过与回稳组织表演；走路重心随换脚移动。像素角色按拍换姿态，橡皮管动作让弧线与压伸量随受力改变。
- **返修**　角色位移与步态帧分开计时；手持物跟随手部枢轴，注视点另设。
- **验收**　去掉面部细节仍能认出动作；脚底接触时不滑动，像素无半格抖动，循环首尾脚相一致。

**在 Cutroom 试做**　把压缩、拉伸与回弹放到角色接触姿态。 读取 `references/graphics-character.md#G11`。

**真实事例**

- Lemo-Opuscar · 样片 · [16-bit 像素 RPG《最后的存档点》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pixel-rpg/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pixel-rpg.mp4)。在像素游戏的存档界面触发回忆，利用逐字对话框和芯片乐串起勇士的冒险。
- Lemo-Opuscar · 样片 · [1930s 橡皮管卡通《咖啡杯追方糖》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/rubber-hose/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/rubber-hose.mp4)。在黑白厨房里让杯子和方糖都长出柔软手脚，跟爵士节奏演一场追逐。
- Lemo-Opuscar · 样片 · [80 年代赛璐璐动画《城市灯火，1987》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/cel-anime-80s/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/cel-anime-80s.mp4)。以双色赛璐璐人物和背光霓虹街景，跟随快递少女在黎明前送达磁带。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L43 · 剪影律动 / Silhouette Rhythm

**制作与验收**　让黑白外轮廓承担节拍，分别排准备、命中和余势。去掉背景后检查手脚的负形足以辨认姿态。

**实片**　[剪影律动《慢半拍》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/silhouette-rhythm/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/silhouette-rhythm.mp4)。火烈鸟的黑色剪影随节拍换姿势，一只慢半拍的小鸟借水面涟漪跟上队形。

### L52 · 1930s 橡皮管卡通 / 1930s Rubber Hose Cartoon

**制作与验收**　四肢沿弧线摆动，身体在接触前后压缩、回弹；眼口与手脚分别寻址，停格时仍可读出方向和情绪。

**实片**　[1930s 橡皮管卡通《咖啡杯追方糖》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/rubber-hose/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/rubber-hose.mp4)。在黑白厨房里让杯子和方糖都长出柔软手脚，跟爵士节奏演一场追逐。

### L53 · 80 年代赛璐璐动画 / 80s Cel Anime

**制作与验收**　轮廓线、赛璐璐硬边阴影和背景分层，关键姿势可保持数帧；镜头平移时固定角色受光方向与地面接触。

**实片**　[80 年代赛璐璐动画《城市灯火，1987》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/cel-anime-80s/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/cel-anime-80s.mp4)。以双色赛璐璐人物和背光霓虹街景，跟随快递少女在黎明前送达磁带。

### L54 · 科幻情景喜剧卡通 / Sci-Fi Sitcom Toon

**制作与验收**　为主要角色与道具保持色块、身高和动作习惯；对白交接时把眼线、停顿和反应镜扣在同一空间轴上。

**实片**　[科幻情景喜剧卡通《跑腿买咖啡》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/scifi-toon/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/scifi-toon.mp4)。两名性格不同的卡通角色穿过一连串传送门，每个平行世界都换一套色彩。

### L55 · 50s 扁平卡通 / Mid-century Cartoon

**制作与验收**　简化为大块轮廓和可独立旋转的肢体，背景留几何形与纸纹。靠姿态和不对称构图引导视线。

**实片**　[50s 扁平卡通《认识一下 Pip》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/midcentury-toon/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/midcentury-toon.mp4)。以有限动画让角色只移动关键肢体，配合五十年代教育片的语气演示组装扫地机。

### L57 · 黑白漫画分格 / Manga Panels

**制作与验收**　分格按阅读顺序揭示，以格框切割动作时间；动作线围绕受力点，字效避开眼、手和下一格入口。

**实片**　[黑白漫画分格《KOMA ONE · 一秒三十格》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/manga-panels/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/manga-panels.mp4)。让漫画分格、拟声字与网点跟着节奏打开，再把街拍的一秒拆成三十格。

### L58 · 16-bit 像素 RPG / 16-bit Pixel RPG

**制作与验收**　统一像素密度、角色步幅和瓦片尺寸，以脚底中心为锚点。镜头按整数像素移动，Idle 与行走分别循环。

**实片**　[16-bit 像素 RPG《最后的存档点》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pixel-rpg/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pixel-rpg.mp4)。在像素游戏的存档界面触发回忆，利用逐字对话框和芯片乐串起勇士的冒险。

### L59 · 2.5D 像素 / 2.5D Pixel Art

**制作与验收**　精灵用最近邻，灯和远景单独处理景深与视差；保持接地阴影，摇镜时近景像素边缘稳定。

**实片**　[2.5D 像素《守灯人》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/hd-2d/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/hd-2d.mp4)。像素人物在有体积光和景深的三维布景里提火前行，穿过森林再登上悬崖。

### L60 · 微游戏快闪 / Microgame Frenzy

**制作与验收**　每段依次亮出目标、输入和成功或失败反馈，切换前让结果清晰一拍；复用指令位置以免重新找字。

**实片**　[微游戏快闪《五秒宇航员》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/microgame/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/microgame.mp4)。用不断缩短的小游戏串起宇航员训练，每关一个提示和动作，最后完成着陆。

### L61 · 节奏综艺 / Rhythm Game Show

**制作与验收**　用固定舞台、选手或选项位置维持方位，在题目、倒计时、揭晓三个阶段改变节奏；答案出现前不泄露强调色。

**实片**　[节奏综艺《AI 进化节拍》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/game-show/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/game-show.mp4)。将 AI 模型的出场做成节奏游戏，糖果色舞台、角色动作和最终成绩单构成节目流程。

### E01-01 · Bang Motion · 卡通舞台 至 卡通舞台解释片

- HTML 起始模板 · [卡通舞台 · Kartun Panggung HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer-panggung.html)。以角色关节、表情和舞台层驱动场景中的连续表演。
- 渲染指导 · [平面角色插画 · Ilustrasi karakter flat](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L548)。角色拆成暖色矢量层与轻纹理图层，以便独立运动。
- 风格示意图 · [卡通舞台解释片 · Cartoon stage](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/06-cartoon-stage.jpg)。每幕保留一座活动舞台，用有关节的角色表演解释内容。

### E02-01 · Blender Skills · RTS 士兵步行循环

- 样片 · [RTS 士兵步行循环](https://el4cteo.github.io/blender-skills/comparison/#soldier) · [演示](https://el4cteo.github.io/blender-skills/comparison/media/soldier-skill.mp4)。同一角色任务输出两份循环走路动画，对照手脚节奏、持物姿态和骨骼变形。

### E03-01 · HyperFrames · Separator 至 Lottie Character Walk

- 动效组件 · [Separator](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/separator) · [演示](https://hyperframes.heygen.com/catalog/components/separator)。可调 Orientation、Thickness、Tone
- 镜头模块 · [Lottie Character Walk](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/lottie-character-walk) · [演示](https://hyperframes.heygen.com/catalog/blocks/lottie-character-walk)。1920 × 1080 · 7.5 秒 · 可调 标题、Card text

### E04-01 · Lemo-Opuscar · 《一夜风流》 至 《百万美元宝贝》

- 分镜 · [《一夜风流》 · 30 年代黑白橡皮管卡通](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-7) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=32.083,34.583)（32.083–34.583 秒）。用圆眼、白手套和橡皮管肢体演一场拦车喜剧，角色与灰阶水彩公路形成反差。
- 分镜 · [《环游地球八十天》 · 50 年代 UPA 现代主义卡通](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-29) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=93.750,96.250)（93.75–96.25 秒）。以旋转地球仪和不断延伸的航线开始旅程，几何色块与断续墨线构成复古卡通。
- 分镜 · [《安妮·霍尔》 · 《纽约客》单格漫画 · 墨线淡彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-50) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=156.250,158.750)（156.25–158.75 秒）。从冰箱后的龙虾特写展开厨房笑话，少量淡彩、留白和图说形成单格漫画的节奏。
- 分镜 · [《百万美元宝贝》 · 16-bit 像素格斗游戏](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-77) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=232.917,235.417)（232.917–235.417 秒）。把拳赛压进横版格斗游戏，血条、回合提示、连击与命中停顿共同交代胜负。

### E05-01 · RAEA · 平台跳跃手感 至 游戏角色动作

- 源码案例 · [平台跳跃手感 · games/platformer-feel](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/platformer-feel.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [打砖块 · games/breakout](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/breakout.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [打砖块交互 · playables/brick-rush](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/playables/brick-rush.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [游戏角色动作 · games/animated-character](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/animated-character.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E06-01 · React Bits · Dither Cursor 至 Dither

- Pro 组件 · [Dither Cursor · Pro](https://pro.reactbits.dev/docs/components/dither-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/dither-cursor.webp)。指针留下由抖动像素绘制的尾迹。
- Pro 组件 · [Dither Wave · Pro](https://pro.reactbits.dev/docs/components/dither-wave) · [演示](https://reactbits.dev/rbp/showcase/components/dither-wave.webp)。复古抖动网点描出流动的波浪。
- Pro 组件 · [Pixel Magnet · Pro](https://pro.reactbits.dev/docs/components/pixel-magnet) · [演示](https://reactbits.dev/rbp/showcase/components/pixel-magnet.webp)。像素群被指针吸引并跟随移动。
- Pro 组件 · [Pixel Rain · Pro](https://pro.reactbits.dev/docs/components/pixel-rain) · [演示](https://reactbits.dev/rbp/showcase/components/pixel-rain.webp)。像素光条像数码雨一样下落。
- Pro 组件 · [Pixel Reveal · Pro](https://pro.reactbits.dev/docs/components/pixel-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/pixel-reveal.webp)。像素波扫过画面并逐步显示图像。
- Pro 组件 · [Pixelate Hover · Pro](https://pro.reactbits.dev/docs/components/pixelate-hover) · [演示](https://reactbits.dev/rbp/showcase/components/pixelate-hover.webp)。指针附近的图像在像素化与清晰间变化。
- Pro 组件 · [Squares Terminal · Pro](https://pro.reactbits.dev/docs/components/squares-terminal) · [演示](https://reactbits.dev/rbp/showcase/components/squares-terminal.webp)。终端风格的方块网格随机明灭。
- 组件 · [Balatro](https://reactbits.dev/backgrounds/balatro) · [演示](https://reactbits.dev/assets/video/balatro.mp4)。像素化颜料旋涡会被指针搅动，点击产生新的漩涡。
- 组件 · [CRT Warp](https://reactbits.dev/backgrounds/crt-warp) · [演示](https://reactbits.dev/assets/video/crtwarp.mp4)。在弯曲显像管上模拟像素等离子、扫描线、余辉与开机动画。
- 组件 · [Dither](https://reactbits.dev/backgrounds/dither) · [演示](https://reactbits.dev/assets/video/dither.mp4)。用有序抖动、网点或线阵绘制复古数字波浪。

### E06-02 · React Bits · Dither Veil 至 Pixel Transition

- 组件 · [Dither Veil](https://reactbits.dev/animations/dither-veil) · [演示](https://reactbits.dev/assets/video/ditherveil.mp4)。指针擦开黑白抖动网点，露出彩照，移开后网点逐格复原。
- 组件 · [Faulty Terminal](https://reactbits.dev/backgrounds/faulty-terminal) · [演示](https://reactbits.dev/assets/video/faultyterminal.mp4)。仿显像管终端的字符闪动，指针留下荧光余迹。
- 组件 · [Pixel Blast](https://reactbits.dev/backgrounds/pixel-blast) · [演示](https://reactbits.dev/assets/video/pixelblast.mp4)。抖动像素云漂移闪烁，悬停或点击时出现波纹。
- 组件 · [Pixel Card](https://reactbits.dev/components/pixel-card) · [演示](https://reactbits.dev/assets/video/pixelcard.mp4)。悬停时卡面点亮闪烁像素，光波从中心或指针荡开。
- 组件 · [Pixel Snow](https://reactbits.dev/backgrounds/pixel-snow) · [演示](https://reactbits.dev/assets/video/pixelsnow.mp4)。像素雪花在不同深度缓慢飘落，可用指针拂开。
- 组件 · [Pixel Swap](https://reactbits.dev/animations/pixel-swap) · [演示](https://reactbits.dev/assets/video/pixelswap.mp4)。从指针进入的位置开始，一阵弹性像素波重组新画面。
- 组件 · [Pixel Trail](https://reactbits.dev/animations/pixel-trail) · [演示](https://reactbits.dev/assets/video/pixeltrail.mp4)。高光像素沿指针轨迹融成拖尾，并伴随变色与滴落。
- 组件 · [Pixel Transition](https://reactbits.dev/animations/pixel-transition) · [演示](https://reactbits.dev/assets/video/pixeltransition.mp4)。像素块覆盖卡面，替换内容后逐块散去。

### E07-01 · Video ShotCraft · 拖影分身 至 连招计数

- 归档镜头 · [拖影分身 · smear-multiples](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/smear-multiples/SmearMultiples.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/smear-multiples.mp4)。横移卡片拖着一串边界清晰的半透明残像，在落点收成一个主体。
- 归档镜头 · [轴向拉伸 · axial-stretch](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/element-body-moves/AxialStretch.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/axial-stretch.mp4)。飞行中的物件按速度沿运动轴拉长，落地时压扁回弹。
- 镜头配方 · [注意力弹跳 · attention-bounce](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/icon-performance-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/attention-bounce.mp4?v=1790980736819)。图标的跳跃逐次增强，接触地面时压扁，相机也被吸引过去。
- 镜头配方 · [连招计数 · hit-counter](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/impact-feedback.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/hit-counter.mp4?v=1790980736820)。卡片接连击中画面，配合顿帧、上浮伤害数字和递增连击计数。

### E08-01 · iArt Motion Skills · 挤压与拉伸 至 猫与扫地机器人

- 官方演示 · [挤压与拉伸 · Motion Design Fundamentals](https://github.com/iart-ai/motion-design-skills/blob/b85e50c4cef5ff17aa2187a10d49d2dae9226c74/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/motion-design-skills/b85e50c4cef5ff17aa2187a10d49d2dae9226c74/showcase.gif)。用形体变化说明挤压拉伸，再演示缓动、时机与间距。
- 实例源码 · [晚安星星 · Goodnight Stars](https://github.com/iart-ai/javascript-animation-skills/blob/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/examples/gallery/goodnight-stars/index.html)。月亮给星星盖被子，柔和的绘本形状与四个慢镜头组成睡前故事。
- 实例源码 · [猫与扫地机器人 · Cat vs Robot Vacuum](https://github.com/iart-ai/javascript-animation-skills/blob/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/examples/gallery/cat-vs-robot-vacuum/index.html)。地板高度的机位追随猫与扫地机器人的冲突，用短镜头和敲击声制造笑点。

### E09-01 · img2threejs · Dual-Sword Warrior — Pro 至 Raz — Detonating Strike

- 交互场景 · [Dual-Sword Warrior — Procedural Character](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/girl-character-3/createGirlCharacter3Model.ts) · [演示](https://img2threejs.io/#/demo/girl-character-3)。可进入官方 Three.js 场景查看角色模型。
- 交互场景 · [Groot — Heart of the Forest](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/monster-tree/createMonsterTreeModel.ts) · [演示](https://img2threejs.io/#/demo/monster-tree)。可进入官方 Three.js 场景查看角色模型。
- 交互场景 · [Lee Sin — Game Character](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/leesin/createLeesinModel.ts) · [演示](https://img2threejs.io/#/demo/leesin)。可进入官方 Three.js 场景查看角色模型。
- 交互场景 · [Man Robot · Segment Color Studio](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/man-robot-studio/robotModel.ts) · [演示](https://img2threejs.io/#/demo/man-robot-studio)。可进入官方 Three.js 场景查看角色模型。
- 交互场景 · [Mars Cat — Measured Procedural Surfaces](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/mars-cat/createMarsCatModel.ts) · [演示](https://img2threejs.io/#/demo/mars-cat)。可进入官方 Three.js 场景查看角色模型。
- 交互场景 · [Raz — Detonating Strike VFX](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/raz/razVfx.ts) · [演示](https://img2threejs.io/#/demo/raz)。可进入官方 Three.js 场景查看角色模型。

### E10-01 · vibe-motion/skills · 群鱼游动 至 Clawd 跳跃的预备与落地

- 作者关联演示 · [群鱼游动 · Three.js Boids](https://github.com/vibe-motion/threejs-boids) · [演示](https://raw.githubusercontent.com/vibe-motion/threejs-boids/%E4%BA%A4%E4%BA%92%E9%B1%BC%E7%BC%B8/demo.gif)。一群鱼在三维环境中保持邻近关系并改变游动方向，展示群体运动。
- 官方演示 · [程序化游鱼](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/procedural-fish-render/SKILL.md) · [演示](https://img.laosunwendao.com/skill-uploads/96d88ab6cb9a4e1ca76abd73db08d888.gif)。由程序控制鱼体循环游动，输出可循环的动画。
- 文字案例 · [Clawd 跳跃的预备与落地 · Clawd Jump](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/disney-animation-rule-skill/references/clawd-jump-case-study.md)。文字案例对照匀速抛物线跳跃与分段跳跃，给出预备压缩、起跳、滞空、落地挤压和恢复的时序。

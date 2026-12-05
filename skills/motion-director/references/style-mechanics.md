# 三维结构与拆解

爆炸图、等距机械、剖面、装配、3D 模型。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 三维结构与拆解的设计规范与三个真实事例

**选用条件**　交代零件怎样连接、受力或装回；区分切面能看到的结构与绕拍才看得到的结构。

- **造型**　用同一机械坐标系、轴线和零件尺度。底座保留定位孔或基准面；相邻部件以材质、明度或功能色区分，标注锚定对应零件。
- **动作**　先给装好状态，再按装配轴拉开，停住观察配合处，按反顺序合回；啮合或阀门用同一驱动量推导从动件与流向。
- **返修**　零件、剖切面、引线、相机独立。简单机械可用局部几何、投影与深度排序；复杂网格使用工程许可的三维源资产，保留源文件和部件名。
- **验收**　换侧视角检查遮挡与连接顺序，合回时端口重合；移动单件后标签仍指向它。

**在 Cutroom 试做**　用双件拆解练习观察单一零件与观察点的独立运动。 读取 `references/spatial-authoring.md#box`。

**真实事例**

- Anatomy · 交互场景 · [猛禽发动机与试验台 · raptor-engine](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/raptor-engine)。零件可分成多个总成；另外有点火羽流的展示图。
- Lemo-Opuscar · 样片 · [产品拆解《二十一键》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/teardown/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/teardown.mp4)。绕着半边键盘转动，同时让各层沿同一轴分离，标出零件名称和尺寸后重新合拢。
- ManimGX · 数学动画 · [谐波减速器 · A harmonic drive](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/harmonic_drive.py)。用程序逐帧演示谐波减速器，可从独立场景源码核对。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L13 · 彩铅科普插画 / Colored-Pencil Science Illustration

**制作与验收**　用成组排线表达暗部，先勾结构再沿截面铺多层颜色；科学标签另排，裁切特写后箭头仍落在对应组织。

**实片**　[彩铅科普插画《树的另一半》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/colored-pencil/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/colored-pencil.mp4)。在彩铅质感的地下剖面里跟着糖粒穿行，展开树根与菌丝构成的网络。

### L45 · 等距信息图 / Isometric Infographic

**制作与验收**　锁定等距投影角，沿三根轴布置部件、物流或信息；箭头贴工作平面，旁注面向观众，避免形成立体透视错觉。

**实片**　[等距信息图《从豆到杯》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/iso-infographic/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/iso-infographic.mp4)。在能打开查看内部的等距模型间传递咖啡豆，串起种植、处理和成杯流程。

### L46 · 产品拆解 / Exploded Teardown

**制作与验收**　保存装配原点、拆出轴和移动顺序，外壳先退让，内件才显露；反向播放能回到严丝合缝的初始装配。

**实片**　[产品拆解《二十一键》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/teardown/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/teardown.mp4)。绕着半边键盘转动，同时让各层沿同一轴分离，标出零件名称和尺寸后重新合拢。

### L47 · 线稿剖面图解 / Line-Art Cutaway

**制作与验收**　剖面外轮廓保持固定，围绕一个物理问题逐层揭露内部。引线端点锚到对应结构，在结论出现前留一次完整剖面。

**实片**　[线稿剖面图解《你手机的天线在哪》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/hardcore-info/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/hardcore-info.mp4)。手机线稿剖面逐层打开，用引线指出天线分段，并演示手掌接触时的影响。

### L48 · 分色机械图解 / Color-Coded Mechanism

**制作与验收**　为每套机构定驱动件与传动比，以功能色区别传动链；检查任意相位下的啮合、接触点与指针方向。

**实片**　[分色机械图解《三套系统走时》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/precise-mechanism/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/precise-mechanism.mp4)。把机械表按功能分色并拆开，以齿轮和擒纵的实际联动展示动力怎样传递。

### E01-01 · Anatomy · 弹簧测试装置 至 机械手工作台

- 交互场景 · [弹簧测试装置 · test-rig](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/test-rig)。探针、滑台和指示表显示玻璃按钮的倾斜。
- 交互场景 · [按钮机构 · push-button](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/push-button)。从配套场景与源码查看按钮的机械结构和动作。
- 交互场景 · [桌面电脑与 CRT · desk-computer](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/desk-computer)。敲击键盘后字符出现在显示器上，关机时画面收缩。
- 交互场景 · [水波实验台 · ripple-tank](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/ripple-tank)。振源产生干涉，水面与下方的投影显示波的传播。
- 交互场景 · [猛禽发动机与试验台 · raptor-engine](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/raptor-engine)。零件可分成多个总成；另外有点火羽流的展示图。
- 交互场景 · [玻璃液滴与塞尺 · spot-plate](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/spot-plate)。成对液滴并合，扇形塞尺同时展开。
- 交互场景 · [街机投币与亮屏 · arcade-cabinet](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/arcade-cabinet)。硬币滚过投币槽，电信号传向电路板，CRT 亮起。
- 交互场景 · [转盘与机械手 · turning-dial](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/turning-dial)。机械手带动转盘，可检查关节运动和部件分离。
- 交互场景 · [量块与百分表 · dial-indicator](https://github.com/wheresryan22/anatomy/tree/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/dial-indicator)。移动量块，观察表针的读数随高度变化。
- 源例 · [机械手工作台 · turning-stress](https://github.com/wheresryan22/anatomy/blob/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/examples/turning-dial/turning-stress-light.html)。转盘项目附带的复杂工作台与手部压力场景。

### E02-01 · Bang Motion · 软质黏土三维

- 渲染指导 · [软质黏土三维 · Soft 3D / clay](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L542)。粉彩、厚圆角、哑光和柔影组成软质物体。

### E03-01 · Blender MCP · 低多边形地牢与守卫宝藏的龙 至 按参考图搭 Blender 场景

- 演示录像 · [低多边形地牢与守卫宝藏的龙](https://www.youtube.com/watch?v=DqgKuLYUv00)。项目列出的逐例演示录像。
- 演示录像 · [岩石、植被和环境光构成的海滩](https://www.youtube.com/watch?v=I29rn92gkC4)。项目列出的逐例演示录像。
- 演示录像 · [把 Blender 场景转为 Three.js 草图](https://www.youtube.com/watch?v=jxbNI5L7AH8)。项目列出的逐例演示录像。
- 演示录像 · [按参考图搭 Blender 场景](https://www.youtube.com/watch?v=FDRb03XPiRo)。项目列出的逐例演示录像。

### E04-01 · Blender Skills · Nova 模型减面转台 至 游戏手枪模型的道具动画

- 样片 · [Nova 模型减面转台](https://el4cteo.github.io/blender-skills/comparison/#nova) · [演示](https://el4cteo.github.io/blender-skills/comparison/media/nova-skill-turntable.mp4)。在原模型、线框和减面后的转台之间对照，看三角形数量减少后轮廓与表面细节如何保留。
- 样片 · [游戏手枪模型的道具动画](https://el4cteo.github.io/blender-skills/comparison/#pistol) · [演示](https://el4cteo.github.io/blender-skills/comparison/media/pistol-skill.mp4)。并排比较两版渲染道具的材质、机械动作与动画节奏。

### E05-01 · HyperFrames · 3D UI Reveal 至 Product Turntable

- 镜头模块 · [3D UI Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ui-3d-reveal) · [演示](https://hyperframes.heygen.com/catalog/blocks/ui-3d-reveal)。三维、逐步显现。1920 × 1080 · 13 秒
- 镜头模块 · [Code 3D Extrude](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-3d-extrude) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-3d-extrude)。代码动画、三维。1920 × 1080 · 8 秒
- 镜头模块 · [Exploded Stack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/exploded-stack) · [演示](https://hyperframes.heygen.com/catalog/blocks/exploded-stack)。1920 × 1080 · 5 秒
- 镜头模块 · [iPhone & MacBook 3D Showcase](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vfx-iphone-device) · [演示](https://hyperframes.heygen.com/catalog/blocks/vfx-iphone-device)。三维。1920 × 1080 · 15 秒
- 镜头模块 · [Orbit Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/orbit-card) · [演示](https://hyperframes.heygen.com/catalog/blocks/orbit-card)。三维运动、环绕。1920 × 1080 · 10 秒
- 镜头模块 · [Product Turntable](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/product-turntable) · [演示](https://hyperframes.heygen.com/catalog/blocks/product-turntable)。循环。1920 × 1080 · 6 秒

### E06-01 · Leaf · 剪辑与动效实验 · 同场景对照 至 同场景对照

- 作品片段 · [同场景对照 · Blender 三维渲染观感](https://x.com/aura_uniiiii/status/2126107363191234774) · [演示](https://video.twimg.com/amplify_video/2126106860717821952/vid/avc1/1920x1080/wvOXLEk1zhnyjKzF.mp4?tag=29)。同一个场景的四栏画法对比。复刻作者没有确认各栏实际使用的引擎。
- 作品片段 · [同场景对照 · Three.js 实时空间](https://x.com/aura_uniiiii/status/2126107363191234774) · [演示](https://video.twimg.com/amplify_video/2126106860717821952/vid/avc1/1920x1080/wvOXLEk1zhnyjKzF.mp4?tag=29)。同一个场景的四栏画法对比。复刻作者没有确认各栏实际使用的引擎。

### E07-01 · Lemo-Opuscar · 《歌舞大王齐格飞》 至 《寄生虫》

- 分镜 · [《歌舞大王齐格飞》 · 银色黑白 3D 螺旋婚礼蛋糕舞台](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-9) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=37.083,39.583)（37.083–39.583 秒）。镜头从低处望向旋转的螺旋舞台，层层舞者、布幔和羽毛随舞台一同揭开。
- 分镜 · [《泰坦尼克号》 · 蓝图显影成 3D 实景](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-70) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=208.750,215.417)（208.75–215.417 秒）。让船厂蓝图的线稿在镜头前立起，同一模型从平面总布置图显影成三维客轮。
- 分镜 · [《寄生虫》 · 建筑剖面轴测图](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-92) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=271.250,276.250)（271.25–276.25 秒）。用同一张山坡建筑剖面贯穿豪宅、地堡和半地下室，以层高与位置表现人物关系。

### E08-01 · ManimGX · 三维立方体 至 陀螺进动

- 展示样例 · [三维立方体 · Hello3D](https://manimgx.academa.ai/films/readme-Hello3D-light.svg#readme)。蓝色立方体逐渐成形，相机绕其移动。
- 展示样例 · [连环 · 同场景渲染对照](https://github.com/academa-labs/manimgx)。项目展示的连环对照场景，用于比较相同构图的渲染结果。
- 数学动画 · [三浦折叠 · Miura-ori](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/miura_ori.py)。用程序逐帧演示三浦折叠，可从独立场景源码核对。
- 数学动画 · [网球拍翻转 · The tennis racket flip](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/tennis_racket.py)。用程序逐帧演示网球拍翻转，可从独立场景源码核对。
- 数学动画 · [谐波减速器 · A harmonic drive](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/harmonic_drive.py)。用程序逐帧演示谐波减速器，可从独立场景源码核对。
- 数学动画 · [陀螺进动 · A spinning top](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/heavy_top.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/heavy_top.gif)。用程序逐帧演示陀螺进动，可从独立场景源码核对。

### E09-01 · OpenMotion / Open Design · Black Friday | 3D Type a 至 Linear — Custom environm

- 参考片 · [Black Friday | 3D Type and Product Reveal](https://open-design.ai/templates/black-friday-3d-type-and-product-reveal-motion-design/) · [演示](https://r.open-design.ai/files/8f2661da8f31c5cefc72f58b19c92c8fd5d7378399c9e6bdfc3685fe3bdd084c)。Promotional Ads · 文字动画、三维动画
- 模板 · [A keycap turns into voice typing](https://open-design.ai/templates/a-keycap-turns-into-voice-typing-motion-design/) · [演示](https://r.open-design.ai/files/7afb51d9324bfb62b6a85517671ea314d481894b53ad1bf89b6dadce87c4877c)。Granola · 产品发布 · 三维动画
- 模板 · [Linear — Custom environments](https://open-design.ai/templates/linear-custom-environments-motion-design/) · [演示](https://r.open-design.ai/files/40f627e830cea0d10a2a380917b8f7d89ac473379c29ea19b177c8a74aebe2ad)。Linear · Feature Overview · 界面动画、三维动画

### E10-01 · RAEA · 罐体转台

- 样片 · [罐体转台 · Can Turn](https://github.com/shinyobjectz/raea/tree/788444e12713ad9d1eba77489f279b8e84b200fa/bench/bridge) · [演示](https://raw.githubusercontent.com/shinyobjectz/raea/788444e12713ad9d1eba77489f279b8e84b200fa/bench/bridge/can-turn.mp4)。仓库的三维桥接示例，用一段转台实拍式渲染检查物体和镜头关系。

### E11-01 · React Bits · AI Blob 至 Spin Viewer

- Pro 组件 · [AI Blob · Pro](https://pro.reactbits.dev/docs/components/ai-blob) · [演示](https://reactbits.dev/rbp/showcase/components/ai-blob.webp)。发光玻璃球切换聆听、思考与说话的状态。
- Pro 组件 · [Black Hole · Pro](https://pro.reactbits.dev/docs/components/black-hole) · [演示](https://reactbits.dev/rbp/showcase/components/black-hole.webp)。烟状光围绕黑洞及其光子环弯曲。
- Pro 组件 · [Chrome Orbit · Pro](https://pro.reactbits.dev/docs/components/chrome-orbit) · [演示](https://reactbits.dev/rbp/showcase/components/chrome-orbit.webp)。套叠铬环像陀螺仪转动，点击后展开成光环。
- Pro 组件 · [Device · Pro](https://pro.reactbits.dev/docs/components/device) · [演示](https://reactbits.dev/rbp/showcase/components/device.webp)。用棚拍光照的三维手机样机承载截图或内容。
- Pro 组件 · [Keycaps · Pro](https://pro.reactbits.dev/docs/components/keycaps) · [演示](https://reactbits.dev/rbp/showcase/components/keycaps.webp)。机械键帽借弹性按压逐字敲出内容。
- Pro 组件 · [Photon Knot · Pro](https://pro.reactbits.dev/docs/components/photon-knot) · [演示](https://reactbits.dev/rbp/showcase/components/photon-knot.webp)。半透明光带打成结后缓缓转动。
- Pro 组件 · [Pin Screen · Pro](https://pro.reactbits.dev/docs/components/pin-screen) · [演示](https://reactbits.dev/rbp/showcase/components/pin-screen.webp)。立体金属针阵顶起，形成浮雕字形。
- Pro 组件 · [Scratch Card · Pro](https://pro.reactbits.dev/docs/components/scratch-card) · [演示](https://reactbits.dev/rbp/showcase/components/scratch-card.webp)。刮去卡片金属箔面，露出下方代码。
- Pro 组件 · [Specter Orb · Pro](https://pro.reactbits.dev/docs/components/specter-orb) · [演示](https://reactbits.dev/rbp/showcase/components/specter-orb.webp)。球体外围缠绕不断漂移的薄烟。
- Pro 组件 · [Spin Viewer · Pro](https://pro.reactbits.dev/docs/components/spin-viewer) · [演示](https://reactbits.dev/rbp/showcase/components/spin-viewer.webp)。拖转三维商品模型，利用惯性和固定标注观察细节。

### E11-02 · React Bits · Tumble Wall 至 Model Viewer

- Pro 组件 · [Tumble Wall · Pro](https://pro.reactbits.dev/docs/components/tumble-wall) · [演示](https://reactbits.dev/rbp/showcase/components/tumble-wall.webp)。照片、头像或标签从上方落下堆叠，可用手抛动。
- Pro 组件 · [Wireframe Ball · Pro](https://pro.reactbits.dev/docs/components/wireframe-ball) · [演示](https://reactbits.dev/rbp/showcase/components/wireframe-ball.webp)。可拖动旋转的三维线框球。
- 组件 · [Ballpit](https://reactbits.dev/backgrounds/ballpit) · [演示](https://reactbits.dev/assets/video/ballpit.mp4)。有碰撞和惯性的球池，可推动、抓取或抛球。
- 组件 · [Cubes](https://reactbits.dev/animations/cubes) · [演示](https://reactbits.dev/assets/video/cubes.mp4)。线框立方体朝向指针转动，点击从中心激起波纹。
- 组件 · [Elastic Mesh](https://reactbits.dev/animations/elastic-mesh) · [演示](https://reactbits.dev/assets/video/elasticmesh.mp4)。将文字或标志充气成立体软体，可按压和拉伸。
- 组件 · [Lanyard](https://reactbits.dev/components/lanyard) · [演示](https://reactbits.dev/assets/video/lanyard.mp4)。三维身份卡悬在弹性挂绳上，拖动或抛甩后继续摆动。
- 组件 · [Model Viewer](https://reactbits.dev/components/model-viewer) · [演示](https://reactbits.dev/assets/video/modelviewer.mp4)。三维产品模型自动取景，悬浮在柔和阴影上方。

### E12-01 · Video ShotCraft · 平台铰接升起 至 碎片聚合飞散

- 归档镜头 · [平台铰接升起 · platform-hinge-rise](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/platform-hinge-rise/PlatformHingeRise.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/platform-hinge-rise.mp4)。两块面板沿平台上的铰链向相反方向翻起，结论台随后升入。
- 归档镜头 · [立方体逐面导航 · cube-navigation](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/cube-navigation/CubeNavigation.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/cube-navigation.mp4)。把页面贴在立方体六个面上，相机拉开看转角，再贴近下一面。
- 镜头配方 · [爆炸分层视图 · exploded-view](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/space-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/exploded-view.mp4?v=1790980736870)。页面倾斜后，组件依次沿深度方向分层展开，悬停一拍再逆序合拢。
- 镜头配方 · [碎片聚合飞散 · fracture](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/fracture.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/fracture.mp4?v=1790980736804)。立体碎片按波纹顺序拼成海报，再向外旋转飞散。

### E13-01 · img2threejs · AWP | Medusa (Minimal We 至 Snowbound Crossing — Min

- 交互场景 · [AWP | Medusa (Minimal Wear) · V2 rebuild](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/awp-medusa-v2/createAwpMedusaModelV2.ts) · [演示](https://img2threejs.io/#/demo/awp-medusa-v2)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [BMX Endurance Bike](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/bmx-endurance/createBmxEnduranceBikeModel.ts) · [演示](https://img2threejs.io/#/demo/bmx-endurance)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Classic Knife | Fade (Minimal Wear)](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/classic-fade/createClassicFadeModel.ts) · [演示](https://img2threejs.io/#/demo/classic-fade)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Doraemon House (isometric diorama)](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/doraemon-house/createDoraemonHouseModel.ts) · [演示](https://img2threejs.io/#/demo/doraemon-house)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Gerber Paracord Knife](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/gerber-knife/createGerberKnifeModel.ts) · [演示](https://img2threejs.io/#/demo/gerber-knife)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Glock-18 | Ghost Protocol (Well-Worn)](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/glock-ghost-protocol/createGlockGhostProtocolModel.ts) · [演示](https://img2threejs.io/#/demo/glock-ghost-protocol)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [ISSACA 12 Gauge Shotgun](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/issaca-shotgun/createIssacaShotgunModel.ts) · [演示](https://img2threejs.io/#/demo/issaca-shotgun)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [M9 Bayonet | Doppler Phase 2](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/m9-doppler/createM9DopplerModel.ts) · [演示](https://img2threejs.io/#/demo/m9-doppler)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Ocean Blue PRS Guitar — Measured Surface Flow](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/prs-ocean/createPrsOceanModel.ts) · [演示](https://img2threejs.io/#/demo/prs-ocean)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Snowbound Crossing — Mini Game](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/snowy-village/createSnowyVillageModel.ts) · [演示](https://img2threejs.io/#/demo/snowy-village)。可进入官方 Three.js 场景查看物体与场景的立体造型。

### E13-02 · img2threejs · Sony WF-1000XM3 Earbuds 至 ★ Talon Knife | Doppler

- 交互场景 · [Sony WF-1000XM3 Earbuds + Case](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/sony-wf1000xm3/createSonyWf1000xm3Model.ts) · [演示](https://img2threejs.io/#/demo/sony-wf1000xm3)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Starship + Super Heavy](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/starship-super-heavy/createStarshipSuperHeavyModel.ts) · [演示](https://img2threejs.io/#/demo/starship-super-heavy)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [Tropical Island — Code-only Diorama](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/tropical-island/createTropicalIslandModel.ts) · [演示](https://img2threejs.io/#/demo/tropical-island)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [War-Hauler "SECTOR 07"](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/warhauler/createWarHaulerModel.ts) · [演示](https://img2threejs.io/#/demo/warhauler)。可进入官方 Three.js 场景查看物体与场景的立体造型。
- 交互场景 · [★ Talon Knife | Doppler Ruby (Factory New)](https://github.com/img2threejs/img2threejs-showcase/blob/main/src/demos/talon-doppler-ruby/createTalonDopplerRubyModel.ts) · [演示](https://img2threejs.io/#/demo/talon-doppler-ruby)。可进入官方 Three.js 场景查看物体与场景的立体造型。

### E14-01 · vibe-motion/skills · 旋转黑胶播放器

- 官方演示 · [旋转黑胶播放器 · VinylPlayer](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-vinyl-player/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-vinyl-player/assets/VinylPlayer.gif)。唱片持续转动，封面和曲目信息排列成播放器，长文字循环滚动。

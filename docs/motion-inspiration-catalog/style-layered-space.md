# 分层卡片与空间穿梭

2.5D、视差、桌面穿梭、卡片栈、纸片立体书。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 分层卡片与空间穿梭的设计规范与三个真实事例

**选用条件**　借前后层移动、遮挡和共用落点，在一个连续空间里交接信息。

- **造型**　给近、中、远层不同深度和明确遮挡，选一个稳定的阅读平面。立体书以书脊为枢轴；卡片栈保留露边以显示次序。
- **动作**　近层较快经过镜头，远层慢移，当前卡在文字可读前转正停稳；翻纸先铰链展开，纸上人物随所依附的页一起动。
- **返修**　每张卡、纹理、铰链、观察点独立；相机穿行与单卡弹起分别求值，避免把文字烘在远景里。
- **验收**　中途跳帧时前后关系不变；暂停能读当前卡，交棒前后保留一个可追踪的边角、物体或落点。

**在 Cutroom 试做**　将近中远层替换为本幕的卡片，检查视差和遮挡。 读取 `references/graphics-character.md#G16`。

**真实事例**

- Lemo-Opuscar · 样片 · [桌面卡片穿梭《叮之前》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/desktop-flythrough/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/desktop-flythrough.mp4)。镜头紧跟猫照片穿过桌面上的多张应用卡片，追踪它从一部手机传到另一部。
- Lemo-Opuscar · 样片 · [纸片立体书《小精灵冒险记》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/paper-popup/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/paper-popup.mp4)。书页弹起时竖起前后纸景，小精灵在微距镜头前穿过纸片世界并跳出书页。
- Leaf · 剪辑与动效实验 · 作品片段 · [半透明分层薄片](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。多块半透明方片沿纵深方向错开。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L05 · 视觉调查 / Visual Investigation

**制作与验收**　档案原画、证据标记、时间线各占一层；先给出可核对的原图，再推近线索。撤去圈注后证据原貌仍完整可辨。

**实片**　[视觉调查《兴登堡号：四分钟与三十二秒》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/visual-investigation/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/visual-investigation.mp4)。把兴登堡号的新闻影像、照片与证词放到同一条时间轴上，逐项对读。

### L25 · 纸雕灯影 / Paper-cut Lightbox

**制作与验收**　分别绘灯骨、纸面和内光，摆动绕悬挂点；光被纸面约束，摆动越过中点后再回落，悬挂点保持固定。

**实片**　[纸雕灯影《末班夜车》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/paper-lantern/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/paper-lantern.mp4)。把雪山、隧道和车窗排成多层透光纸景，末班车穿过布景直至逐窗熄灯。

### L70 · 桌面卡片穿梭 / Tabletop App Flythrough

**制作与验收**　先布置卡片层在空间中的顺序；让观察点穿过相邻层，抵达后正对文字。检查中途暂停的遮挡和最后卡片可读性。

**实片**　[桌面卡片穿梭《叮之前》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/desktop-flythrough/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/desktop-flythrough.mp4)。镜头紧跟猫照片穿过桌面上的多张应用卡片，追踪它从一部手机传到另一部。

### L79 · 纸片立体书 / Paper Pop-up Book

**制作与验收**　为每个立体书部件设置折线与书页父层，让开合角驱动板件露出。全合、半开、全开三态检查穿插。

**实片**　[纸片立体书《小精灵冒险记》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/paper-popup/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/paper-popup.mp4)。书页弹起时竖起前后纸景，小精灵在微距镜头前穿过纸片世界并跳出书页。

### L90 · 档案看片台 / Archive Light Table

**制作与验收**　档案照片、胶片边缘、灯台和日期各自成层，通过移动或并排比较线索；局部放大后仍能追溯到原张。

**实片**　[档案看片台《差两秒》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/archive-lighttable/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/archive-lighttable.mp4)。将莱特兄弟的电报与玻璃底片摊在灯台上，通过放大镜对照两种飞行时长记录。

### E01-01 · Bang Motion · 穿过渐变形体

- 叙事指导 · [穿过渐变形体 · Through the gradient shapes](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L74)。跟着引导光球连续穿过多层重复形体，在各层之间开启新段落。

### E02-01 · Emil Kowalski Skills · 上传胶囊展开成卡片 至 甩动解除顶层卡

- 动效对照 · [上传胶囊展开成卡片 · choreograph](https://aiforui.dev/skills/choreograph#example)。旧视图先退场，新视图随外壳扩张接入，避免两组文字同时争夺注意力。
- 动效对照 · [甩动解除顶层卡 · animate-expo](https://aiforui.dev/skills/animate-expo#example)。对比 JS 线程拖拽与在界面线程跟手、按松手速度抛出的卡片。

### E03-01 · HyperFrames · Screen Flow Carousel 至 Notification Cascade

- 动效组件 · [Screen Flow Carousel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/screen-flow-carousel) · [演示](https://hyperframes.heygen.com/catalog/components/screen-flow-carousel)。产品演示、轮播。可调 Screens、Captions、Cues、强调色
- 动效组件 · [Stagger Cascade](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/stagger-cascade) · [演示](https://hyperframes.heygen.com/catalog/components/stagger-cascade)。网格、错时进场。可调 Item count、Stagger、方向
- 镜头模块 · [Circle Carousel 1](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-circle-1) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-circle-1)。轮播、图片画廊。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Circle Carousel 2](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-circle-2) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-circle-2)。轮播、图片画廊。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Circle Carousel 3](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-circle-3) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-circle-3)。轮播、图片画廊。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Circle Carousel 4](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-circle-4) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-circle-4)。轮播、图片画廊。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Circle Carousel 5](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-circle-5) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-circle-5)。轮播、图片画廊。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Cuboid Carousel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/cuboid-carousel) · [演示](https://hyperframes.heygen.com/catalog/blocks/cuboid-carousel)。三维运动、轮播。1920 × 1080 · 6.67 秒
- 镜头模块 · [Gallery Tunnel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/gallery-tunnel) · [演示](https://hyperframes.heygen.com/catalog/blocks/gallery-tunnel)。三维、背景、景深、循环。1920 × 1080 · 12 秒 · 可调 Image slots: comma-separated paths, tiled into the panels (e.g. assets/shot-1.png,assets/shot-2.png)、Image share of filled slots (0 = all colour, 1 = all images)、速度、色板
- 镜头模块 · [Notification Cascade](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/notification-cascade) · [演示](https://hyperframes.heygen.com/catalog/blocks/notification-cascade)。模拟界面、通知。1080 × 1920 · 14 秒 · 可调 Notification title、Message 1、Message 2、Message 3

### E03-02 · HyperFrames · Orbit Carousel 1 至 Path Carousel 5

- 镜头模块 · [Orbit Carousel 1](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-orbit-1) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-orbit-1)。轮播、图片画廊、环绕、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Orbit Carousel 2](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-orbit-2) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-orbit-2)。轮播、图片画廊、环绕、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Orbit Carousel 3](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-orbit-3) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-orbit-3)。轮播、图片画廊、环绕、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Orbit Carousel 4](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-orbit-4) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-orbit-4)。轮播、图片画廊、环绕、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Orbit Carousel 5](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-orbit-5) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-orbit-5)。轮播、图片画廊、环绕、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Path Carousel 1](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-path-1) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-path-1)。轮播、图片画廊、路径。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Path Carousel 2](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-path-2) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-path-2)。轮播、图片画廊、路径。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Path Carousel 3](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-path-3) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-path-3)。轮播、图片画廊、路径。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Path Carousel 4](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-path-4) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-path-4)。轮播、图片画廊、路径。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Path Carousel 5](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-path-5) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-path-5)。轮播、图片画廊、路径。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4

### E03-03 · HyperFrames · Share-Sheet Carousel 至 Vision Carousel 4

- 镜头模块 · [Share-Sheet Carousel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/share-sheet-carousel) · [演示](https://hyperframes.heygen.com/catalog/blocks/share-sheet-carousel)。模拟界面。1080 × 1920 · 7.2333 秒 · 可调 Sheet title、Sender、Item、Brand strip
- 镜头模块 · [Text + Circle Carousel 1](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-text-circle-1) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-text-circle-1)。轮播、标题卡、动态文字。1920 × 1080 · 5 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Text + Circle Carousel 2](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-text-circle-2) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-text-circle-2)。轮播、标题卡、动态文字。1920 × 1080 · 5 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Text + Circle Carousel 3](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-text-circle-3) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-text-circle-3)。轮播、标题卡、动态文字。1920 × 1080 · 5 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Text + Circle Carousel 4](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-text-circle-4) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-text-circle-4)。轮播、标题卡、动态文字。1920 × 1080 · 5 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Text + Circle Carousel 5](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-text-circle-5) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-text-circle-5)。轮播、标题卡、动态文字。1920 × 1080 · 5 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Vision Carousel 1](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-vision-1) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-vision-1)。轮播、图片画廊、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Vision Carousel 2](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-vision-2) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-vision-2)。轮播、图片画廊、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Vision Carousel 3](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-vision-3) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-vision-3)。轮播、图片画廊、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4
- 镜头模块 · [Vision Carousel 4](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-vision-4) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-vision-4)。轮播、图片画廊、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4

### E03-04 · HyperFrames · Vision Carousel 5

- 镜头模块 · [Vision Carousel 5](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/carousel-vision-5) · [演示](https://hyperframes.heygen.com/catalog/blocks/carousel-vision-5)。轮播、图片画廊、三维。1920 × 1080 · 6 秒 · 可调 Card image 1、Card image 2、Card image 3、Card image 4

### E04-01 · Leaf · 剪辑与动效实验 · 倾斜数据面板 至 斜置双屏 VS

- 作品片段 · [倾斜数据面板](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。略带透视的仪表卡同时展示指标与曲线。
- 作品片段 · [半透明分层薄片](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。多块半透明方片沿纵深方向错开。
- 作品片段 · [斜置双屏 VS](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。两块屏幕上下斜放，中间用 VS 聚焦对比。

### E05-01 · Lemo-Opuscar · 《雾都孤儿》 至 《绿皮书》

- 分镜 · [《雾都孤儿》 · 维多利亚玩具纸剧场](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-41) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=128.750,131.250)（128.75–131.25 秒）。在桌面玩具剧院中分层推进，用白边卡纸演员、滑杆景片和烛光脚灯制造纵深。
- 分镜 · [《母女情深》 · 家庭相册宝丽来](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-56) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=171.250,173.750)（171.25–173.75 秒）。从桌上的家庭相册推入一张褪色宝丽来，照片中的海滩飞车接管镜头。
- 分镜 · [《阿甘正传》 · 立体书 · 真实书桌上的纸艺](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-67) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=198.750,203.750)（198.75–203.75 秒）。在胡桃木桌上翻开立体书，广场和长椅随纸页站起，镜头穿进层层纸景。
- 分镜 · [《英国病人》 · 探险家剪贴本水彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-69) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=206.250,208.750)（206.25–208.75 秒）。推入旧书上的水彩速写，让照片、地图与剪贴纸页退出画框，转入洞穴场景。
- 分镜 · [《绿皮书》 · 60 年代亚麻纹明信片](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-91) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=268.750,271.250)（268.75–271.25 秒）。由汽车旅馆书桌推入亚麻纹明信片，路上车辆的镀铬反光接过印刷卡片上的高光。

### E06-01 · Motion Canvas · 平滑像素视差

- 样片 · [平滑像素视差](https://github.com/motion-canvas/examples/tree/master/examples/smooth-parallax) · [演示](https://youtu.be/c_3TLN2gHow)。将像素场景拆成前景、主体与背景，跟着相机移动演示多层视差。

### E07-01 · OpenMotion / Open Design · A focused template carou 至 Import source carousel

- 模板 · [A focused template carousel](https://open-design.ai/templates/a-focused-template-carousel-motion-design/) · [演示](https://r.open-design.ai/files/a7b08ce04cdd3e246a7eec8f23d394ab68e1b6deabe93b9a2d81b65650b16e63)。Framer · Feature Overview · 界面动画
- 模板 · [Focusable planet carousel](https://open-design.ai/templates/focusable-planet-carousel-motion-design/) · [演示](https://r.open-design.ai/files/b81592d5e94d6516bee0dfcc6f2c68657ed4c36e5031a8372c774aa2e193a13d)。Perplexity · 品牌 Promotion、片头与背景 · 三维动画
- 模板 · [Import source carousel](https://open-design.ai/templates/import-source-carousel-motion-design/) · [演示](https://r.open-design.ai/files/62d52315a8db5af06b2e91ed9b101eb30b300e1419ef3d01f997607528beb3a2)。Lovable · Feature Overview · 界面动画

### E08-01 · RAEA · 卡片

- 源码案例 · [卡片 · parts/reel/cards](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/reel/cards.tsx)。成片工程中的卡片图层。

### E09-01 · React Bits · Album Rail 至 Constellation Gallery

- Pro 组件 · [Album Rail · Pro](https://pro.reactbits.dev/docs/components/album-rail) · [演示](https://reactbits.dev/rbp/showcase/components/album-rail.webp)。带唱片的专辑封套呈扇形摊开。
- Pro 组件 · [Bend Gallery · Pro](https://pro.reactbits.dev/docs/components/bend-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/bend-gallery.webp)。纵向图列滚动时整体向后弯折。
- Pro 组件 · [Card Spread · Pro](https://pro.reactbits.dev/docs/components/card-spread) · [演示](https://reactbits.dev/rbp/showcase/components/card-spread.webp)。悬停使扇形牌堆向两侧摊开。
- Pro 组件 · [Circle Gallery · Pro](https://pro.reactbits.dev/docs/components/circle-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/circle-gallery.webp)。拖动圆形照片队列，松手后惯性转动。
- Pro 组件 · [Circle Stack · Pro](https://pro.reactbits.dev/docs/components/circle-stack) · [演示](https://reactbits.dev/rbp/showcase/components/circle-stack.webp)。倾斜的圆片堆依次切换图片。
- Pro 组件 · [Circles · Pro](https://pro.reactbits.dev/docs/components/circles) · [演示](https://reactbits.dev/rbp/showcase/components/circles.webp)。图片沿多重圆环绕中心运行。
- Pro 组件 · [Click Stack · Pro](https://pro.reactbits.dev/docs/components/click-stack) · [演示](https://reactbits.dev/rbp/showcase/components/click-stack.webp)。点击牌堆切换当前卡片。
- Pro 组件 · [Comparison Slider · Pro](https://pro.reactbits.dev/docs/components/comparison-slider) · [演示](https://reactbits.dev/rbp/showcase/components/comparison-slider.webp)。拖动分界线并排比较两张图。
- Pro 组件 · [Concave Carousel · Pro](https://pro.reactbits.dev/docs/components/concave-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/concave-carousel.webp)。照片墙向内弯曲并包围观看者。
- Pro 组件 · [Constellation Gallery · Pro](https://pro.reactbits.dev/docs/components/constellation-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/constellation-gallery.webp)。照片卡片在环、螺旋与球面排列之间流动。

### E09-02 · React Bits · Contact Sheet 至 Helix Gallery

- Pro 组件 · [Contact Sheet · Pro](https://pro.reactbits.dev/docs/components/contact-sheet) · [演示](https://reactbits.dev/rbp/showcase/components/contact-sheet.webp)。照片从中心涌出，像相纸显影一般浮现。
- Pro 组件 · [Credit Card · Pro](https://pro.reactbits.dev/docs/components/credit-card) · [演示](https://reactbits.dev/rbp/showcase/components/credit-card.webp)。悬停时信用卡随指针三维倾斜。
- Pro 组件 · [Depth Card · Pro](https://pro.reactbits.dev/docs/components/depth-card) · [演示](https://reactbits.dev/rbp/showcase/components/depth-card.webp)。卡片随指针倾斜，以分层位移表现深度。
- Pro 组件 · [Depth Image · Pro](https://pro.reactbits.dev/docs/components/depth-image) · [演示](https://reactbits.dev/rbp/showcase/components/depth-image.webp)。灯光跟随指针，用深度变化重照一张照片。
- Pro 组件 · [Depth Ribbon · Pro](https://pro.reactbits.dev/docs/components/depth-ribbon) · [演示](https://reactbits.dev/rbp/showcase/components/depth-ribbon.webp)。图像像丝带般盘绕在三维空间中。
- Pro 组件 · [Draggable Grid · Pro](https://pro.reactbits.dev/docs/components/draggable-grid) · [演示](https://reactbits.dev/rbp/showcase/components/draggable-grid.webp)。拖动整面网格，松手后继续惯性滑行。
- Pro 组件 · [Elastic Reel · Pro](https://pro.reactbits.dev/docs/components/elastic-reel) · [演示](https://reactbits.dev/rbp/showcase/components/elastic-reel.webp)。一排照片切片可展开为完整图像。
- Pro 组件 · [Expanding Grid · Pro](https://pro.reactbits.dev/docs/components/expanding-grid) · [演示](https://reactbits.dev/rbp/showcase/components/expanding-grid.webp)。人像网格在指针附近局部放大。
- Pro 组件 · [Gradient Carousel · Pro](https://pro.reactbits.dev/docs/components/gradient-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/gradient-carousel.webp)。三维轮播卡片将自身主色映入背景。
- Pro 组件 · [Helix Gallery · Pro](https://pro.reactbits.dev/docs/components/helix-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/helix-gallery.webp)。照片从密集核心向外螺旋展开。

### E09-03 · React Bits · Hover Preview 至 Modal Cards

- Pro 组件 · [Hover Preview · Pro](https://pro.reactbits.dev/docs/components/hover-preview) · [演示](https://reactbits.dev/rbp/showcase/components/hover-preview.webp)。指针经过单词时展示相应预览图。
- Pro 组件 · [Infinite Gallery · Pro](https://pro.reactbits.dev/docs/components/infinite-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/infinite-gallery.webp)。在无尽的三维照片场中穿行。
- Pro 组件 · [Inverted Dome · Pro](https://pro.reactbits.dev/docs/components/inverted-dome) · [演示](https://reactbits.dev/rbp/showcase/components/inverted-dome.webp)。可拖动的图片网格弯成穹顶内壁。
- Pro 组件 · [Iris Gallery · Pro](https://pro.reactbits.dev/docs/components/iris-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/iris-gallery.webp)。椭圆照片环收缩、转化为虹膜形状。
- Pro 组件 · [Label Orbit · Pro](https://pro.reactbits.dev/docs/components/label-orbit) · [演示](https://reactbits.dev/rbp/showcase/components/label-orbit.webp)。标签变为指针，身后拖着三维层叠的影子。
- Pro 组件 · [Lenticular Carousel · Pro](https://pro.reactbits.dev/docs/components/lenticular-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/lenticular-carousel.webp)。轮播图卡像光栅印刷片一样逐片翻面。
- Pro 组件 · [Liquid Circles · Pro](https://pro.reactbits.dev/docs/components/liquid-circles) · [演示](https://reactbits.dev/rbp/showcase/components/liquid-circles.webp)。同心环上的圆形照片在边界处融入液态玻璃。
- Pro 组件 · [Liquid Swap · Pro](https://pro.reactbits.dev/docs/components/liquid-swap) · [演示](https://reactbits.dev/rbp/showcase/components/liquid-swap.webp)。图片经过液态玻璃球切换到下一张。
- Pro 组件 · [Loupe Image · Pro](https://pro.reactbits.dev/docs/components/loupe-image) · [演示](https://reactbits.dev/rbp/showcase/components/loupe-image.webp)。放大镜掠过照片，显示局部细节。
- Pro 组件 · [Modal Cards · Pro](https://pro.reactbits.dev/docs/components/modal-cards) · [演示](https://reactbits.dev/rbp/showcase/components/modal-cards.webp)。卡片扩张为全屏弹窗。

### E09-04 · React Bits · Momentum Ring 至 Rotating Cards

- Pro 组件 · [Momentum Ring · Pro](https://pro.reactbits.dev/docs/components/vertical-reel) · [演示](https://reactbits.dev/rbp/showcase/components/vertical-reel.webp)。成环照片旋转时模糊，最终吸附到位。
- Pro 组件 · [Orbit Reel · Pro](https://pro.reactbits.dev/docs/components/orbit-reel) · [演示](https://reactbits.dev/rbp/showcase/components/orbit-reel.webp)。旋转的卡片圆轮逐渐展开为一道弧。
- Pro 组件 · [Parallax Cards · Pro](https://pro.reactbits.dev/docs/components/parallax-cards) · [演示](https://reactbits.dev/rbp/showcase/components/parallax-cards.webp)。多张卡片随指针在不同深度移动。
- Pro 组件 · [Parallax Carousel · Pro](https://pro.reactbits.dev/docs/components/parallax-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/parallax-carousel.webp)。拖动照片轮播，各层产生视差。
- Pro 组件 · [Particle Image · Pro](https://pro.reactbits.dev/docs/components/particle-image) · [演示](https://reactbits.dev/rbp/showcase/components/particle-image.webp)。图像分解为旋转粒子，再重新聚合。
- Pro 组件 · [Particle Morph · Pro](https://pro.reactbits.dev/docs/components/particle-morph) · [演示](https://reactbits.dev/rbp/showcase/components/particle-morph.webp)。半色调点阵从一幅图像变成下一幅。
- Pro 组件 · [Pixel Sculpt · Pro](https://pro.reactbits.dev/docs/components/pixel-sculpt) · [演示](https://reactbits.dev/rbp/showcase/components/pixel-sculpt.webp)。照片重建为三维方片，指针扫过产生波纹。
- Pro 组件 · [Prism Carousel · Pro](https://pro.reactbits.dev/docs/components/prism-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/prism-carousel.webp)。封面轮播切换时，色彩掠入新图。
- Pro 组件 · [Reel Gallery · Pro](https://pro.reactbits.dev/docs/components/reel-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/reel-gallery.webp)。倾斜排列的照片卷轴随滚动滑动。
- Pro 组件 · [Rotating Cards · Pro](https://pro.reactbits.dev/docs/components/rotating-cards) · [演示](https://reactbits.dev/rbp/showcase/components/rotating-cards.webp)。卡片排成可拖动旋转的三维圆环。

### E09-05 · React Bits · Scroll Bend 至 Twisting Gallery

- Pro 组件 · [Scroll Bend · Pro](https://pro.reactbits.dev/docs/components/scroll-bend) · [演示](https://reactbits.dev/rbp/showcase/components/scroll-bend.webp)。照片带按滚动速度鼓起或收窄。
- Pro 组件 · [Scroll Mask · Pro](https://pro.reactbits.dev/docs/components/scroll-mask) · [演示](https://reactbits.dev/rbp/showcase/components/scroll-mask.webp)。随滚动展开遮罩并揭示图片。
- Pro 组件 · [Scroll Stack · Pro](https://pro.reactbits.dev/docs/components/scroll-stack) · [演示](https://reactbits.dev/rbp/showcase/components/scroll-stack.webp)。卡片随滚动层叠，再淡出视野。
- Pro 组件 · [Shader Reveal · Pro](https://pro.reactbits.dev/docs/components/shader-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/shader-reveal.webp)。液态指针轨迹揭出第二张照片。
- Pro 组件 · [Skewed Carousel · Pro](https://pro.reactbits.dev/docs/components/skewed-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/skewed-carousel.webp)。斜置卡片随轮播滑移而倾斜。
- Pro 组件 · [Spin Shutter · Pro](https://pro.reactbits.dev/docs/components/spin-shutter) · [演示](https://reactbits.dev/rbp/showcase/components/spin-shutter.webp)。环状照片旋开并对焦在指针指定的位置。
- Pro 组件 · [Tile Reveal · Pro](https://pro.reactbits.dev/docs/components/tile-reveal) · [演示](https://reactbits.dev/rbp/showcase/components/tile-reveal.webp)。滚动时图片碎片飞入，组成并揭出标题。
- Pro 组件 · [Tilted Tiles · Pro](https://pro.reactbits.dev/docs/components/tilted-tiles) · [演示](https://reactbits.dev/rbp/showcase/components/tilted-tiles.webp)。多列图像沿倾斜墙面滑过。
- Pro 组件 · [Tumble Carousel · Pro](https://pro.reactbits.dev/docs/components/tumble-carousel) · [演示](https://reactbits.dev/rbp/showcase/components/tumble-carousel.webp)。轮播切换时卡片首尾翻滚。
- Pro 组件 · [Twisting Gallery · Pro](https://pro.reactbits.dev/docs/components/twisting-gallery) · [演示](https://reactbits.dev/rbp/showcase/components/twisting-gallery.webp)。照片随滚动摇摆、扭转。

### E09-06 · React Bits · Accordion Gallery 至 Flex Carousel

- 组件 · [Accordion Gallery](https://reactbits.dev/components/accordion-gallery) · [演示](https://reactbits.dev/assets/video/accordiongallery.mp4)。图像面板在悬停时展开，露出有视差的图片和说明。
- 组件 · [Bounce Cards](https://reactbits.dev/components/bounce-cards) · [演示](https://reactbits.dev/assets/video/bouncecards.mp4)。照片弹入并排成扇形，悬停让卡片散开、目标转正。
- 组件 · [Card Swap](https://reactbits.dev/components/card-swap) · [演示](https://reactbits.dev/assets/video/cardswap.mp4)。三维牌堆将最前一张送到后方，可定时或手势切换。
- 组件 · [Carousel](https://reactbits.dev/components/carousel) · [演示](https://reactbits.dev/assets/video/carousel.mp4)。可滑动的卡片轮播，支持不同切换方式和自动播放。
- 组件 · [Circular Carousel](https://reactbits.dev/components/circular-carousel) · [演示](https://reactbits.dev/assets/video/circularcarousel.mp4)。照片弯曲成三维圆环，拖动带惯性，点击聚焦单张。
- 组件 · [Circular Gallery](https://reactbits.dev/components/circular-gallery) · [演示](https://reactbits.dev/assets/video/circulargallery.mp4)。可拖动或滚动的弧形照片画廊，点击卡片可查看大图。
- 组件 · [Depth Carousel](https://reactbits.dev/components/depth-carousel) · [演示](https://reactbits.dev/assets/video/depthcarousel.mp4)。卡片沿三维轨道逐级向深处后退。
- 组件 · [Dome Gallery](https://reactbits.dev/components/dome-gallery) · [演示](https://reactbits.dev/assets/video/domegallery.mp4)。将照片铺在半球形内壁，形成可环视的空间画廊。
- 组件 · [Drift Wall](https://reactbits.dev/components/drift-wall) · [演示](https://reactbits.dev/assets/video/driftwall.mp4)。透视图片墙持续漂移，悬停的图块从墙面抬起。
- 组件 · [Flex Carousel](https://reactbits.dev/components/flex-carousel) · [演示](https://reactbits.dev/assets/video/flexcarousel.mp4)。照片队列无限横移，边缘经过液态玻璃区域时发生折射。

### E09-07 · React Bits · Flip Card 至 Tilted Card

- 组件 · [Flip Card](https://reactbits.dev/micro/flip-card) · [演示](https://reactbits.dev/assets/video/flipcard.mp4)。点击或拖甩卡片使其三维翻面，通过弹性运动停稳。
- 组件 · [Flying Posters](https://reactbits.dev/components/flying-posters) · [演示](https://reactbits.dev/assets/video/flyingposters.mp4)。拖动或滚动时，海报沿竖向队列翻动、扭转。
- 组件 · [Folder Float](https://reactbits.dev/micro/folder-float) · [演示](https://reactbits.dev/assets/video/folderfloat.mp4)。悬停或按下文件夹时，便签弹出并悬浮成一簇。
- 组件 · [Grid Motion](https://reactbits.dev/backgrounds/grid-motion) · [演示](https://reactbits.dev/assets/video/gridmotion.mp4)。倾斜图块墙随指针横移，停留处出现光照。
- 组件 · [Infinite Menu](https://reactbits.dev/components/infinite-menu) · [演示](https://reactbits.dev/assets/video/infinitemenu.mp4)。球面铺满图片，可拖转并将最近图片吸到前方。
- 组件 · [Infinite Spiral](https://reactbits.dev/components/infinite-spiral) · [演示](https://reactbits.dev/assets/video/infinitespiral.mp4)。照片沿三维螺旋无限循环，形成连续纵深。
- 组件 · [Orbit Images](https://reactbits.dev/animations/orbit-images) · [演示](https://reactbits.dev/assets/video/orbitimages.mp4)。图片沿可自定义的 SVG 路径绕行。
- 组件 · [Scroll Stack](https://reactbits.dev/components/scroll-stack) · [演示](https://reactbits.dev/assets/video/scrollstack.mp4)。卡片随滚动依次固定、堆叠，后排逐张变暗。
- 组件 · [Stack](https://reactbits.dev/components/stack) · [演示](https://reactbits.dev/assets/video/stack.mp4)。卡片堆可拖拽或甩动，掷出的卡片回到牌堆底部。
- 组件 · [Tilted Card](https://reactbits.dev/components/tilted-card) · [演示](https://reactbits.dev/assets/video/tiltedcard.mp4)。卡片跟随指针倾斜，通过浮层、眩光和阴影表现纵深。

### E10-01 · Transitions.dev · Card stack hover 至 Banner stacking

- Pro 转场 · [Card stack hover](https://transitions.dev/transitions/card-stack-hover/) · [演示](https://transitions.dev/detail.html?t=card-stack-hover)。悬停时一叠卡片以弹性运动扇形展开。
- Pro 转场 · [Image open tilt](https://transitions.dev/transitions/image-open-tilt/) · [演示](https://transitions.dev/detail.html?t=image-open-tilt)。图片放大时带三维倾斜和弯折。
- 转场 · [3D tilt](https://transitions.dev/transitions/3d-tilt/) · [演示](https://transitions.dev/detail.html?t=3d-tilt)。卡面随指针发生三维倾斜，高光同步位移。
- 转场 · [Banner stacking](https://transitions.dev/transitions/banner-stacking/) · [演示](https://transitions.dev/detail.html?t=banner-stacking)。多条横幅叠成最多三层的通知牌堆。

### E11-01 · Video ShotCraft · 波浪翻面 至 卡片翻飞收束

- 归档镜头 · [波浪翻面 · grid-wave-flip](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/wall-reveal-moves/GridWaveFlip.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/grid-wave-flip.mp4)。一面卡片墙沿对角线逐张翻面，一波过后显出完整正面。
- 归档镜头 · [跑道掠地贴落 · runway-ground-skim](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/runway-ground-skim/RunwayGroundSkim.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/runway-ground-skim.mp4)。摄像机贴地掠过，界面卡成群落到平面上，最后整版立起正对镜头。
- 归档镜头 · [高光胶囊横滑 · floating-glossy-label-pills](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/floating-glossy-label-pills/FloatingGlossyLabelPills.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/floating-glossy-label-pills.mp4)。高光标签和面板一起横向换位，中间一组放大变清晰，两侧向下收小。
- 社区成片 · [WordNote — 9:16 HarmonyOS 英文阅读与词汇记忆产品宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/153) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-153.mp4?v=44749550974)。竖屏桌面场景陈列词书与鸿蒙界面，通过翻卡、卡片汇聚和运镜介绍英文阅读应用。
- 社区成片 · [推しかざり — X・Threads向け告知動画](https://github.com/Vincentwei1021/video-shotcraft/issues/99) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-99.mp4?v=38209147522)。用立体镜头展示小组件制作、收藏和放入手机主屏的完整过程。
- 镜头配方 · [俯视桌面扎落 · overhead-tabletop-drop](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/overhead-camera-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/overhead-tabletop-drop.mp4?v=1790980736841)。先从上方横向掠过桌面卡阵，再俯冲靠近选定画面。
- 镜头配方 · [克隆纵深回响 · cloner-depth-echo](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/cloner-depth-echo.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/cloner-depth-echo.mp4?v=1790980736790)。主卡沿纵深复制出一串半透明副本，再加速收回为一张。
- 镜头配方 · [列表堆叠压弹 · list-stack-press](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/list-stack-press.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/list-stack-press.mp4?v=1790980736829)。列表卡从底部逐张飞上堆栈，每次落下压动整摞并更新计数。
- 镜头配方 · [卡片翻面揭示 · card-flip-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/card-flip-reveal.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/card-flip-reveal.mp4?v=1790980736781)。一排卡片错峰翻面，光线掠过边缘，背面翻出结果数字。
- 镜头配方 · [卡片翻飞收束 · card-flock-tumble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/card-flock-tumble.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/card-flock-tumble.mp4?v=1790980736782)。三张界面侧身翻入，排成阶梯后一起缩进中心，烟环和巨字接住结尾。

### E11-02 · Video ShotCraft · 发牌飞入 至 霓虹框先行

- 镜头配方 · [发牌飞入 · deck-deal-flyin](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/deck-deal-flyin.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/deck-deal-flyin.mp4?v=1790980736797)。从桌面牌堆近景开始，一张张牌飞进网格，镜头升高带出整板。
- 镜头配方 · [多层视差滑轨 · multiplane](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/depth-layer-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/multiplane.mp4?v=1790980736798)。前中后三层横向滑动的速度不同，停止时主元素离开底面。
- 镜头配方 · [接触阴影抬升 · contact-shadow-lift](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/element-body-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/contact-shadow-lift.mp4?v=1790980736802)。卡片离桌越高，落在桌面的接触阴影越大、越淡。
- 镜头配方 · [牌堆扇展 · card-stack](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/card-stack.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/card-stack.mp4?v=1790980736783)。卡片逐张弹上牌堆，整摞摊成扇形，中心一张再被抽出。
- 镜头配方 · [环形卡阵标题开场 · orbit-ring-title-open](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/orbit-ring-title-open.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/orbit-ring-title-open.mp4?v=1790980736837)。八张内容卡绕椭圆运行，远近由缩放与失焦区分，中间留出标题。
- 镜头配方 · [环形画廊 · carousel-3d](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/carousel-3d.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/carousel-3d.mp4?v=1790980736784)。卡片绕环形轨道依次停靠，正反两面配图随转动交替出现。
- 镜头配方 · [空间步进演示 · basic-3d-scene](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/basic-3d-scene.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/basic-3d-scene.mp4?v=1790980736769)。卡片各自处于不同深度与角度，镜头逐站飞到正面，最后拉出整套布局。
- 镜头配方 · [终端空间飞行 · terminal-3d](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/terminal-3d.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/terminal-3d.mp4?v=1790980736882)。相机在三个立体排布的终端窗之间飞行，每站都演示输入和命令结果。
- 镜头配方 · [论文卡叠压 · research-card-stack-scroll](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/research-card-stack-scroll.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/research-card-stack-scroll.mp4?v=1790980736854)。论文卡依次飞入并叠压，最上方保持清晰，下面的层级逐渐变暗模糊。
- 镜头配方 · [霓虹框先行 · neon-frame-forerun](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/neon-frame-forerun.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/neon-frame-forerun.mp4?v=1790980736834)。霓虹线先勾出页面透视框，内容再从上方落入，背景框影随后熄灭。

### E11-03 · Video ShotCraft · 霓虹框环绕齐落 至 video-talkcraft 宣传片

- 镜头配方 · [霓虹框环绕齐落 · neon-frame-orbit-drop](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/neon-frame-orbit-drop.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/neon-frame-orbit-drop.mp4?v=1790980736835)。霓虹描框后相机绕着页面转动，全部组件一起下落，软影随之贴合。
- 镜头配方 · [页面瀑布墙 · page-waterfall-wall](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/page-waterfall-wall.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/page-waterfall-wall.mp4?v=1790980736843)。截图分列贴在后倾墙面上，对向差速滚动，镜头慢慢靠近。
- 镜头配方 · [魔术卡弹射 · magician-card-flourish](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/magician-card-flourish.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/magician-card-flourish.mp4?v=1790980736831)。星芒闪过后，卡片沿弧线急旋向镜头飞来，放大定住时闪过高光。
- 项目成片 · [video-talkcraft 宣传片 · narration-video promo](https://vincentwei1021.github.io/video-shotcraft/showcase.html#showcase-title-24) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-talkcraft-promo.mp4?v=1788281136318)。以环形卡阵起步，随后将八次卡片冲击和逐词字幕卡在配音节拍上。

### E12-01 · vibe-motion/skills · 循环三维照片墙

- 官方演示 · [循环三维照片墙 · VerticalTicker](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-3d-ticker/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-3d-ticker/assets/VerticalTicker.gif)。多列照片沿倾斜的立体墙面持续滚动，可为不同列设定方向与速度。

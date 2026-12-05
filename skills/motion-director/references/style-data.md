# 平面图形与数据动画

排行、K 线、数学推导、数据流、流程图、二维图形。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 平面图形与数据动画的设计规范与三个真实事例

**选用条件**　说明两个量如何比较、一个数值如何变化或一个步骤怎样导致下一步。

- **造型**　先定坐标域、单位和基准线；同一类别贯穿同一颜色与标识。数学变形保留共同顶点，流程图用有方向的连线。
- **动作**　先出现坐标，再让数据在同一映射下增长或重排；排序由稳定数据 ID 跟随。推导时保留前一步作为视觉参照。
- **返修**　原始数列、轴尺度、图元、标签、结论各自可调；计数器、柱高、游标由同一时间值计算。
- **验收**　起终值与来源相符，交叉换位时身份未交换；阅读文本后仍能辨认哪一项变大、哪一步改变了关系。

**在 Cutroom 试做**　用同一数据映射驱动数字与图元，核对终值。 读取 `references/graphics-entrances.md#G07`。

**真实事例**

- Lemo-Opuscar · 样片 · [数据叙事《一百个夏天》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/dataviz/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/dataviz.mp4)。将跨越百年的夏季气温逐笔画成图，用手写批注把注意力引向曲线变化。
- ManimGX · 数学动画 · [割线趋近切线 · What a derivative measures](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/derivative.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/derivative.gif)。用程序逐帧演示割线趋近切线，可从独立场景源码核对。
- Leaf · 剪辑与动效实验 · 作品片段 · [行情蜡烛图](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。红绿价格蜡烛依次出现，右侧的走势延伸。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L34 · 波普艺术 / Pop Art

**制作与验收**　用重复商品轮廓、平涂高对比色与网点形成系列，在重音换一项形式变量。保持原物轮廓以便看出重复中的差别。

**实片**　[波普艺术《同一根香蕉》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pop-art/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pop-art.mp4)。将香蕉排成复制品般的波普海报墙，用网点和换色对照单一品种与多样性。

### L38 · 装饰艺术 / Art Deco

**制作与验收**　以中心轴、阶梯轮廓、放射线和金属高光形成构图。先走几何骨架再点亮装饰，最后停住主体和标题。

**实片**　[装饰艺术《星光饭店的午夜》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/art-deco/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/art-deco.mp4)。用黑漆底、细金线和阶梯几何搭出饭店，让门童在午夜前送信。

### L39 · 象形运动图形 / Pictogram Motion

**制作与验收**　统一线宽和几何原件，让图标共享相似形状或枢轴；用关键姿态讲明动词，去掉标签后仍能辨认动作。

**实片**　[象形运动图形《被落下的伞》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pictogram-motion/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pictogram-motion.mp4)。用图标、方格和鼓点跟随一把遗失的黄伞，直至雨天里一排雨伞同时打开。

### L40 · 包豪斯几何 / Bauhaus Shapes

**制作与验收**　圆、线、矩形对应固定语义，以尺度或成组重复承载规律。位置、面积和数量只绑定有意表达的变量。

**实片**　[包豪斯几何《复利是怎么滚起来的》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/bauhaus-shapes/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/bauhaus-shapes.mp4)。把增长数量映射到圆、方与三角的面积和排列，用一张构成图比较复利与线性增长。

### L51 · 流水线图解 / Assembly-Line Diagram

**制作与验收**　用固定工位与同一在制品标识串起加工过程，先到站再变形；每次状态更新可追溯到一台机器。

**实片**　[流水线图解《拆解流水线》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/assembly-line-diagram/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/assembly-line-diagram.mp4)。把消化系统画成倒着运转的工厂，让一份三明治沿管道经过不同工位。

### L73 · 电路板 / Circuit Board

**制作与验收**　用连线与节点说明信号时延，脉冲沿路径走到端点后才驱动下一器件；同一电路的地线与方向标识稳定。

**实片**　[电路板《七毫秒》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/circuit-board/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/circuit-board.mp4)。将水坝到手机充电器的供电线路化为电路板，光点沿铜色走线标出能量的去向。

### L76 · 示波器数学 / Oscilloscope Math

**制作与验收**　固定原点、量程和扫描方向，同步绘制采样点与连续曲线；截取过冲等局部现象时保留基线。

**实片**　[示波器数学《吉布斯现象》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/oscilloscope-math/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/oscilloscope-math.mp4)。示波器上叠加旋转圆与波形，再放大方波转角解释吉布斯现象。

### L94 · 数据叙事 / Data Storytelling

**制作与验收**　定义变量、单位与样本范围，用同一尺度从个体累积到全貌；先让观众看到分布，再标出偏离与结论。

**实片**　[数据叙事《一百个夏天》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/dataviz/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/dataviz.mp4)。将跨越百年的夏季气温逐笔画成图，用手写批注把注意力引向曲线变化。

### L96 · 数据实物化 / Data Physicalization

**制作与验收**　让每个实体单元对应固定数据量，按同一方向堆叠或旋绕；增减数据时同时更新实体数量与刻度。

**实片**　[数据实物化《两条螺旋》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/data-physical/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/data-physical.mp4)。用可数的实体材料构成两条螺旋，把风电与太阳能装机规模的变化摆在同一表盘上。

### L97 · 地铁线路图 / Transit Map

**制作与验收**　以站点、线路和换乘符号交代连接关系，光点沿边移动且到站后才换线；保留地理示意与真实里程的区别。

**实片**　[地铁线路图《6 公里》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/transit-map/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/transit-map.mp4)。先画一小段轨道，再依时间延伸线路、增加站点，让网络增长保留在一张地图上。

### L99 · 小人模拟实验 / Blob Simulation

**制作与验收**　各个体保持稳定身份与规则，先展示初始分布再运行对比；以可复现的种子或预定序列让两种条件可比较。

**实片**　[小人模拟实验《跑得快，就更好吗？》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pip-simulation/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pip-simulation.mp4)。以抢豆子的植绒小人充当数据点，跟踪多代竞争，最后让它们自行排出统计分布。

### E01-01 · Bang Motion · 数字主角 至 平面矢量宣传

- 叙事指导 · [数字主角 · Living number](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L64)。一个大数字贯穿画面，每次数值变化带出新的业务情境。
- 渲染指导 · [平面与彩点 · Flat + titik warna](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L541)。不同大小的品牌色圆点围绕主体弹性散布。
- 渲染指导 · [纯色平面 · Flat solid](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L540)。以实心几何块与无阴影造型表达应用或信息图。
- 风格指导 · [粉彩弹性图形 · Pastel playful](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L87)。大圆形和粉彩层叠，形状像花瓣舒展并弹性回落。
- 风格示意图 · [平面矢量宣传 · Flat vector illustration](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/04-flat-vector.jpg)。扁平插画、手部造型与界面元素，以轻微回弹连接动作。

### E02-01 · Emil Kowalski Skills · 依次描线 至 跨千位的价格滚动

- 代码配方 · [依次描线 · Sequence: one draw after another](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L193)。让第二条路径在第一段描画完成后启动。
- 动效对照 · [跨千位的价格滚动 · pick-ui-library](https://aiforui.dev/skills/pick-ui-library#example)。从 996 跨到 1,008，观察数位、千分位和后缀如何随宽度一起变化。

### E03-01 · HyperFrames · Animated Bar Chart 至 Shared Axis Z

- 动效组件 · [Animated Bar Chart](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/animated-bar-chart) · [演示](https://hyperframes.heygen.com/catalog/components/animated-bar-chart)。官方场景 animated-bar-chart
- 动效组件 · [Chart Story](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/chart-story) · [演示](https://hyperframes.heygen.com/catalog/components/chart-story)。图表。可调 类型、Data、Labels、Emphasize
- 动效组件 · [Conic Progress Ring](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/conic-progress-ring) · [演示](https://hyperframes.heygen.com/catalog/components/conic-progress-ring)。可调 进度、Thickness、标签
- 动效组件 · [Count Up](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/count-up) · [演示](https://hyperframes.heygen.com/catalog/components/count-up)。数字滚动。可调 起点、终点、Prefix、Suffix
- 动效组件 · [Decline Chart](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/decline-chart) · [演示](https://hyperframes.heygen.com/catalog/components/decline-chart)。图表。可调 标签、Start value、End value
- 动效组件 · [Hairline Arc Gauge](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/mk-usage-arc) · [演示](https://hyperframes.heygen.com/catalog/components/mk-usage-arc)。极简。
- 动效组件 · [Logo Wall](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/logo-wall) · [演示](https://hyperframes.heygen.com/catalog/components/logo-wall)。评价展示、错时进场。可调 Rows、Columns、Stagger
- 动效组件 · [Number Wheel](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/number-wheel) · [演示](https://hyperframes.heygen.com/catalog/components/number-wheel)。数字滚动。可调 Spin、Spacing、Tone
- 动效组件 · [Shared Axis Y](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/shared-axis-y) · [演示](https://hyperframes.heygen.com/catalog/components/shared-axis-y)。字体排版。可调 方向、位移、Tone
- 动效组件 · [Shared Axis Z](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/shared-axis-z) · [演示](https://hyperframes.heygen.com/catalog/components/shared-axis-z)。字体排版。可调 方向、Depth、Tone

### E03-02 · HyperFrames · Star Rating Fill 至 Count-Up Stat Card

- 动效组件 · [Star Rating Fill](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/star-rating-fill) · [演示](https://hyperframes.heygen.com/catalog/components/star-rating-fill)。可调 Rating、Star count、Show value
- 动效组件 · [SVG Line Draw Loader](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/svg-line-draw-loader) · [演示](https://hyperframes.heygen.com/catalog/components/svg-line-draw-loader)。官方场景 svg-line-draw-loader
- 动效组件 · [Testimonial Proof Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/testimonial-proof-card) · [演示](https://hyperframes.heygen.com/catalog/components/testimonial-proof-card)。评价展示。可调 Quote、Name、Role、Company
- 动效组件 · [Three Orbiting Cards](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/three-orbiting-cards) · [演示](https://hyperframes.heygen.com/catalog/components/three-orbiting-cards)。官方场景 three-orbiting-cards
- 动效组件 · [Trust Strip](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/trust-strip) · [演示](https://hyperframes.heygen.com/catalog/components/trust-strip)。可调 Marks、Tone、Cues、强调色
- 场景范例 · [Decision Tree](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/decision-tree)。1920 × 1080 · 10 秒
- 场景范例 · [NYT Graph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/examples/nyt-graph)。1920 × 1080 · 15 秒
- 镜头模块 · [Bar Chart Race](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/bar-chart-race) · [演示](https://hyperframes.heygen.com/catalog/blocks/bar-chart-race)。图表。1920 × 1080 · 12 秒 · 可调 标题、副标题、Period labels (comma separated)、Series (one per line: Name: v1, v2, ...)
- 镜头模块 · [Cinemagraph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/cinemagraph) · [演示](https://hyperframes.heygen.com/catalog/blocks/cinemagraph)。循环。1920 × 1080 · 10 秒
- 镜头模块 · [Count-Up Stat Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-progress-stat) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-progress-stat)。统计、极简。1920 × 1080 · 7 秒

### E03-03 · HyperFrames · Data Chart 至 Week in Merges

- 镜头模块 · [Data Chart](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/data-chart) · [演示](https://hyperframes.heygen.com/catalog/blocks/data-chart)。图表。1920 × 1080 · 15 秒
- 镜头模块 · [Flowchart](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/flowchart) · [演示](https://hyperframes.heygen.com/catalog/blocks/flowchart)。1920 × 1080 · 12 秒
- 镜头模块 · [Flowchart Vertical](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/flowchart-vertical) · [演示](https://hyperframes.heygen.com/catalog/blocks/flowchart-vertical)。1440 × 2560 · 12 秒
- 镜头模块 · [Minimal Line Graph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-line-graph) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-line-graph)。图表、极简。1920 × 1080 · 7 秒
- 镜头模块 · [Specs Checklist](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/mk-specs-list) · [演示](https://hyperframes.heygen.com/catalog/blocks/mk-specs-list)。极简。1920 × 1080 · 8 秒
- 镜头模块 · [Week in Merges](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/week-in-merges) · [演示](https://hyperframes.heygen.com/catalog/blocks/week-in-merges)。图表。1080 × 1350 · 16 秒 · 可调 Eyebrow、标题、Period、Total

### E04-01 · HyperFrames Launches · Timeline editor launch

- 发布片 · [Timeline editor launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/timeline-launch) · [演示](https://hyperframes.dev/viewer/105200be-ebda-4209-a225-a2edf01cf1b7)。可查看独立发布片工程的分镜、场景或公开成片。

### E05-01 · Leaf · 剪辑与动效实验 · 同场景对照 至 黑胶与唱针

- 作品片段 · [同场景对照 · Motion Canvas 图形编排](https://x.com/aura_uniiiii/status/2126107363191234774) · [演示](https://video.twimg.com/amplify_video/2126106860717821952/vid/avc1/1920x1080/wvOXLEk1zhnyjKzF.mp4?tag=29)。同一个场景的四栏画法对比。复刻作者没有确认各栏实际使用的引擎。
- 作品片段 · [多色排行条](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。多条数值条按类别展开，标示相对长度。
- 作品片段 · [彩色音频频谱](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。左右排布的彩色频谱条随着时间起伏。
- 作品片段 · [行情蜡烛图](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。红绿价格蜡烛依次出现，右侧的走势延伸。
- 作品片段 · [黑胶与唱针](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。圆形唱片和唱针配合，形成循环的播放视觉。

### E06-01 · Lemo-Opuscar · 《百老汇旋律》 至 《烈火战车》

- 分镜 · [《百老汇旋律》 · 黑金银装饰艺术歌舞海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-2) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=17.917,21.250)（17.917–21.25 秒）。阶梯形舞台和金属话筒构成黑金海报，扩散的声波把歌舞表演带入有声片年代。
- 分镜 · [《乱世春秋》 · 慕夏新艺术装饰画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-6) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=29.583,32.083)（29.583–32.083 秒）。从奔马装饰带向下移到人物背后的钟面，用新艺术纹样组织跨年时刻。
- 分镜 · [《浮生若梦》 · WPA 丝网海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-11) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=42.083,44.583)（42.083–44.583 秒）。把拥挤的家庭客厅压平成多色丝网海报，套色边缘与人物动作共同构成画面。
- 分镜 · [《忠勇之家》 · 英国战时石印海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-15) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=56.250,58.750)（56.25–58.75 秒）。从残破教堂中殿看向唱诗人群，用有限套色石印和穿过屋顶的光切开构图。
- 分镜 · [《戏王之王》 · Strobridge 马戏团彩色石印](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-25) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=83.750,86.250)（83.75–86.25 秒）。把马戏团三个表演圈压进彩色石印海报，镜头再沿大帐篷寻找空中表演。
- 分镜 · [《金粉世界》 · 罗特列克美好年代石印](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-31) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=98.750,101.250)（98.75–101.25 秒）。将马克西姆餐厅的入场做成彩色石印，大片平涂与喷溅墨点刻画围观者。
- 分镜 · [《桃色公寓》 · Saul Bass 线条片头 · 黑白](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-33) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=106.250,108.750)（106.25–108.75 秒）。白线从黑底滑入，一点透视的办公室随天花灯逐排亮起，视线一路进到大厅深处。
- 分镜 · [《午夜牛郎》 · 沃霍尔照片丝网 · Double Elvis](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-42) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=131.250,133.750)（131.25–133.75 秒）。将过街人物与出租车转化为重复的彩色丝网图像，让黑色照片网点略偏离底色。
- 分镜 · [《巴顿将军》 · 二战战争债券石印海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-43) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=133.750,136.250)（133.75–136.25 秒）。从占满画面的旗面条纹拉远，才看见下方讲台与将军，形成战争债券海报的尺度反差。
- 分镜 · [《烈火战车》 · 1924 巴黎奥运石印海报](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-54) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=166.250,168.750)（166.25–168.75 秒）。用正面长焦迎接海边的跑者，让人物像四色奥运海报中的运动员一样跑进画面。

### E06-02 · Lemo-Opuscar · 《雨人》 至 20000 星

- 分镜 · [《雨人》 · 80 年代喷枪插画 + 雷蒙的计数](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-61) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=183.750,186.250)（183.75–186.25 秒）。从俯拍的牙签堆起步，将识别圈、滚动数字与光滑喷枪色面叠合，表现角色的计数视角。
- 感谢片 · [20000 星 · 两万块骨牌](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars20000) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars20000.mp4)。在工作台上按点星顺序排下两万块带日期的骨牌，落下和分岔的路线最终拼成致谢字样。

### E07-01 · ManimGX · 一元二次方程配方 至 沿圆周走出欧拉恒等式

- 数学动画 · [一元二次方程配方 · The quadratic formula](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/quadratic_formula.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/quadratic_formula.gif)。用程序逐帧演示一元二次方程配方，可从独立场景源码核对。
- 数学动画 · [乘法在圆周上的连线 · Times tables on a circle](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/times_tables.py)。用程序逐帧演示乘法在圆周上的连线，可从独立场景源码核对。
- 数学动画 · [傅里叶轮转画出圆周率 · Circles draw π](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/fourier_pi.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/fourier_pi.gif)。用程序逐帧演示傅里叶轮转画出圆周率，可从独立场景源码核对。
- 数学动画 · [割线趋近切线 · What a derivative measures](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/derivative.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/derivative.gif)。用程序逐帧演示割线趋近切线，可从独立场景源码核对。
- 数学动画 · [单位圆画出正弦与余弦 · A circle draws sine and cosine](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/unit_circle.py)。用程序逐帧演示单位圆画出正弦与余弦，可从独立场景源码核对。
- 数学动画 · [噪声扩散为单词 · Noise into a word](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/score_diffusion.py)。用程序逐帧演示噪声扩散为单词，可从独立场景源码核对。
- 数学动画 · [展开圆环求圆面积 · Unrolling a circle](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/circle_area.py)。用程序逐帧演示展开圆环求圆面积，可从独立场景源码核对。
- 数学动画 · [希尔伯特曲线 · Hilbert's space-filling curve](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/hilbert_curve.py)。用程序逐帧演示希尔伯特曲线，可从独立场景源码核对。
- 数学动画 · [拼图证明勾股定理 · Pythagoras by rearrangement](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/pythagoras.py)。用程序逐帧演示拼图证明勾股定理，可从独立场景源码核对。
- 数学动画 · [沿圆周走出欧拉恒等式 · Euler's identity as a walk](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/euler_identity.py)。用程序逐帧演示沿圆周走出欧拉恒等式，可从独立场景源码核对。

### E07-02 · ManimGX · 泰勒多项式逼近正弦 至 黎曼和逼近积分

- 数学动画 · [泰勒多项式逼近正弦 · Polynomials become the sine](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/taylor_series.py)。用程序逐帧演示泰勒多项式逼近正弦，可从独立场景源码核对。
- 数学动画 · [相控阵波束转向 · Steering a beam with phase](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/phased_array.py)。用程序逐帧演示相控阵波束转向，可从独立场景源码核对。
- 数学动画 · [碰撞方块求圆周率 · Two blocks count π](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/colliding_blocks.py)。用程序逐帧演示碰撞方块求圆周率，可从独立场景源码核对。
- 数学动画 · [神经网络解开螺旋 · A network untangles spirals](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/neural_untangle.py)。用程序逐帧演示神经网络解开螺旋，可从独立场景源码核对。
- 数学动画 · [素数螺旋 · Prime spirals](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/prime_spirals.py)。用程序逐帧演示素数螺旋，可从独立场景源码核对。
- 数学动画 · [高尔顿钉板 · A Galton board](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/galton_board.py)。用程序逐帧演示高尔顿钉板，可从独立场景源码核对。
- 数学动画 · [黎曼和逼近积分 · Rectangles become an integral](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/riemann_sums.py)。用程序逐帧演示黎曼和逼近积分，可从独立场景源码核对。

### E08-01 · Motion Canvas · 游戏素材能否用代码表示？

- 样片 · [游戏素材能否用代码表示？](https://github.com/motion-canvas/examples/tree/master/examples/asset-code) · [演示](https://youtu.be/s1ZQnS_tOg0)。结合网格、着色节点、编辑器和动画状态机的可视化，拆解游戏素材与代码之间的关系。

### E09-01 · OpenMotion / Open Design · Black Friday | Animograp 至 A partnership in deep bl

- 参考片 · [Black Friday | Animography — Typeface Sale Color Cuts](https://open-design.ai/templates/black-friday-animography-typeface-sale-color-cuts-motion-design/) · [演示](https://r.open-design.ai/files/56ab1d647aab7c70df3ed9180fac524cd9057b9bd1e7da5eab9d88d2d8155a40)。Animography · Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Glitch Graphics and Electronics Cards](https://open-design.ai/templates/black-friday-glitch-graphics-and-electronics-cards-motion-design/) · [演示](https://r.open-design.ai/files/2e0a21dd66fe8464e25bb68cade6885cc28d066cc64441f88ad305fe46f01bf9)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Connected customer worlds](https://open-design.ai/templates/connected-customer-worlds-motion-design/) · [演示](https://r.open-design.ai/files/7b78120eb892478df774f72e16c66c366cdccba3db6deafa0a0d0c6417ede8e5)。Twilio · 品牌 Promotion、Concept 知识讲解 · 界面动画、图形动画
- 参考片 · [From constrained to open creation](https://open-design.ai/templates/from-constrained-to-open-creation-motion-design/) · [演示](https://r.open-design.ai/files/1f97e91a24a49207206e78867bd53e6c2fb8b455589dc8b690ac3d677e53f156)。Webflow · 品牌 Promotion · 界面动画、图形动画、三维动画
- 模板 · [A character presents a payment card](https://open-design.ai/templates/a-character-presents-a-payment-card-motion-design/) · [演示](https://r.open-design.ai/files/e245c08ac63d257315c1c81a1f9a60c84f713a888ec34fded15363b15db2a573)。xAI / Grok · 品牌 Promotion · 界面动画、图形动画、三维动画
- 模板 · [A computing scene dissolves into an emblem](https://open-design.ai/templates/a-computing-scene-dissolves-into-an-emblem-motion-design/) · [演示](https://r.open-design.ai/files/606fce396e573f6d7e4103a0b56c185e73536f08656fa5593c894181d738ad8d)。Nous Research · 片头与背景 · 界面动画、图形动画、三维动画
- 模板 · [A financial partnership identity](https://open-design.ai/templates/a-financial-partnership-identity-motion-design/) · [演示](https://r.open-design.ai/files/96dddbd015570067c22186a38063f3601c5136efc692f949bc6d39bf53d70288)。xAI / Grok · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [A growing stack of characters](https://open-design.ai/templates/a-growing-stack-of-characters-motion-design/) · [演示](https://r.open-design.ai/files/9c3264d7ed04fe9591ee5a5785e8aec0cb11172d6f79dbed1c5502d7fd6fc1b6)。xAI / Grok · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [A paper geometry system for knowledge work](https://open-design.ai/templates/a-paper-geometry-system-for-knowledge-work-motion-design/) · [演示](https://r.open-design.ai/files/45576b4354fd8dba80ddb104981486033fc63cc07fa7785400517e85394d6483)。Harvey · 产品发布 · 界面动画、图形动画
- 模板 · [A partnership in deep blue](https://open-design.ai/templates/a-partnership-in-deep-blue-motion-design/) · [演示](https://r.open-design.ai/files/005a6c11c8526dbde5c17b75e47d53f378d5c0b1afb6ac7b42e59d3180a63ef0)。xAI / Grok · 品牌 Promotion、片头与背景 · 图形动画

### E09-02 · OpenMotion / Open Design · A partnership on flowing 至 Creative Cloud

- 模板 · [A partnership on flowing color](https://open-design.ai/templates/a-partnership-on-flowing-color-motion-design/) · [演示](https://r.open-design.ai/files/1f6be9ceea93c302d3c73fafd47f4a805e0a6ed4b504afb420490872be8387ce)。xAI / Grok · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [A wireframe tunnel introduces a partnership](https://open-design.ai/templates/a-wireframe-tunnel-introduces-a-partnership-motion-design/) · [演示](https://r.open-design.ai/files/47781eae9ec0b8d71c67dae823b2006268d37904d30c00ce44656671bb321d6d)。Nous Research · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [An editable photo-mosaic numeral](https://open-design.ai/templates/an-editable-photo-mosaic-numeral-motion-design/) · [演示](https://r.open-design.ai/files/b0349782699a8ab77adf28e6feb61cf2c75d4f61f0d0bc47dd39c7255965a995)。Google · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [An evolving web network](https://open-design.ai/templates/an-evolving-web-network-motion-design/) · [演示](https://r.open-design.ai/files/489bc8aba5a363dde6408adb5296238277a82af5694327d92a5cf240e85cfec3)。Parallel Web Systems · Concept 知识讲解 · 图形动画
- 模板 · [An information field focuses into research](https://open-design.ai/templates/an-information-field-focuses-into-research-motion-design/) · [演示](https://r.open-design.ai/files/eeca4bed8a9ec27dd9bb1ac5416a8ddaa6e5eaa10a0ac0e7561291cf079ee173)。Harvey · 品牌 Promotion、片头与背景 · 界面动画、图形动画
- 模板 · [Bluevine — bluevine](https://open-design.ai/templates/bluevine-bluevine-motion-design/) · [演示](https://r.open-design.ai/files/41d4886b1c232a978ed95b33800fa7495211474221e6faa472a4f6eb46648071)。Bluevine · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Cashback offer mechanics](https://open-design.ai/templates/cashback-offer-mechanics-motion-design/) · [演示](https://r.open-design.ai/files/54d1c1f345cec22a6786e43e172e7d9bb67ef49f1887c76cbb1183146dc1529b)。Higgsfield · Promotional Ads · 界面动画、图形动画、三维动画
- 模板 · [Cloudera — Your journey to enterprise AI](https://open-design.ai/templates/cloudera-your-journey-to-enterprise-ai-motion-design/) · [演示](https://r.open-design.ai/files/90135d3c42e296889f5e573e3745b2ee534617114dd98ed515ba064791134b79)。Cloudera · Concept 知识讲解 · 图形动画
- 模板 · [Continuous symbol morphing](https://open-design.ai/templates/continuous-symbol-morphing-motion-design/) · [演示](https://r.open-design.ai/files/c760b04fcf65655c3c81dd85470708619e1873dfbc2353db84495b77a8a019e4)。Modyfi · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Creative Cloud](https://open-design.ai/templates/creative-cloud-motion-design/) · [演示](https://r.open-design.ai/files/e8d62e79d54c2c12b002b0556fa67380064055e76faa16b6966eb9877a3b1c4b)。Adobe · 品牌 Promotion、片头与背景 · 界面动画、图形动画

### E09-03 · OpenMotion / Open Design · Creative Variations 至 Linear — Loops

- 模板 · [Creative Variations](https://open-design.ai/templates/creative-variations-motion-design/) · [演示](https://r.open-design.ai/files/694d5f50a6d840421925905eef72411af99a9e151cb932c1a53ba5f71a7d710d)。Adobe · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Cyera — Secure the unknown](https://open-design.ai/templates/cyera-secure-the-unknown-motion-design/) · [演示](https://r.open-design.ai/files/038e15a103a0d37cef63702b36c378026b4b4b3290766655589a873b592bd0fa)。Cyera · 品牌 Promotion、片头与背景 · 界面动画、图形动画、三维动画
- 模板 · [Figma — Figma in Weave](https://open-design.ai/templates/figma-figma-in-weave-motion-design/) · [演示](https://r.open-design.ai/files/35c377d3f194ab8238623e8f3359262611a5e38692d9467d754d93fd2a5509c3)。Figma · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Figma — Make-a-thon](https://open-design.ai/templates/figma-make-a-thon-motion-design/) · [演示](https://r.open-design.ai/files/5c53d311ae15f8c37ba2ad02f8630470755f6ffc7d40e2731d5a37da7ca16bf6)。Figma · Promotional Ads · 图形动画
- 模板 · [From individuals to interactions](https://open-design.ai/templates/from-individuals-to-interactions-motion-design/) · [演示](https://r.open-design.ai/files/1e39b0848e994ad1a9609d0462abbb0e8bc36117e497d93af6620100f1f36c17)。Humans& · Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Full-frame pattern cycles](https://open-design.ai/templates/full-frame-pattern-cycles-motion-design/) · [演示](https://r.open-design.ai/files/2475f39d3ce8870ba80d8926f559eb8b3049fb5ff8de8573077bcc4a865e3eee)。Miro · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Gather scattered agents](https://open-design.ai/templates/gather-scattered-agents-motion-design/) · [演示](https://r.open-design.ai/files/024230860794d2e9a1b3de3d3ca7c26b99097128a151f3248885c46f1c72631c)。Anthropic · Feature Overview · 界面动画、图形动画
- 模板 · [Graphic Cloud](https://open-design.ai/templates/graphic-cloud-motion-design/) · [演示](https://r.open-design.ai/files/a726a68f8942d84c0ede1328b9d6e05c65659b0287e5ceb860475ec43da089dc)。Adobe · 品牌 Promotion、片头与背景 · 界面动画、图形动画、三维动画
- 模板 · [Linear — Loops](https://open-design.ai/templates/linear-loops-motion-b852576e-fa72-453e-aae4-209a7a24a42d-motion-design/) · [演示](https://r.open-design.ai/files/c419f12c6e2e339f8490ebf885db92282b2c7cdbd9e427fba4e00c0e51de0223)。Linear · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Linear — Loops](https://open-design.ai/templates/linear-loops-motion-27b3a44f-5c17-4bea-83f0-5e92e0ad20d9-motion-design/) · [演示](https://r.open-design.ai/files/23e8c4b0ae656e84c7b2f55ce41a94a18bc3b4da287ced6f0c0f8f15e7a98fd3)。Linear · Feature Overview、Concept 知识讲解 · 界面动画、图形动画

### E09-04 · OpenMotion / Open Design · Linear — Product develop 至 Perplexity — Introducing

- 模板 · [Linear — Product development system](https://open-design.ai/templates/linear-product-development-system-motion-design/) · [演示](https://r.open-design.ai/files/f4aa9ceb85de202dc3b790e74fb16fed8fa23d3d12fec1bcffd287e60f32bf97)。Linear · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Mathematics as evolving geometry](https://open-design.ai/templates/mathematics-as-evolving-geometry-motion-design/) · [演示](https://r.open-design.ai/files/56a8ccd856a2d879496863e996b372d8d909a6b1e8b7f431694f17699642fd18)。OpenAI · Concept 知识讲解 · 图形动画
- 模板 · [Missed call to assistant response](https://open-design.ai/templates/missed-call-to-assistant-response-motion-design/) · [演示](https://r.open-design.ai/files/b1796ce905e7efc93d012378eec38413cc859e5b1a7b8459b960a624fc285624)。ElevenLabs · 产品发布 · 界面动画、图形动画
- 模板 · [Multi-model API network](https://open-design.ai/templates/multi-model-api-network-motion-design/) · [演示](https://r.open-design.ai/files/cffa4025c7cc71da6597b66e85668cc82f0c651e2c45025f293435d592804442)。Higgsfield · 品牌 Promotion、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Notion — Any tool. Any agent.](https://open-design.ai/templates/notion-any-tool-any-agent-motion-design/) · [演示](https://r.open-design.ai/files/d3d71eff412d758b31a8733a2673a65dd5efec876b281e5904c07d785c7c2de0)。Notion · 品牌 Promotion · 图形动画
- 模板 · [Notion — Custom Agents](https://open-design.ai/templates/notion-custom-agents-motion-design/) · [演示](https://r.open-design.ai/files/c4db69c7dd0fb50904c05ce774c6d7693e71495dc77c7a12668ebfd521741973)。任务从有序变为拥挤，Agent 接手后重新分工，前后两种画面形成对照。 Notion · 产品发布 · 界面动画、图形动画
- 模板 · [One grid, changing worlds](https://open-design.ai/templates/one-grid-changing-worlds-motion-design/) · [演示](https://r.open-design.ai/files/2546cb66338ac4ac7b4460124d1b7039b9f5f040eb47469f789c59cff359a480)。Uniqode · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Organic Cloud](https://open-design.ai/templates/organic-cloud-motion-design/) · [演示](https://r.open-design.ai/files/9ff4e0be35425397f384d9ab31e733e18e2a4201c54292b21884277ff3d464ba)。Adobe · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [Outlined effect modules](https://open-design.ai/templates/outlined-effect-modules-motion-design/) · [演示](https://r.open-design.ai/files/2ec98a47519f23d41f3d355047dc1762b4d87900f566d192441db5e04e6333d0)。Modyfi · 品牌 Promotion、片头与背景 · 界面动画、图形动画
- 模板 · [Perplexity — Introducing hybrid](https://open-design.ai/templates/perplexity-introducing-hybrid-motion-design/) · [演示](https://r.open-design.ai/files/c3deca7aedbd0307ab289aecff19f353e77507b0940f237863965e5af33b9072)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画、图形动画

### E09-05 · OpenMotion / Open Design · Perplexity — Portable Co 至 Search categories in a p

- 模板 · [Perplexity — Portable Computer](https://open-design.ai/templates/perplexity-portable-computer-motion-5f7ad673-4895-4464-86d2-d08d875281b6-motion-design/) · [演示](https://r.open-design.ai/files/1827b9807948a93b6819f5a34ce29355e1e2bf2ae7dfdf60d0833184164c6bde)。Perplexity · 品牌 Promotion、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Perplexity — Portable Computer](https://open-design.ai/templates/perplexity-portable-computer-motion-74842385-a951-4617-aa23-67d4cbf57f22-motion-design/) · [演示](https://r.open-design.ai/files/c1e22b067b4c8082925d1c7a5e6503e8eefb80021a6d32d174103a06bb9d868f)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Playful Cloud](https://open-design.ai/templates/playful-cloud-motion-design/) · [演示](https://r.open-design.ai/files/e44f8757f28a1da1641c80d8f1d3bd7351b3d154fa0a463f7230e7b2deacdccb)。Adobe · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [Radial identity burst](https://open-design.ai/templates/radial-identity-burst-motion-design/) · [演示](https://r.open-design.ai/files/5c4806b28d5c8cc81b1bd85599fecf12880a513343a37adf23672c0a93e43f06)。GitHub · 产品发布、片头与背景 · 图形动画、三维动画
- 模板 · [Recursive agent orchestration](https://open-design.ai/templates/recursive-agent-orchestration-motion-design/) · [演示](https://r.open-design.ai/files/5f212564e72de4309e2b41ea07de70bf5aeab93cc152eaca7983897fe1b68eae)。Cursor · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Regional odds exploration](https://open-design.ai/templates/regional-odds-exploration-motion-design/) · [演示](https://r.open-design.ai/files/9dddfb10140409fa14a0343a203cde31b0767d77efad9b24be04b702e8f991af)。Polymarket · Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Revolut — EURR](https://open-design.ai/templates/revolut-eurr-motion-design/) · [演示](https://r.open-design.ai/files/210657433048d1c3cc43f2af4404593ac5233c3f5f4b4f3ee691f10b6b0d2bba)。Revolut · 产品发布、片头与背景 · 图形动画、三维动画
- 模板 · [Salsa through instruments and dance](https://open-design.ai/templates/salsa-through-instruments-and-dance-motion-design/) · [演示](https://r.open-design.ai/files/befcf97dbe47e47f5ad26d4c0f085526182f26ead85bb2eb88a2d205337d3b04)。Google · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Search across people, places and things](https://open-design.ai/templates/search-across-people-places-and-things-motion-design/) · [演示](https://r.open-design.ai/files/d0b9d8ab821b37b82395a431f0a25a199577f41f80d344e7d400f70edf1ddd75)。Google · 品牌 Promotion、片头与背景 · 图形动画
- 模板 · [Search categories in a point cloud](https://open-design.ai/templates/search-categories-in-a-point-cloud-motion-design/) · [演示](https://r.open-design.ai/files/e46c94494bd7af2773cbb9b87313d371d6d14059984ab21cc157b59aeb15074a)。Google · 品牌 Promotion、片头与背景 · 图形动画

### E09-06 · OpenMotion / Open Design · Suki — Presence is power 至 Zapier — OFF → ON

- 模板 · [Suki — Presence is powerful](https://open-design.ai/templates/suki-presence-is-powerful-motion-design/) · [演示](https://r.open-design.ai/files/798c812b3397cd139e86dccbcf50325685758723b8de8867a68d131d0fd76235)。Suki · 品牌 Promotion · 图形动画、实拍剪辑
- 模板 · [The web becomes structured input](https://open-design.ai/templates/the-web-becomes-structured-input-motion-design/) · [演示](https://r.open-design.ai/files/d22f2399dc8bd94320bea44bc81536f5ebdedb4e5da3f8dad2ff09783b5b7b2b)。Firecrawl · Feature Overview、Concept 知识讲解 · 界面动画、图形动画
- 模板 · [Three-form orbital loop](https://open-design.ai/templates/three-form-orbital-loop-motion-design/) · [演示](https://r.open-design.ai/files/31fb7c00b7856c10b917f3568b3e60305fb4c4ba1f54a165668fd87f5c21f39f)。GitHub · 品牌 Promotion、片头与背景 · 图形动画、三维动画
- 模板 · [Uber — PLAN ON A GOOD TIME](https://open-design.ai/templates/uber-plan-on-a-good-time-motion-design/) · [演示](https://r.open-design.ai/files/e59c60edad9a59a7cf15375fc50ca40a643693485b2cfa8378b26aba51156ccc)。Uber · 品牌 Promotion、产品展示、片头与背景 · 图形动画
- 模板 · [Uber — Refill your wallet](https://open-design.ai/templates/uber-refill-your-wallet-motion-design/) · [演示](https://r.open-design.ai/files/fcff1c0a0553f946e3631c0845f9d64dfb012808043396e9cb3f65024647517b)。Uber · Concept 知识讲解 · 图形动画
- 模板 · [Zapier — OFF → ON](https://open-design.ai/templates/zapier-off-on-motion-design/) · [演示](https://r.open-design.ai/files/9a63848391b18be4483bfe20671ad0ab4a178be302e80e168fb094fddc099b8a)。Zapier · Feature Overview、Concept 知识讲解 · 界面动画、图形动画

### E10-01 · RAEA · 小球 至 色带

- 源码案例 · [小球 · plugins/ball](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/plugins/ball.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [彩旗 · objects/bunting](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/objects/bunting.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [数据卡 · parts/brand/statcard](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/statcard.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [标志组合 · parts/brand/lockup](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/lockup.tsx)。组合品牌标志与文字。
- 源码案例 · [游戏形状 · games/shapes](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/games/shapes.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [色带 · parts/reel/band](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/reel/band.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E11-01 · React Bits · Center Flow 至 Dot Grid

- Pro 组件 · [Center Flow · Pro](https://pro.reactbits.dev/docs/components/center-flow) · [演示](https://reactbits.dev/rbp/showcase/components/center-flow.webp)。脉冲从中心沿连接线流向外围节点。
- Pro 组件 · [Instrument Dial · Pro](https://pro.reactbits.dev/docs/components/instrument-dial) · [演示](https://reactbits.dev/rbp/showcase/components/instrument-dial.webp)。数据指针沿细刻度表盘扫入目标位置。
- Pro 组件 · [Particle Chart · Pro](https://pro.reactbits.dev/docs/components/particle-chart) · [演示](https://reactbits.dev/rbp/showcase/components/particle-chart.webp)。沙粒倒入玻璃管并在柱间流动，构成柱状图。
- Pro 组件 · [Pipeline · Pro](https://pro.reactbits.dev/docs/components/pipeline) · [演示](https://reactbits.dev/rbp/showcase/components/pipeline.webp)。数据沿工作流图的连线传递，步骤逐个启动。
- Pro 组件 · [Simple Graph · Pro](https://pro.reactbits.dev/docs/components/simple-graph) · [演示](https://reactbits.dev/rbp/showcase/components/simple-graph.webp)。折线以平滑运动展示数据变化。
- Pro 组件 · [Waveform Player · Pro](https://pro.reactbits.dev/docs/components/waveform-player) · [演示](https://reactbits.dev/rbp/showcase/components/waveform-player.webp)。拖动波形即可跳转到对应音频位置。
- 组件 · [Comet Dial](https://reactbits.dev/micro/comet-dial) · [演示](https://reactbits.dev/assets/video/cometdial.mp4)。环形刻度盘按角度拨动，发光指示点拖出彗尾。
- 组件 · [Count Up](https://reactbits.dev/text-animations/count-up) · [演示](https://reactbits.dev/assets/video/countup.mp4)。数值从起点滚增至目标，保留指定的小数位和格式。
- 组件 · [Counter](https://reactbits.dev/components/counter) · [演示](https://reactbits.dev/assets/video/counter.mp4)。数字像里程表逐位滚动，并处理分隔符和货币格式。
- 组件 · [Dot Grid](https://reactbits.dev/backgrounds/dot-grid) · [演示](https://reactbits.dev/assets/video/dotgrid.mp4)。点阵跟随指针弹性偏移，点击产生震荡波。

### E11-02 · React Bits · Magnet Lines 至 Slosh Gauge

- 组件 · [Magnet Lines](https://reactbits.dev/backgrounds/magnet-lines) · [演示](https://reactbits.dev/assets/video/magnetlines.mp4)。磁性短线随指针转向，点击后依次旋转。
- 组件 · [Shape Grid](https://reactbits.dev/backgrounds/shape-grid) · [演示](https://reactbits.dev/assets/video/squares.mp4)。几何网格倾斜漂移，指针经过时点亮并留下彩色拖尾。
- 组件 · [Shape Waves](https://reactbits.dev/backgrounds/shape-waves) · [演示](https://reactbits.dev/assets/video/shapewaves.mp4)。三角、圆与方形沿行进的波峰变亮、放大。
- 组件 · [Slosh Gauge](https://reactbits.dev/micro/slosh-gauge) · [演示](https://reactbits.dev/assets/video/sloshgauge.mp4)。仪表内的液体追随数值倾斜，到达满值时溅起。

### E12-01 · Remotion · 八节电池主动均衡图解 至 随放克音乐跳动的频谱

- 样片 · [八节电池主动均衡图解](https://www.remotion.dev/prompts/bms-active-cell-balancing-animation-8s1p-pack-with-energy-flow-visualization)。排列电芯，标出能量在不同电芯之间传递的方向，展示电池管理系统的均衡过程。
- 样片 · [火箭发射轨迹时间线](https://www.remotion.dev/prompts/rocket-launches-timeline)。按时间顺序绘制发射弧线，旧轨迹渐隐，连续呈现各次发射。
- 样片 · [电子游戏销量的三维高塔榜](https://www.remotion.dev/prompts/threejs-top-20-games-sold-ranking-1)。将前二十名游戏的销量映射成塔身高度，镜头沿排名和数据标签移动。
- 样片 · [销售额与转化率组合图](https://www.remotion.dev/prompts/bar-line-chart-combined)。月销售额的柱形从基线升起，叠加转化率折线，在同一画面内比较两组指标。
- 样片 · [随放克音乐跳动的频谱](https://www.remotion.dev/prompts/audio-spectrum-visualizer)。让一排渐变色频带随音乐的低、中、高频变化，在黑底上同时读出频率与节拍。

### E13-01 · Tone.js · 五个音符与面板高亮同步 至 频谱与时域波形并列显示

- 交互演示 · [五个音符与面板高亮同步](https://tonejs.github.io/examples/animationSync.html)。五个音符轮流触发合成器，面板上的对应格在音符响起时短暂点亮。
- 交互演示 · [输入电平可视化](https://tonejs.github.io/examples/meter.html)。读取输入信号的分贝值，让表头随声音强弱变化。
- 交互演示 · [音量包络驱动几何形变](https://tonejs.github.io/examples/funkyShape.html)。让低音和高音的包络驱动圆与方块的尺寸，将同一段乐句画成几何运动。
- 交互演示 · [频谱与时域波形并列显示](https://tonejs.github.io/examples/analysis.html)。演奏声音后同时观察频域幅度和时域波形，比较同一段声音的两种图示。

### E14-01 · Transitions.dev · 网点生成图像 至 Spinning counter

- 交互示例 · [网点生成图像 · Image](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/05-image.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-editorial.html)。先画明暗草稿，再逐层生成网纹、彩色点阵与完整照片。
- 代码配方 · [Donut chart](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-dev/35-donut-chart.md)。环图中的扇区从旧的占比连续变形成新的占比，保持圆角与间隙。
- 转场 · [Matrix dot loader](https://transitions.dev/transitions/matrix-dot-loader/) · [演示](https://transitions.dev/detail.html?t=matrix-dot-loader)。十六点矩阵切换四种脉冲图案。
- 转场 · [Number pop-in](https://transitions.dev/transitions/number-pop-in/) · [演示](https://transitions.dev/detail.html?t=number-pop-in)。数位绕三维滚筒滚动，停在新值时略有回弹。
- 转场 · [Number subtle change](https://transitions.dev/transitions/number-subtle-change/) · [演示](https://transitions.dev/detail.html?t=number-subtle-change)。只在发生变化的数位上交叉淡化。
- 转场 · [Spinning counter](https://transitions.dev/transitions/spinning-counter/) · [演示](https://transitions.dev/detail.html?t=spinning-counter)。各位数字在三维滚筒上滚至目标值。

### E15-01 · Video ShotCraft · 分环生长染色 至 轮廓变形

- 归档镜头 · [分环生长染色 · avatar-grid-radial-build-colorize](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/avatar-grid-radial-build-colorize/AvatarGridRadialBuildColorize.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/avatar-grid-radial-build-colorize.mp4)。头像网格从中心一圈圈长出，随后挑出部分格子染色，标记异常。
- 归档镜头 · [原型变形 · morph-from-primitive](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/morph-from-primitive/MorphFromPrimitive.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/morph-from-primitive.mp4)。圆形略作蓄力，再连续改写轮廓变成圆角卡片，内容随之显现。
- 归档镜头 · [双侧礼炮 · confetti-crossfire](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/particle-celebrate-hits/ConfettiCrossfire.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/confetti-crossfire.mp4)。两侧彩纸同时朝中心喷射，交叉飞过后翻转落下。
- 归档镜头 · [循环玻璃节点接管 · cycle-glass-node-morph](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/cycle-glass-node-morph/CycleGlassNodeMorph.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/cycle-glass-node-morph.mp4)。主体缩入循环图，弧线标签由玻璃节点取代，再添加状态标记。
- 归档镜头 · [数字冲刺纸屑 · counter-confetti](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/counter-confetti/CounterConfetti.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/counter-confetti.mp4)。大号计数器冲到终值，两边的彩纸与冲击环同步爆开。
- 归档镜头 · [数字跳动溅火 · counter-tick-sparks](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/particle-celebrate-hits/CounterTickSparks.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/counter-tick-sparks.mp4)。每次计数跳字都带出短促火星，末次读数用更强的粒子爆发收尾。
- 归档镜头 · [斜纹变实柱 · hatch-depth](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/hatch-depth/HatchDepth.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/hatch-depth.mp4)。斜纹占位条先伸长，随后填入实色并弹出数值，转成真正的柱图。
- 归档镜头 · [环图收束标注 · ring-diagram-annotation-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/ring-diagram-annotation-reveal/RingDiagramAnnotationReveal.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/ring-diagram-annotation-reveal.mp4)。将全屏内容缩进环图，补上向心箭头，再移向左侧为注释让位。
- 归档镜头 · [粒子落砂成柱 · particle-sand-fill](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/particle-sand-fill/ParticleSandFill.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/particle-sand-fill.mp4)。方点如沙粒落下并堆成柱状图，填满后凝成色块并标出数值。
- 归档镜头 · [轮廓变形 · svg-shape-morph](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/svg-shape-morph/SvgShapeMorph.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/svg-shape-morph.mp4)。一条闭合轮廓连续插值成另一种形状，同时轻微旋转并变色。

### E15-02 · Video ShotCraft · 里程表数字滚动 至 曲线汇流吞并

- 归档镜头 · [里程表数字滚动 · odometer-digit-roll](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/data/odometer-digit-roll/OdometerDigitRoll.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/odometer-digit-roll.mp4)。各个数位像里程表分别转动、分别停稳，再用整体脉冲确认数字。
- 归档镜头 · [频谱变形界面 · spectrum-morph-ui](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/spectrum-morph-ui/SpectrumMorphUi.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/spectrum-morph-ui.mp4)。标题下划线裂成可跳动的频谱条，过两个乐句后合回直线。
- 演示 · [七步制作流程 · README Workflow](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/videos/readme-workflow/README.md) · [演示](https://raw.githubusercontent.com/Vincentwei1021/video-shotcraft/4f1fa2d735fae349f40500d9b77d4d478cc56609/assets/readme/workflow.gif)。七个制作阶段沿一条步骤轨道依次推进，是项目 README 的可编辑横幅动画。
- 镜头配方 · [图标收束落位 · logo-shrink-wordmark-lockup](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/logo-shrink-wordmark-lockup.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/logo-shrink-wordmark-lockup.mp4?v=1790980736830)。巨环收成中心小图标，图标向左让位，品牌字母逐个落位。
- 镜头配方 · [图标点阵翻色 · icon-field-colorize](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/icon-field-colorize.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/icon-field-colorize.mp4?v=1790980736818)。一墙灰色小图标铺满画面，品牌色像波纹一样扫过并翻亮图标。
- 镜头配方 · [图标翻扁绽放 · icon-flip-bloom](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/ui-to-brand-morph.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/icon-flip-bloom.mp4?v=1790980736903)。图标晃动、侧翻压成细线，在最窄处换成新标志，再展开定版。
- 镜头配方 · [坐标轴爆表重标 · axis-rescale-shock](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/chart-live-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/axis-rescale-shock.mp4?v=1790980736787)。折线冲出上限后，图表重设刻度、网格和原曲线的高度。
- 镜头配方 · [数值梯度铺开 · value-stagger-gradient](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/value-stagger-gradient.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/value-stagger-gradient.mp4?v=1790980736905)。一排柱子的高度、颜色和清晰度逐项变化；第二拍从中心向两侧传开脉冲。
- 镜头配方 · [时间线穿行 · timeline-travel](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/timeline-travel.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/timeline-travel.mp4?v=1790980736887)。相机沿刻度前进，经过各版本时卡片依次弹起，终点处停下并靠近。
- 镜头配方 · [曲线汇流吞并 · bezier-source-converge-merge](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/bezier-source-converge-merge.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/bezier-source-converge-merge.mp4?v=1790980736773)。多个来源节点沿弯曲连线被同一目标吸收，路径上的发光点表现传输方向。

### E15-03 · Video ShotCraft · 滚带定针 至 飞线连接

- 镜头配方 · [滚带定针 · tape-scroll-fixed-pointer](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/gauge-readout-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/tape-scroll-fixed-pointer.mp4?v=1790980736807)。刻度带在固定指针下从慢到快滑过，过冲回弹后显示最终读数。
- 镜头配方 · [满弧扫针自检 · needle-sweep-selftest](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/gauge-readout-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/needle-sweep-selftest.mp4?v=1790980736806)。表针快速扫满刻度，再回摆到真实读数，多个仪表错开启动。
- 镜头配方 · [点阵涟漪 · radial-wave](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/radial-wave.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/radial-wave.mp4?v=1790980736853)。圆点按到波源的距离错峰放大点亮，第二道光浪再从外圈收回。
- 镜头配方 · [点阵重组 · unit-dot-swarm-regroup](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/chart-live-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/unit-dot-swarm-regroup.mp4?v=1790980736786)。点群分批迁移、重排，收成能读出的数字。
- 镜头配方 · [示波流线 · oscilloscope-stream](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/chart-live-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/oscilloscope-stream.mp4?v=1790980736785)。采样窗口持续横移，显示带尖峰的波形，最后刹停读数。
- 镜头配方 · [级联生成树 · diagram-cascade](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/canvas-materialize-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/diagram-cascade.mp4?v=1790980736780)。输入指令后，连线先向下生长，再逐层弹出根节点、子节点与孙节点。
- 镜头配方 · [集成星图 · integration-hub-map](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/integration-hub-map.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/integration-hub-map.mp4?v=1790980736822)。旧界面翻成中枢图，多个应用图标同时亮起，彩色连线脉冲显示连接。
- 镜头配方 · [飞线连接 · flyline-arc](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/glow-flyline-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/flyline-arc.mp4?v=1790980736811)。发光线头沿弧线跑向目标，轨迹在身后变淡，终点边框亮起。

### E16-01 · iArt Motion Skills · 三步说明 至 新生儿看到什么

- 官方演示 · [三步说明 · Explain Anything](https://github.com/iart-ai/explainer-video-skills/blob/3c13a1bc360c08503f24f9c9a99fda6d3d35de56/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/explainer-video-skills/3c13a1bc360c08503f24f9c9a99fda6d3d35de56/showcase.gif)。用字母节点连接概念，再以三步流程将讲解收拢。
- 官方演示 · [数据增长 · Data in Motion](https://github.com/iart-ai/data-animation-skills/blob/6570c0c4fbc9daa8d7ac1f1163a890352344206b/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/data-animation-skills/6570c0c4fbc9daa8d7ac1f1163a890352344206b/showcase.gif)。依次呈现季度增长柱图、目标完成度和趋势曲线。
- 实例源码 · [存折上的复利 · Compound Interest](https://github.com/iart-ai/javascript-animation-skills/blob/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/examples/gallery/compound-interest/index.html)。用年度叠放的硬币和不断更新的余额，对照复利与简单累加。
- 实例源码 · [新生儿看到什么 · What a Newborn Sees](https://github.com/iart-ai/javascript-animation-skills/blob/060f7467a6e5ae5b57c90c9cb1b3508c13b88e49/examples/what-a-newborn-sees/index.html)。用 Canvas 绘图和合成声音解释婴儿为什么会注视黑白卡片。

### E17-01 · vibe-motion/skills · 图标从栅格到矢量动效 至 标普 500 蜡烛图

- 官方演示 · [图标从栅格到矢量动效 · Pixel2Motion](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/pixel2motion/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/pixel2motion/assets/demo.gif)。把静态标志的主要轮廓转换成矢量路径，再分段显形并组合成完整图案。
- 官方演示 · [尺子进度条](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/ruler-progress-render/SKILL.md) · [演示](https://img.laosunwendao.com/skill-uploads/916118e2be5c4b33a8c16f35a3b12200.gif)。用连续刻度、指示位置和文字表现进度变化。
- 官方演示 · [标普 500 蜡烛图](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-candlestick/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/remotion-candlestick/sp500-kline-demo.gif)。在深色行情终端中逐帧显示价格蜡烛与趋势。

# 三维地图与空间可视化

地球航线、流场、地形、点云、地图缩放。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 三维地图与空间可视化的设计规范与三个真实事例

**选用条件**　让观众知道从哪里到哪里，或一组空间数据如何变化。

- **造型**　统一投影、方位、比例尺和单位；先给海岸线、站点或地表作参照。标注层与路径分开，地球背面的点和线应被球面遮住。
- **动作**　先定位区域，再画路径或显示时间序列；流场的密度、方向和长度各传递一种量，摄像机落稳后才揭示目的地。
- **返修**　地点坐标、路线端点、流向、时间映射、相机为独立参数；镜头改变时重算标签并避让。
- **验收**　首末帧能读出方位和目的地；旋转时岸线、航线、点位一致，轨迹跨越日期变更线时不会横穿整幅地图。

**在 Cutroom 试做**　先用弧线环绕校验坐标与深度，再绑定地理位置和路线。 读取 `references/camera-movement.md#C06`。

**真实事例**

- Lemo-Opuscar · 样片 · [流场风线《摩羯过琼州》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/flow-field/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/flow-field.mp4)。在海岸轮廓上以细流线追踪台风「摩羯」，风眼、登陆与消散在同一张图上可见。
- Lemo-Opuscar · 样片 · [点云测绘《林下的田》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/lidar-survey/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/lidar-survey.mp4)。扫描线从机载点云中剥离树冠，显出地面旧石墙，再沿其轨迹测量长度。
- Leaf · 剪辑与动效实验 · 作品片段 · [点阵地图连线](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。城市节点亮起，用弧线在点阵地图上连起来。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L75 · 流场风线 / Flow-field Wind Lines

**制作与验收**　从可追溯的向量场计算流线，方向用切线、速度用粒子推进。保持岸线与时间读数固定以便读出风眼位移。

**实片**　[流场风线《摩羯过琼州》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/flow-field/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/flow-field.mp4)。在海岸轮廓上以细流线追踪台风「摩羯」，风眼、登陆与消散在同一张图上可见。

### L83 · 孟菲斯微缩景观 / Memphis Diorama

**制作与验收**　让几何玩具形和重复图案形成一座可识别的微缩布景；季节变化作用于道具、光照、调色，保持机位作比较。

**实片**　[孟菲斯微缩景观《柚子城的四季》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/memphis-diorama/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/memphis-diorama.mp4)。同一处河湾的桌面微缩景观随大树的弹跳更换季节，镜头贯穿四季。

### L84 · 等距小人场景 / Isometric People Scene

**制作与验收**　各页沿同一等距网格搭建，引导物从上一页落点进入下一页；主角尺度稳定，旁注留在平视文字层。

**实片**　[等距小人场景《七十二个座位》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/isometric-picture-book/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/isometric-picture-book.mp4)。把登机口和机舱画成等距场景，让小人按不同顺序入座，比较登机效率。

### L86 · 卫星简报 / Satellite Briefing

**制作与验收**　锁定地点、比例尺和北向，切换日期或覆盖图层。地物对照需相同地理范围，结论放在可辨认的地物之后。

**实片**　[卫星简报《地图上还写着海》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/satellite-briefing/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/satellite-briefing.mp4)。在咸海卫星影像上叠轮廓线与测量读数，对照标示为海的范围和实际水面。

### L88 · 点云测绘 / LiDAR Survey

**制作与验收**　点按统一空间坐标投影，强度或高程对应固定色标；扫描层逐层揭示，转动时点集能复原成相同地形。

**实片**　[点云测绘《林下的田》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/lidar-survey/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/lidar-survey.mp4)。扫描线从机载点云中剥离树冠，显出地面旧石墙，再沿其轨迹测量长度。

### L95 · 白模投影 / Projection-Mapped Model

**制作与验收**　白模保留体块和接触阴影，把投影资料定位到对应建筑面；相机移动时投影与模型几何一致。

**实片**　[白模投影《被炸平的城市怎样长回来》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/white-model/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/white-model.mp4)。将不同时期的数据投到鹿特丹白色建筑体块上，在同一座模型上观察战后重建。

### L98 · 立体地图解说 / 3D Map Explainer

**制作与验收**　先给边界、地点和比例尺，再按时间逐层打开路线或区域；同一地标在放大、平移和标注后保持一致。

**实片**　[立体地图解说《霍尔木兹海峡》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/map-explainer/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/map-explainer.mp4)。从地球视角下沉到霍尔木兹海峡，在地形上对照航道、海深与绕行管线。

### E01-01 · Bang Motion · 持续运动的列车 至 等轴图解

- HTML 起始模板 · [持续运动的列车 · Continuous action HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer.html)。列车在分层地景中运动，随后用路线、标记与相机距离交代行程。
- 渲染指导 · [等轴图解 · Isometrik](https://github.com/bangtutorial/bang-motion/blob/main/references/techniques.md#L545)。用无透视收缩的等轴几何组织建筑、系统与流程。

### E02-01 · HyperFrames · Spain Map 至 World Map

- 镜头模块 · [Spain Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/spain-map) · [演示](https://hyperframes.heygen.com/catalog/blocks/spain-map)。地图、地理空间。1920 × 1080 · 12 秒
- 镜头模块 · [US Bubble Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/us-map-bubble) · [演示](https://hyperframes.heygen.com/catalog/blocks/us-map-bubble)。地图、地理空间。1920 × 1080 · 12 秒
- 镜头模块 · [US Flow Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/us-map-flow) · [演示](https://hyperframes.heygen.com/catalog/blocks/us-map-flow)。地图、地理空间。1920 × 1080 · 12 秒
- 镜头模块 · [US Hex Grid Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/us-map-hex) · [演示](https://hyperframes.heygen.com/catalog/blocks/us-map-hex)。地图、地理空间。1920 × 1080 · 10 秒
- 镜头模块 · [US Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/us-map) · [演示](https://hyperframes.heygen.com/catalog/blocks/us-map)。地图、地理空间。1920 × 1080 · 12 秒
- 镜头模块 · [World Map](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/world-map) · [演示](https://hyperframes.heygen.com/catalog/blocks/world-map)。地图、地理空间。1920 × 1080 · 14 秒

### E03-01 · Leaf · 剪辑与动效实验 · 点阵地图连线 至 轨道地球

- 作品片段 · [点阵地图连线](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。城市节点亮起，用弧线在点阵地图上连起来。
- 作品片段 · [轨道地球](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。球体表面有经纬格，亮点沿外圈轨道行进。

### E04-01 · Lemo-Opuscar · 《大饭店》 至 《指环王：王者无敌》

- 分镜 · [《大饭店》 · 米高梅银色黑白 3D 大堂](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-5) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=27.083,29.583)（27.083–29.583 秒）。俯拍圆形大堂，让层层回廊收向中央，门童的橙色点出空间尺度。
- 分镜 · [《叛舰喋血记》 · 海军部海图铜版画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-8) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=34.583,37.083)（34.583–37.083 秒）。沿海图虚线跟随邦蒂号，镜头不断靠近铜版插图中的船，将航海路线变成布景。
- 分镜 · [《指环王：王者无敌》 · 艾伦·李式水彩 + 托尔金地图](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-76) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=227.917,232.917)（227.917–232.917 秒）。先从羊皮纸地图的夏尔沿虚线飞向魔多，再进入富有空气透视的铅笔水彩地景。

### E05-01 · ManimGX · 交替穿越的涡环 至 杉原不可能圆柱

- 数学动画 · [交替穿越的涡环 · Leapfrogging smoke rings](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/vortex_rings.py)。用程序逐帧演示交替穿越的涡环，可从独立场景源码核对。
- 数学动画 · [交通拥堵的时空轨迹 · A traffic jam from nowhere](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/traffic_helix.py)。用程序逐帧演示交通拥堵的时空轨迹，可从独立场景源码核对。
- 数学动画 · [克利福德环面 · A torus turned inside out](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/clifford_torus.py)。用程序逐帧演示克利福德环面，可从独立场景源码核对。
- 数学动画 · [函数曲面与地形 · Landscapes from formulas](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/surface_plots.py)。用程序逐帧演示函数曲面与地形，可从独立场景源码核对。
- 数学动画 · [分岔与曼德博集合 · Period doubling in the Mandelbrot set](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/bifurcation_mandelbrot.py)。用程序逐帧演示分岔与曼德博集合，可从独立场景源码核对。
- 数学动画 · [切伦科夫光锥 · Cherenkov light](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/cherenkov_cone.py)。用程序逐帧演示切伦科夫光锥，可从独立场景源码核对。
- 数学动画 · [复函数扭曲网格 · Complex functions bend the plane](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/complex_maps.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/complex_maps.gif)。用程序逐帧演示复函数扭曲网格，可从独立场景源码核对。
- 数学动画 · [扩散限制聚集生成珊瑚 · A coral of random walkers](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/dla_coral.py)。用程序逐帧演示扩散限制聚集生成珊瑚，可从独立场景源码核对。
- 数学动画 · [拉格朗日点 · Lagrange points](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/lagrange_points.py)。用程序逐帧演示拉格朗日点，可从独立场景源码核对。
- 数学动画 · [杉原不可能圆柱 · Circle or square?](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/sugihara_cylinder.py)。用程序逐帧演示杉原不可能圆柱，可从独立场景源码核对。

### E05-02 · ManimGX · 沃罗诺伊圆锥 至 菱形铺砖与立方体

- 数学动画 · [沃罗诺伊圆锥 · Crystals and cones](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/voronoi_cones.py)。用程序逐帧演示沃罗诺伊圆锥，可从独立场景源码核对。
- 数学动画 · [泰勒极点 · Why a Taylor series stops](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/taylor_poles.py)。用程序逐帧演示泰勒极点，可从独立场景源码核对。
- 数学动画 · [洛伦兹吸引子 · The Lorenz attractor](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/lorenz_attractor.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/lorenz_attractor.gif)。用程序逐帧演示洛伦兹吸引子，可从独立场景源码核对。
- 数学动画 · [环面上的图灵斑纹 · Turing patterns on a torus](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/turing_torus.py)。用程序逐帧演示环面上的图灵斑纹，可从独立场景源码核对。
- 数学动画 · [球体堆积 · Stacking oranges](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/sphere_packing.py)。用程序逐帧演示球体堆积，可从独立场景源码核对。
- 数学动画 · [球面万花筒 · A kaleidoscope on the sphere](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/kaleidoscope_sphere.py)。用程序逐帧演示球面万花筒，可从独立场景源码核对。
- 数学动画 · [生命游戏的时空堆叠 · The Game of Life in spacetime](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/life_spacetime.py)。用程序逐帧演示生命游戏的时空堆叠，可从独立场景源码核对。
- 数学动画 · [矩阵变换平面网格 · A matrix moves the plane](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/linear_maps.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/linear_maps.gif)。用程序逐帧演示矩阵变换平面网格，可从独立场景源码核对。
- 数学动画 · [范艾伦辐射带 · The Van Allen belts](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/van_allen.py)。用程序逐帧演示范艾伦辐射带，可从独立场景源码核对。
- 数学动画 · [菱形铺砖与立方体 · Cubes and the arctic circle](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/lozenge_cubes.py)。用程序逐帧演示菱形铺砖与立方体，可从独立场景源码核对。

### E05-03 · ManimGX · 萤火虫同步 至 黎曼曲面

- 数学动画 · [萤火虫同步 · Fireflies in sync](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/kuramoto_fireflies.py)。用程序逐帧演示萤火虫同步，可从独立场景源码核对。
- 数学动画 · [螺旋面变为悬链面 · Bending without stretching](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/catenoid_helicoid.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/catenoid_helicoid.gif)。用程序逐帧演示螺旋面变为悬链面，可从独立场景源码核对。
- 数学动画 · [量子波包隧穿 · Quantum tunneling](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/wave_packet.py)。用程序逐帧演示量子波包隧穿，可从独立场景源码核对。
- 数学动画 · [门格尔海绵切片 · Stars in the Menger sponge](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/menger_slice.py)。用程序逐帧演示门格尔海绵切片，可从独立场景源码核对。
- 数学动画 · [霍普夫纤维化 · The Hopf fibration](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/hopf_fibration.py) · [演示](https://raw.githubusercontent.com/academa-labs/manimgx/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/docs/content/showcase/hopf_fibration.gif)。用程序逐帧演示霍普夫纤维化，可从独立场景源码核对。
- 数学动画 · [鲁珀特立方体穿孔 · Prince Rupert's cube](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/rupert_cube.py)。用程序逐帧演示鲁珀特立方体穿孔，可从独立场景源码核对。
- 数学动画 · [黎曼曲面 · Where √z lives](https://github.com/academa-labs/manimgx/blob/1fb4dd7327bf5ed7d0c40d022c05cb816455ae1d/examples/riemann_surfaces.py)。用程序逐帧演示黎曼曲面，可从独立场景源码核对。

### E06-01 · React Bits · Astral Shell 至 Topography

- Pro 组件 · [Astral Shell · Pro](https://pro.reactbits.dev/docs/components/astral-shell) · [演示](https://reactbits.dev/rbp/showcase/components/astral-shell.webp)。相连星点组成缓慢自转的球壳。
- Pro 组件 · [Binary Orbits · Pro](https://pro.reactbits.dev/docs/components/binary-orbits) · [演示](https://reactbits.dev/rbp/showcase/components/binary-orbits.webp)。倾斜的螺旋星系中，星点沿旋臂流动。
- Pro 组件 · [Globe · Pro](https://pro.reactbits.dev/docs/components/globe) · [演示](https://reactbits.dev/rbp/showcase/components/globe.webp)。点阵三维地球上有动态弧线连接地点。
- Pro 组件 · [Landscape · Pro](https://pro.reactbits.dev/docs/components/landscape) · [演示](https://reactbits.dev/rbp/showcase/components/landscape.webp)。连续地形向远方地平线滚动。
- Pro 组件 · [Signal Map · Pro](https://pro.reactbits.dev/docs/components/signal-map) · [演示](https://reactbits.dev/rbp/showcase/components/signal-map.webp)。点阵世界地图上，信号弧线连接不同城市。
- 组件 · [Grid Scan](https://reactbits.dev/backgrounds/grid-scan) · [演示](https://reactbits.dev/assets/video/gridscan.mp4)。扫描光在三维网格房间内移动，随观看方向改变。
- 组件 · [Radar](https://reactbits.dev/backgrounds/radar) · [演示](https://reactbits.dev/assets/video/radar.mp4)。雷达扫线留下荧光余辉，扫描并显示移动目标。
- 组件 · [Topography](https://reactbits.dev/backgrounds/topography) · [演示](https://reactbits.dev/assets/video/topography.mp4)。发光等高线描出三维地形，指针抬升局部、点击激发光脉冲。

### E07-01 · Remotion · Strava 跑步轨迹故事 至 太阳系公转轨道

- 样片 · [Strava 跑步轨迹故事](https://www.remotion.dev/prompts/strava-run-visualized)。将一次跑步的 GPX 轨迹绘到地图上，在竖屏故事里同步显示行进路线与运动数据。
- 样片 · [从洛杉矶到巴黎的地标路线](https://www.remotion.dev/prompts/travel-route-on-map-with-3d-landmarks)。镜头沿洛杉矶到纽约的旅行线移动，跨洋抵达巴黎时用三维埃菲尔铁塔标出终点。
- 样片 · [太阳系公转轨道](https://www.remotion.dev/prompts/solar-system-orbit-animation)。用压缩的播放时间呈现行星公转，展示各行星在轨道上不同的运动速度。

### E08-01 · Video ShotCraft · 数据景观开场

- 镜头配方 · [数据景观开场 · dataviz-landscape-open](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/dataviz-landscape-open.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/dataviz-landscape-open.mp4?v=1790980736796)。镜头贴着数据流线组成的地形飞行，支线不断汇入主干，标签悬在上方。

### E09-01 · iArt Motion Skills · 绘制路线

- 官方演示 · [绘制路线 · Plotting the Route](https://github.com/iart-ai/map-animation-skills/blob/c8ef8463f5a4a8aa35ff0c6c17f42e52bbf588a5/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/map-animation-skills/c8ef8463f5a4a8aa35ff0c6c17f42e52bbf588a5/showcase.gif)。按起点、途经点和终点标注地图，并显示路径与里程信息。

### E10-01 · vibe-motion/skills · 写实超市通道 至 塔与村镇的透视错觉

- 场景示例源码 · [写实超市通道 · market_real](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/templates/market_real.html)。用材质、环境光和后期处理构建写实货架，以长焦和透视变化揭出深度。
- 场景示例源码 · [插画超市通道 · market](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/templates/market.html)。用平涂轮廓搭起货架和长走道，经推拉镜头显出货架真实间距。
- 场景示例源码 · [红色天空的日间路口 · street](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/templates/street.html)。以电杆、路障、斑马线和远处建筑建立纵深，长焦视角先把它们压成平面。
- 场景示例源码 · [街口转角详景 · street_plus](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/templates/street_plus.html)。从基础街景增加街角视角和建筑细节，让同一组物体在环绕中显出距离。
- 场景示例源码 · [雨夜十字路口 · scramble_night](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/templates/scramble_night.html)。人群穿过大型路口，湿地反射和广告屏为镜头环绕提供深度参照。
- 官方演示 · [三维地球航线飞行](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/threejs-earth-render/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/threejs-earth-render/assets/earth.gif)。在立体地球上用城市节点和飞行弧线串起路线与转场。
- 官方演示 · [塔与村镇的透视错觉](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/perspective-illusion/assets/demo.gif)。远景里的双塔与村落看似平贴，相机环绕后，房屋、道路和树木的前后关系逐渐显现。

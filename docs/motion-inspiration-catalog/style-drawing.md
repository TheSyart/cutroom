# 手绘板书与逐笔图解

粉笔、白板、线稿、绘图仪、工程蓝图、水彩。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 手绘板书与逐笔图解的设计规范与三个真实事例

**选用条件**　用落笔顺序解释关系，沿因果顺序揭示下一步。

- **造型**　纸或板材作底，轮廓、强调线、注释、填色分层。每条主笔划方向明确；同一符号保持笔宽和笔触尺度。
- **动作**　按真实书写或构造顺序推进路径长度；箭头在端点出现后再落标签。水彩先有色块再渗边，粉笔用定形纹理，避免逐帧闪烁。
- **返修**　笔迹路径、遮罩、落笔进度、标签各有 ID；按词级锚点分段，改变一笔的时机不重排整张板。
- **验收**　拖到中段可看见已完成笔迹与尚未讲的空区；箭头、公式和文字落定后有阅读时间。

**在 Cutroom 试做**　替换 SVG 路径与笔顺，使当前端点与台词对齐。 读取 `references/graphics-entrances.md#G04`。

**真实事例**

- Lemo-Opuscar · 样片 · [黑板粉笔《汉字的故事》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/chalkboard/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/chalkboard.mp4)。用粉笔逐笔写字、板擦擦除，比较汉字「射」的现代说法与古代字形。
- Lemo-Opuscar · 样片 · [工程蓝图《专利申请中：接云机》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/blueprint/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/blueprint.mp4)。先按制图顺序画出接云机，再让蓝图上的修订云线变成会下雨的云。
- Video ShotCraft · 镜头配方 · [SVG 描线追踪 · draw-svg-trace](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/draw-svg-trace.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/draw-svg-trace.mp4?v=1790980736801)。带笔尖的墨线沿轮廓走一圈，闭合后显出元素内容。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L09 · 蜡笔儿童绘本 / Crayon Picture Book

**制作与验收**　使用宽笔芯轮廓和带齿的色块边缘，角色以翻页或少量姿态推进；给纸纹固定原点，停笔段不可整屏跳纹。

**实片**　[蜡笔儿童绘本《月亮睡不着》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/crayon-book/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/crayon-book.mp4)。粗纹纸上逐笔长出夜景，蜡笔与水彩一起讲女孩爬上屋顶哄月亮入睡。

### L10 · 水彩笔刷 / Watercolor Brush

**制作与验收**　用稳定的纸底承托分层色洗，轮廓显现、颜料渗开、色边沉积错开。文字在干净区域落定，主体与湿边可分别延时。

**实片**　[水彩笔刷《跟着雨走》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/watercolor/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/watercolor.mp4)。沿澳洲降雨路线移动镜头，用水彩笔触把干旱腹地连到湿润海岸。

### L12 · 钢笔淡彩 / Urban Sketch · Pen & Wash

**制作与验收**　先以结构线定位街景透视，再局部铺淡彩，保留边缘留白。窗线、地面和人物共用地平线，换机位时整组同步。

**实片**　[钢笔淡彩《风去了哪里》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/urban-sketch/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/urban-sketch.mp4)。跟着被风吹走的帽子，在公园的钢笔草图上逐处补入水彩。

### L14 · 一笔画 / One-line Drawing

**制作与验收**　把连续主线保留为一条有顺序的路径，在弯折处放缓以显出形体。检查笔尖与最后显出的端点始终重合，回笔处无断线。

**实片**　[一笔画《笔不离纸》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/one-line/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/one-line.mp4)。一条连续的墨线从童年画到成年，交到孩子手里后接着画。

### L15 · 白板讲解 / Whiteboard Explainer

**制作与验收**　保留已画出的前提，按“对象、关系、结论”顺序补画；擦除按区域进行。静音跳到中段，观众仍能辨认推理依据。

**实片**　[白板讲解《口袋里的爱因斯坦》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/whiteboard/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/whiteboard.mp4)。镜头跟着白板上写出的图与字，逐步讲清 GPS 定位、原子钟和相对论的关系。

### L16 · 黑板粉笔 / Chalkboard

**制作与验收**　用粉笔密度与少量强调色区分底稿和结论；板擦只清当前区域。让字形最后一笔落稳，再切至另一个字形作对照。

**实片**　[黑板粉笔《汉字的故事》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/chalkboard/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/chalkboard.mp4)。用粉笔逐笔写字、板擦擦除，比较汉字「射」的现代说法与古代字形。

### L17 · 视觉笔记 / Sketchnote

**制作与验收**　先搭阅读路径，再逐组添加图标、关键词和连接线；每个知识簇有独立包围空间，缩成手机宽仍能找回主线。

**实片**　[视觉笔记《蜜蜂怎样酿蜜》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/sketchnote/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/sketchnote.mp4)。点阵纸上用黄色追踪一滴蜜，沿着蜜蜂、花和罐子画成一幅完整的视觉笔记。

### L18 · 火柴人讲解 / Stick-figure Explainer

**制作与验收**　用头、脊柱、四肢的关键姿态表达意图，人物和被操作对象分别命名。接触帧手端对准目标，人物交换位置后身份不混。

**实片**　[火柴人讲解《隔着几只手》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/stick-explainer/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/stick-explainer.mp4)。简笔小人手牵手排成链条与圆环，把陌生人之间的联系画成可数的层次。

### L19 · 平板速写讲解 / Tablet Sketch Explainer

**制作与验收**　用清晰的描线轨迹带出局部放大，笔尖与遮罩进度共用时间；松笔后留观察帧，界面工具和绘图对象分层。

**实片**　[平板速写讲解《一杯咖啡，从一颗果子开始》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/ipad-sketch/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/ipad-sketch.mp4)。在同一张平板画布上推拉转场，用铅笔线和色块串起咖啡从果子到杯子的过程。

### L20 · 马克笔白纸速写 / Marker on Paper

**制作与验收**　大面积白纸配有限马克笔色，先勾轮廓再叠色块或下划线；笔触起止略收，重复描画不能盖掉关键文字。

**实片**　[马克笔白纸速写《你能看多远？》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/marker-paper/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/marker-paper.mp4)。在白纸上画地球曲面和视线，推导人站得更高时能多看多远。

### L30 · 木刻版画 / Woodcut Print

**制作与验收**　以粗黑刀线和大块留白塑形，用顺着木纹的分区显影表达雕刻过程；手机尺寸下高密排线仍保留空隙。

**实片**　[木刻版画《铸钟人》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/woodcut/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/woodcut.mp4)。用逐渐刻亮的黑木版记录铸钟工序，钟声成为一个冬季的收束。

### L31 · 铜版画 / Copperplate Engraving

**制作与验收**　按曲面方向排细线与交叉线，让暗部靠线密度建立；近景铺刻线、远景合读成体积，避免在缩放时产生闪烁。

**实片**　[铜版画《蜜蜂，图版七》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/engraving/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/engraving.mp4)。让轮廓和交叉排线一层层组成蜜蜂的铜版画，再以手工淡彩补完图版。

### L44 · 工程蓝图 / Blueprint

**制作与验收**　用投影线、尺寸线和修订层区别建构过程，先画基准再引标注；同一尺寸的引线两端必须落在对应几何点。

**实片**　[工程蓝图《专利申请中：接云机》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/blueprint/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/blueprint.mp4)。先按制图顺序画出接云机，再让蓝图上的修订云线变成会下雨的云。

### L49 · 说明书插画 / Instruction Manual Art

**制作与验收**　步骤号、线描零件和方向箭头分层，当前步骤高对比，其余退为细线；装配到位后保持结果供下一步接续。

**实片**　[说明书插画《第十步》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/instruction-manual/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/instruction-manual.mp4)。在等轴测说明书里用步骤号、引线和放大圈，跟着两位新手一步步组装婴儿床。

### L50 · 笔式绘图仪 / Pen Plotter

**制作与验收**　让单色笔沿有顺序的折线或等高线运行；提笔移动时停止显墨。拖到任意局部帧都能复原当前笔位与已画线。

**实片**　[笔式绘图仪《8848.86》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/pen-plotter/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/pen-plotter.mp4)。绘图仪换笔和移位，按高程画出珠峰，完成山体后再写下高度。

### L87 · 工程简报板 / Engineering Briefing Board

**制作与验收**　用同一块板保留问题、数据与结论，逐次圈出正在解释的关系；每次擦写局限在所属区域。

**实片**　[工程简报板《船说了算》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/briefing-board/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/briefing-board.mp4)。在一面工程白板上检查四种桥型，让通航条件逐步排除不合适的设计。

### E01-01 · Bang Motion · 仿旧速写本 至 复古素描解释片

- HTML 起始模板 · [仿旧速写本 · Buku Sketsa Vintage HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer-sketsa.html)。用仿旧纸张、棕色版画和批注组成可重排的讲解场景。
- 风格示意图 · [复古素描解释片 · Vintage sketch](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/10-vintage-sketch.jpg)。仿旧棕色纸搭配版画、衬线标题与锈红手写注释。

### E02-01 · HyperFrames · Hand-Drawn Arrow 至 Handwritten Write-On Tit

- 动效组件 · [Hand-Drawn Arrow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/hw-arrow) · [演示](https://hyperframes.heygen.com/catalog/components/hw-arrow)。手写笔迹、标注、叠层。
- 动效组件 · [Hand-Drawn Boil](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/hw-boil) · [演示](https://hyperframes.heygen.com/catalog/components/hw-boil)。手写笔迹、标注。
- 动效组件 · [Hand-Drawn Box Label](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/hw-box-label) · [演示](https://hyperframes.heygen.com/catalog/components/hw-box-label)。手写笔迹、标注、叠层。
- 动效组件 · [Marker Checklist Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/marker-checklist-card) · [演示](https://hyperframes.heygen.com/catalog/components/marker-checklist-card)。手写笔迹。可调 Headline top、Headline middle、Circled word、Headline rest
- 动效组件 · [Scribble Callout Circle](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/hw-callout-circle) · [演示](https://hyperframes.heygen.com/catalog/components/hw-callout-circle)。手写笔迹、标注、叠层。
- 动效组件 · [Squiggle Marks](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/hw-underline) · [演示](https://hyperframes.heygen.com/catalog/components/hw-underline)。手写笔迹、标注。
- 动效组件 · [Whiteboard Ink](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/whiteboard-ink) · [演示](https://hyperframes.heygen.com/catalog/components/whiteboard-ink)。逐步显现。可调 Sketch、字幕、Pen、强调色
- 镜头模块 · [Hand-Drawn Flowchart](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-pipeline) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-pipeline)。手写笔迹、叠层。1920 × 1080 · 7 秒
- 镜头模块 · [Handwritten Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-title)。手写笔迹、字体排版、标题卡、叠层。1920 × 1080 · 6 秒
- 镜头模块 · [Handwritten Write-On Title](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-write-title) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-write-title)。手写笔迹、字体排版、标题卡、叠层。1920 × 1080 · 6 秒

### E02-02 · HyperFrames · Scribble Transition 至 Text Along a Path

- 镜头模块 · [Scribble Transition](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-scribble-transition) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-scribble-transition)。手写笔迹、转场、擦除。1920 × 1080 · 2.2 秒
- 镜头模块 · [Sketched Frame](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-frame) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-frame)。手写笔迹。1920 × 1080 · 8 秒
- 镜头模块 · [Speech Bubble](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-text-cloud) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-text-cloud)。手写笔迹、叠层。1920 × 1080 · 6 秒
- 镜头模块 · [Text Along a Path](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/hw-path-text) · [演示](https://hyperframes.heygen.com/catalog/blocks/hw-path-text)。手写笔迹、字体排版、路径、叠层。1920 × 1080 · 6 秒

### E03-01 · Leaf · 剪辑与动效实验 · 同场景对照

- 作品片段 · [同场景对照 · Python 手绘质感](https://x.com/aura_uniiiii/status/2126107363191234774) · [演示](https://video.twimg.com/amplify_video/2126106860717821952/vid/avc1/1920x1080/wvOXLEk1zhnyjKzF.mp4?tag=29)。同一个场景的四栏画法对比。复刻作者没有确认各栏实际使用的引擎。

### E04-01 · Lemo-Opuscar · 《君子协定》 至 《拆弹部队》

- 分镜 · [《君子协定》 · 40 年代杂志铅笔插画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-20) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=71.250,73.750)（71.25–73.75 秒）。前台场景从构图线逐渐画到石墨排线，酒店里的一次拒绝随素描成形。
- 分镜 · [《彗星美人》 · 赫希菲尔德一笔画漫画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-23) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=78.750,81.250)（78.75–81.25 秒）。舞台派对从楼梯画到宾客与钢琴，每个人物只用少数夸张的墨线特征辨认。
- 分镜 · [《桂河大桥》 · 氰版工程蓝图](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-30) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=96.250,98.750)（96.25–98.75 秒）。让桂河大桥以工程立面图出现，在蓝晒背景上保留白色构造线和红笔修改痕迹。
- 分镜 · [《克莱默夫妇》 · 儿童蜡笔画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-52) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=161.250,163.750)（161.25–163.75 秒）。把焦掉的吐司、蛋壳和黑烟画成孩子的蜡笔画，以歪扭线条表现父子做早餐。
- 分镜 · [《野战排》 · 越战随军速写 · 钢笔淡彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-59) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=178.750,181.250)（178.75–181.25 秒）。随巡逻队横移，以速写本上的钢笔线、橄榄绿和火光橙记录士兵眼中的丛林。
- 分镜 · [《与狼共舞》 · 邓巴日记 · 铅笔 + 透明水彩](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-63) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=188.750,191.250)（188.75–191.25 秒）。推近日记右页，让铅笔自画像与狼的轮廓在透明水彩中逐渐变成草原。
- 分镜 · [《沉默的羔羊》 · 手工上色的博物学铜版画](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-64) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=191.250,193.750)（191.25–193.75 秒）。从带编号和拉丁名的昆虫图版切入，把天蛾的铜版排线与点刻延续到囚室场景。
- 分镜 · [《美丽心灵》 · 窗上公式与黑板粉笔 + 金色连线](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-74) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=222.917,225.417)（222.917–225.417 秒）。从窗玻璃上的笔迹转到黑板粉笔，发亮的数字和金线逐步把公式里的关联画出来。
- 分镜 · [《无间行者》 · 波士顿红砖墙模板涂鸦](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-79) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=237.917,240.417)（237.917–240.417 秒）。在红砖墙上逐层喷出城市、金顶和老鼠，喷漆毛边与砖缝保留街头壁画质感。
- 分镜 · [《拆弹部队》 · 拆弹教范线图](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-82) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=245.417,247.917)（245.417–247.917 秒）。把人物远行和周遭环境画成编号插图，借均匀的黑线、引线及点描呈现手册版面。

### E05-01 · OpenMotion / Open Design · Two requests turn a sket 至 Z.ai — Sketch = Code

- 模板 · [Two requests turn a sketch into animation](https://open-design.ai/templates/two-requests-turn-a-sketch-into-animation-motion-design/) · [演示](https://r.open-design.ai/files/2ab22cdfdd13bb28c61071499f9dd73ed0410cda9af568f8269fde268d5964a2)。Krea · Feature Overview · 界面动画
- 模板 · [Z.ai — Sketch = Code](https://open-design.ai/templates/z-ai-sketch-code-motion-design/) · [演示](https://r.open-design.ai/files/bad1a453f2831bddfc075daf6d0b502a695296733633aa35e69e4239817ff383)。Z.ai · 产品发布 · 界面动画

### E06-01 · React Bits · Pigment Trail 至 Signature

- Pro 组件 · [Pigment Trail · Pro](https://pro.reactbits.dev/docs/components/pigment-trail) · [演示](https://reactbits.dev/rbp/showcase/components/pigment-trail.webp)。笔刷沿指针轨迹留下墨迹。
- Pro 组件 · [Signature · Pro](https://pro.reactbits.dev/docs/components/signature) · [演示](https://reactbits.dev/rbp/showcase/components/signature.webp)。签名以墨迹自动写出，也可用作手写输入板。

### E07-01 · Video ShotCraft · 线条沸腾 至 马克笔下划线

- 归档镜头 · [线条沸腾 · line-boil](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/line-boil/LineBoil.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/line-boil.mp4)。文字与线条在静止时仍按固定间隔轻微扭动，模拟逐帧复描。
- 镜头配方 · [SVG 描线追踪 · draw-svg-trace](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/draw-svg-trace.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/draw-svg-trace.mp4?v=1790980736801)。带笔尖的墨线沿轮廓走一圈，闭合后显出元素内容。
- 镜头配方 · [定格圈注 · freeze-annotate](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/speed-ramp-freeze.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/freeze-annotate.mp4?v=1790980736872)。行进中的画面冻结，圈注指出重点，完成后恢复运动。
- 镜头配方 · [描边分段构建 · stroke-segment-build](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/stroke-segment-build.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/stroke-segment-build.mp4?v=1790980736878)。标题拆为孤立笔段，依次显形，到最后几段才连成能识别的字。
- 镜头配方 · [蓝图描线成形 · wireframe-draw-on](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/wall-reveal-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/wireframe-draw-on.mp4?v=1790980736909)。用细线分组描出界面蓝图，竖向扫描光把经过的轮廓转成真实界面。
- 镜头配方 · [马克笔下划线 · marker-underline-title](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/marker-underline-title.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/marker-underline-title.mp4?v=1790980736832)。标题停稳后，带粗细变化和毛边的马克笔笔迹快速划过关键词下方。

### E08-01 · iArt Motion Skills · 数学动效

- 官方演示 · [数学动效 · Math in Motion](https://github.com/iart-ai/manim-skills/blob/3e989cb044f6a6fed8c07b06dddade6e3463d7ac/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/manim-skills/3e989cb044f6a6fed8c07b06dddade6e3463d7ac/showcase.gif)。依次绘出正弦曲线、从圆过渡到多边形，再拆开欧拉恒等式。

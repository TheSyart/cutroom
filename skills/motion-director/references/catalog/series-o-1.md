# Series O · 98 Classic Cinema Visual Styles (98 Styles) (Part 1/3: O1–O45)

> Cutroom Sandbox Note: Adapt every recipe below to Cutroom's deterministic runtime (seeded `mulberry32`, offline `data:` CSP, zero system emojis, subtitle safe band `y <= 868px` on 16:9, and `cm.webgl` for Three.js PBR). Source attribution & free-sharing terms: `references/catalog/attribution.md`.

## Index

- `#O1` 翼
- `#O2` 百老汇旋律
- `#O3` 西线无战事
- `#O4` 壮志千秋
- `#O5` 大饭店
- `#O6` 乱世春秋
- `#O7` 一夜风流
- `#O8` 叛舰喋血记
- `#O9` 歌舞大王齐格飞
- `#O10` 左拉传
- `#O11` 浮生若梦
- `#O12` 乱世佳人
- `#O13` 蝴蝶梦
- `#O14` 青山翠谷
- `#O15` 忠勇之家
- `#O16` 卡萨布兰卡
- `#O17` 与我同行
- `#O18` 失去的周末
- `#O19` 黄金时代
- `#O20` 君子协定
- `#O21` 王子复仇记
- `#O22` 国王班底
- `#O23` 彗星美人
- `#O24` 一个美国人在巴黎
- `#O25` 戏王之王
- `#O26` 乱世忠魂
- `#O27` 码头风云
- `#O28` 君子好逑
- `#O29` 环游地球八十天
- `#O30` 桂河大桥
- `#O31` 金粉世界
- `#O32` 宾虚
- `#O33` 桃色公寓
- `#O34` 西区故事
- `#O35` 阿拉伯的劳伦斯
- `#O36` 汤姆·琼斯
- `#O37` 窈窕淑女
- `#O38` 音乐之声
- `#O39` 日月精忠
- `#O40` 炎热的夜晚
- `#O41` 雾都孤儿
- `#O42` 午夜牛郎
- `#O43` 巴顿将军
- `#O44` 法国贩毒网
- `#O45` 教父

### O1 · 翼

#### O1 翼（Wings）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：用 three.js 搭的一战空战，按 1927 年正色片拷贝调色：天空发白、黑位很深、整体琥珀染色、片门抖动和划痕。《翼》最出名的是把摄影机绑在飞机上拍的空战，所以这里大部分机位都装在飞机上。
- 风格：默片 3D 空战 · 正色片黑白 + 琥珀染色
- 关键词：3D·B&W
- 年份：1927/28

#### 风格提示词

平滑着色的 3D 按默片正色片拷贝调色：高反差，红色发黑。天空近白，地面留清楚的中灰层次，深黑占画面 25%–35%，只在剪影里。染色：白位向琥珀 #FFCC80 混一半，天空是淡奶油琥珀，不要整片橙；黑位不变。只有故事围绕的那个主角留色，整个人都留，饱和度约七成（如 #D97757）；灯火和其他光源一律是灰的。叠 24 fps 片门抖动（±1 像素）、闪烁（±5%）、细颗粒（±4%）、一到三条细划痕、稀疏灰尘，片门圆角加柔和暗角，第一镜 1 秒圆形光圈打开。招牌镜头：机位绑在跟主角一起动的东西上，露出一截支架，轻微震动；再接跟拍和主观镜头。每 2–3 秒一切，穿过云、烟或强光白场转场。对标 William Wellman《翼》（1927）。避免：运动模糊、灰阶里有颜色。

---

English:

Smooth-shaded 3D graded as a silent-era orthochromatic print: high contrast, reds go black. Sky near-white, ground in readable mid-greys, deep blacks (25-35% of frame) only in silhouettes. Tint: blend whites half-way toward amber #FFCC80, so the sky is pale cream-amber, never solid orange; blacks stay black. Only the hero the story centres on keeps colour, whole figure at ~70% saturation (e.g. #D97757); every lamp, fire or other light source stays grey. 24 fps gate weave (±1 px), flicker (±5%), fine grain (±4%), 1-3 thin scratches, sparse dust, rounded corners, vignette; open on a 1 s iris. Signature shot: a camera rigged to something moving with the subject, rig in frame; then chase and POV. Cut every 2-3 s; white out through cloud, smoke or glare. Reference: William Wellman, _Wings_ (1927). Avoid: motion blur, colour in the greys.

#### 补充

#### 技法关键词

three.js 三维,正色片黑白,默片染色,放映磨损和圆形光圈

#### 导演说明

Clawd 扮美军飞行员：皮飞行帽、护目镜、白围巾，坐在 SPAD 座舱里。开场序幕接到第一镜，第 1 拍光圈打开；之后五刀硬切，大约两拍一切。第 5 拍前后它回头、机枪开火；最后穿云白场，接上第 2 部开头的奶油白。

#### 成片里的分镜

1. 机头正前方对着座舱：Clawd 戴皮飞行帽、护目镜推在额头，夹在两根支柱中间；圆形光圈打开，镜头缓缓推近。（0.9s）
2. 大全景：机群在云间盘旋，下面是格子田和白垩战壕，一架福克拖着黑烟；镜头缓缓推近。（0.6s）
3. 机头机位带发动机震动：Clawd 回头看咬尾的福克，抬起一只手，双挺维克斯机枪开火闪光。（0.8s）
4. 从福克上翼看出去，敌机机枪开火，追着前方 Clawd 的 SPAD；机位固定在敌机上。（0.8s）
5. 过 Clawd 肩头的俯冲镜头：前面是上翼和张线，弹坑和折线战壕迎面扑来。（1.1s）
6. 云团里的 SPAD 像幽灵一样朝镜头飞来，雾越来越浓，画面白到奶油色。（0.8s）

#### 参考出处

William A. Wellman, 1927,Harry Perry (aerial photography),Tinted silent-era release prints,RFC aerial photographs of the Somme, 1916–18

### O2 · 百老汇旋律

#### O2 百老汇旋律（The Broadway Melody）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：会动的黑金银装饰艺术歌舞海报：喷枪渐变、阶梯形台口、镀铬电容麦克风。1929 年的百老汇正是装饰艺术盛期，这部又是有声片降临的一部，所以让声波从麦克风里一圈圈放出来。
- 风格：黑金银装饰艺术歌舞海报
- 关键词：2D
- 年份：1928/29

#### 风格提示词

装饰艺术歌舞海报。黑漆底；金和银都用分带金属渐变做（每个面 3–5 条硬分界），喷枪光晕、放射线、阶梯形、流线型，场景外圈套一道层层退进的金线台口框，嵌一排灯泡。色板按用途：底 #0A0908，金 #D6B560，高光 #F3E2A2，银 #BFC4C9；皮肤用淡银奶油色；只有故事围绕的那个主角用一个饱和强调色（如 #D97757）。人物是 Erté 式修长造型，有五官表情，题材允许时加流苏、亮片或羽毛。细颗粒、闪光点、星星。正面对称，中间一束追光。动起来：灯泡流动，一排重复元素（舞者、浪头）向中心卷成波浪，主要声源或光源放射环纹；镜头慢推，踩音乐的拍子切，无乐每 2–3 秒一切。对标 A. M. Cassandre 的海报、Erté 的服装设计。避免：平涂黄色冒充金属、人物没脸、多余的颜色。

---

English:

Art Deco revue poster. Black lacquer ground; gold and silver from banded metallic gradients (3-5 hard bands); airbrush glows, sunbursts, ziggurat steps, streamlined curves; a stepped proscenium frame of gold lines and bulbs. Palette: ground #0A0908, gold #D6B560, highlight #F3E2A2, silver #BFC4C9; skin pale silver-cream; one saturated accent (e.g. #D97757) only on the hero the story centres on. Elongated Erté-style figures with real faces; fringe, sequins or feathers where the subject allows. Fine grain, glints, stars. Frontal symmetry, a central spotlight. Motion: chasing bulbs, a row of repeated elements (dancers, waves, columns) rippling toward the centre, rings radiating from the main sound or light source; slow pushes, cut on the music's beat (without music, every 2-3 s). References: A. M. Cassandre's posters, Erté's costumes. Avoid: flat yellow for metal, faceless figures, extra hues.

#### 补充

#### 技法关键词

装饰艺术海报,喷枪金属渐变,A. M. Cassandre,Erté 服装

#### 导演说明

Clawd 是戴硬草帽、拿黑手杖的踢踏舞者，从头踢踏到尾。开头从第 1 部的白场里淡入；第 4 拍麦克风活过来，声波涌出（有声片来了）。四刀硬切：街口 → 舞台 → 麦克风 → 歌舞队 → Clawd。

#### 成片里的分镜

1. 从白场里淡入：Astor 剧院的雨棚招牌（THE BROADWAY MELODY / ALL TALKING · ALL SINGING · ALL DANCING），灯泡流动；Clawd 戴硬草帽、拿手杖站在左边；镜头缓缓拉远。（0.8s）
2. 舞台全景：装饰艺术台口、台阶上的歌舞女郎，Clawd 在巨大的电容麦克风旁踢踏，麦克风开始一圈圈放出声波；镜头缓缓拉远。（1s）
3. 镀铬弹簧环麦克风特写，声波放射、音符飞出；镜头推近。（0.5s）
4. 沿着踢腿队列横移：羽毛头饰、亮片短裙，腿一排排踢成波浪。（0.5s）
5. Clawd 近景，踢踏中草帽一歪一歪，身后是麦克风环；轻推。（0.5s）

#### 参考出处

Harry Beaumont, 1929,1929 MGM one-sheet,A. M. Cassandre,Erté

### O3 · 西线无战事

#### O3 西线无战事（All Quiet on the Western Front）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：珂勒惠支式木刻：大块的黑、刀刻的白轮廓、粗糙木纹，Clawd 用单独一块橙色版套印。珂勒惠支 1921–22 年的反战版画，和这部片出自同一场战争、同一种悲痛。
- 风格：珂勒惠支式反战木刻
- 关键词：2D·B&W
- 年份：1929/30

#### 风格提示词

仿凯绥·珂勒惠支《战争》组画（1921–22）的表现主义木刻。画面六到七成是实黑；形体之间用白色轮廓刀分开，刀宽为画幅宽的 1/300–1/150；人脸刻成白形，只留几笔黑五官；手要大。人物占满画面，被画框裁切。每刀都有尖的进刀收刀和碎木边，离光越近的刀越宽，刀痕成组排、节奏略不均。墨色 #17130F 印在 #E8DFCA 纸上；纹理只有木纹条和缺墨斑点（±5%）。只有故事围绕的那个主角套一块色版（如 #D97757），平铺在身体或衣服上，刀痕照样压在上面，黑仍占六成以上。光只从一个开口进来（窗、云缝）；灯只刻一小圈短刀痕。人物脚下的地面留不刻的黑。动作安静（呼吸、一个小手势）；慢摇、慢推。避免：灰雾灰调、排刀规整成条纹、血腥。

---

English:

Expressionist woodcut after Käthe Kollwitz, _Krieg_ (1921-22). 60-70% solid black; white contour cuts 1/300-1/150 of frame width separate forms; faces are white shapes with a few black features; hands large. Figures fill the frame, cropped by its edges. Each cut tapers in and out with chipped edges, is wider the nearer it sits to the light, in slightly uneven bundles. Ink #17130F on paper #E8DFCA; texture is only wood-grain streaks and under-inked speckle (±5%). One colour block (e.g. #D97757) only on the hero the story centres on, flat on its body or clothes, cuts over it; black stays 60%+. Light enters through one opening (window, cloud gap); lamps get a short ring of cuts. The ground under figures stays uncut black. Quiet motion (breathing, a small gesture); slow pans and push-ins. Avoid: grey fog or midtones, even striped hatching, gore.

#### 补充

#### 技法关键词

木刻版画,凯绥·珂勒惠支,德国表现主义,双版套印

#### 导演说明

Clawd 扮保罗，戴德军钢盔。整段放慢（1.2 倍）、压得很静：第 3 拍前后开始伸手，用三拍慢慢伸到底；幻影士兵只在最后一镜出现。四刀硬切：战壕里的脸 → 保罗的手臂 → 蝴蝶 → 十字架墓地。

#### 成片里的分镜

1. 沿战壕横摇，扫过刻出来的脸：一个双手捂脸，一个惊恐地看着，一个睡着了。（0.7s）
2. 钢盔下一张直视镜头的脸（致敬 1930 年原海报）；慢推。（0.4s）
3. 中景：Clawd 戴德军钢盔站在射击台上，慢慢把手臂伸向射击孔，孔沿铁罐上停着一只白蝴蝶；镜头推近。（0.9s）
4. 射击孔边白蝴蝶特写，Clawd 的橙色手臂从左边伸进来；推近。（0.7s）
5. 大全景：照明弹下的无人地带和白十字架墓地，幻影士兵的队列淡入、往远处走去；缓缓拉远。（0.6s）

#### 参考出处

Lewis Milestone, 1930,Käthe Kollwitz, Krieg (1921–22),1930 Universal poster

### O4 · 壮志千秋

#### O4 壮志千秋（Cimarron）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：1889 年的金调色蛋白印相全景：柔焦、轻微的横向拖影、奶油高光和暖褐暗部、银盐颗粒，只有 Clawd 手工上色。片子开场就是 1889 年俄克拉何马圈地狂奔，用那一年的照片质感来拍，这一章也保持单色。
- 风格：1889 棕褐蛋白印相全景
- 关键词：2D·Sepia
- 年份：1930/31

#### 风格提示词

会动的 1880 年代金调色蛋白照片。先画边缘柔和的平涂形，按亮度分：主体深（15%–30%），地面 50%–60%，天空约 90%；物面和草丛有看得见的排线（线宽约画幅宽 1/300）。再“印”：转灰度，轻柔焦（约画幅宽 1/800），三层横向错开的淡影随运镜拉长，乘奶油色 #F2DCB4，黑位抬成暖褐 #2E1C0F，显影不匀（±5%），暗角压到 #785634，每帧刷新颗粒（±4%），稀疏灰尘划痕。只给故事围绕的那个主角手工上色（如 #D97757），像透明染料，蒙版羽化 2–3 像素；灯光仍是棕褐。横向全景，中间一条带排满重复小元素：人物、动物、车辆，题材冷清就用篱笆、木桩、树；别让一整块大面占满画面。天空默认发白。运镜：从主角近景 4–5 秒缓出拉到全景。避免：硬墨线、主角以外的颜色、干净的数码天空、发灰的印相。

---

English:

A moving 1880s gold-toned albumen photograph. Paint soft-edged flat shapes by brightness: main subjects dark (15-30%), ground 50-60%, sky about 90%; visible hatching and grass tufts (lines ~1/300 of frame width). Then print: grayscale, slight blur (~1/800 of frame width), a faint smear of three horizontal offset copies growing with camera speed, multiply cream #F2DCB4, lift blacks to umber #2E1C0F, blotchy development (±5%), vignette to #785634, per-frame grain (±4%), dust, scratches. Hand-tint only the hero the story centres on (e.g. #D97757) as transparent dye, mask feathered 2-3 px; lamps stay sepia. Wide panorama: the middle band packed with repeated small elements (figures, animals, vehicles; for a lone subject fences, posts, trees), no big plane dominating. Camera: one 4-5 s ease-out pull back from the hero to the panorama. Avoid: hard ink outlines, colour beyond the hero, a flat grey print.

#### 补充

#### 技法关键词

金调色蛋白印相,西部全景老照片,人物手工上色

#### 导演说明

Clawd 扮扬西·克拉瓦特：白色宽边牛仔帽、领巾，骑黑马冲在最前。整段按 1.1 倍跑。先拉远看到更多的马，再一刀切回近景，第 5 拍拔枪朝天开火。

#### 成片里的分镜

1. 从骑黑马冲在最前的 Clawd 近景开始，一路拉到全景：篷车、驿站马车、尘土里一大片骑手。（1.5s）
2. 切到 Clawd 骑马的近景：举起左轮朝天开枪，画面随着后坐力一震；轻推。（1s）

#### 参考出处

Wesley Ruggles, 1931,Gold-toned albumen prints, 1880s,Currier & Ives (the flying gallop)

### O5 · 大饭店

#### O5 大饭店（Grand Hotel）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：用 three.js 建的圆形大堂，按米高梅的银色黑白调色，Clawd 的橙是唯一的颜色。这部片最出名的是从顶上笔直往下拍、回廊一圈圈收进去的镜头，整个布景就按这一镜来建。
- 风格：米高梅银色黑白 3D 大堂
- 关键词：3D·B&W
- 年份：1931/32

#### 风格提示词

真 3D 场景，默认装饰艺术风大堂（大理石、镀铬、吊灯、亮面棋盘格地面）；室外保留真实场景，表面做出光泽（湿路面、静水），构图对称。环境光遮蔽加柔和辉光，调成 30 年代片厂银色黑白：约四成画面深黑，白位亮度约九成，不发灰。光从一个高处光源成束落下。只有故事围绕的那个主角留色（如 #D97757），至少占画面高度六分之一；暖灯渲染成白光，辉光只在灯旁。颗粒（±3%），灯旁光晕。招牌镜头：平视大全景，望进对称纵深，地面和天花同时入画，地面有倒影；再接 4–6 秒的侧向跟拍；俯拍同心圆、人像棋子只用一次。年代人物有头、帽、四肢，按路线走。对标美术指导 Cedric Gibbons、摄影师 William Daniels。避免：原地踏步、抽象图案铺满画面、偏色。

---

English:

A real 3D set, by default an Art Deco interior (marble, chrome, chandelier, glossy checkerboard floor); outdoors keep the real setting with glossy surfaces (wet pavement, still water) and symmetrical framing. Ambient occlusion, soft bloom; 1930s studio silver: about 40% deep black, glossy whites near 90%, no washed-out greys. Light falls in shafts from one high source. All neutral grey except the hero the story centres on (e.g. #D97757), at least 1/6 of frame height; warm lamps render white, bloom only around them. Grain (±3%), halation. Signature shot: eye-height wide into a deep symmetrical set, floor and ceiling in frame, floor reflections; then 4-6 s tracks; one overhead on rings, figures as chess pieces. Period figures (heads, hats, limbs) walk routes. References: art director Cedric Gibbons, cinematographer William Daniels. Avoid: walking in place, frame-filling abstract patterns, colour casts.

#### 补充

#### 技法关键词

three.js 三维,米高梅银色黑白,装饰艺术室内,俯拍同心构图

#### 导演说明

Clawd 扮门童，戴圆筒小帽，拎一只贴满旅馆标签的皮箱。它是真的在走：每秒 1.4 米、2.4 步，步子和位移对得上。整段 1:1 播放，1.08 秒处从俯拍一刀切到侧面跟拍。

#### 成片里的分镜

1. 从天窗下笔直往下看：六层回廊一圈圈收向钥匙塔，橙色门童是棋盘格大理石上唯一的一个点，正走过地面；镜头慢慢推近。（1.1s）
2. 贴着 Clawd 身高的侧面跟拍：它拎着皮箱往前走，大堂从身后滑过，前方旋转门在转；镜头边跟边往前、往里靠。（1.4s）

#### 参考出处

Edmund Goulding, 1932,Cedric Gibbons (art direction),William Daniels (cinematography)

### O6 · 乱世春秋

#### O6 乱世春秋（Cavalcade）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：慕夏式新艺术装饰画：膨胀的褐色轮廓线、粉彩平涂、马赛克底，中心人物身后一个光环。电影开场就是 1899 年跨年夜一家人举杯迎接新世纪，所以光环做成敲十二点的钟面。
- 风格：慕夏新艺术装饰画
- 关键词：2D
- 年份：1932/33

#### 风格提示词

慕夏式彩色石印。褐色 #4B3326 轮廓线，宽约画幅宽 1/250，背光侧（光默认从左上来）加粗到两倍，两端收尖；粉彩平涂，每块在背光侧叠一层深一档的硬边色。色板：奶油 #F5ECD6 作纸和天空，鼠尾草绿 #A9B490 作植物衣褶，淡金 #CFA55A 作光环装饰，玫瑰 #DBA49C 作皮肤和花；故事围绕的那个主角用一个更浓的强调色（如 #D97757）。横幅：人物和细环纹大光环居中三分之一，两侧拱格，后面铺灰青（鼠尾草绿掺灰）方块马赛克；鞭线藤蔓和花草；底部一条衬线大写铭文，用用户语言，字高约画面 1/25。留白不超过画面八分之一。杏仁眼、厚眼睑；头发或衣料三色成束。石版颗粒、纸斑、暗角。慢摆；下摇到光环再拉远。避免：干净细线、饱和色、空荡背景。

---

English:

Alphonse Mucha colour lithograph. Brown contours #4B3326, about 1/250 of frame width, doubling on the shadow side (light from upper left), tapered ends; pastel flats, each with a hard-edged darker shadow tone. Palette: cream #F5ECD6 paper/sky, sage #A9B490 foliage/drapery, pale gold #CFA55A halo/ornament, rose #DBA49C skin/flowers; the hero the story centres on in one stronger accent (e.g. #D97757). Wide frame: figure and a big ring-filled halo in the middle third, arched panels either side, behind them a muted-teal (sage plus grey) square-tile mosaic; whiplash vines, local flowers; a bottom band of serif capitals in the user's language, 1/25 of frame height. No plain area over 1/8 of frame. Almond eyes, heavy lids; hair or cloth in three-tone strands. Litho grain, paper mottle, vignette. Slow sway; tilt down to the halo, pull back. Avoid: thin clean lines, saturated colour, empty backgrounds.

#### 补充

#### 技法关键词

阿尔丰斯·慕夏,彩色石印,新艺术装饰纹样

#### 导演说明

Clawd 是举杯的马里奥特家一员：丝质高礼帽、白领结、手持香槟碟。第 3 拍钟敲十二点、光环一闪，紧接着切到举杯，Clawd 一跳把杯子举起来。1:1 播放，两刀硬切，最后一个拉远停在整张海报上。

#### 成片里的分镜

1. 从 CAVALCADE 标题和奔马横饰带往下摇到钟面光环并推近；指针合到 XII，敲钟那一下光环一闪。（1.1s）
2. 举杯中景：戴高礼帽、白领结的 Clawd 一跳，举起香槟碟，两侧的简和罗伯特也举杯；轻拉。（0.8s）
3. 拉远到整幅慕夏装饰画：三只杯子举着，玫瑰花瓣飘落，底部是 LONDON · XXXI DECEMBER MDCCCXCIX · A NEW CENTURY 铭文带。（0.6s）

#### 参考出处

Frank Lloyd, 1933,Alphonse Mucha, The Seasons (1896),Alphonse Mucha, Zodiac (1896),Fox 1933 poster (the galloping horses)

### O7 · 一夜风流

#### O7 一夜风流（It Happened One Night）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：1934 年的黑白橡皮管卡通：粗细变化的墨线、饼切眼、白手套，赛璐璐平涂叠在灰阶水彩背景上，带胶片颗粒。和电影同一年，公路喜剧的笑点也适合卡通的节奏。
- 风格：30 年代黑白橡皮管卡通
- 关键词：2D·B&W
- 年份：1934

#### 风格提示词

30 年代初的黑白橡皮管卡通。角色：软管四肢、白手套、饼切眼、圆脑袋，三到四头身；墨线 #141414 粗细变化（画幅宽 1/400–1/150），背光一侧变粗（默认光从左上）；角色平涂只用纯黑、纯白，加至多一种浅灰作硬阴影，黑面一道高光。背景只用中间灰（明度 30%–80%），不用纯黑白：铅笔线不擦，灰色水彩罩染，边缘积水有颗粒沉淀。只有故事围绕的那个主角带颜色（如 #D97757）：整个身体，主角是人时只给关键道具。加 ±1 像素片门抖动、24 fps 颗粒（±4%）、闪烁、划痕、灰尘。动作都有预备、冲过头再回落：落地压扁、快动拉长、吃惊时弹眼，碰撞时镜头轻震。对标弗莱舍工作室的 Betty Boop 短片、迪士尼《糊涂交响曲》的背景。避免：光滑矢量线、角色发灰和背景糊在一起。

---

English:

Early-1930s black-and-white rubber-hose cartoon. Characters: noodle limbs, white gloves, pie-cut eyes, round heads; thick-thin ink #141414 (1/400-1/150 of frame width) swelling away from the light (default upper left); fills pure black and white plus at most one light grey for the hard shadow, gloss on blacks. Backgrounds stay mid-grey (30-80%), never pure black/white: graphite lines left in, grey watercolour washes with pooled edges and granulation, paper grain. Only the hero the story centres on has colour (e.g. #D97757): its whole body, or its one key prop if the hero is human. ±1 px gate weave, grain (±4%), flicker, scratches, dust. Actions anticipate, overshoot, settle: squash on landing, stretch on fast moves, eyes pop when surprised, a camera jolt on hits. References: Fleischer's Betty Boop shorts; Disney's Silly Symphonies backgrounds. Avoid: smooth vector lines, grey characters merging with the background.

#### 补充

#### 技法关键词

弗莱舍橡皮管,赛璐璐上色,糊涂交响曲水彩背景,放映胶片磨损

#### 导演说明

Clawd 扮彼得：灰色软呢帽、松开的条纹领带、一撇小胡子，手臂末端戴白手套。第 3–4 拍艾莉撩裙子，第 5 拍车急刹停下（只有这一下放回 1 倍速），Clawd 的目瞪口呆正好卡在这一下。两刀硬切：拇指 → 双人 → 收尾。

#### 成片里的分镜

1. Clawd 竖起的白手套大拇指和得意的脸，身后是空路，一辆车从坡顶开过来；慢推。（0.7s）
2. 双人镜头：Clawd 在路边竖拇指，艾莉坐在栅栏上把裙摆撩到小腿；轻拉。（0.7s）
3. 收尾全景：车在两人中间急刹，司机眼珠弹出来；Clawd 瞪大眼、张开双手，帽子跳起；急停那一下镜头一震。（1.1s）

#### 参考出处

Frank Capra, 1934,Fleischer Studios, Betty Boop (1932–34),Disney, Silly Symphonies backgrounds,1934 Columbia one-sheet

### O8 · 叛舰喋血记

#### O8 叛舰喋血记（Mutiny on the Bounty）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：18 世纪英国海军部海图的铜版画：恒向线、罗盘玫瑰、水深数字、手工淡彩，邦蒂号是图上的一幅船舶插画。这部片讲的是一次航行，所以整段都留在海图上。
- 风格：海军部海图铜版画
- 关键词：2D
- 年份：1935

#### 风格提示词

18 世纪末的铜版地图，默认是英国海军部海图（内陆题材换成测绘图）。明暗全靠刻刀细排线和交叉排线，线宽约画幅宽的 1/1200；线宽设下限，细小处变暗而不是消失。墨色 #1C1610 印在 #EFE3C4 直纹纸上，带淡霉斑和折痕。只上很薄的手工淡彩：沿水边的海蓝 #9EBCBC，陆地 #B8C08C；故事围绕的那个主角（如 #D97757）是唯一的浓色。32 向罗盘玫瑰拉出恒向线网、刻度边框、晕滃山形、装饰图名框、一个装饰物（如海怪）、衬线字。情节放进一幅不加边框的排线插画，排线向纸面渐隐；推到底时插画占画面高度 60%–75%。运镜：一个 5–6 秒的镜头从整张图滑进插画，四周留着地图；一条虚线路线自己画出来。避免：切出纸面、浓重水彩、僵硬的人物。

---

English:

A late-18th-century copperplate map, default an Admiralty sea chart (inland: a survey map). Fine burin hatching and cross-hatching (lines ~1/1200 of frame width) give all tone; a minimum line width makes small detail darken, not vanish. Ink #1C1610 on laid paper #EFE3C4, light foxing, folds. Thin hand colour: water #9EBCBC along edges, land #B8C08C; the hero the story centres on (e.g. #D97757) is the one strong colour. Rhumb lines from 32-point roses, a graduated border, hachured hills, cartouche, one ornament (e.g. a sea monster), serif lettering. Put the action in an unboxed engraved vignette fading into the chart, filling 60-75% of frame height at the end of the move. Camera: one 5-6 s glide from the whole sheet into the vignette, chart still around it; a dotted route inks itself in. Avoid: cropping the paper, heavy washes, stiff figures.

#### 补充

#### 技法关键词

18 世纪海军部海图,铜版线刻,手工淡彩,Robert Dodd 的版画

#### 导演说明

Clawd 扮弗莱彻·克里斯蒂安：横戴双角帽、手持弯刀。整段不离开海图，一个镜头滑进去，不切。第 4 拍举刀，紧接着刀锋一闪指向小艇；最后几拍小艇往船尾漂开。

#### 成片里的分镜

1. 一镜到底：从整张海图开始，邦蒂号沿虚线航迹前进，镜头滑进图上的船舶插画，四周仍是恒向线和罗盘玫瑰；甲板上 Clawd 举起弯刀、指着布莱让他下船，小艇落到船尾，驶向帝汶的航迹在图上一路画出来。（2.5s）

#### 参考出处

Frank Lloyd, 1935,Robert Dodd, The Mutineers turning Lieut. Bligh… adrift (1790),British Admiralty and Cook-voyage charts, 1770s–80s,Thomas Rowlandson

### O9 · 歌舞大王齐格飞

#### O9 歌舞大王齐格飞（The Great Ziegfeld）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：用 three.js 建的旋转螺旋“婚礼蛋糕”舞台，米高梅银色黑白：缎面、雪纺和鸵鸟羽毛衬在深黑里，只有 Clawd 是颜色。《A Pretty Girl Is Like a Melody》那座 175 级的螺旋舞台是这部片的名场面。
- 风格：银色黑白 3D 螺旋婚礼蛋糕舞台
- 关键词：3D·B&W
- 年份：1936

#### 风格提示词

真 3D 舞台大场面，调成 30 年代片厂银色黑白：把题材的世界搭成圆形分层转台上的歌舞布景，慢慢转（每秒约 3 度），挂满垂幔花环；题材里的人变成一排排穿戏服、有脸有手的合唱队。灰阶：戏服浅缎灰，布景中灰，褶皱大幕更深，剧场深黑；白色不到纯白。正面柔和主光，轮廓光更亮，把缎子和羽毛的边勾到近白。淡光柱，颗粒（±3%）。只有故事围绕的那个主角留色（如 #D97757），灯都渲染成白光。招牌镜头：贴低的中景沿层台看过去，人物占画面高度四分之一到三分之一，主角在前排。再接帷幕升起（3 秒）、10 秒吊臂上升，落到平视主角的中景。对标 Robert Z. Leonard《歌舞大王齐格飞》（1936）。避免：平均打光、没脸的锥形人、转得太快。

---

English:

Real 3D stage spectacle in 1930s studio silver: the subject's world built as a revue set on a round tiered platform turning about 3° per second, draped and garlanded; its people become rows of costumed chorus figures with faces and arms. Costumes light satin grey, set mid-grey, pleated curtain backdrop darker, theatre deep black; whites below pure white. Soft front key; brighter rim lights edging satin and feathers near-white. Faint shafts, grain (±3%). All neutral grey except the hero the story centres on (e.g. #D97757); lamps render white. Signature shot: low medium along the tiers, figures 1/4-1/3 of frame height, the hero on the front tier. Then a 3 s curtain rise, a 10 s crane up to a level medium of the hero. Reference: Robert Z. Leonard, _The Great Ziegfeld_ (1936). Avoid: flat lighting, faceless cones, fast spinning.

#### 补充

#### 技法关键词

three.js 三维,米高梅银色黑白,1936 年歌舞大场面,鸵鸟羽毛与雪纺

#### 导演说明

Clawd 是蛋糕顶上的明星：水钻头带上一丛鸵鸟羽毛像喷泉一样翻落。场景按 1.2 倍跑；明星留到最后一刀才露脸，第 5 拍它转身、一跳、双臂甩成 V 字。两刀硬切连起帷幕、吊臂和顶层。

#### 成片里的分镜

1. 正面低机位：雪纺帷幕从旋转的蛋糕舞台上飞起，一层层举扇的女郎露出来，顶上是小小的 Clawd；镜头往上仰。（0.9s）
2. 沿螺旋吊臂上升，扫过羽毛扇、白色三角钢琴和小提琴手，停在顶层之下。（0.8s）
3. 几乎平视的中景：顶上的 Clawd 戴鸵鸟羽毛头饰，转身面对镜头，双臂甩成 V 字；慢推。（0.8s）

#### 参考出处

Robert Z. Leonard, 1936,Cedric Gibbons and John Harkrider (sets and costumes),Oliver T. Marsh, Ray June, George Folsey (cinematography)

### O10 · 左拉传

#### O10 左拉传（The Life of Emile Zola）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：报纸活字印刷加 1890 年代线刻插图：木活字大标题、密排铅字正文，泛黄新闻纸上的油墨外扩和缺墨，人物用排线画。这部片最有名的画面就是 1898 年 1 月 13 日《震旦报》的《我控诉》头版。
- 风格：报纸活字印刷 + 线刻插图
- 关键词：2D·B&W
- 年份：1937

#### 风格提示词

1890 年代的报纸印刷。文字先排成清晰墨版再“印”：约 1 像素模糊加噪声阈值切边，做出油墨外扩、字边毛糙、局部缺墨、淡淡的背面镜像透字。版面语法：报头、横贯全宽的木活字大标题（约画面高度 1/6）、3–6 栏小字正文（用用户的语言，字高约画面 1/80）夹着一幅大线刻插图。木活字一字一块，带木纹。所有画面都是线刻：线宽约画幅宽 1/1000、间距约 1/400，顺着形体走，交叉排线只用在暗部，背光一侧轮廓加粗，远处用淡墨。暖黑 #17130F 印在新闻纸 #E8E0CC 上；故事围绕的那个主角单独一块强调色版（如 #D97757），套印偏 1–2 像素。动起来：活字块砸下、回弹、留下印迹；一个反复的机械动作，报纸翻页。避免：干净的数码字体、平滑灰调、其他颜色。

---

English:

1890s newspaper print. Set text as a sharp mask, then print: ~1 px blur and a noisy threshold for ink spread, ragged edges, under-inked patches, faint mirrored show-through. Page grammar: masthead, a wood-type headline across the width (~1/6 of frame height), 3-6 columns of small type in the user's language (~1/80 of frame height) flanking one large engraved picture. Wood-type letters are grained blocks. Everything pictured is a line engraving: hatching lines about 1/1000 of frame width, spaced 1/400, following the form, cross-hatching only in darks, heavier shadow-side contours, paler distance. Warm black #17130F on newsprint #E8E0CC; the hero the story centres on gets one accent plate (e.g. #D97757), offset 1-2 px. Motion: type blocks slam down, bounce and leave their print; one repeating mechanical motion, pages turning. Avoid: clean digital type, smooth grey shading, other colours.

#### 补充

#### 技法关键词

木活字大标题,新闻纸活字印刷,1890 年代线刻

#### 导演说明

Clawd 扮左拉：夹鼻眼镜、鹅毛笔、手里拿着当天的报纸。第 2 拍最后一个字母落下，整版一震；第 3 拍它从报纸上抬头，鹅毛笔高高举起。场景按 1.05 倍跑，两刀硬切：大标题 → 左拉 → 印刷机。

#### 成片里的分镜

1. 《震旦报》头版特写（JEUDI 13 JANVIER 1898）：“J'Accuse…!”的木活字一个个砸下来，最后一个落下时整版一震；镜头推近。（0.9s）
2. 中景：扮左拉的 Clawd 站在头版前，从手里的报纸上抬起头，一跳，把鹅毛笔高高举起，右边报童在叫卖；轻拉。（0.8s）
3. 轮转印刷机在转，印刷工举起湿报纸，报纸一张张飞出来；镜头拉远并向右移。（0.8s）

#### 参考出处

William Dieterle, 1937,L'Aurore front page, 13 January 1898,Le Petit Journal and L'Illustration line engravings,Marinoni rotary press

### O11 · 浮生若梦

#### O11 浮生若梦（You Can't Take It with You）

- 分类：O 奥斯卡 98 部 · 默片与有声 1927–1938
- 长什么样：30 年代 WPA 丝网海报：六色不透明平涂油墨、分色渐变、轻微套印错位，印在棉浆纸上。1936–39 年联邦艺术计划的海报就是这部片同年代的美国平面语言，也和第 10 部的报纸拉开距离。
- 风格：WPA 丝网海报
- 关键词：2D
- 年份：1938

#### 风格提示词

1936–39 年 WPA 联邦艺术计划的丝网海报。六色不透明油墨从浅到深套印，后印的版要在不该盖住的浅色形（云、太阳、高光）处镂空：奶油 #F0E2C0 给光和云，赭 #E0A842、朱红 #C84A2A 给天空和暖色面，青 #22686E 给水和阴影，主角专用色（如 #D97757，只用在故事围绕的那个主角身上），最后印深棕描边 #322018。阴影是深一色叠印，不用灰。大面积用分色渐变：两色 2–3 级粗台阶，中间一级是两色叠印。每版套偏 1–3 像素，模版边缘游移，刮板拖痕、漏印，平涂上都有暖色棉浆纸纹（±5%）。人物占画面高度二分之一到三分之二：大块面、月牙形暗面、棕色描边、脸有表情。留一条粗体大写标题，用用户的语言。慢推，一版一版弹出来。避免：网点、平滑渐变、干净的矢量平涂。

---

English:

A 1936-39 WPA (Federal Art Project) silkscreen poster. Six opaque inks printed light to dark, each later screen cut away around lighter shapes (clouds, sun): cream #F0E2C0 for light, ochre #E0A842 and vermilion #C84A2A for sky and warm planes, teal #22686E for water and shade, the hero's own ink (e.g. #D97757, only on the hero the story centres on), brown keyline #322018 last. Shadows: a darker ink overprinted, never grey. Big areas get split-fountain blends: two inks in 2-3 coarse steps, the middle one their overprint. Screens 1-3 px off register; wandering stencil edges, squeegee streaks, warm rag-paper grain (±5%) on every flat. Figures fill 1/2-2/3 of frame height: big planes, crescent shadows, expressive faces. A bold capital title band, user's language. Slow pushes; screens pop in one by one. Avoid: halftone dots, smooth gradients, clean vector flats.

#### 补充

#### 技法关键词

30 年代 WPA 丝网印,分色渐变,六色不透明平涂油墨

#### 导演说明

Clawd 扮凡德霍夫爷爷：圆形金属框眼镜、口琴，拐杖靠在椅子边。一屋子人各干各的，地下室的烟花在最后一镜里越炸越大。两刀硬切：客厅 → 口琴 → 烟花。

#### 成片里的分镜

1. 整个凡德霍夫家客厅，像一张海报：Clawd 扮爷爷，戴圆眼镜坐在青色扶手椅里吹口琴，埃西在窗前踮脚跳舞，科伦科夫高喊拍子，德皮纳从地下室活板门里探出头；轻拉。（0.8s）
2. Clawd 近景：圆眼镜、口琴，音符往上飘，德皮纳在画面边上；推近。（0.6s）
3. 回到客厅，地下室的烟花炸开：火箭、星爆和烟柱填满屋子；镜头拉远。（1.1s）

#### 参考出处

Frank Capra, 1938,WPA Federal Art Project silkscreen posters, 1936–39,1938 Columbia one-sheet

### O12 · 乱世佳人

#### O12 乱世佳人（Gone with the Wind）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：厚涂油画：刮刀色块、颜料堆起的棱，Technicolor 的热度——从金色烧到血红的天空、红土、黑色剪影。全片的色彩从《乱世佳人》开始降临，第一张满色画面就是夕阳下的塔拉。
- 风格：Technicolor 厚涂油画
- 关键词：2D
- 年份：1939

#### 风格提示词

1939 年 Technicolor 配色的厚涂油画。刮刀色块：天空用长条横向色带（长为画幅宽的 1/15–1/6，厚约 1/60），地面和人物用顺形体的短笔触，之间留出平静、薄涂的区域；颜料棱受左上方的光，越亮越厚，薄处露布纹。默认是落日天空，从酒红 #3A0912 经大红 #A8241A、橙 #F27A22 烧到金 #FFD878；地面红褐 #6E2214；剪影是带暖意的近黑；故事围绕的那个主角保持看得清的暖中间调（如 #D97757），不做成剪影。强逆光，金色轮廓光；近景加一道暖色侧光照亮半边脸和手。构图像史诗海报：大块深色剪影（树、房子、岩石、人物）压在低地平线上。灯火用油画火焰。运镜：全景慢推，低机位推近主角，最后吊臂升起看大景。避免：大小一样的碎块铺满画面、脏棕色、平滑渐变。

---

English:

Impasto oil in a 1939 Technicolor palette. Palette-knife slabs: long horizontal sky bands (1/15-1/6 of frame width long, about 1/60 tall), shorter strokes following form on land and figures, calm thin areas between; ridges lit from upper left, paint thickest in highlights, canvas weave where thin. Default sunset sky: wine #3A0912, red #A8241A, orange #F27A22, gold #FFD878; ground red-brown #6E2214; warm near-black silhouettes. The hero the story centres on stays a readable warm mid-tone (e.g. #D97757), never a silhouette. Strong backlight, gold rims; in close shots a warm side light on half the face and hands. Epic-poster composition: big dark silhouettes (trees, buildings, rocks, figures) on a low horizon. Lamps as painted flames. Camera: slow push on the wide, low push-in on the hero, crane up to a vista. Avoid: tiled same-size strokes, muddy browns, smooth gradients.

#### 补充

#### 技法关键词

厚涂油画,刮刀,1939 年 Technicolor 配色,史诗海报画

#### 导演说明

Clawd 扮斯嘉丽：系绿缎带的宽檐草帽，手里一根萝卜。前 7 拍天空从金色烧到血红，第 6 拍举起萝卜。四刀硬切走过塔拉、发誓、亚特兰大和车站，最后 5 拍是一条升降长镜头。

#### 成片里的分镜

1. 塔拉剪影全景：大橡树、白房子和雪松黑压压地立在从金色烧向血红的天空下，Clawd 站在红土丘上拿着萝卜；慢推。（1.7s）
2. 压低地平线推近，背后是燃烧的天空：戴绿缎带宽檐草帽的 Clawd 把萝卜高高举起，逆光一圈金边。（1s）
3. Clawd 脸和草帽的近景，缎带尾巴在风里翻飞。（0.4s）
4. 亚特兰大大火：马车冲过燃烧的仓库和木构架，Clawd 坐在瑞德旁边的驾座上，后面是普莉西和梅兰妮；镜头跟着横移，前景火舌掠过。（1.5s）
5. 火车站一条升降长镜头：从站在伤兵中间的 Clawd 一路升高后退，一排排伤兵铺满红土直到地平线，场中一面破旗，Clawd 只剩一个橙色小点。（2.1s）

#### 参考出处

Victor Fleming, 1939,Ernest Haller and Ray Rennahan (Technicolor cinematography),William Cameron Menzies (production design),1939 poster

### O13 · 蝴蝶梦

#### O13 蝴蝶梦（Rebecca）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：粗纹纸上的炭笔画：天鹅绒般的黑、抹开的灰，月光和雾用橡皮擦出来。希区柯克的《蝴蝶梦》是一场黑白哥特梦，庄园先在雾里、后在火里，炭笔两样都画得出来。
- 风格：哥特炭笔画
- 关键词：2D·B&W
- 年份：1940

#### 风格提示词

有纹的纸上画炭笔。纸纹细（颗粒约画幅宽 1/600）：轻压只挂纹峰，重压填满纹谷。颗粒只在中间调；黑如天鹅绒，擦白是干净纸面。明暗：约六成画面暗到中灰，一成半深黑，在最近的前景和最大块面上，亮处少。炭色 #121111，纸色 #EEECE7。笔法：藤炭干笔断线，炭条侧锋顺形体宽扫（宽为画幅宽 1/60–1/30），排线，手指抹，橡皮擦出边光和光晕；雾是在铺好的灰调上横向擦出来的（如 William Kentridge 的动画素描）。只有故事围绕的那个主角用粉彩（如 #D97757），铺得较实、透点纸纹，炭笔勾边；火焰保持炭黑和纸白。月光从上方来，两三层雾带不同速横漂。运镜：主观镜头慢推，前景向两边分开。避免：数码噪点、光滑的数码光晕、发灰的黑、空亮的天空。

---

English:

Charcoal on toothed paper. Fine tooth (grain ~1/600 of frame width): light pressure catches only the peaks, heavy pressure fills the valleys. Grain only in midtones; velvet blacks, clean-paper lifts. Values: ~60% dark-to-mid grey, 15% deep black in the nearest foreground and largest masses, lights small. Charcoal #121111 on paper #EEECE7. Marks: broken vine lines, side-of-the-stick sweeps (1/60-1/30 of frame width) following form, hatching, finger smudges, eraser lifts for edges and glows; mist is horizontal streaks erased out of a toned area (as in William Kentridge's animated drawings). Only the hero the story centres on is in pastel (e.g. #D97757), laid fairly solid, tooth peeking through, outlined in charcoal; flames stay charcoal-and-paper. Moonlight from above; 2-3 fog bands drift at different speeds. Camera: slow subjective push, foreground parting. Avoid: digital noise, smooth digital glows, grey blacks, empty bright skies.

#### 补充

#### 技法关键词

藤炭笔,橡皮擦白与手指抹开,William Kentridge,哥特悬疑

#### 导演说明

Clawd 扮第二任德温特夫人：天鹅绒发箍、开衫，仰望庄园。开场的梦境推进里没有它；接着三刀硬切：Clawd → 起火的庄园 → 丹弗斯太太。每一镜都在往里推，2.5 秒一路推向大火。

#### 成片里的分镜

1. 沿着荒草蔓生的月下车道主观推进，树林分开，雾里露出曼德利，几扇本不该亮的窗亮着灯。（0.9s）
2. Clawd 近景，扮第二任德温特夫人：天鹅绒发箍、开衫翻领，身后是曼德利；慢推。（0.6s）
3. 月光下的曼德利，镜头推近，火从一扇扇窗里烧起来。（0.5s）
4. 丹弗斯太太一动不动站在燃烧的窗口，双手交叠，冷脸被平光照着；镜头往她脸上推。（0.5s）

#### 参考出处

Alfred Hitchcock, 1940,George Barnes (cinematography),William Kentridge (charcoal animation),Odilon Redon, the noirs

### O14 · 青山翠谷

#### O14 青山翠谷（How Green Was My Valley）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：用 1941 年原海报金黄加绿配色的不透明水粉：扎实的色块、煤黑的渣山、Kyffin Williams 式厚重的深色山体和断续描边。用水粉而不用木刻，和第 3 部区分开；画的是矿工唱着歌走下山谷回家。
- 风格：威尔士山谷水粉
- 关键词：2D
- 年份：1941

#### 风格提示词

仿威尔士画家 Kyffin Williams 的不透明水粉。方向性笔触宽为画幅宽 1/80–1/40，长是宽的 2–5 倍，边缘毛糙，完全覆盖；房子、墙、山脊用断续深色短线勾边；暗山上刮几笔亮绿或灰蓝。色板：天空和光淡金 #F1C565（别成芥末黄），田野绿 #86A03F，暗部煤黑 #1D1B1E，远山和水面灰蓝 #48505E，小点缀黄 #F6CF2F，其他颜色由这几色调出；故事围绕的那个主角用 #D97757，至少占画面高八分之一。田野和天空偏亮（约六成），山和房子偏暗。暖色调色不超过一成，暗角，颗粒。默认傍晚低角度侧光，田野受光，山脊有轮廓光。从高处真透视取景，一条路把视线引下去；小房子（或墙、石块）顺山坡一级级排开。动起来：烟或云循环飘动，横向跟拍。避免：水彩透明感、矢量平涂、发暗发脏。

---

English:

Opaque gouache after Welsh painter Kyffin Williams. Directional strokes 1/80-1/40 of frame width, 2-5 times as long, ragged, fully covering; broken dark dashes outline buildings, walls and ridges; dark hills flecked with lighter green or slate knife marks. Palette: sky and light pale gold #F1C565 (not mustard), fields green #86A03F, darks coal #1D1B1E, far hills and water slate #48505E, small accents yellow #F6CF2F, other colours mixed from these; the hero the story centres on #D97757, at least 1/8 of frame height. Fields and sky light (~60%), hills and buildings dark. Warm grade under 10%, vignette, grain. Default low late-afternoon side light: fields lit, ridges rim-lit. From high ground in true perspective, a path leading the eye down; small repeated buildings (or walls, rocks) stepping along slopes. Motion: looping smoke or cloud, a lateral track. Avoid: watercolour transparency, vector fills, mud.

#### 补充

#### 技法关键词

不透明水粉,Kyffin Williams 刮刀风景,1941 原海报配色

#### 导演说明

Clawd 扮少年休：粗花呢平顶帽、打结的红围巾、一枝黄水仙。先坐在山顶看山谷，再跟着唱歌的矿工齐步走下街。两刀硬切：山谷 → 井架大轮 → 街道。

#### 成片里的分镜

1. 山顶黄水仙丛里俯瞰：戴平顶帽、系红围巾的 Clawd 坐在左前景，手拿一枝黄水仙，排屋街一路通到谷底的井架和煤渣山；慢拉。（1s）
2. 井架和转动的大轮特写，后面绿坡上爬满排屋；固定机位。（0.5s）
3. 沿排屋街的横向跟拍：下工的矿工分三排往下走，脸上是煤灰，边走边唱；Clawd 走在前排，房子从身后滑过。（1s）

#### 参考出处

John Ford, 1941,Arthur C. Miller (cinematography),Kyffin Williams,1941 poster

### O15 · 忠勇之家

#### O15 忠勇之家（Mrs. Miniver）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：二战英国本土战线的石印海报：砖红、深绿、奶油、灰蓝的有限套色，阴影是石版蜡笔颗粒。配影片结尾：被炸穿屋顶的乡村教堂里全村唱诗，喷火式战机从破洞上方飞过。
- 风格：英国战时石印海报
- 关键词：2D
- 年份：1942

#### 风格提示词

做成 1942 年英国战时的石印海报。造型简化有力，三版套印，略错位 1–3 像素：色版承载所有平涂；冷灰蓝蜡笔版压暗每一处阴影，带短而斜的石纹颗粒（不用网点）；墨绿黑轮廓版给每个形描一圈约画幅宽 1/500 的线，人物和云也要描。配色按用途：奶油 #EBDFC2 是纸色和亮部，灰蓝 #8497A6 是天空和阴影，砖红 #A23F2D 和深绿 #34503F 只作点缀，合计不超过画面四分之一；棕色和肤色由奶油加砖红调出；轮廓色 #1E2422。场景可以排满。天空用喷枪渐变，只有纸纹每秒 12 帧跳动。浅色光带顺着光源方向斜落，照到之处阴影版消失。人物正面站立，像海报里的人。镜头慢移带视差、上摇。对标 Frank Newbould、Abram Games。避免：网点阴影、干净的矢量边、大片饱和色。

---

English:

A 1942 British wartime stone-lithograph poster. Simple, strong shapes from three plates, 1-3 px off register: a colour plate with all flat fills; a grey-blue crayon plate darkening every shadow with short slanted stone grain; a green-black key line about 1/500 of frame width around every shape, figures and clouds included. Palette by role: cream #EBDFC2 paper and highlights, grey-blue #8497A6 sky and shadow, brick red #A23F2D and deep green #34503F as accents, at most a quarter of the frame; browns and skin mixed from cream and brick; key #1E2422. Scenes may be full. Airbrushed skies; only the paper grain boils at 12 fps. Pale light bands, angled from the source, cancel the shadow plate. Figures stand frontally. Camera: slow drifts, a tilt up. References: Frank Newbould, Abram Games. Avoid: dot screens, clean vector edges, big saturated fields.

#### 补充

#### 技法关键词

石印 + 蜡笔阴影版,Frank Newbould、Abram Games 二战海报,英国信息部海报配色

#### 导演说明

Clawd 扮米尼弗夫人：花边草帽、赞美诗集和红色的「米尼弗夫人」玫瑰。全景里它在唱诗；切到近景时听见引擎声，停下抬头；第三个镜头是它的视线，穿过屋顶破洞看喷火式编队飞过。三个硬切，靠一个抬头的动作连起来。

#### 成片里的分镜

1. 全景，顺着被炸的教堂中殿看过去：村民站在长椅间唱诗，阳光成柱照下；Clawd 戴花边草帽坐在第一排，拿着赞美诗集和红玫瑰在唱。镜头微微后拉。（0.8s）
2. Clawd 和玫瑰的近景：引擎声传来，它停下不唱，抬头看向屋顶。镜头轻推。（0.6s）
3. 从教堂里垂直仰拍屋顶的破洞：断裂的椽子框住天空，喷火式战机排成 V 字飞过。镜头慢推并略微旋转。（1.1s）

#### 参考出处

William Wyler, 1942,Joseph Ruttenberg (cinematography),Frank Newbould, Your Britain — Fight for it Now (1942),Abram Games,Mrs. Miniver one-sheet (1942)

### O16 · 卡萨布兰卡

#### O16 卡萨布兰卡（Casablanca）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：影片本身的样子：Arthur Edeson 的片厂黑白，画成精修剧照：带眼神光的柔焦特写、百叶窗投影、烟雾里的光柱。扮里克的 Clawd 是唯一的颜色。
- 风格：好莱坞片厂柔光黑白
- 关键词：2D·B&W
- 年份：1943

#### 风格提示词

40 年代好莱坞片厂黑白，画成精修剧照。形体是边缘干净的喷枪明暗块。人脸用短光位：主光照亮离镜头远的那半边脸，靠近镜头的脸颊落在暗部，留一块伦勃朗三角光；每只眼两个眼神光。条状影子借手边的东西（百叶窗、栏杆、树枝），斜落在物面上；光柱只在烟雾飘过处显形。明暗：三到四成画面是深黑，白色面积小而发光；外景天空中暗灰。调色：轻柔光溢出、S 曲线、细颗粒（±3%）、柔暗角、轻微闪烁；雾只在局部。只有故事围绕的那个主角的身体或衣服保留颜色（如 #D97757），皮肤和灯光都是灰阶。镜头：长运镜，推向一张脸，再拉远退进雾里。对标摄影师 Arthur Edeson（《卡萨布兰卡》，Michael Curtiz，1942）。避免：平光、整片灰雾、僵硬的胸像。

---

English:

1940s Hollywood studio black-and-white, painted like a retouched glamour still. Forms: smooth airbrushed tone blocks. Faces: short key (light on the face's far side from camera; the near cheek in shadow, holding a Rembrandt triangle of light), two catchlights per eye. Slatted shadows from anything at hand (blinds, railings, branches) fall diagonally across surfaces; light shafts show only in smoke or fog. Values: 30-40% of the frame deep black, whites small and glowing; outdoor skies mid-dark. Grade: diffusion glow, an S-curve, fine grain (±3%), soft vignette, faint flicker; fog stays local. Only the hero the story centres on keeps colour, on its body or costume (e.g. #D97757); skin and lamps stay grey. Camera: a long glide, a push to a face, a pull-back into fog. References: cinematographer Arthur Edeson (_Casablanca_, Michael Curtiz, 1942). Avoid: flat lighting, grey haze, stiff busts.

#### 补充

#### 技法关键词

喷枪精修剧照人像,Arthur Edeson 片厂布光,柔光镜与银盐颗粒

#### 导演说明

Clawd 扮里克：咖啡馆里是领结和香槟碟杯，机场上是软呢帽和竖起的风衣领。咖啡馆是一条不断的运镜，收在它举杯（"Here's looking at you, kid"）；正中那一拍是全段唯一的硬切，跳到机场，一个回头加一次长拉远收尾。

#### 成片里的分镜

1. 一条运镜穿过里克的咖啡馆：越过吊扇和烟雾滑到弹琴的萨姆和靠在琴上的伊尔莎，推向她泪光渐起的柔焦脸，再横移过整个房间，落到桌边系着领结的 Clawd，它举起香槟杯。（2.5s）
2. 硬切到雾中机场：Clawd 戴软呢帽、竖着风衣领的近景，它回头一瞥；镜头长长地拉远，露出伊尔莎、雷诺上尉和雾里螺旋桨转动的 Electra 客机。（2.5s）

#### 参考出处

Michael Curtiz, 1942,Arthur Edeson (cinematography),Casablanca one-sheet (1942)

### O17 · 与我同行

#### O17 与我同行（Going My Way）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：逆光的哥特彩色玻璃：铅条拼起的色玻璃、灰调描出的人脸、沙特尔蓝和宝石红边框，彩光洒在教堂地上。奥马利神父和唱诗班嵌在窗里，头顶是金色星章。
- 风格：逆光哥特彩色玻璃窗
- 关键词：2D
- 年份：1944

#### 风格提示词

逆光的哥特彩窗，占画面高度八到九成、宽度约六成，两边露出相邻发光的窗。每个形状是一块切好的玻璃：每块明度浮动约 8%，有流纹气泡和褐色内描边，外压黑铅条（宽约画幅宽 1/250）。天空和空地切成菱形格（每格约画幅宽 1/30）；边框是带圆珠的宝石红。主要人物至少占窗高一半，用尖细的深褐线描脸和衣褶。配色按用途：背景钴蓝 #1B3F9E，边框宝石红 #B3121F，高光金 #E3A526，铅条 #16161A；皮肤淡琥珀；景物用深绿、青绿。只有故事围绕的那个主角是橙色玻璃（如 #D97757）。亮玻璃光晕吃进铅条；彩光落在地面和窗台上。镜头：下摇、横摇，落到光斑上。对标沙特尔大教堂、Harry Clarke。避免：平涂、随意切割、窗四周大片暗墙。

---

English:

A backlit Gothic stained-glass window filling 80-90% of frame height and ~60% of width, neighbours glowing at edges. Every shape is cut glass: lightness varied ±8% per piece, streaks, seed bubbles, a brown edge mat, black lead (about 1/250 of frame width). Sky and empty ground: diamond quarries (about 1/30 of frame width); the border is ruby with beads. The main figure is at least half the window's height, in dark-brown grisaille line. Palette by role: background cobalt #1B3F9E, border ruby #B3121F, highlights gold #E3A526, lead #16161A; skin pale amber; scenery deep greens. Only the hero the story centres on is orange glass (e.g. #D97757). Bright glass blooms into the leads; coloured light spills onto floor and sill. Camera: tilt down, pan, settle on the pooled light. References: Chartres Cathedral; Harry Clarke. Avoid: flat fills, random cuts, dark empty wall.

#### 补充

#### 技法关键词

铅条拼色玻璃 + 灰调描绘,沙特尔蓝菱形格,Harry Clarke 宝石色

#### 导演说明

Clawd 在玻璃画里扮奥马利神父：身体是最暖的陶土色玻璃，戴草帽和罗马领，拿指挥棒和歌本。它跟着拍子指挥，男孩们的口型各自错开。一个下摇从星章落到 Clawd，再硬切到唱诗班，最后落到地上的彩光。表演 1.8 倍速。

#### 成片里的分镜

1. 从金色八角星章和「SWINGING ON A STAR」飘带开始，沿尖拱窗往下摇，落到扮奥马利神父的 Clawd，它在玻璃里指挥男孩唱诗班。（1.3s）
2. 玻璃唱诗班的中景：穿红袍白衣的男孩们在唱，镜头向右横摇，扫过 Clawd 举指挥棒的手。（0.6s）
3. 切到教堂中殿：彩窗的颜色洒在长椅之间的大理石过道上，祭坛蜡烛亮着；镜头往地面下摇。（0.6s）

#### 参考出处

Leo McCarey, 1944,Going My Way one-sheet (1944),Chartres Cathedral glass,Harry Clarke

### O18 · 失去的周末

#### O18 失去的周末（The Lost Weekend）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：画面是打出来的：等宽字符落在 pica 网格上，灰阶靠字符疏密和叠打，色带墨色不匀。唐抱着打字机去当铺，于是整条街由打字机打出；Clawd 用橙色色带打。
- 风格：打字机字符画
- 关键词：2D·B&W
- 年份：1945

#### 风格提示词

所有画面都用打字机字符打出来：等宽粗体字逐个敲，落在固定网格上，格宽约画幅宽 1/150、格高是格宽两倍。85%–95% 的格子都要打字，只有最亮的光留纸白。灰阶靠字键分级（浅 . : -，中 = + o，深 X # M），暗部约占三成，用 M# 这样的叠打。形体靠边界清楚的字块和剪影读出。每种材质重复自己的字键（如竖向结构 I H，砖缝 _|，水 ~）。招牌或说明要打得能读。色带墨色不匀：半边缺墨，几个键总是偏高或偏低。纸 #EBE6DA，墨 #1D1C21；只有故事围绕的那个主角用红橙色带 #D4704F 打，至少占画面高度三分之一，影子仍是黑的。硬侧光投出边缘清楚的密集长影。画面在第一秒内打完，然后停住。对标 Paul Smith 的打字机画。避免：稀疏空白、看不出形的横向字条。

---

English:

Type every image: one bold monospaced glyph per keystroke, fixed grid, cells 1/150 of frame width wide, twice as tall. Strike 85-95% of cells; bare paper only for highlights. Grey from a key ladder (light . : -, mid = + o, dark X # M); darks (about 30%) are overstrikes like M#. Shapes read as crisp-edged fields, clear silhouettes. Each material repeats its own keys (e.g. I H verticals, _| courses, ~ water). Signs stay legible. Uneven ribbon: half-inked strikes, a few keys always high or low. Paper #EBE6DA, ink #1D1C21; only the hero the story centres on, at least 1/3 of frame height, is struck in red-orange #D4704F, its shadow black. Hard sidelight casts long, crisp, dense shadows. The picture types itself within the first second, then holds. Reference: Paul Smith's typewriter art. Avoid: sparse frames, shapeless streaks.

#### 补充

#### 技法关键词

叠打的打字机字符画,Paul Smith、Flora Stacey,John F. Seitz 硬光黑白

#### 导演说明

Clawd 扮唐·伯南：字符打出的软呢帽，提着想拿去当掉的打字机，四条腿逐帧交替迈步。街道像被打字机打出来一样在它身边出现；接着两个快速硬切，近景和 CLOSED 牌，把「当铺关门」交代完。表演 1.8 倍速。

#### 成片里的分镜

1. 第三大道高架铁下的一点透视全景：街景一行行打到纸上，戴软呢帽的 Clawd 提着打字机往前走；镜头微微后拉。（1.3s）
2. Clawd 近景：字符打出的帽子、眼睛和身边灰色的打字机，背后是钢梁；镜头慢推。（0.6s）
3. J. GOLDMAN 的 LOANS 当铺招牌特写，字母由字符拼成，下面挂着 CLOSED 牌；镜头慢推。（0.6s）

#### 参考出处

Billy Wilder, 1945,John F. Seitz (cinematography),The Lost Weekend one-sheet (1945),Paul Smith (typewriter art),Flora Stacey

### O19 · 黄金时代

#### O19 黄金时代（The Best Years of Our Lives）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：1946 年画报的新闻摄影跨页：铜版纸上的粗黑网点、中缝折痕、叠印的图片说明。深焦里拆光的 B-17 排到地平线；Clawd 单独印在专色橙版上，是唯一的颜色。
- 风格：画报新闻摄影半调跨页
- 关键词：2.5D·B&W
- 年份：1946

#### 风格提示词

每一帧当成 1946 年画报的新闻摄影跨页。先把场景按照片渲染成灰调（3D 或手绘都行）：低角度太阳、长影子、深焦，近处和地平线一样清楚。照片满版跨过两页，竖向中缝折痕从中间穿过，带一点阴影。再印成 45° 黑色网点，间距约画幅宽 1/250，米白铜版纸 #ECE6D8，墨 #1A1A1A，略有扩墨。从第一镜起，在安静的区域叠印一小块黑色标题和图说。只有故事围绕的那个主角走专色橙版（如 #D97757），换一个网角，错版 2–3 像素，黑版只留在它最深的暗部；主角至少占画面高度四分之一。镜头：走进全景，推进一个细节，再拉远，照片缩成一本摊开的杂志。对标摄影师 Gregg Toland、《生活》杂志战后摄影专题。避免：中缝切过主角，网点粗到照片碎掉。

---

English:

Each frame is a 1946 picture-magazine photo spread. Render the scene as a grey photo (3D or painted): low sun, long shadows, deep focus (near and far both sharp). The photo bleeds across both pages, crossed by a soft vertical gutter crease. Print as a 45° black halftone, dot pitch about 1/250 of frame width, ink #1A1A1A on off-white coated stock #ECE6D8. A short black headline and caption sit in a quiet area. Only the hero the story centres on, at least 1/4 of frame height, prints on its own spot-orange plate (e.g. #D97757) at another angle, 2-3 px off, black only in its deepest shadows. Camera: walk in, push to a detail, pull back to reveal an open magazine. References: cinematographer Gregg Toland; _Life_ post-war photo essays. Avoid: the gutter cutting the hero, coarse dots that break the photo.

#### 补充

#### 技法关键词

45° 粗网点半调,Gregg Toland 深焦,1946 年画报跨页版式,专色橙版

#### 导演说明

Clawd 扮弗雷德：上尉的船形帽和 B-3 飞行夹克的羊毛领。它沿着轰炸机走廊走，踩着拍子停下抬头；切进它望着的机头舱，再一路拉远，原来整个画面是 1946 年杂志上的一页。两个硬切，最后一镜是一次连续的拉远。

#### 成片里的分镜

1. 低机位深焦全景，飞机坟场：戴船形帽、竖着羊毛领的 Clawd 走到一架拆光的 B-17 机翼下，停步，抬头看玻璃机头；镜头右移并推近。（0.9s）
2. 轰炸员的玻璃机头舱里往外看，一排排轰炸机伸向远山，Clawd 在画面左边缘；镜头慢推。（0.8s）
3. 拉远：照片缩进一本摊开的杂志，标题 GRAVEYARD OF THE FORTRESSES，放在深色桌面上。（0.8s）

#### 参考出处

William Wyler, 1946,Gregg Toland (cinematography),Life magazine post-war photo essays,The Best Years of Our Lives one-sheet (1946)

### O20 · 君子协定

#### O20 君子协定（Gentleman's Agreement）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：40 年代杂志插画式的石墨铅笔：先打构图线，再一遍遍平行排线，擦抹暗部、橡皮提亮。画面围绕酒店前台一次客气的拒绝逐步画出，只有 Clawd 是彩色铅笔。
- 风格：40 年代杂志铅笔插画
- 关键词：2D·B&W
- 年份：1947

#### 风格提示词

用石墨铅笔画成 40 年代杂志插画，画得完整、有控制。画面在前 1–1.5 秒内画成，然后停住：先淡淡的透视线和头部椭圆，再画两头轻中间重、转角出头的轮廓（宽约画幅宽 1/600），然后一到四遍近乎平行的排线（遍数越多越暗），间距约画幅宽 1/300，顺着形体走，再擦抹出平滑的过渡，用橡皮提亮。完成的画面几乎铺满：环境和背景都画充分，以中灰为主，深色约占一成半，只有最外一圈约十分之一淡成没画完的边角。纸 #F2EEE5 带轻齿纹，铅色 #2C2B2E。只有故事围绕的那个主角的衣服用彩铅（如 #D97757），皮肤仍是铅笔灰。戏在脸上。镜头：缓缓拉远，再切特写。对标插画家 Al Parker、Robert Fawcett。避免：交叉网格、潦草速写感、大片空白纸面。

---

English:

Graphite pencil like a 1940s magazine illustration, finished and controlled. The drawing builds in the first 1-1.5 s, then holds: faint perspective rays and head ovals, pressure-tapered contours (about 1/600 of frame width) overshooting at corners, then 1-4 near-parallel hatching passes (more for darker), about 1/300 of frame width apart, following the form, then rubbed tone and eraser lifts. The finished frame is toned nearly edge to edge: setting fully drawn in mid-greys, about 15% dark accents, only the outer tenth fading to loose margins. Paper #F2EEE5 with a light tooth; lead #2C2B2E. Only the hero the story centres on wears coloured pencil (e.g. #D97757) on its clothing; skin stays graphite. Faces carry the drama. Camera: a slow ease out, then cuts to close-ups. References: illustrators Al Parker and Robert Fawcett. Avoid: cross-hatch grids, scribbly sketching, a near-empty page.

#### 补充

#### 技法关键词

石墨排线与擦抹,Al Parker、Robert Fawcett,彩色铅笔主体

#### 导演说明

Clawd 扮记者菲尔：插 PRESS 卡的软呢帽、采访本和铅笔，站在前台不动。第一镜是画面在它身边被画出来；接着两个硬切给旁观者，经理客气的拒绝和女士斜过来的目光，意思全在这两张脸上。拍点落在剪切上。表演 1.8 倍速。

#### 成片里的分镜

1. 酒店大堂全景，画面当场被画出来，从构图线到排线：戴着插 PRESS 卡软呢帽的 Clawd 把采访本举到前台；镜头微微后拉。（1.1s）
2. 从前台经理推到他的特写：微微欠身、微笑，眼睛却不笑，身后钥匙架上每把钥匙都还挂着。（0.8s）
3. 固定机位中景：电梯旁披狐皮围脖的女士，眼睛回头瞟向 Clawd。（0.7s）

#### 参考出处

Elia Kazan, 1947,Gentleman's Agreement one-sheet (1947),Al Parker,Robert Fawcett

### O21 · 王子复仇记

#### O21 王子复仇记（Hamlet）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：实时 3D 的艾尔西诺，高反差深焦黑白：体积雾、湿石头、碎成蕾丝白沫的海浪、银盐颗粒。照奥利维耶片中的城堡、雾中城垛和礁石来拍；Clawd 是唯一的颜色。
- 风格：黑白 3D 雾中城堡
- 关键词：3D·B&W
- 年份：1948

#### 风格提示词

真 3D 场景，40 年代末的深焦黑白。建筑是裸露的砌体，逐块砌出，带倒角和错缝（场景本有这类建筑时才用罗马式半圆拱）；湿的表面发黑发亮。阴天柔光，没有硬投影：深色实体衬着银灰天空。高度雾贴着画面下三分之一，成片里远景是 60%–70% 灰，中景清晰；云后亮天透出淡淡光柱。有水时：多层涌浪、蕾丝般的白沫、礁石上的水雾。后期：环境光遮蔽、轻辉光、高反差银色调色（有真黑，白不过曝），颗粒 ±3%，轻微闪烁。只有故事围绕的那个主角保留颜色（如 #D97757），所有光源都是灰的。镜头：慢慢漂近，沿高处横移，低机位仰拍主角。对标 Laurence Olivier《哈姆雷特》（1948）。避免：晴天硬影子、雾糊成一片白、贴图平铺。

---

English:

A real 3D scene in late-1940s deep-focus black-and-white. Built forms: bare masonry, block by block, bevelled, staggered (Romanesque arches only where the setting has them); wet surfaces dark and glossy. Soft overcast light, no hard shadows: dark masses against a silver sky. Low fog fills the lower third; the far background ends at 60-70% grey, the midground sharp; a bright patch behind cloud throws faint shafts. Water, if any: layered swells, lace foam, misty spray. Post: ambient occlusion, gentle bloom, high-contrast silver grade (true blacks, unclipped whites), grain (±3%), faint flicker. Only the hero the story centres on keeps its colour (e.g. #D97757); every light source stays grey. Camera: slow drift in, a track along a high edge, a low angle on the hero. Reference: Laurence Olivier, _Hamlet_ (1948). Avoid: hard sunlit shadows, white-out fog, tiled textures.

#### 补充

#### 技法关键词

three.js 3D + 体积雾,Desmond Dickinson 深焦黑白,Roger Furse 光秃的罗马式布景

#### 导演说明

Clawd 扮哈姆雷特：约里克的骷髅，海报上的白色蕾丝袖口、腰带和短剑。三个硬切走过这部片的三个画面：悬崖上的城堡、雾里的鬼魂、独白的礁石；最后一镜里骷髅踩着拍子举起来。表演 1.8 倍速。

#### 成片里的分镜

1. 从海上看的全景：海岬上的艾尔西诺，脚下浪花拍岸，Clawd 是右边礁石顶上的一个小身影；镜头缓缓漂近。（0.7s）
2. 浓雾里的城墙步道：披甲的鬼魂从雾中显形、招手，Clawd 在近处看着它；镜头轻推。（0.8s）
3. 低机位仰拍海边礁石：戴蕾丝袖口、挂短剑的 Clawd 在雾中城堡前举起约里克的骷髅；镜头慢推。（1.1s）

#### 参考出处

Laurence Olivier, 1948,Desmond Dickinson (cinematography),Roger Furse (production design),Hamlet one-sheet (1948)

### O22 · 国王班底

#### O22 国王班底（All the King's Men）

- 分类：O 奥斯卡 98 部 · 彩色与战争 1939–1949
- 长什么样：南方竞选海报的木活字凸版：红、蓝、黑三色油墨印在米黄纸上，实地有木纹，供墨不匀，版间错位，肖像走半调网点。这是斯塔克的竞选集会，Clawd 用第四版橙墨印。
- 风格：南方竞选木活字海报
- 关键词：2D
- 年份：1949

#### 风格提示词

每帧都是木活字和刻版印的凸版海报。米黄纸 #EEE3C7 上印三色：蓝 #20488C 管天空、水和大块暗部，红 #C82C28 管暖色面和条纹，黑 #1E1B1E 管轮廓和字；只有故事围绕的那个主角多加一块专色（如 #D97757）。每色一版，错位 2–4 像素；实地挖空下层，只有网点处叠印。实地有木纹、缺墨针孔，边缘挤墨。中间调走粗网点（约画幅宽 1/200），各版网角不同，不超过画面三分之一。人物像麻胶版画：粗黑轮廓、刻刀白线、月牙阴影。画面约七成是图；一两行粗木活字短句写在图里的横幅和招牌上，带错位投影，字高约画面十分之一，用用户语言。镜头：小推，横移，重拍上特写一震（无音乐每 2 秒）。对标 Hatch Show Print。避免：碎灰调代替大块实地、套色精准得像电脑。

---

English:

A letterpress poster from wood type and cuts. Three inks on cream stock #EEE3C7: blue #20488C (sky, water, shadow masses), red #C82C28 (warm surfaces, stripes), black #1E1B1E (outlines, type); only the hero the story centres on gets a spot ink (e.g. #D97757). Each ink 2-4 px off register; solids knock out the inks beneath, halftones overprint. Wood grain, pinholed starved patches, squeezed edges. Mid tones: coarse dots (about 1/200 of frame width), varied angles, on at most a third of the frame. Figures as linocuts: heavy outlines, gouged white lines, crescent shadows. Picture fills about 70%; short wood-type lines (about 1/10 of frame height, user's language) with offset shadows sit on banners and signs. Camera: small pushes, a lateral track, a bump on each strong beat (or every 2 s). Reference: Hatch Show Print. Avoid: busy grey mid-tones, perfect registration.

#### 补充

#### 技法关键词

木活字凸版印刷,Hatch Show Print,麻胶版画人物,半调网点肖像

#### 导演说明

Clawd 扮威利·斯塔克：往后推的软呢帽、拉松的红蓝领带，一只手里卷着讲稿。全景里拳头举到一半，中间一镜是人群的回应，特写里它踩着拍子一拳举到顶、再挥一次，镜头在出拳时轻轻一震。全部硬切。

#### 成片里的分镜

1. 小镇广场挂满彩旗的讲台全景：扮斯塔克的 Clawd 站在自己的巨幅半调肖像前，拳头举到一半，台下人群举着 STARK FOR GOVERNOR 牌子欢呼；镜头小幅推进。（0.9s）
2. 切进人群：牌子上下挥动，拳头和喊叫的嘴，EVERY MAN A KING；镜头向右横移。（0.7s）
3. Clawd 近景，软呢帽往后推、领带拉松：拳头一下举到顶，再挥一次；镜头在出拳那一下跟着一震。（0.9s）

#### 参考出处

Robert Rossen, 1949,Burnett Guffey (cinematography),All the King's Men one-sheet (1949),Hatch Show Print,Huey Long campaign posters

### O23 · 彗星美人

#### O23 彗星美人（All About Eve）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：艾尔·赫希菲尔德的百老汇漫画：粗细变化的流畅墨线、黑块对白、大量留白，每人只抓一个夸张特征。这部片讲剧场，派对就画成报纸剧场版漫画；Clawd 是唯一的颜色。
- 风格：赫希菲尔德一笔画漫画
- 关键词：2D·B&W
- 年份：1950

#### 风格提示词

画成 Al Hirschfeld 式的漫画，白纸黑墨。线条有弹性、长而连贯，能一笔画完的轮廓就一笔：两端约画幅宽 1/800，转弯处加粗到 1/250。深色衣服、头发和大件物体用实心黑块；灰调只用稀疏的平行排线。环境用细线画完整：建筑、家具、道具连同细节都画，物与物之间留白；约六成纸面留白，但绝不是空纸。每个人物靠姿态和比例夸张一个特征（长脖子、大头），五官具体。纸 #FBFAF6，墨 #131012；只有故事围绕的那个主角的身体或主要衣服用一种颜色平涂（如 #D97757），代替黑块。线条在第一秒内一笔笔写完，然后停住；留白处可有一句手写短句。镜头：拉远，横摇扫过场景，小推。避免：四肢僵直、火柴人、空荡荡的环境。

---

English:

An Al Hirschfeld-style caricature. Lines are elastic, long and continuous, one stroke per contour: about 1/800 of frame width at the ends, swelling to 1/250 on curves. Dark clothing, hair and big objects go solid black; grey only as sparse parallel hatching. The setting is fully drawn in thin line, architecture, furniture and props in detail, white kept between objects: about 60% paper white, never an empty page. Push one trait per figure (a long neck, a big head). Paper #FBFAF6, ink #131012; only the hero the story centres on has its body or main garment filled flat with one colour (e.g. #D97757) instead of black. Lines write on within the first second, then hold; a short hand-lettered line may sit in the white. Camera: ease back, pan across, push in. Avoid: stiff limbs, stick figures, a bare setting.

#### 补充

#### 技法关键词

一笔墨线漫画,Al Hirschfeld 剧场漫画,手写台词

#### 导演说明

Clawd 扮玛戈：一排黑色短卷发、一串珍珠、一杯马提尼，手搭在扶手上。第一镜是画面被画出来、台词被写出来；一个横摇找到角落里盯着她的伊芙；最后一个硬切后，玛戈踩着拍子举杯。表演 1.8 倍速。

#### 成片里的分镜

1. 玛戈家派对的全景一笔笔画出来：先是楼梯，再是宾客和钢琴；留白处手写出 "FASTEN YOUR SEATBELTS, IT'S GOING TO BE A BUMPY NIGHT"，扮玛戈的 Clawd 站在楼梯上；镜头微微拉远。（1.1s）
2. 向右横摇扫过宾客：伯蒂、马克斯、艾迪森、卡斯韦尔小姐、钢琴师，停在角落里的伊芙。（0.8s）
3. 楼梯上 Clawd 的近景：黑色卷发、珍珠项链，举起马提尼；镜头轻推。（0.7s）

#### 参考出处

Joseph L. Mankiewicz, 1950,All About Eve one-sheet (1950),Al Hirschfeld

### O24 · 一个美国人在巴黎

#### O24 一个美国人在巴黎（An American in Paris）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：拉乌尔·杜飞的水彩：快速的蓝黑墨线，底下是钴蓝、柠檬黄、玫瑰红的透明色块，线和色永远对不齐。影片结尾的芭蕾布景就是照杜飞画的，协和广场和舞者都用他的画法。
- 风格：杜飞水彩芭蕾
- 关键词：2D
- 年份：1951

#### 风格提示词

用拉乌尔·杜飞的水彩画法：先上色、后画线，两者永远对不齐。透明色块铺满大部分画面，带湿边、积色边和颗粒，比物体大一到四成，朝同一方向滑开约画幅宽 1/30：钴蓝 #2258CE 管天空和水，柠檬黄 #FCE02E 管光和地面，玫瑰红 #EC3A7C 管暖色面。重叠可混出紫或绿，绝不脏成棕，主角的色块别压在蓝上。再用蓝黑墨 #1E1E3A 快速细线把整个场景画满（线宽约画幅宽 1/700），有提按和甩尾：建筑、窗、人物、小配景；直边单独一笔、角上出头；树冠和云画成一串小圈。留白两到三成，皮肤是纸白。故事围绕的那个主角有自己的一块色（如 #D97757）。人物轻快有弹性。镜头：小推，踩拍子切（没有音乐约每 2 秒）。避免：颜色叠脏、线描死色块、线条稀疏。

---

English:

Paint in Raoul Dufy's watercolour manner: colour first, line second, never aligned. Transparent washes (wet edges, pooled rims, granulation) cover most of the frame, 10-40% oversized, slid one way by about 1/30 of frame width: cobalt #2258CE for sky and water, lemon #FCE02E for light and ground, rose #EC3A7C for warm planes. Overlaps mix violet or green, never brown; keep the hero's wash off blue. Then draw the whole scene densely in quick, thin blue-black ink (about 1/700 of frame width) with flicked ends: buildings, windows, figures, extras; straight edges overshoot corners; trees and clouds as looped strings. Ink #1E1E3A; bare paper 20-30%, skin included. The hero the story centres on gets its own wash (e.g. #D97757). Figures bounce. Camera: small pushes, cuts on the beat (or every 2 s). Avoid: muddy colour, lines tracing the colour, sparse line.

#### 补充

#### 技法关键词

松动墨线 + 错开的色块,拉乌尔·杜飞,明奈利的芭蕾布景,冷压水彩纸

#### 导演说明

Clawd 扮海报上的杰瑞：往后歪的钴蓝软帽（吉恩·凯利那顶）、玫瑰红小领巾、甩出颜料带的画笔。三个镜头里它每一拍都在跳，舞步本身就是剪辑节奏：广场、和丽丝的近景、插满旗的街道。表演 1.8 倍速。

#### 成片里的分镜

1. 协和广场全景：舞者绕着喷泉旋转，后面是方尖碑和埃菲尔铁塔；扮杰瑞的 Clawd 戴钴蓝帽、拿画笔，在黄裙丽丝身边跳；镜头小幅推进。（1s）
2. Clawd 跳在半空的近景，画笔甩出一条颜料带，丽丝的手臂伸进画面；镜头慢推。（0.8s）
3. 切到插满三色旗的巴黎街道，楼面是粉、黄、蓝，Clawd 在街心行人之间蹦跳；镜头慢推。（0.8s）

#### 参考出处

Vincente Minnelli, 1951,Preston Ames and Irene Sharaff (ballet design),Raoul Dufy, La Fée Électricité,Raoul Dufy, La Rue pavoisée,An American in Paris one-sheet (1951)

### O25 · 戏王之王

#### O25 戏王之王（The Greatest Show on Earth）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：Strobridge 马戏团彩色石印：铬黄、朱红、钴蓝平涂，粗黑轮廓，带网点、错版和石版颗粒。德米尔的大帐篷画成三圈海报，Clawd 扮塞巴斯蒂安做空中接人。
- 风格：Strobridge 马戏团彩色石印
- 关键词：2D
- 年份：1952

#### 风格提示词

19 世纪末马戏团彩色石印，仿 Strobridge 石印公司。平涂油墨加粗黑轮廓（约画幅宽 1/300）；阴影是月牙形加深，加排线；光从左上来。四块石版：铬黄 #F4C416、朱红 #D62C24、钴蓝 #1E4EA0、黑 #181210，印在暖奶油纸 #EBD9B4 上；叠印和浅网只能得到橙、绿、棕、土黄、浅蓝、灰。实地平印，只有天空、皮肤、地面这类渐变处挂网（网点约画幅宽 1/250），各版网角不同，错位 1–3 像素，带石版颗粒。故事围绕的那个主角用黄实地叠朱红实地，得到平的橙（如 #D97757）。构图用夸张透视：放射线汇向主要动作，几件事同时发生；有人群时画成许多可辨的小人，只有一个人物也成立。镜头：上摇，横移，在动作中切到高潮。避免：四色以外的颜色、只有圆点的人群、挂网挂成粉色的主角。

---

English:

A circus chromolithograph after the Strobridge Lithographing Co. (c. 1890). Flat ink, heavy black outlines (about 1/300 of frame width), crescent shadows, light from upper left. Four stones: chrome yellow #F4C416, vermilion #D62C24, cobalt #1E4EA0, key black #181210 on warm cream paper #EBD9B4; overprints and tints give only orange, green, brown, tan, pale blue, grey. Solids print flat; screens (dots about 1/250 of frame width) only on gradients (sky, skin, ground), each stone at its own angle, 1-3 px off register, stone grain. The hero the story centres on is solid yellow under solid vermilion, a flat orange (e.g. #D97757). Exaggerated perspective, radial lines converging on the action, several actions at once; any crowd is tiny individual figures, though a lone figure works. Camera: tilt up, lateral dolly, cut on action. Avoid: off-palette colours, dot-only crowds, a screened, pinkish hero.

#### 补充

#### 技法关键词

四色彩色石印,Strobridge 马戏团海报,平涂油墨 + 粗黑轮廓

#### 导演说明

Clawd 扮伟大的塞巴斯蒂安：金色扇贝边的亮片斗篷，倒挂在秋千上。上摇找到秋千杠上的它，中间的大象横移让游行一直往前走，最后在动作中切到接人那一下，时间卡在秋千荡到右边、和海报构图一致的位置，它把手臂甩向观众。

#### 成片里的分镜

1. 大帐篷全景：三个表演圈、碗形看台、跑马道上的大象；沿帐篷往上摇，落到倒挂在最高秋千上的 Clawd。（0.8s）
2. 横移跟拍大象游行：一头卷着一头的尾巴，背上坐着亮片舞女，前景是围栏和前排观众的后脑勺。（0.6s）
3. 动作中切到接人：Clawd 披亮片斗篷、膝弯倒挂，一只手抓住粉衣女飞人，另一只手向观众甩开，秋千把它们荡向右边；镜头跟着微推并略微倾斜。（1s）

#### 参考出处

Cecil B. DeMille, 1952,The Greatest Show on Earth one-sheet (1952),Strobridge Lithographing Co. circus posters

### O26 · 乱世忠魂

#### O26 乱世忠魂（From Here to Eternity）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：1953 年的高调黑白：硬朗阳光、压暗的天空、泛白的浪沫、映着天的湿沙，银盐颗粒和光晕。拍哈洛纳海湾浪里那一吻；坐在熔岩上吹军号的 Clawd 是唯一的颜色。
- 风格：高调海滩黑白银幕
- 关键词：2D·B&W
- 年份：1953

#### 风格提示词

50 年代初高调的黑白外景摄影，用 2D 画出照片感：不描线、不平涂，只用柔和渐变加细腻纹理（沙粒、岩石麻点、布纹）。明暗：约七成画面亮于中灰；天空浅中灰，只比亮云暗一档；深黑很少。默认正午硬朗的太阳，影子短而清楚；其他光线下仍保持浅天空和明亮结构。水、浪沫或雾在最亮处冲白，留住蕾丝细节；湿的表面映着天空。按印片收尾：柔和 S 曲线、略软的镜头、高光晕、每帧刷新的细颗粒（±4%）、轻暗角、轻微闪烁。只有故事围绕的那个主角整个人保留颜色（如 #D97757），明暗也有照片感。镜头：从天空下摇，平视紧框，再慢慢拉远。对标摄影师 Burnett Guffey（《乱世忠魂》）。避免：低调暗沉、死白一片、卡通平涂。

---

English:

Early-1950s high-key black-and-white photography, painted in 2D to read as a photo: no outlines or flat fills, only soft gradients plus fine texture (sand, rock pitting, cloth). Values: about 70% of the frame above mid-grey; sky light-mid grey, one step below the bright clouds; deep blacks small. Default: hard midday sun, short crisp shadows; under other light keep the pale sky and bright values. Water, foam and mist blow out at the peaks, keeping lace detail; wet surfaces mirror the sky. Print finish: gentle S-curve, slightly soft lens, halation, fresh fine grain (±4%), light vignette, flicker. Only the hero the story centres on keeps colour, whole figure (e.g. #D97757), shaded photographically. Camera: tilt down from the sky, tight level frame, slow pull-back. Reference: cinematographer Burnett Guffey (_From Here to Eternity_). Avoid: low-key frames, white blanks, cartoon fills.

#### 补充

#### 技法关键词

1953 年高调黑白摄影,Burnett Guffey,银盐颗粒与光晕

#### 导演说明

Clawd 扮普鲁伊特：橄榄色船形帽，拿着海报上那支军号。天空一镜往下摇进海湾，中间一镜海浪盖过那一吻，切到全景时 Clawd 踩着拍子把军号举到嘴边，像是在为这场戏吹号。

#### 成片里的分镜

1. 开在哈洛纳海湾上空，积云间飞过一队飞机；镜头往下摇到海面。（0.5s）
2. 平视紧框浪里的恋人：浪头冲上来盖过他们，又退成蕾丝般的白沫，两人一直在吻；镜头慢推并向右漂移。（1.1s）
3. 海湾全景：戴船形帽的 Clawd 坐在熔岩石台上，举起军号朝恋人吹响；镜头微微拉远。（0.9s）

#### 参考出处

Fred Zinnemann, 1953,Burnett Guffey (cinematography),From Here to Eternity one-sheet (1953)

### O27 · 码头风云

#### O27 码头风云（On the Waterfront）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：本·沙恩的社会现实主义：颤抖的转印墨线，下面是错开的平涂蛋彩色块，大手长脸的工人，颜色克制在灰蓝、砖红、赭黄。沙恩画的就是码头工人和工会，正是这部片的世界。
- 风格：本·沙恩社会现实主义
- 关键词：2D
- 年份：1954

#### 风格提示词

仿本·沙恩的社会写实蛋彩画。墨线（宽约画幅宽 1/500）会颤：细抖叠着慢摆，一个轮廓分两三笔、不闭合，偶有转印鬼线（旁边多一道偏移的淡线）。颜色是平涂蛋彩块，比墨线偏 2–4 像素，边缘毛糙，每块约三分之一面积带干笔拖痕，拖痕一笔宽（约画幅宽 1/100），不随色块放大；明暗只用同色深一档的硬边平色。配色按用途：灰蓝 #768492 管天空和冷色区，砖红 #9E4834、赭黄 #C89852 管房屋、土地和衣服，墨 #1F1A1A，底板暖白 #F0E9DA；皮肤浅赭；其他颜色由这几色加深或加灰。故事围绕的那个主角的主要衣服用唯一的暖色（如 #D97757）。人物头大手大、长脸重下巴，衣服下垂。镜头：短推，上摇，收在近景。避免：平滑渐变、干净闭合的轮廓、鲜亮讨喜的颜色。

---

English:

Ben Shahn's social-realist tempera. Ink lines (about 1/500 of frame width) jitter and wander, break each outline into two or three strokes, sometimes doubled by a fainter offset ghost (a blotted line). Flat tempera blocks sit 2-4 px off the line, rough-edged, dry-brush streaks (one brush wide, about 1/100 of frame width) over a third of each block; model form with a darker flat of the same hue. Palette by role: slate #768492 sky and cool areas, brick #9E4834 and ochre #C89852 ground, buildings, clothes, ink #1F1A1A, warm board #F0E9DA; skin pale ochre; other colours: these darkened or greyed. The hero the story centres on wears the one warm accent on its main garment (e.g. #D97757). Big heads and hands, long faces, heavy jaws, heavy clothes. Camera: short pushes, tilt up, close-up. Avoid: smooth gradients, clean closed outlines, cheerful colour.

#### 补充

#### 技法关键词

颤抖的转印墨线,平涂蛋彩色块,本·沙恩,50 年代美国社会现实主义

#### 导演说明

Clawd 扮特里：深藏青针织帽、红黑格子的领子和袖口，手上停着一只鸽子。从码头上争抢的手硬切到安静的屋顶，两个镜头就把这部片的两个世界摆在一起；中间一镜鸽群飞起，近景停在 Clawd 和鸽子身上。表演 1.8 倍速。

#### 成片里的分镜

1. PIER B 门口清晨派工的中景：码头工人挤在门前，一双双手举起来抢铜工牌，Clawd 不在画面里；镜头轻推。（0.8s）
2. 屋顶鸽舍全景：戴针织帽、立着格子领的 Clawd 举手托着一只鸽子，旁边是伊迪，身后是水塔和曼哈顿天际线，鸽群飞起；镜头慢推并略微上摇。（1s）
3. Clawd 和手上灰鸽的近景，肩后是货轮、屋顶和天际线；镜头轻推。（0.8s）

#### 参考出处

Elia Kazan, 1954,Boris Kaufman (cinematography),On the Waterfront one-sheet (1954),Ben Shahn, Handball (1939),Ben Shahn, Welders (1943)

### O28 · 君子好逑

#### O28 君子好逑（Marty）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：1955 年的电视录像，在布朗克斯暖色客厅的电视里播：扫描线、荧光晕、圆角凸屏、雪花，只有 Clawd 有颜色。原作是直播电视剧，所以当电视拍。
- 风格：50 年代电视显像管录像
- 关键词：2D (B&W screen)
- 年份：1955

#### 风格提示词

把场景做成 50 年代木壳电视里播放的 kinescope 录像。屏幕里：黑白，冷色荧光调（白位约 #DCE6EA），画面发软（半分辨率再放大），有光晕、重影、撕裂带、缓慢滚动的暗带、少量雪花、抬起的黑位、闪烁和颗粒；只有故事围绕的那个主角保留颜色（如 #D97757），同样带这些瑕疵。显像管：圆角、四边外鼓，约 330 条扫描线，玻璃反光。屏幕外是暖色扁平插画风的客厅（赭黄墙纸、木家具、台灯），台灯打暖光，屏幕在附近墙面投出明显的冷蓝光。招牌镜头：电视占画面约六成，先停约 2 秒，再用 4–5 秒推进玻璃，直到节目铺满画面、扫描线还在，然后用演播室式稳定中景拍戏。对标导演 Delbert Mann 的 Philco 电视剧场直播剧。避免：雪花盖住画面、客厅沉闷平光。

---

English:

A 1950s kinescope playing on a wood-cabinet television. Inside the screen: black-and-white with a cool phosphor tint (#DCE6EA whites), soft (half resolution, scaled up), halation, ghosting, tearing bands, a rolling hum bar, light snow, lifted blacks, flicker, grain; only the story's hero keeps its colour (e.g. #D97757), under the same artefacts. Tube: rounded corners, sides bowing outward, about 330 scanlines, glass reflections. Outside, a warm flat-illustrated living room (ochre wallpaper, wood, a table lamp), lit warm by the lamp; the screen casts a clear cold-blue glow on nearby walls. Signature shot: hold about 2 s with the TV filling 60% of the frame, then push through the glass (4-5 s) until the broadcast fills the frame, scanlines visible, then steady TV-studio mid shots. Reference: director Delbert Mann's live Philco Television Playhouse dramas. Avoid: heavy snow, a dull, evenly lit room.

#### 补充

#### 技法关键词

kinescope 黑白录像,圆角显像管与扫描线,暖色 50 年代客厅插画

#### 导演说明

Clawd 扮马蒂：白色屠夫纸帽和一条条纹领带，害羞地靠在柱子边。推进玻璃把我们从客厅带进节目；双人镜头里它鼓起勇气穿过舞池，最后一个硬切落在邀舞上：它伸出手，克拉拉的笑随后才来。

#### 成片里的分镜

1. 妈妈的客厅：左边是台灯和转盘电话，右边是她的翼背椅，电视里在播星尘舞厅；镜头推进屏幕玻璃。（0.8s）
2. 跨过舞池的双人镜头，扫描线仍在：戴屠夫纸帽、系条纹领带的 Clawd 从柱子边走向克拉拉；镜头向右跟移。（0.9s）
3. 邀舞的中景：Clawd 伸出手，克拉拉抬眼看它，笑了；镜头轻推并向右漂移。（0.8s）

#### 参考出处

Delbert Mann, 1955,Philco-Goodyear Television Playhouse, Marty (1953),Marty one-sheet (1955)

### O29 · 环游地球八十天

#### O29 环游地球八十天（Around the World in 80 Days）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：50 年代平面几何卡通：色块和墨线错位套印、墨线断续、奶油纸上的蜡笔颗粒。本片 6 分钟的片尾动画就出自 Saul Bass，正是这种现代主义画法。
- 风格：50 年代 UPA 现代主义卡通
- 关键词：2D
- 年份：1956

#### 风格提示词

50 年代 UPA 现代主义卡通。墨线 #221C19 约画面宽的 1/400，有粗细、偶尔断开；色块相对墨线统一朝一个方向错开约 1/300。物体由重叠的平面剪片拼成：一块受光面，加一块同色深约一成半的平色暗面。明亮通透：浅水绿天空和奶油纸 #F2E9D3 占大半画面，芥末黄 #E3A92B、青绿 #2B8C86、橙红 #D4452B 只作点缀；天空、草绿、灰蓝由这些色兑纸色得到。其他时段只改天空颜色。全画面轻蜡笔颗粒（亮度 ±5%），少量纸白斑点。海报构图：一个大图形（建筑、日轮或山峰），旁边是带轮廓的棱角人物。光束画成浅色平涂楔形。机位之间每一两秒硬切，段内慢视差。对标 UPA《Gerald McBoing-Boing》（1950）、Saul Bass《环游地球八十天》片尾（1956）。避免：渐变、套色太准、饱和色铺满画面。

---

English:

1950s UPA modernist cartoon. Uneven ink lines #221C19 about 1/400 of frame width, sometimes broken; colour blocks sit about 1/300 of frame width off them, all one way. Objects are overlapping flat cut-out facets: a lit face and a shadow face one flat step (about 15%) darker. Pale aqua sky and cream paper #F2E9D3 cover most of the frame; mustard #E3A92B, teal #2B8C86, orange-red #D4452B are accents; sky, greens and slate blues are these mixed toward paper. Other times of day change only the sky colour. Crayon grain ±5% brightness everywhere, few flecks. Poster layout: one big graphic shape (a building or sun disc), angular outlined figures beside it. Light beams: flat pale wedges. Hard cuts every 1–2 s; slow parallax drift. After UPA, _Gerald McBoing-Boing_ (1950); Saul Bass, _Around the World in 80 Days_ titles (1956). Avoid: gradients, perfect registration, saturated colour everywhere.

#### 补充

#### 技法关键词

UPA 有限动画,Saul Bass 片尾动画,1956 原海报配色,蜡笔颗粒印刷

#### 导演说明

Clawd 扮福格：高礼帽、收起的雨伞、一杯香槟。每两拍一刀硬切：地图、全景、近景。红色航线绕地球跑一圈，气球飘过阿尔卑斯，近景落在路路通从雪峰上舀雪冰镇香槟。

#### 成片里的分镜

1. 地图插入镜头，定机位：青绿底上的地球仪转动，红色航线依次跑过伦敦、苏伊士、孟买、横滨、旧金山；右边一只小气球里坐着 Clawd。（0.9s）
2. 全景：芥末黄配蓝色棋盘带的热气球飘过分面的阿尔卑斯和瑞士小镇，戴高礼帽的 Clawd 站在吊篮边；缓慢横移。（0.8s）
3. Clawd 扮的福格近景：高礼帽、收起的雨伞、举着香槟杯，旁边路路通探身用冰桶从雪峰尖上舀雪；轻微推近。（0.8s）

#### 参考出处

Michael Anderson, 1956,Saul Bass (end-title animation),UPA, Gerald McBoing-Boing (1950),1956 original poster

### O30 · 桂河大桥

#### O30 桂河大桥（The Bridge on the River Kwai）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：钉在绘图桌上的总布置图：普鲁士蓝底上的白线、折痕、水渍和红铅笔修改。电影讲一个执意把桥造好的上校，所以把桥画成他的工程图。
- 风格：氰版工程蓝图
- 关键词：2D
- 年份：1957

#### 风格提示词

青晒工程蓝图。图纸铺满画面（胡桃木绘图桌只在拉远时露出）：斑驳的普鲁士蓝纸 #143874，曝光不匀，边缘过曝发绿，有折痕和淡水渍。白线 #ECF4FF 锐利但是印出来的：轮廓约画面宽的 1/600，剖面线和尺寸线减半，曝光弱处断续，带几像素青色微晕。用制图语法把主体画得密：立面、剖面、详图圈、尺寸链、虚线、单线工程字、标题栏。批注和动作用红铅笔 #D63426，写用户的语言。唯一的主角是图上唯一手绘上色的东西，比图纸比例放大（至少占画面高五分之一），不透明水粉，一种暖色分几个深浅（比如橙 #D97757），其余没有暖色。镜头：推近时各层视差，再切详图。避免：霓虹发光、干净的数码蓝、空荡的图纸。

---

English:

Cyanotype engineering blueprint. The sheet fills the frame (the walnut drafting table shows only on a pull-back): mottled Prussian-blue paper #143874, uneven exposure, a greenish over-exposed margin, creases, faint water stains. White lines #ECF4FF, sharp but printed: outlines about 1/600 of frame width, hatching and dimensions half that, broken where exposure was weak, a slight cyan bloom. Draw the subject densely in drafting grammar: elevations, sections, detail circles, dimension chains, hidden lines, single-stroke lettering, a title block. Notes and actions in red pencil #D63426, in the user's language. The one hero subject is the only hand-painted element, drawn above scale (at least 1/5 of frame height), opaque gouache in one warm hue (e.g. orange #D97757); nothing else is warm. Camera: layered parallax push-in; cut to detail views. Avoid: neon glow, clean digital blue, sparse sheets.

#### 补充

#### 技法关键词

氰版晒图,木栈桥总布置图,红铅笔修改,水粉上色的主角

#### 导演说明

Clawd 扮尼科尔森上校：英军大檐帽、军官短手杖，站在自己的桥上吹口哨。三个镜头讲因果：火车开上桥、引爆器手柄按下、桥跨炸断。爆炸也留在图纸里：红铅笔乱线成火球，排线画烟，不画真实的火光。

#### 成片里的分镜

1. 桥立面的中全景：Clawd（尼科尔森上校）站在桥面上吹口哨，音符往上飘，左下战俘列队行进，右边是引爆器，火车从最右边开上来；缓慢推近。（1s）
2. 引爆器箱特写（PLUNGER – ONE PUSH）：T 形手柄按下，红铅笔引线通向炸药；轻微推近。（0.5s）
3. 回到桥立面：炸药炸开，红铅笔乱线画成的火球裹在排线画的烟团里，桥跨和火车车厢落进河里；缓慢拉远。（1s）

#### 参考出处

David Lean, 1957,1957 original poster,Timber trestle engineering drawings

### O31 · 金粉世界

#### O31 金粉世界（Gigi）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：图卢兹-罗特列克式彩色石印：大块平涂、飞白轮廓、用喷溅墨点代替网点、讽刺漫画式面孔。琪琪的高光时刻是走进马克西姆餐厅、全巴黎回头盯着她，正是罗特列克画过的巴黎。
- 风格：罗特列克美好年代石印
- 关键词：2D
- 年份：1958

#### 风格提示词

罗特列克式美好年代彩色石印。大块平涂色版，边缘略手抖；人物和主要形体用饱蘸的笔刷勾轮廓，起笔钝、中段鼓、收尾分叉飞白，粗约画面宽的 1/250。牙刷弹的墨点只在背光面、投影和光晕处：1920×1080 下点径一到三像素，稀疏，合计不到画面一成半，颜色取底色深一档。大面用成组的同向干笔条纹。色板：黄 #F1C232、橙红 #E0602C、橄榄绿 #6E7036、黑 #1D1A16，底是带石版颗粒的奶油纸 #EFE3C3；另加灰暗的瓶绿和淡紫，肤色是橙红兑纸色。人物是夸张的讽刺侧脸，画出五官；前景放一个被画框裁掉的大人物。光平而匀，阴影也是平涂色版。镜头：浅视差，慢慢横摇过场景，落到中景。避免：慕夏式光环、平滑渐变、规整网点、满屏黑点。

---

English:

Belle Époque colour lithograph after Toulouse-Lautrec. Flat colour plates with wobbly edges; figures and main shapes outlined in a loaded brush (blunt start, swelling middle, split dry tail), about 1/250 of frame width. Crachis only on shadow sides, cast shadows and glows: 1–3 px dots at 1920×1080, sparse, under 15% of the frame, a darker step of the colour beneath. Large surfaces get grouped dry-brush streaks. Palette: yellow #F1C232, orange-red #E0602C, olive #6E7036, black #1D1A16 on cream stone-grained paper #EFE3C3, plus a muted bottle teal and greyed mauve; flesh is orange-red thinned with paper. Caricatured profiles with drawn faces; one large figure cropped by the frame edge in front. Flat, even light; shadows are flat plates. Camera: shallow parallax, a slow pan settling on a medium shot. Avoid: Mucha halos, smooth gradients, regular halftone, all-over speckle.

#### 补充

#### 技法关键词

彩色石印海报,图卢兹-罗特列克,牙刷喷墨点（crachis）,Cecil Beaton 服装

#### 导演说明

Clawd 扮加斯东：高礼帽、白领结、手杖，琪琪挽着它。两人一直往里走，满屋的目光跟着转。三刀卡在拍子上：进门全景、横摇众人瞪眼、再回到两人，琪琪对镜头眨眼收尾。

#### 成片里的分镜

1. 马克西姆餐厅全景：戴高礼帽、白领结的 Clawd（加斯东）挽着琪琪走进来，两侧是被裁掉的前景剪影；最近的几桌客人开始回头；缓慢推近并向右漂移。（0.8s）
2. 沿红丝绒卡座横摇：一张张讽刺漫画式的面孔转过来瞪着看，长柄眼镜举起，扇子停住。（0.7s）
3. 两人继续往里走的中景；琪琪的目光转向镜头，眨了一下眼，和原海报一样；轻微右移。（1s）

#### 参考出处

Vincente Minnelli, 1958,Henri de Toulouse-Lautrec, Moulin Rouge: La Goulue (1891),Toulouse-Lautrec, Divan Japonais (1893),Cecil Beaton (costumes),1958 MGM poster

### O32 · 宾虚

#### O32 宾虚（Ben-Hur）

- 分类：O 奥斯卡 98 部 · 宽银幕 1950–1959
- 长什么样：程序生成的 3D 大竞技场，宽银幕史诗光感：沙漠烈日、沙尘、大理石和金色，特艺七彩调色加 65mm 颗粒。战车赛是全片最有名的段落，就直接拍比赛，头顶是海报上的金色巨神。
- 风格：3D 大竞技场战车赛 · 65mm 史诗
- 关键词：3D
- 年份：1959

#### 风格提示词

1959 年 65mm 宽银幕史诗，用 3D 搭。默认是硬朗的高太阳（约 50°），影子短而利，天空钴蓝、到地平线渐成沙白；太阳低时影子仍硬但拉长，天空转琥珀色。大理石、镀金、红花岗岩和沙色石头，做出线脚和槽柱，不能是光秃方盒。暖色尘雾约两成混进中景颜色。调色像 Technicolor 拷贝：暖、饱和、略高反差，不过曝不加辉光；细颗粒（±3%）、轻微片门晃动。核心是规模：背景布满宏伟建筑、雕像和重复元素，绝不空。唯一的主角（比如橙 #D97757）是画面里最饱和的东西；重复动作（步伐、轮、桨）节奏随速度。招牌镜头：全画幅等效 35 到 50mm，低机位贴着运动的主角跟拍；其次是大全景、正俯、近景、仰拍。避免：干净的 CG 光、空荡粗糙的布景、过曝。

---

English:

1959 65mm widescreen epic built in 3D. Default: hard high sun (about 50°), short crisp shadows, cobalt sky fading to sandy white; under a low sun shadows stay hard but long, the sky turns amber. Marble, gilt, red granite and sandstone, with mouldings and fluted columns, never bare boxes. Warm sunlit haze mixes about 20% into mid-distance colours. Technicolor-print grade: warm, saturated, slightly contrasty, no clipping or bloom; fine grain (±3%), slight gate weave. Scale is the point: monumental architecture, statues and repeated elements fill the background, never empty. The one hero subject (e.g. orange #D97757) is the most saturated thing in frame; any repeated motion (stride, wheel, oar) keeps time with speed. Signature shot: low tracking beside the moving hero, 35–50 mm full-frame; then wide, top-down, close-up, low angle. Avoid: clean CG light, empty or primitive sets, overexposure.

#### 补充

#### 技法关键词

程序生成 3D（three.js）,MGM Camera 65 宽银幕,特艺七彩印片调色,第二摄制组动作调度

#### 导演说明

Clawd 扮犹大·宾虚：额上一条亚麻头带，一手握缰一手举鞭，驾四匹白马。五秒六个镜头，照 1959 年第二摄制组的拍法走一遍：起跑、弯道、跟拍、车轮、近景、海报构图。每个机位都跟着战车在动，节奏不掉。

#### 成片里的分镜

1. 起跑白线大全景：九辆四马战车并排，Clawd 的白马队在其中，身后看台坐满；车队冲出，镜头慢慢收紧。（0.9s）
2. 东弯高位俯拍：战车绕过镀金转弯柱甩出去，身后扬起弧形尘土。（0.8s）
3. 贴着 Clawd 的战车并行跟拍：白马全速奔跑、车辐飞转、尘土飞扬；镜头随车前移。（1.1s）
4. 两车之间的低机位：梅萨拉的锯齿刀毂咬住 Clawd 的车轮，火花四溅；镜头跟车一起走。（0.6s）
5. Clawd 在战车上挥鞭的近景，旁边是梅萨拉的黑马；缓慢推近。（0.8s）
6. 海报构图：低角度侧拍，Clawd 的白马队在中央隔墙的金色坐像巨神下追平，身后是看台和总督看台；镜头慢慢放宽。（0.8s）

#### 参考出处

William Wyler, 1959,Yakima Canutt & Andrew Marton (chariot race),Robert Surtees (cinematography),1959 MGM poster

### O33 · 桃色公寓

#### O33 桃色公寓（The Apartment）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：Saul Bass 式的白线在黑底上滑入，搭出电影最有名的一点透视无尽办公大厅，再填上灰调。本片片头就是 Bass 做的；全画面唯一的暖色是 Clawd 和钥匙牌。
- 风格：Saul Bass 线条片头 · 黑白
- 关键词：2D·B&W
- 年份：1960

#### 风格提示词

把 Saul Bass 片头的线条做成布景，黑白加一个暖色。镜头从全黑开始：细白线（约画面宽的 1/800）滑入、向纵深长成网格；两三秒内灰面填满，灯一排排亮起。之后完成态停约三秒：中到浅灰，从 #140F0D 到 #F4F1E8 均匀分四五级平涂，每个形体有约画面宽 1/600 的深色轮廓。严格一点透视，灭点居中；一样的东西重复排向纵深（有人群时是桌子和人，单人时是柱子、路灯、窗格）。人物是两色平涂。唯一的暖色是橙红 #E2472A，只给唯一的主角和一件道具；所有光都是白的。轻颗粒、柔暗角。镜头：急推到主角，硬切到正上方俯视，网格变成图案。避免：草稿感的线、渐变、颜色渗入、透视歪、没填色的暗线框。

---

English:

Saul Bass title lines turned into a set. A shot opens on black: thin white lines (about 1/800 of frame width) slide in and grow into a grid; by 2–3 s grey planes fill in and lights switch on row by row. Then hold the finished frame 3 s: mid-to-light grey, flat fills in 4–5 even steps from #140F0D to #F4F1E8, every shape outlined in dark line about 1/600 of frame width. Strict one-point perspective, centred vanishing point; identical elements repeat into depth (desks and people, or posts, lamps, windows). Figures: flat two-tone shapes. The only warm colour is orange-red #E2472A, for the one hero subject and one prop; all light stays white. Camera: a fast push to the hero, a hard cut to top-down, the grid becoming pattern. Avoid: sketchy lines, gradients, colour leaks, skewed perspective, unfilled wireframe.

#### 补充

#### 技法关键词

Saul Bass 片头设计,一点透视办公大厅,黑白胶片颗粒,唯一的暖色

#### 导演说明

Clawd 扮 C.C. 巴克斯特：圆顶礼帽、挂着橙红牌子（51 W 67）的公寓钥匙，坐在前排桌沿。办公大厅一根线一根线画出来，第 2 拍举钥匙、镜头急推；最后切到俯视的桌阵网格，和下一部开场俯拍的曼哈顿街区网格做图形匹配。

#### 成片里的分镜

1. 一镜到底：白线从全黑里搭出无尽的办公大厅，灰调和天花灯一排排亮起；坐在前排桌沿的 Clawd（巴克斯特）在第 2 拍举起公寓钥匙，镜头急推过去。（1.9s）
2. 硬切到正上方俯视：桌子排成一张网格，Clawd 仰面躺在自己桌上，手里是钥匙和牌子；缓慢推近。（0.6s）

#### 参考出处

Billy Wilder, 1960,Saul Bass (title sequence),Joseph LaShelle (cinematography),Alexandre Trauner (production design)

### O34 · 西区故事

#### O34 西区故事（West Side Story）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：红橙特艺七彩晚霞下的上西区 3D 街区，饱和、舞台化：红砖、之字形消防梯、屋顶水塔、能摆姿势的舞者人偶。重演电影的俯拍开场、Jets 打响指和海报上那一跃。
- 风格：特艺七彩 3D 舞台
- 关键词：3D
- 年份：1961

#### 风格提示词

Technicolor 3D 舞台布景，像 60 年代棚拍歌舞片。几何简化，每个面都细节密集（窗洞窗台、檐口、栏杆、梯子、绳线）；表面是有质感的砖、灰泥或岩石，不能素面。剧场布光：低角度暖阳斜扫表面拉出长影；冷补光约为主光四分之一。手绘天空以橙红 #E0481E 为主，云带镶金边，只在最上沿带一点紫；远处融进暖雾。唯一的主角用饱和橙 #D97757，至少占画面高六分之一，背后衬深色砖墙或加一圈黑边，不能化进天空。人物是木偶式假人。暖而饱和的调色，细颗粒（±3%）。招牌镜头：衬着橙色天空的低角度仰拍；其次一个连续镜头从高处降进布景、再贴地推进。避免：写实脏旧、紫粉天空、素面墙、动作跳变。

---

English:

Technicolor 3D stage set, like a 1960s studio musical. Simplified geometry, dense detail on every built surface (openings with sills, ledges, railings, ladders, strung lines); textured brick, plaster or rock, never plain. Theatrical light: a low warm sun rakes surfaces with long shadows; cool fill a quarter of the key. Painted sky of red-orange #E0481E, gold-edged cloud bands, violet only at the top edge; warm haze in the distance. The one hero subject in saturated orange #D97757, at least 1/6 of frame height, set against dark brick or given a black rim so it never melts into the sky. Puppet-like mannequin figures. Warm, saturated grade, fine grain (±3%). Signature shot: a low angle against the orange sky; then one continuous descent into the set and a ground-level push. Avoid: photoreal grime, violet-pink skies, plain walls, poses that pop.

#### 补充

#### 技法关键词

程序生成 3D（three.js）,特艺七彩晚霞调色,Boris Leven 布景,1961 海报：红天、黑消防梯

#### 导演说明

Clawd 混进 Jets 帮，没有戏服，靠场景认片。响指卡在鼓点上；腾跃是一条干净的抛物线，从下蹲到落地缓冲一气呵成。开场俯拍呼应上一部的桌阵网格；结尾划亮的火柴在画面正中，正是下一部日出的位置，做匹配剪辑。

#### 成片里的分镜

1. 正上方俯拍西区街区网格（屋顶、水塔、操场球场），一路下降、抬头落进街道。（1.3s）
2. 球场边低机位，Jets 帮在涂鸦墙前排成楔形打响指，Clawd 在前；一条连续的推镜绕过去推到 Clawd 近景，它的响指卡在鼓点上。（1.7s）
3. 消防梯下仰拍：Clawd 下蹲、起跳，一条抛物线压在红天上，旁边是舞者的大跳；镜头随弧线抬起。（1.2s）
4. 消防梯平台近景：Clawd 划亮火柴，镜头推近直到火苗停在画面正中，随后被吹灭。（0.8s）

#### 参考出处

Robert Wise & Jerome Robbins, 1961,Boris Leven (production design),Saul Bass (end titles),1961 original poster

### O35 · 阿拉伯的劳伦斯

#### O35 阿拉伯的劳伦斯（Lawrence of Arabia）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：看得见笔触方向的史诗海报水粉，冷暖对比强烈：琥珀色沙漠对钴蓝天空。《阿拉伯的劳伦斯》原海报就是 Howard Terpning 用这种画法画的。
- 风格：Terpning 史诗海报水粉
- 关键词：2D
- 年份：1962

#### 风格提示词

60 年代手绘史诗电影海报，水粉打底、油彩提亮。先把形体画扎实再上色：铺不透明中间调底色，再用顺形体走的笔触（大面宽约画面宽的 1/80 到 1/50，脸和手用小笔），边缘柔和衔接；每个形体分亮、中、暗三级；干笔只用在尘土、布料和远处人物上；最后在受光边缘压锐利的暖奶油色高光。冷暖对比：钴蓝天空 #1F4D97 过渡到浅蓝 #A9C3D6，低垂的太阳周围转暖；地面 #EEC27A（任何地形），皮肤、泥土和衣服用赭红 #B56A33，远处阴影用紫 #6C6394。主角居中最大，一个斜向动作，布料飘起；身后可以有更小更松的人物退远。轻画板颗粒、暖暗角、雾气。运动：起伏、缓推到仰角近景、甩镜出画。避免：又碎又匀的刮擦线、平涂数码色、只有冷色。

---

English:

1960s hand-painted epic film poster, gouache with oil highlights. Draw forms solidly, then paint: an opaque mid-tone base, directional strokes following each form (1/80–1/50 of frame width on large areas, smaller on faces and hands), soft-blended edges; model every form in three values; dry-brush only on dust, cloth and distant figures; sharp warm-cream highlights last on lit edges. Warm–cool contrast: cobalt sky #1F4D97 to pale blue #A9C3D6, warming to cream near a low sun; ground #EEC27A (any terrain); ochre-red #B56A33 for skin, earth and costume; violet #6C6394 for distant shadows. The hero centred and largest, a diagonal gesture, cloth streaming; smaller, looser figures may recede behind. Light board grain (±3%), warm vignette, haze. Motion: bounce, slow push to a low close-up, a whip pan out. Avoid: scratchy uniform hatching, flat digital fills, cold-only colour.

#### 补充

#### 技法关键词

水粉加油彩海报画,Howard Terpning 1962 海报,Freddie Young 70mm 沙漠光

#### 导演说明

Clawd 扮劳伦斯：白袍、白头巾、金色头箍，骑骆驼举弯刀。开场就是影史最有名的匹配剪辑：上一部的火柴火苗变成沙漠日出。整段冲锋恒定 1.5 倍速，弯刀卡拍举起、刀尖一闪，最后甩镜头出画，接《汤姆·琼斯》。

#### 成片里的分镜

1. 空旷沙漠的黎明大远景：一轮巨大的太阳在画面正中透过热浪升起，和上一部吹灭的火柴做匹配剪辑；缓慢推近。（0.7s）
2. 跟拍车上的海报构图：Clawd（劳伦斯）骑骆驼混在冲锋的骑兵里奔来，弯刀先放低，卡拍举起、刀尖一闪；颠簸晃动，缓慢推近。（1s）
3. 低角度推向高举的弯刀，然后向右甩镜头出画，接下一部。（0.8s）

#### 参考出处

David Lean, 1962,Howard Terpning (1962 poster),Freddie Young (70mm cinematography)

### O36 · 汤姆·琼斯

#### O36 汤姆·琼斯（Tom Jones）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：乔治王时代的讽刺版画：霍加斯式粗细变化的刻线和有方向的排线，上面刷罗兰森式鲜艳的手工淡彩，稍稍出线，再加一个对白气泡。电影本身就在模仿霍加斯笔下的 18 世纪英国。
- 风格：手工上色讽刺铜版画
- 关键词：2D
- 年份：1963

#### 风格提示词

乔治王时代讽刺版画：先刻铜版，印完再手工上色。墨只有棕黑色的线：雕刀轮廓约画面宽的 1/400，起伏鼓胀，背光一侧更粗；排线顺形体走、铺满每个面（线距约画面宽的 1/250），只在暗部交叉，平面用直尺排线。颜色几乎铺满整幅，清透但饱满：水色溢出墨线几像素，用酒红 #B3262E、黄铜 #D8A93A、肉色 #F0C4A4、石板蓝 #6D8AA6，大面用暖赭和棕褐。浅棕褐帘纹纸，淡霉点，版框印痕，刻线边框。按 William Hogarth 的方式布置：大鼻子的漫画人物，主体身边是旁观者或搞笑的道具、动物；一个手写斜体对话气泡，用用户的语言。镜头：全幅停两秒，急推，横滑到另一处细节，再给近景。避免：机械均匀的排线、大片空白纸、颜色严丝合缝填在线里、颜色发脏。

---

English:

Georgian satirical print: a copperplate engraving, hand-coloured. Brown-black line only: swelling burin outlines about 1/400 of frame width, heavier on the shadow side; hatching follows each form and covers every surface (spacing about 1/250 of frame width), cross-hatched in the darks, ruled on flat areas. Colour covers nearly the whole picture, clear but strong: washes spilling a few pixels off the line in claret #B3262E, brass #D8A93A, flesh #F0C4A4, slate blue #6D8AA6, warm ochre and umber on large surfaces. Sepia laid paper, foxing, plate mark, engraved border. Stage it like William Hogarth: big-nosed caricatures, bystanders or comic props and animals around the subject; one slanted handwritten speech balloon in the user's language. Camera: hold the full plate 2 s, whip in, glide to another detail, close-up. Avoid: even mechanical hatching, blank paper, colour exactly inside lines, muddy colour.

#### 补充

#### 技法关键词

霍加斯铜版线刻,罗兰森/吉尔雷式手工上色,讽刺画对白气泡

#### 导演说明

Clawd 扮汤姆·琼斯：金边三角帽、脸上一个口红唇印、手拿鸡腿。不用正反打，用一次横滑：从隔桌的双人镜头滑到沃特斯夫人眨眼、冒出对白气泡。再切近景：心形眼、陶醉一晃，摘下三角帽扣向镜头，画面全黑，下一部从黑里开场。

#### 成片里的分镜

1. 从左边甩进隔着满桌菜的双人镜头，Clawd（汤姆）大口啃鸡腿；镜头横滑过桌面落到沃特斯夫人，她冒出对白气泡（Another Leg, Mr Jones?）并眨了一下眼。（1.3s）
2. Clawd 近景：眼睛变成心形，陶醉地一晃，又啃一小口，然后摘下三角帽扣向镜头，画面变黑；缓慢推近。（1.2s）

#### 参考出处

Tony Richardson, 1963,William Hogarth, A Rake's Progress / Marriage A-la-Mode,Thomas Rowlandson,James Gillray

### O37 · 窈窕淑女

#### O37 窈窕淑女（My Fair Lady）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：快速、带飞白的墨线，配粉色和品红水彩晕染、甩点，四周化进白纸。1964 年原海报就是 Bob Peak 的墨线加粉彩；场景是 Cecil Beaton 设计的黑白阿斯科特。
- 风格：Bob Peak 时装插画
- 关键词：2D
- 年份：1964

#### 风格提示词

仿 Bob Peak 的 60 年代时装插画。墨线很快：转弯处变粗、直线处变细，后段飞白，收笔一甩；粗细在画面宽的 1/600 到 1/250 之间，小弯处变细。深色衣服、帽子和条纹用实心墨块；脸留白纸 #FBF7F1。水彩是松散柔边的色池，干后边缘积色更深：粉 #EE84B2 做主色，品红 #CE3076 做热点，加玫瑰粉 #F4B2CC 和一点梅紫 #80285C；次要人物和阴影用暖灰；带方向的甩点。场景只用几根线和这几种水彩带过。横排人物是核心：修长侧身，九到十个头高，横向重复（主角加暖灰人物或重影），黑白图案压在粉色上；水彩盖住画面六到八成。镜头：沿人物慢横移；转场借图形遮罩。避免：轮廓粗细一样、平涂数码色、多边形硬边色块、空白页上孤零零一个人。

---

English:

1960s fashion illustration after Bob Peak. Fast ink line, thicker in turns, dry-brush tail, a flick off; 1/600–1/250 of frame width, thinning on tight curves. Solid black for dark clothing, hats and stripes; faces bare paper #FBF7F1. Loose, soft-edged watercolour pools, darker at drying edges: pink #EE84B2 as the main field, magenta #CE3076 for hot spots, rose #F4B2CC, a touch of plum #80285C; warm grey for secondary figures and shading; directional splatter. Settings are a few lines in these washes, not literal colour. The frieze is essential: slender profile figures 9–10 heads tall repeated across the frame (the hero plus grey-wash figures or echoes), black-and-white pattern over pink; washes cover 60–80% of the frame. Camera: slow drift along the figures; graphic-mask transitions. Avoid: even-width outlines, flat digital fills, polygon-edged washes, a lone figure on an empty page.

#### 补充

#### 技法关键词

快速墨线,粉色与品红水彩,Bob Peak 1964 海报,Cecil Beaton 阿斯科特服装

#### 导演说明

Clawd 扮伊莉莎：巨大的白帽（条纹缎带、玫瑰、白鸵鸟羽），领口和裙边一圈蕾丝。开场从上一部的黑画面里掀起帽檐，结尾收进人群望远镜的两个圆圈，下一部《音乐之声》就在这两个圆里开场。三个镜头，节奏不急。

#### 成片里的分镜

1. 从黑里，阿斯科特大帽的帽檐抬起，露出 Clawd（伊莉莎）的近景；它把目光转向镜头，微微屈膝行礼，画面轻轻往后收。（0.8s）
2. 阿斯科特全景：Clawd 站在两排穿 Beaton 黑白服装、僵立的贵族前面；缓慢横移，它抬起下巴。（0.6s）
3. 沿僵立的人群横摇，所有人同时举起望远镜，最后画面收进两个望远镜圆圈。（1.1s）

#### 参考出处

George Cukor, 1964,Bob Peak (1964 poster),Cecil Beaton (costume designs)

### O38 · 音乐之声

#### O38 音乐之声（The Sound of Music）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：绘本感的 3D 程序阿尔卑斯：饱和的翠绿、钴蓝、雪白，雕塑感的山脊，棉花团积云，风吹过草地的草浪。重演开场的直升机航拍，最后落到山顶转圈的玛丽亚。
- 风格：绘本感 3D 阿尔卑斯航拍
- 关键词：3D
- 年份：1965

#### 风格提示词

绘本感的 3D 风景，60 年代宽银幕的饱和色，形体圆润光滑有雕塑感，不写实也不做低多边形。默认光：太阳高挂、略在镜头身后，大地满色：翠绿草地 #3FA33A、钴蓝天空 #2F6FD0、干净的白雪白云。风化山脊圆润，雪线顺坡，岩层暖灰赭，有云影。空气透视只加在最远的山脊，约两成半淡紫。积云是受光的白色棉花团。前景是齐膝密草和野花，随阵风弯伏。太阳低时只拉长影子、让云边变暖；其他场景也用这些颜色。一个连续镜头：前两秒高空飞越，再两秒降到草坡，之后贴草低机位环绕主体（每秒约 20°，主体约占画面高四分之一）。对标摄影师 Ted McCord（《音乐之声》，1965）和宫崎骏的草地。避免：泛紫、针尖山峰、写实灰岩、不动的草。

---

English:

Storybook 3D landscape in saturated 1960s widescreen colour: smooth sculpted forms, not low-poly or photoreal. Default light: bright sun high, a little behind the camera: emerald grass #3FA33A, cobalt sky #2F6FD0, clean white snow and clouds. Rounded ridges, snow lines following slope, grey-ochre rock bands, cloud shadows. Haze only on the farthest ridges, about 25% lilac. Cumulus are lit white cotton puffs. Knee-high grass and wildflowers fill the foreground, bending in gusts. A lower sun lengthens shadows and warms only cloud edges; other settings keep these colours. Camera: one continuous move: 0–2 s high flight, 2–4 s descent, then a low orbit through the grass around the subject (about 20° per second, subject about 1/4 of frame height). References: cinematographer Ted McCord (_The Sound of Music_, 1965); Miyazaki's meadows. Avoid: violet wash, needle peaks, grey photoreal rock, static grass.

#### 补充

#### 技法关键词

程序生成 3D 地形（three.js）,托德宽银幕色彩,Ted McCord 直升机开场,宫崎骏的草原

#### 导演说明

Clawd 扮玛丽亚：头顶一朵雪绒花和一个小头巾结，照海报一手拎条纹毯包、一手拎吉他琴盒。转圈是一条贯穿三个镜头的连续曲线，每一刀都切在转到一半的时候；最后一拍双臂高举。

#### 成片里的分镜

1. 画面从上一部的两个望远镜圆圈里打开到全屏：高空航拍，穿过棉花团积云掠过雪峰。（0.7s）
2. 下降逼近山顶草坡：Clawd 小小地在画面正中，已经甩着毯包和琴盒转起来，远处是森林和田地拼块；镜头朝它降下去。（0.8s）
3. 贴着草的低机位，镜头环绕转了一整圈的 Clawd，毯包和琴盒甩开，身后是雪峰和积云；最后它双臂高举。（1s）

#### 参考出处

Robert Wise, 1965,Ted McCord (cinematography),Howard Terpning (1965 poster),Hayao Miyazaki (meadows)

### O39 · 日月精忠

#### O39 日月精忠（A Man for All Seasons）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：古典大师油画肖像：平滑罩染塑形、一根根画出的毛领、天鹅绒高光、逐环刻画的金链，再加旧光油和龟裂纹。霍尔拜因 1527 年亲手画过托马斯·莫尔，这里用的就是他的构图。
- 风格：霍尔拜因都铎肖像油画
- 关键词：2D
- 年份：1966

#### 风格提示词

仿小汉斯·霍尔拜因的北方文艺复兴油画肖像。一层层画：带色底、顺明暗的笔触、柔和罩染、最后细笔；成品光滑，背景和布料隐约见笔触。每种材质各有画法：毛皮一根根画，天鹅绒褶子亮脊锐利，金属每件两个高光点，呢料和皮革画出柔和绒面。任何主体都画成穿自己衣服的正式半身像；它的场景从窗口露出，或由手里一件东西交代。色板：深绿帘幕 #1F4A26，黑 #141113、天鹅绒红 #6E0C15、金 #B0801E、毛皮棕 #3E2818；皮肤暖色、体积完整。柔光从左上来。招牌镜头：衬着绿帘的半身像；其次是材质特写，再慢慢拉远到暖色光池照亮的暗房间。收尾叠暖色光油和轻龟裂。避免：平涂、数码硬边、均匀亮光、没有体积的脸。

---

English:

Oil portrait after Hans Holbein the Younger. Paint in layers: a toned underlayer, directional strokes following light and shadow, soft glazes, fine detail last; smooth finish, brushwork faint in background and fabric. Render each material: fur hair by hair, velvet folds with sharp light ridges, metal with two highlights per piece, wool and leather with soft nap. Any subject becomes a formal half-length sitter in its own clothes; its setting shows through a window or in an object it holds. Palette: deep green curtain #1F4A26, black #141113, velvet red #6E0C15, gold #B0801E, fur brown #3E2818; warm, fully modelled skin. Soft light from upper left. Signature shot: the portrait against the curtain; then material close-ups, a slow pull back into a dark room lit by warm pools. Warm varnish, light craquelure. Avoid: flat fills, hard digital edges, even light, unmodelled faces.

#### 补充

#### 技法关键词

古典油画罩染,霍尔拜因《托马斯·莫尔爵士像》（1527）,烛光都铎室内

#### 导演说明

Clawd 扮托马斯·莫尔：都铎扁帽、黑袍毛领、红天鹅绒袖子、SS 金链，手拿封了红蜡的信。接在转圈的草坡之后，这里是静：从大特写切到肖像只有一刀，之后一路拉远；蜡烛将熄，暗下来的画面接上下一部的夜。

#### 成片里的分镜

1. 脸和 SS 金链、都铎玫瑰吊坠的大特写：Clawd（莫尔）先看向一侧，再把目光转向镜头，眨一下眼；缓慢推近。（0.9s）
2. 霍尔拜因肖像构图（都铎扁帽、毛领、红天鹅绒袖子、绿色锦缎帘幕、手里的信）：庄重地点一下头，目光落到信上，然后缓慢拉远，露出烛光下的都铎房间；烛火将熄，画面暗下去。（1.6s）

#### 参考出处

Fred Zinnemann, 1966,Hans Holbein the Younger, Sir Thomas More (1527),Holbein, The Ambassadors (1533),Ted Moore (cinematography)

### O40 · 炎热的夜晚

#### O40 炎热的夜晚（In the Heat of the Night）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：三色 Risograph 印刷：深蓝、海报橙红、荧光粉，带网点、颗粒和套色错位；光是用「少上墨」印出来的。呼应 1967 年海报的橙红热浪底和黑色剪影。
- 风格：三色 Risograph 夜景
- 关键词：2D
- 年份：1967

#### 风格提示词

三色专色 Risograph 印刷：橙红 #EC5032 是主场（约占画面六成，带竖向流淌痕），深蓝 #162C76 给剪影和阴影，荧光粉 #FF48B0 只给轮廓光和光晕，印在暖白纸 #F7F2E7 上。每色是各自网角的半调，点径约画面宽的 1/300，版间错位二到四像素；有墨粒、针孔，逐帧轻微抖动。蓝剪影底下挖掉橙色，印成纯蓝；只有最暗处两色叠成近黑。光就是没有墨：光束、灯和被照亮的地面露出纸白，外圈一道粉。人物是带粉色边缘光的蓝剪影，肤色用三到六成橙色网点加一级蓝暗部。时间偏冷时仍保留红场，只让蓝色升到天空顶部。镜头：手持跟在提着光源的人身后，一个反打近景，一次缓推。避免：蓝色占满画面、平滑渐变、第四种墨、套印太准。

---

English:

Three-ink Risograph: orange-red #EC5032 as the dominant field (about 60%, with drip streaks), deep blue #162C76 for silhouettes and shadows, fluorescent pink #FF48B0 only for rims and halos, on warm paper #F7F2E7. Each ink is halftoned at its own angle, dots 1/300 of frame width, plates misregistered 2–4 px; grain, pinholes, slight boil. Knock orange out under blue silhouettes so they print pure blue; only the darkest accents overprint to near-black. Light is the absence of ink: beams, lamps and lit ground show bare paper, ringed in pink. Figures: blue silhouettes, pink rims; skin is 30–60% orange with a blue shadow step. At cooler times keep the red field; blue rises only into the top of the sky. Camera: handheld behind someone carrying a light, a reverse close-up, a push. Avoid: blue-dominated frames, smooth gradients, a fourth ink, clean registration.

#### 补充

#### 技法关键词

Risograph 叠印,1967 海报橙红,Haskell Wexler 夜景,剪影式调度

#### 导演说明

Clawd 扮维吉尔·蒂布斯：白衬衫领尖、深色窄领带、袖口，脚边一只手提箱。上一部熄灭的烛光把夜带进来。三个镜头堆出对峙：手电找到它、警长停下嚼口香糖、它挺直腰板，像在说「They call me MISTER Tibbs!」

#### 成片里的分镜

1. 黑暗中的手持手电主观镜头：副警长的光束扫过车站站台，找到手提箱旁的 Clawd（蒂布斯）；它抬头睁大眼，其他几束手电随即亮起。（0.8s）
2. 反打警长吉莱斯皮近景：大檐帽、飞行员墨镜，嚼着口香糖，然后停住；缓慢推近。（0.5s）
3. 对峙中全景：Clawd 站在副警长和警长之间，几束手电光交叉打在它身上，身后是蓝色警车和斯巴达镇水塔；它挺直身子、端平肩膀，镜头推近。（1.2s）

#### 参考出处

Norman Jewison, 1967,Haskell Wexler (cinematography),1967 original poster,Tom Haugomat

### O41 · 雾都孤儿

#### O41 雾都孤儿（Oliver!）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：维多利亚玩具纸剧场：手工上色的石印卡纸人物留着剪刀白边，景片分层插在滑杆上，镀金台口下的烛光脚灯把影子投上景片。《雾都孤儿》是歌舞片，正好搬上维多利亚家庭小舞台。
- 风格：维多利亚玩具纸剧场
- 关键词：2.5D
- 年份：1968

#### 风格提示词

维多利亚玩具纸剧场（Pollock's 式）。一切都是印出来的卡纸：黑色石印轮廓约画面宽的 1/400，每张剪纸一侧有稀疏蜡笔排线；手工上色是沉稳旧色：深红 #C8262C 和暗金 #E0AB36 用在台口和帷幔（金色不能是亮黄），蓝 #2F5A9A 给服装；布景、天空、水和肤色用发灰的棕、灰和奶油卡纸 #F4ECD6。每个人物和景片留一圈剪刀白边（约画面宽的 1/200）。景片是平行的 2.5D 层，层间视差，层内无透视。烛光脚灯把剪纸影子放大约一倍半投到后面景片上，柔边，随烛火闪动。镀金台口、红帷幔和画出来的包厢观众框住舞台，台口宽占画面八到九成。镜头：慢推、横移，近景微震；结尾拉远露出暗房间。避免：鲜艳矢量色、真 3D 纵深、柔和摄影光、没有剪边的人物。

---

English:

Victorian toy paper theatre (Pollock's), all printed card: black lithographic outlines about 1/400 of frame width, sparse crayon hatching on one side of each piece; muted antique hand colouring: deep red #C8262C and dull gold #E0AB36 on proscenium and curtains (never bright yellow), blue #2F5A9A for costumes; scenery, sky, water and skin in greyed browns, greys and cream card #F4ECD6. Every cut-out keeps a white scissor margin (1/200 of frame width). Flats are parallel 2.5D layers in parallax, flat within each plane. Candle footlights throw each cut-out's shadow onto the scenery behind, about 1.5× enlarged, soft, flickering. Gilt proscenium, red drapes and painted audience boxes frame a stage opening 80–90% of frame width. Camera: slow push, lateral tracking, shaky close-ups; a final pull-back shows the dark room. Avoid: bright vector colour, true 3D depth, soft studio light, figures without margins.

#### 补充

#### 技法关键词

Pollock's 玩具剧场,手工上色石印纸偶,剪卡与脚灯投影,Cruikshank 漫画人物

#### 导演说明

Clawd 扮奥利弗：插在自己滑杆上的纸偶，手里举着空碗。全景、舞台、近景三种景别拉开层次：上前一步，卡拍举起空碗，班布尔一吼，它缩了一下，碗还是举着。

#### 成片里的分镜

1. 全景：暗房间里红木桌上的玩具剧场，「Theatre Royal」台口，桌上一张人物剪纸，旁边伸进来一只操偶的手；缓慢推近。（0.5s）
2. 沿舞台横移，济贫院饭堂：Clawd（奥利弗）从一排孩子里走出来，举起空碗（Please, sir…），冒着热气的粥锅旁，班布尔的眉头皱起来；镜头随它向右跟。（0.9s）
3. Clawd 和班布尔的近景：班布尔一声大吼，Clawd 缩了一下、发抖，碗还是举着；吼声那一下镜头轻震。（1.1s）

#### 参考出处

Carol Reed, 1968,Benjamin Pollock (toy theatre sheets),George Cruikshank,Pollock's Toy Museum

### O42 · 午夜牛郎

#### O42 午夜牛郎（Midnight Cowboy）

- 分类：O 奥斯卡 98 部 · 摇摆年代 1960–1969
- 长什么样：沃霍尔的照片丝网：黑色网点照片层印得不匀，错位地压在松散的平涂色块上，底是银色，画面重复两次、三次。片里就有沃霍尔工厂式的派对，而他画的猫王正是牛仔。
- 风格：沃霍尔照片丝网 · Double Elvis
- 关键词：2D
- 年份：1969

#### 风格提示词

安迪·沃霍尔式照片丝网印。两块版：一块是 45° 的高反差黑色半调照片，网点约画面宽的 1/200，几乎没有中间调；下面是手刷平涂色块，相对照片错开约画面宽的 1/100，边缘歪扭：出租车黄 #F3BE14、肤粉 #F2A197、奶油 #EFE6CF、红 #E2462B，底是带柔和光泽的刷涂银漆 #BABCC0。唯一的主角用最强的那块颜色。刮板压力不匀：有的地方网点糊成墨团，有的地方拖成横向干笔条纹和针孔，底下隐约有画布纹。重复就是构图：同一个人物或物体全身，在空银底上并排印两次、再印三次，略有重叠。场景只以褪成银色的印样出现在重复里。镜头：手持晃动、推近、正面平面定格。对标沃霍尔《Double Elvis》（1963）。避免：干净均匀的网点、套色完全对齐、处处一样清晰。

---

English:

Andy Warhol photo-silkscreen. Two plates: a high-contrast black halftone photograph at 45°, dots about 1/200 of frame width, few mid-tones; and hand-painted flat colour blocks underneath, offset about 1/100 of frame width with wobbly edges: taxi yellow #F3BE14, skin pink #F2A197, cream #EFE6CF, red #E2462B, on brushed silver paint #BABCC0 with a soft sheen. The one hero subject takes the strongest block colour. Uneven squeegee pressure: dots flood into blotches in places, drag into dry horizontal streaks and pinholes elsewhere, over faint canvas weave. Repetition is the composition: the same figure or object, full-length, printed side by side two then three times, slightly overlapping, on empty silver. Settings appear only as drained-to-silver prints in the repeat. Camera: handheld shake, a push in, flat frontal tableaux. Reference: Andy Warhol, _Double Elvis_ (1963). Avoid: clean even halftone, perfect registration, uniform crispness.

#### 补充

#### 技法关键词

照片丝网印,沃霍尔《Double Elvis》（1963）,银漆底,错位色块

#### 导演说明

Clawd 扮乔·巴克：黑色斯泰森帽、红色领巾、手臂上的麂皮流苏。先演电影里那句「I'm walkin' here!」：出租车急刹、它往后一跳、拉索拍车头大吼。然后画面变成沃霍尔丝网，Clawd 摆出猫王的枪手站姿，先印两次，再印三次。

#### 成片里的分镜

1. 第六大道的人行横道：黄色出租车急刹冲进来，Clawd（乔·巴克）往后一跳、瞪着眼，拉索拍了一下车头；手持晃动，缓慢推近。（1.1s）
2. 拉索的近景：叼着烟冲出租车大吼、手指着司机（I'm walkin' here!）；推近。（0.6s）
3. 街景褪成银色，印成沃霍尔的 Double：两个戴斯泰森帽、手持左轮的 Clawd 叠在一起，再变成三个；正面平视的定格画面。（0.8s）

#### 参考出处

John Schlesinger, 1969,Andy Warhol, Double Elvis (1963),Andy Warhol, Silver Car Crash (Double Disaster) (1963),1969 original poster

### O43 · 巴顿将军

#### O43 巴顿将军（Patton）

- 分类：O 奥斯卡 98 部 · 新好莱坞 1970–1979
- 长什么样：仿 1940 年代美军战争债券海报的石印画法：分级平涂的褶皱、深色轮廓、网点阴影、泛黄的纸。对应《巴顿将军》开场：小小的将军站在一面占满舞台的巨幅国旗前训话。
- 风格：二战战争债券石印海报
- 关键词：2D
- 年份：1970

#### 风格提示词

1940 年代美国战争债券石印海报。平涂油墨：红 #C2342C、海军蓝 #213261、橄榄绿 #5F5C31、卡其 #B7975E，印在米白 #E6D5B3 的纸上，有纤维、霉点和磨边。每个形体三档：留纸、平涂、油墨加网点，压成硬边色阶。棕黑轮廓线约画面宽的 1/500，最后压上；阴影是粗的 45° 网点带（点径约画面宽的 1/150），带蜡笔颗粒；色版错开约画面宽的 1/600。默认像舞台：对称正面，小主体站在占满大半画面的巨大图形前（旗帜、徽章、放射光芒），灯光是硬边浅色块或留纸；户外也一样，光落成地上的硬边浅斑。文字可有可无，用用户的语言。镜头慢推，配一次干脆的拉出。对标 1942–45 年美国战争债券海报。避免：喷枪渐变、套色完全对齐、网点细到像一片灰。

---

English:

1940s US war-bond lithograph poster. Flat inks: red #C2342C, navy #213261, olive #5F5C31, khaki #B7975E, on fibrous, foxed cream #E6D5B3 paper. Three values per form (bare paper, flat ink, ink plus halftone), posterised in hard steps. Brown-black key line about 1/500 of frame width, printed last; shadows as coarse 45° halftone bands (dots about 1/150 of frame width) with crayon grain; colour plates offset about 1/600 of frame width. Default: a symmetrical frontal stage, a small subject before a huge graphic shape filling most of the frame (flag, emblem, sunburst), lights as hard pale shapes or bare paper; outdoors too, light falling as a hard pale pool. Lettering optional, in the user's language. Camera: slow push-ins, one crisp pull-back. Reference: US war-bond posters, 1942–45. Avoid: airbrushed gradients, perfect registration, halftone so fine it reads grey.

#### 补充

#### 技法关键词

石印海报,1942–45 美军征兵与战争债券海报,45° 网点、套色错位

#### 导演说明

Clawd 扮巴顿：四星钢盔、勋表和奖章、象牙柄左轮、马鞭。它在条纹下走到位，切进近景时啪地敬礼，停住，放下，马鞭拍进手心、一点头，像训话开始。两次硬切，最后的拉镜头让它在巨旗前缩成一个小点。

#### 成片里的分镜

1. 红白条纹铺满画面（接上一部沃霍尔网格的图形匹配），随即一个拉镜头，Clawd 从画面下方走上来，站到巨幅国旗前。（1s）
2. 中近景，镜头带轻微抖动慢推：Clawd 在四星钢盔下啪地敬礼，停住，放下，马鞭拍进手心，用力一点头。（0.9s）
3. 全景：镜头拉出，越过国旗看到整个空剧场：红幕、镀金台口、脚灯，Clawd 在舞台中央缩成一个小点。（0.5s）

#### 参考出处

Franklin J. Schaffner, Patton (1970),Patton one-sheet (1970),J. C. Leyendecker,US war-bond and recruiting posters, 1942–45

### O44 · 法国贩毒网

#### O44 法国贩毒网（The French Connection）

- 分类：O 奥斯卡 98 部 · 新好莱坞 1970–1979
- 长什么样：整条布鲁克林高架铁下的大街用 3D 建出来，再调成粗颗粒 16mm：冷灰、暗部偏青、高反差、片门抖动。这部片最有名的就是高架铁下的追车，3D 才拍得出那种速度。
- 风格：高架铁下追车 · 16mm 颗粒 3D
- 关键词：3D
- 年份：1971

#### 风格提示词

70 年代初粗粝的纪实感，放在细致的 3D 世界里，按增感冲洗的 16mm 收尾。调色：低饱和、高反差；中性冷灰 #7A7C7A、带青的暗部 #1E2A2C，砖、木头、车辆保持暖棕 #6E4A34，至少占四分之一画面，绝不整体泛蓝；唯一的主角（比如橙 #D97757）保持饱和。默认阴天，天空亮到近白，任何时段都一样；阳光穿过头顶格栅（轨道、桥、栈桥）落成硬边条纹。颗粒成团，约画面宽的 1/700，亮度 ±8%；片门晃动、闪烁、灰尘，亮处偶有淡重影。杂物多且符合地点。手持机位跟着动作走：18 到 25mm 低机位向前冲，重复物体频闪掠过；回看主体的跟拍机位；墙角广角。对标 William Friedkin《法国贩毒网》（1971）和摄影师 Owen Roizman。避免：干净的 CG 反光、整体泛蓝、空荡的方块场景、颗粒糊成一片。

---

English:

Gritty early-1970s documentary look in a detailed 3D world, finished as pushed 16mm. Grade: low saturation, high contrast; neutral-cold greys #7A7C7A, cyan shadows #1E2A2C, warm-brown mid-tones #6E4A34 in brick, wood, vehicles (at least a quarter of the frame), never an overall blue; the one hero (e.g. #D97757) stays saturated. Default overcast, sky near-white, at any time of day; sun through any overhead grid (track, bridge, pier) falls in hard stripes. Grain clumps about 1/700 of frame width, ±8% brightness; gate weave, flicker, dust, occasional faint ghosts of bright lights. Dense clutter fitting the place. Handheld cameras ride the action: a low 18–25 mm lens rushing forward as repeated objects strobe past, a rig looking back at the subject, a corner wide. References: William Friedkin, _The French Connection_ (1971); cinematographer Owen Roizman. Avoid: clean CG shine, blue tint, empty places, mushy grain.

#### 补充

#### 技法关键词

three.js 3D 街景,16mm 纪录片颗粒,暗部偏青的冷灰印片调色

#### 导演说明

Clawd 扮“大力水手”道尔：猪肉派帽、怒眼、双手握方向盘。追车的场景时间比屏幕时间跑得快得多，加速看起来就是车更快。三个硬切：路口甩尾 → 保险杠狂冲 → 驾驶员，中间不停。

#### 成片里的分镜

1. 路口全景：列车从头顶驶过，棕色庞蒂亚克甩尾冲上大街，后轮冒烟；镜头视角慢慢放宽。（0.8s）
2. 片中有名的保险杠机位：超低机位带着运动模糊往前冲，高架铁的柱子一根根闪过。（0.8s）
3. 中景，从车外透过摇下的车窗看 Clawd 扮的道尔：猪肉派帽、咬牙握着方向盘，身后高架铁和店面滑过，带车载抖动。（0.9s）

#### 参考出处

William Friedkin, The French Connection (1971),Owen Roizman (cinematography),The French Connection one-sheet (1971)

### O45 · 教父

#### O45 教父（The Godfather）

- 分类：O 奥斯卡 98 部 · 新好莱坞 1970–1979
- 长什么样：深琥珀和赭褐的油画，只有顶光落下的地方是暖的：暗部是透明的薄罩染，受光边缘是厚涂。重现戈登·威利斯在“I believe in America”那间书房里的顶光。
- 风格：伦勃朗顶光明暗油画
- 关键词：2D
- 年份：1972

#### 风格提示词

伦勃朗、卡拉瓦乔式明暗油画，只有一盏顶光。约七成画面是看得出形体的暖暗部，大多是赭褐 #24150B，近黑 #070403 只在最深的角落。琥珀 #8F5D2A 中间调约两成；朝上的面亮到 #E2B673。主角整个站在光池里，受光部分至少占画面高的四分之一；眉骨把眼睛压进阴影。一处饱和的红 #9C1A1A。暗部薄而平滑地罩染，亮部是带亮笔脊的厚涂，笔触约画面宽的 1/100；过渡柔和，不用刮擦线条。琥珀光油，重暗角，细画布纹（±3%）。背景可有一处暖色亮口（窗、门洞、发亮的天边）；画内的小灯只是一小团光，不算第二个主光。镜头慢拉、慢推。对标 Francis Ford Coppola《教父》（1972），摄影师 Gordon Willis。避免：提亮暗部、平光、人脸跳出来、暗到看不清。

---

English:

Chiaroscuro oil painting after Rembrandt and Caravaggio, one overhead light. About 70% of the frame is readable warm dark, mostly umber #24150B, near-black #070403 only in the deepest corners. Amber #8F5D2A mid-tones about 20%; top planes reach #E2B673. The hero stands in the light pool, lit area at least 1/4 of frame height; brows shade the eyes. One red accent #9C1A1A. Darks thin smooth glazes; lights thick impasto, ridged strokes about 1/100 of frame width; modelling soft, never scratchy. Amber varnish, heavy vignette, canvas grain (±3%). A warm bright opening (window, doorway, horizon) may glow behind; a small lamp in frame is a small glow, not a second key. Camera: slow pull-backs and pushes. Reference: Francis Ford Coppola, _The Godfather_ (1972), cinematographer Gordon Willis. Avoid: lifting the darks, flat light, faces popping out, frames too dark to read.

#### 补充

#### 技法关键词

明暗油画,戈登·威利斯的顶光,伦勃朗、卡拉瓦乔式罩染

#### 导演说明

Clawd 扮唐·柯里昂：黑领结、翼领、红玫瑰、白袖口，一只手压在猫背上。12 拍全按 1 倍速，保留威利斯那种耐心的镜头；抚猫一下约 4 秒，中间眨一次眼。全部硬切，最后一镜让原海报的提线手降到它头上。

#### 成片里的分镜

1. 从暗处博纳塞拉的灰发开始，镜头缓缓拉出，露出坐在翼背椅里的教父和他膝前的猫。（1.7s）
2. 近景：顶光下的 Clawd 缓缓抚摸灰色虎斑猫，领结和红玫瑰吃到光；镜头慢推。（1s）
3. 推向百叶窗：窗外阳光下的婚礼，虚而过曝，左边是黑根的剪影。（0.8s）
4. 书房全景，镜头略推：提线木偶的手从画面顶上降下来，提线在 Clawd 身上慢慢绷紧。（1.5s）

#### 参考出处

Francis Ford Coppola, The Godfather (1972),Gordon Willis (cinematography),Rembrandt, The Night Watch,Caravaggio,S. Neil Fujita, The Godfather poster logo

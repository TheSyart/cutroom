# 纸片拼贴与逐格动画

报刊网点、孔版套印、皮影、剪纸、定格 B-roll。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 纸片拼贴与逐格动画的设计规范与三个真实事例

**选用条件**　靠材质、剪影、层叠或逐格替换，把抽象台词变成具体动作。

- **造型**　用纸边、网屏粗细与接触阴影统一素材；主体轮廓从背景分离，关节剪影保留铰点，版色分层。
- **动作**　以手放、剪开、套印、移位等物理动作衔接，定格静止按局部帧号取整；错版只在重音附近偏移，再套准。
- **返修**　纸片、前景手、投影、印版与裁口分开；静止帧复用同一噪声位置，抖动取固定序列。
- **验收**　暂停可认出纸层顺序，网点缩小后不吞轮廓；重播时同一帧的纸边与阴影一致。

**在 Cutroom 试做**　用纸片轮廓替换遮罩，从纸边带入下一层。 读取 `references/graphics-transitions.md#G17`。

**真实事例**

- gbro-collage-broll · 循环动图 · [芥末黄 · 印刷机放大错误](https://github.com/pyang5166/gbro-collage-broll/blob/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-yellow.gif) · [演示](https://raw.githubusercontent.com/pyang5166/gbro-collage-broll/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-yellow.gif)。项目公开的竖屏 B-roll，以纸片和视觉隐喻解释一段口播。
- Lemo-Opuscar · 样片 · [红色窗花剪纸《年兽进村》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/papercut-red/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/papercut-red.mp4)。纸偶关节和透光剪口组成除夕村庄，小女孩剪出的窗花成为赶走年兽的道具。
- Video ShotCraft · 镜头配方 · [套印错位单发 · misregistration-hit](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/riso-print-hits.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/misregistration-hit.mp4?v=1790980736856)。标题撞停时分成两层错位印色，抖动后套准成完整字形。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L06 · 构成主义蒙太奇 / Constructivist Montage

**制作与验收**　选择可在两镜间相互回答的造型、运动方向或动作节拍。先排列冲突再给结论镜，静音回看能看出对照关系。

**实片**　[构成主义蒙太奇《410 天》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/kino-montage/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/kino-montage.mp4)。帝国大厦工地影像与照片以红色印刷海报的构图出现，按机械节拍切换。

### L22 · 皮影戏 / Shadow Puppetry

**制作与验收**　以侧面剪影、关节铰点和幕布透光建立形象；举手时肩、肘、手顺次发力，手持物在腕部保持相对位置。

**实片**　[皮影戏《后羿射日》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/shadow-puppet/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/shadow-puppet.mp4)。半透明镂空人物在背光布幕上摆动，演出后羿射日的故事。

### L24 · 红色窗花剪纸 / Red Paper-cut

**制作与验收**　红纸与负形共同造型，窗花开孔必须保留连桥。展开从折线铰点开始，展开后核对中心对称和镂空轮廓。

**实片**　[红色窗花剪纸《年兽进村》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/papercut-red/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/papercut-red.mp4)。纸偶关节和透光剪口组成除夕村庄，小女孩剪出的窗花成为赶走年兽的道具。

### L28 · 孔版印刷 / Risograph Print

**制作与验收**　双色或三色版各自具有网点和独立套准位置。重音帧错版后回正，浅色叠印能露出纸底，缩小时检查摩尔纹。

**实片**　[孔版印刷《周日骑行》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/risograph/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/risograph.mp4)。单车经过面包店、公园和河边时依次增加专色版，终点呈现三色套印。

### L29 · 网点档案 / Halftone Dossier

**制作与验收**　把照片裁成档案物件，用时间、证据号和批注串联；网点灰度承载主体，强调色不能遮掉证据位置。

**实片**　[网点档案《胖橘案卷》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/halftone-dossier/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/halftone-dossier.mp4)。以复古档案纸、网点标题和橡皮章记录一只橘猫从立案到获释。

### L35 · 复古版画拼贴 / Vintage Engraving Collage

**制作与验收**　按年代与来源选择纸片、邮票或照片，影子统一落向，引导观众按证据顺序看；错位与旋转留在纸片边缘。

**实片**　[复古版画拼贴《倒置的珍妮》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/vintage-collage/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/vintage-collage.mp4)。将老邮票、印刷品和照片剪开重排，追踪倒印航空邮票散落后的去向。

### L56 · 搞笑历史卡通 / Comic History Cartoon

**制作与验收**　先立年代与角色身份，再用有出处的事实作为转折；人物、对白和道具可单改，滑稽形变后要能恢复原角色。

**实片**　[搞笑历史卡通《一块纸》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/comic-history/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/comic-history.mp4)。纸偶国家在印刷地图上剪下和重贴领土，用同一块纸的去向讲阿尔萨斯－洛林的历史。

### L78 · 积木玩具 / Brick Toy

**制作与验收**　建立统一砖块网格与卡扣间距，零件对位再垂直就座；单独修改一块后与邻块仍能扣合。

**实片**　[积木玩具《零件拼出的火箭》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/brick-toy/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/brick-toy.mp4)。以微距定格的节奏逐件拼起火箭，塑料积木的凸点和接缝始终可见。

### E01-01 · Bang Motion · 卡通拼贴 至 白底型录解释片

- HTML 起始模板 · [卡通拼贴 · Kartun Kolase HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer-kartun.html)。纸张背景、扁平剪片与手写图层，一起组织解释片场景。
- HTML 起始模板 · [白底型录 · Katalog Putih HTML](https://github.com/bangtutorial/bang-motion/blob/main/assets/starter-explainer-katalog.html)。产品剪影置于白底型录布局，混合文字、涂画与镜头移动。
- 叙事指导 · [照片拼贴叙事 · Flat pop with photos](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L73)。真实人物剪影、贴纸与整屏品牌色跟随节拍交替切换。
- 叙事指导 · [节奏拼贴 · Rhythmic collage](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L67)。快速碎片按节拍剪接，以反复出现的视觉形状保持连贯。
- 风格指导 · [纸感印刷 · Paper & print](https://github.com/bangtutorial/bang-motion/blob/main/README.md#L84)。利用纸纹、印章、胶带和拼贴，模拟纸片飞入和落下。
- 风格示意图 · [卡通拼贴解释片 · Cartoon collage](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/11-cartoon-collage.jpg)。奶油色纸面上叠加卡通剪片、胶囊色块与手写标注。
- 风格示意图 · [照片剪贴宣传 · Flat pop with photos](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/07-flat-pop-photo.jpg)。抠出的人像与贴纸弹入，动作触发整块品牌色换景。
- 风格示意图 · [白底型录解释片 · White catalog](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/08-white-catalog.jpg)。白色网格承载剪出的产品图片、手写笔迹与粗体文字。

### E02-01 · HyperFrames · Stop Motion Cadence 至 Freeze-Frame Dressing

- 动效组件 · [Stop Motion Cadence](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/stop-motion-cadence) · [演示](https://hyperframes.heygen.com/catalog/components/stop-motion-cadence)。可调 Cadence、Boil、强调色、Exit
- 镜头模块 · [Freeze-Frame Dressing](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/freeze-frame-dressing) · [演示](https://hyperframes.heygen.com/catalog/blocks/freeze-frame-dressing)。叠层。1920 × 1080 · 4 秒

### E03-01 · Leaf · 剪辑与动效实验 · 从口播抽帧做黑白网点人物 至 黄底编辑拼贴

- 作品片段 · [从口播抽帧做黑白网点人物](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。从同一人物画面抽帧、抠像、叠网点，再放进拼贴补充镜头。
- 作品片段 · [网点人像](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。通过圆点大小再现人脸的明暗。
- 作品片段 · [黄底报纸网点定格](https://x.com/i/article/2127389238341849089) · [演示](https://pbs.twimg.com/media/HYYBK4cbQAAIm5q.jpg)。用逐格拼贴表现吐槽和讽刺。
- 作品片段 · [黄底编辑拼贴](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。网点、照片边框、机器插画与大字同屏。

### E04-01 · Lemo-Opuscar · 《黄金时代》 至 6000 星

- 分镜 · [《黄金时代》 · 画报新闻摄影半调跨页](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-19) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=68.750,71.250)（68.75–71.25 秒）。把排到远方的飞机放进画报跨页，粗网点、中缝与图片说明保留印刷品的层次。
- 分镜 · [《莫扎特传》 · 洛可可剪影 · 烛光金色歌剧院](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-57) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=173.750,176.250)（173.75–176.25 秒）。在剪纸人物和金色包厢间移动，从乐池升到舞台与观众，一镜交代歌剧院的层次。
- 分镜 · [《逃离德黑兰》 · 杰克·柯比 70 年代漫画页](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-85) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=253.750,256.250)（253.75–256.25 秒）。在制片桌上的漫画分格间穿行，从科幻跨页翻向跑道，以四色网点统合场景。
- 感谢片 · [6000 星 · 百家被](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars6000) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars6000.mp4)。让六千位点星者一人对应一块布，缝成一床被子后，熟睡的 Clawd 在梦中切换画风。

### E05-01 · OpenMotion / Open Design · Black Friday | Bento Sal 至 Making-of Window Collage

- 参考片 · [Black Friday | Bento Sale Collage](https://open-design.ai/templates/black-friday-bento-sale-collage-motion-design/) · [演示](https://r.open-design.ai/files/9e9f4b154021ff8e6ea60aca0382755976f219326d0b9d09120ee5c95bed10de)。Promotional Ads · 文字动画、图形动画
- 参考片 · [Black Friday | Burgundy Product Collage](https://open-design.ai/templates/black-friday-burgundy-product-collage-motion-design/) · [演示](https://r.open-design.ai/files/bd0f936e946410c34ec93802fb1f3996ceddcf1a04a25b63fa12e143e6adcc78)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Cream Paper Collage](https://open-design.ai/templates/black-friday-cream-paper-collage-motion-design/) · [演示](https://r.open-design.ai/files/7998eca9fea5563b5fc247736360d58059aa78e795cd964654685f7f9754570c)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Fashion Frames and Collage](https://open-design.ai/templates/black-friday-fashion-frames-and-collage-motion-design/) · [演示](https://r.open-design.ai/files/be00b05e4b128c130a24af0a0654f145eaab66020751fe0d47f48dbf1410a98e)。Promotional Ads · 文字动画、图形动画、实拍剪辑
- 参考片 · [Black Friday | Orange-and-White Type and Sale Stickers](https://open-design.ai/templates/black-friday-orange-and-white-type-and-sale-stickers-motion-design/) · [演示](https://r.open-design.ai/files/3e72e912b983bcc4555226639706783d92f9dfc60f273832f2785b8eaa36ef1f)。Promotional Ads · 文字动画、图形动画
- 模板 · [Making-of Window Collage](https://open-design.ai/templates/making-of-window-collage-motion-design/) · [演示](https://r.open-design.ai/files/b19679ae652ff02a2a24f07687a1307f21b05c5016c3281fecbcc11057c3e6e7)。Anthropic · 品牌 Promotion · 界面动画

### E06-01 · React Bits · Celebration Cursor 至 Tear Ticket

- Pro 组件 · [Celebration Cursor · Pro](https://pro.reactbits.dev/docs/components/celebration-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/celebration-cursor.webp)。指针撒出翻滚纸屑，点击时成团迸开。
- Pro 组件 · [Elastic Sticker · Pro](https://pro.reactbits.dev/docs/components/elastic-sticker) · [演示](https://reactbits.dev/rbp/showcase/components/elastic-sticker.webp)。贴纸可从页面揭下，再贴回另一处。
- Pro 组件 · [Page Flip · Pro](https://pro.reactbits.dev/docs/components/page-flip) · [演示](https://reactbits.dev/rbp/showcase/components/page-flip.webp)。可用拖动手势翻动书页。
- Pro 组件 · [Receipt Printer · Pro](https://pro.reactbits.dev/docs/components/receipt-printer) · [演示](https://reactbits.dev/rbp/showcase/components/receipt-printer.webp)。热敏打印机吐出可手撕的收据。
- Pro 组件 · [Snapshot Trail · Pro](https://pro.reactbits.dev/docs/components/snapshot-trail) · [演示](https://reactbits.dev/rbp/showcase/components/snapshot-trail.webp)。照片沿指针轨迹抛出，倾斜后像相纸落稳。
- 组件 · [Paper Crumple](https://reactbits.dev/micro/paper-crumple) · [演示](https://reactbits.dev/assets/video/papercrumple.mp4)。按住图片拖动，将平面揉成带纹理的立体纸团。
- 组件 · [Shredder](https://reactbits.dev/micro/shredder) · [演示](https://reactbits.dev/assets/video/shredder.mp4)。列表行被拖入底部碎纸机，切成卷曲的纸条。
- 组件 · [Sticker Peel](https://reactbits.dev/animations/sticker-peel) · [演示](https://reactbits.dev/assets/video/stickerpeel.mp4)。可以从贴纸的边角揭起、拖动或甩出贴纸。
- 组件 · [Tear Ticket](https://reactbits.dev/micro/tear-ticket) · [演示](https://reactbits.dev/assets/video/tearticket.mp4)。沿虚线拉开票根，纸纤维逐点断裂并自然落下。

### E07-01 · Transitions.dev · Confetti burst

- Pro 转场 · [Confetti burst](https://transitions.dev/transitions/confetti-burst/) · [演示](https://transitions.dev/detail.html?t=confetti-burst)。彩纸伴随物理运动喷出并落到按钮上。

### E08-01 · Video ShotCraft · 套印节拍泵 至 纸张标题卡

- 归档镜头 · [套印节拍泵 · beat-pump](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/riso-print-hits/RisoBeatPump.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/beat-pump.mp4)。逐拍推进画面，同时加大双色套印错位，落点后恢复套准。
- 归档镜头 · [立体书升起 · popup-book-rise](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/paper-craft-moves/PopupBookRise.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/popup-book-rise.mp4)。卡片以底边为铰链从平放桌面弹起，形成纸雕立体书效果。
- 归档镜头 · [纸飞机信使 · paper-plane-messenger](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/paper-plane-messenger/PaperPlaneMessenger.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/paper-plane-messenger.mp4)。点击发送后，镜头伴随纸飞机穿过多层场景，飞到另一扇窗口。
- 归档镜头 · [胶带拍贴 · masking-tape-slap](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/paper-craft-moves/MaskingTapeSlap.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/masking-tape-slap.mp4)。一截胶带从空中拍下，撞到纸面时压扁回弹，像是贴住还在晃的卡片。
- 镜头配方 · [作画式节奏变拍 · sakuga-timing-shift](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/sakuga-timing-shift.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/sakuga-timing-shift.mp4?v=1790980736858)。前段将运动量化成手翻书般的顿挫步幅，高潮转为逐帧流畅冲刺。
- 镜头配方 · [品牌墨印开场 · brand-ink-open](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/opening/brand-ink-open.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/brand-ink-open.mp4?v=1790980736778)。十字墨线建立中心，品牌文字逐字压印，副标题打出后整体上浮消散。
- 镜头配方 · [墨渗揭示 · ink-bleed-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/print-texture-transitions.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/ink-bleed-reveal.mp4?v=1790980736849)。带毛细分叉的墨迹边缘扩张，覆盖旧景后揭出下一幕。
- 镜头配方 · [套印错位单发 · misregistration-hit](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/riso-print-hits.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/misregistration-hit.mp4?v=1790980736856)。标题撞停时分成两层错位印色，抖动后套准成完整字形。
- 镜头配方 · [漫画分镜切屏 · comic-panel-split](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/rhythm/panel-grid-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/comic-panel-split.mp4?v=1790980736844)。同一主体以三个漫画斜框依次定格，最后一格扩张成整张海报。
- 镜头配方 · [纸张标题卡 · paper-title-card](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/typography/paper-title-card.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/paper-title-card.mp4?v=1790980736845)。一句话逐词印到纸面，重点词用强调色斜体，短横收尾。

### E08-02 · Video ShotCraft · Ink Press 内置宣传片模板

- 项目成片 · [Ink Press 内置宣传片模板 · the built-in promo template](https://vincentwei1021.github.io/video-shotcraft/showcase.html#showcase-title-25) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-ink-press-template.mp4?v=1788281136318)。十镜宣传片用纸纹、墨色和琥珀色搭配，镜头在真实产品截图上作 2.5D 移动。

### E09-01 · gbro-collage-broll · 深紫 至 青绿

- 循环动图 · [深紫 · 多人协作压出科幻胶片](https://github.com/pyang5166/gbro-collage-broll/blob/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-purple.gif) · [演示](https://raw.githubusercontent.com/pyang5166/gbro-collage-broll/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-purple.gif)。项目公开的竖屏 B-roll，以纸片和视觉隐喻解释一段口播。
- 循环动图 · [红色 · 导演之手在棋盘上走位](https://github.com/pyang5166/gbro-collage-broll/blob/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-red.gif) · [演示](https://raw.githubusercontent.com/pyang5166/gbro-collage-broll/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-red.gif)。项目公开的竖屏 B-roll，以纸片和视觉隐喻解释一段口播。
- 循环动图 · [芥末黄 · 印刷机放大错误](https://github.com/pyang5166/gbro-collage-broll/blob/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-yellow.gif) · [演示](https://raw.githubusercontent.com/pyang5166/gbro-collage-broll/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-yellow.gif)。项目公开的竖屏 B-roll，以纸片和视觉隐喻解释一段口播。
- 循环动图 · [青绿 · 剪刀裁开镜头轨道](https://github.com/pyang5166/gbro-collage-broll/blob/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-teal.gif) · [演示](https://raw.githubusercontent.com/pyang5166/gbro-collage-broll/a1a4ee2e2abf7d44e460026b706d0c72c2cf8a91/assets/demo-teal.gif)。项目公开的竖屏 B-roll，以纸片和视觉隐喻解释一段口播。

### E10-01 · iArt Motion Skills · 纸面上的花

- 官方演示 · [纸面上的花 · Generative Illustration](https://github.com/iart-ai/generative-illustration-skills/blob/e7d62437c875fc8ad5eff6e90fe0e25b30e43933/README.md) · [演示](https://raw.githubusercontent.com/iart-ai/generative-illustration-skills/e7d62437c875fc8ad5eff6e90fe0e25b30e43933/showcase.gif)。在留白的米色纸面上逐渐显出细线与一朵红花，用少量独立元素组织画面。

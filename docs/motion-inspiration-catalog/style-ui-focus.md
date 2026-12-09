# 界面演示与焦点引导

产品实录、鼠标、局部放大、界面操作、交互组件。先读 `#guide`。本页将 Cutroom 的设计建议与项目发布的案例分别标示。

### guide · 界面演示与焦点引导的设计规范与三个真实事例

**选用条件**　在一次操作内依次读清目标、输入和实际结果。

- **造型**　实录保留真实按钮、选择状态与结果帧；标框在目标外留边，指针热点贴真实落点。组件样例中的 hover、拖动和滚动需转换为有时间码的输入。
- **动作**　先给目标上下文，指针靠近后短停，点击帧出现反馈，结果稳定再移焦；两个区域可用前后对照或共享对象的推镜。
- **返修**　原画、取景窗口、指针、点击反馈、焦点框各自寻址；真实素材用已有清晰帧补镜。
- **验收**　静音回看仍能指出点了哪里、界面如何变化；标签不替代真实 UI 文案，放大后保留位置参照。

**在 Cutroom 试做**　从操作结果定格，替换成真实界面，单独叠加标注。 读取 `references/camera-time.md#C16`。

**真实事例**

- Lemo-Opuscar · 样片 · [像素小人录屏《Clawd 搬进来了》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/living-screencast/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/living-screencast.mp4)。像素吉祥物在高清 Claude 界面中走动，以一镜到底的录屏式演示串起规划和自检。
- Video ShotCraft · 镜头配方 · [前后对比拉杆 · before-after-slider-scrub](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/before-after-slider-scrub.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/before-after-slider-scrub.mp4?v=1790980736772)。拖动分界线露出叠在下方的另一版画面，先迅速扫过再减速展示差异。
- React Bits · 组件 · [Animated Content](https://reactbits.dev/animations/animated-content) · [演示](https://reactbits.dev/assets/video/animatedcontent.mp4)。滚动到内容时依次展开子项，支持侧滑、虚焦、倾斜和遮罩。

下列子风格的拍法是 Cutroom 的制作建议。其他项目按条目标明成片、分镜、组件、交互、源码或指导。

### L07 · 体育战术板 / Sports Telestrator

**制作与验收**　先定格真实事件，再以笔迹标出轨迹和关键位置，播放恢复时收笔。拖到指示帧，笔尖始终对准被讲解的动作点。

**实片**　[体育战术板《定格》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/telestrator/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/telestrator.mp4)。回放足球进攻时定格球员，用手绘箭头和色块标出传球空当。

### L67 · 暗色科技发布 / Dark Tech Keynote

**制作与验收**　暗场中先显轮廓，再逐段揭示细节与命名；高光随表面走，标题和数据在稳定黑位上停读。

**实片**　[暗色科技发布《思考的空间》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/dark-keynote/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/dark-keynote.mp4)。让光标在暗色界面中唤回堆叠窗口，再看它们吸附到网格整齐归位。

### L68 · 像素小人录屏 / Mascot Screencast

**制作与验收**　保持工作台界面与动作结果可辨，让角色停到下一个操作附近再触发高亮；叙事重绘和真实录屏应注明来源。

**实片**　[像素小人录屏《Clawd 搬进来了》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/living-screencast/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/living-screencast.mp4)。像素吉祥物在高清 Claude 界面中走动，以一镜到底的录屏式演示串起规划和自检。

### L69 · 科幻全息界面 / Sci-fi Hologram HUD

**制作与验收**　把跟踪框、网格、读数拆层，先锁目标再显示量测结果；背景透过仍可辨认，读数锚点随目标运动。

**实片**　[科幻全息界面《Volt 规格扫描》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/hologram-hud/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/hologram-hud.mp4)。把电助力车扫描成发光线框，再用逐个锁定的目标框揭示部件和规格。

### L71 · 表格动画 / Spreadsheet Film

**制作与验收**　列宽、表头与单元格位置固定，选区先到、输入再改、结果最后刷新；栏位滚动时保留行列参照。

**实片**　[表格动画《藏起来的那一列》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/spreadsheet/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/spreadsheet.mp4)。在可缩放的表格内展开隐藏列，每个单元格代表一位病人，直观展示辛普森悖论。

### L91 · 安检 X 光 / Security X-ray

**制作与验收**　以稳定扫描方向揭示内部叠层，用图例固定密度与颜色关系；行李外廓和内部件对准，避免制造错误位置。

**实片**　[安检 X 光《安检口的夜班》](https://lemomo-ai.github.io/lemo-opuscar/zh/styles/security-xray/) · [演示](https://lemomo-ai.github.io/lemo-opuscar-films/security-xray.mp4)。机场行李依次过安检机，材质伪色、检测框和 CT 视角共同呈现箱内物件。

### E01-01 · Bang Motion · 主张、操作与结果 至 产品界面导览

- 叙事指导 · [主张、操作与结果 · Claim → how → result](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L71)。短句提出功能主张，紧接着展示界面操作与展开的结果。
- 叙事指导 · [协作界面流程 · Living UI ecosystem](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L72)。从分散工具到完整应用，以实际操作串起协作、整合和产出。
- 叙事指导 · [完整演示一项功能 · One feature, fully demoed](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L65)。从一次输入跟到结果，只在结尾短暂带到其他功能。
- 叙事指导 · [穿插主张的界面导览 · Product tour with claims](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L75)。各段真实界面操作之间停在短句上，介绍产品特点。
- 叙事指导 · [穿行产品界面 · Journey inside the UI](https://github.com/bangtutorial/bang-motion/blob/main/references/opener-konsep.md#L61)。把界面当作可飞入的空间，以控件为平台、指针为向导。
- 风格示意图 · [产品界面导览 · Product tour with claims](https://github.com/bangtutorial/bang-motion/blob/main/docs/gallery/03-saas-ui-tour.jpg)。从仪表盘中抬起重点卡片，镜头推近实际点击的区域。

### E02-01 · Cutroom · 镜头、动效与字幕轨工作台

- 工程截图 · [镜头、动效与字幕轨工作台](https://github.com/TheSyart/cutroom)。2026-11-30 工程截图，可看到镜头轨与剪辑轨道的关系。

### E03-01 · Editroom · 开发者多轨时间线演示

- 样片 · [开发者多轨时间线演示](https://x.com/robbietilton/status/2125248682710954080)。观察 Agent 的多个光标与编辑器播放、轨道操作。

### E04-01 · EffectCraft · 图层、曲线和关键帧合成界面

- 工作台截图 · [图层、曲线和关键帧合成界面](https://github.com/storytold/effectcraft)。官方展示图中可检查画布、曲线与图层时间线的对应关系。

### E05-01 · Emil Kowalski Skills · CSS 错时波 至 折叠内容

- 代码配方 · [CSS 错时波 · Overlap: CSS stagger with a delay variable](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L5)。用 CSS 自定义延迟让各项依次入场，后续间隔逐步缩短。
- 代码配方 · [一次性越界触发 · Firing something once at a threshold](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L368)。跟踪控件越过停靠点或刷新阈值的瞬间，并仅触发一次反馈。
- 代码配方 · [从触发点展开 · Dropdown, popover, menu, select](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L29)。下拉框、浮层和菜单从触发按钮方向缩放展开。
- 代码配方 · [侧滑删除列表行 · Swipe to delete a row](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L176)。滑动行内容以露出动作，并处理速度、边界和删除阈值。
- 代码配方 · [列表入场 · List entrances](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L232)。将列表项的进入、退出和布局动画结合。
- 代码配方 · [可拖动的底部抽屉 · Bottom sheet you can drag to dismiss](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L125)。自定义抽屉跟手移动，并按甩动趋势判断是否关闭。
- 代码配方 · [命令式串联动画 · Imperative orchestration (useAnimate)](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L237)。用 useAnimate 等待上一段执行完成，再触发另一元素。
- 代码配方 · [工具提示 · Tooltip](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L52)。首次延迟显示提示，组内接连切换时缩短等待。
- 代码配方 · [带方向的步骤切换 · Direction-aware steps](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L160)。前进和后退时使用相应方向进入或退出。
- 代码配方 · [折叠内容 · Accordion / collapse](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L155)。让内容区域从收起高度展开，适配动态内容。

### E05-02 · Emil Kowalski Skills · 抽屉面板 至 滚动收起页头

- 代码配方 · [抽屉面板 · Drawer / sheet](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L107)。从画面边缘滑入抽屉，展示开关状态的位移与速度曲线。
- 代码配方 · [拖动关闭 · Drag to dismiss](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L257)。用可打断的弹簧跟随手势，根据拖动和释放决定关闭。
- 代码配方 · [按压反馈 · Press feedback](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L87)。原生界面中的轻微缩放反馈。
- 代码配方 · [按压按钮 · Button press](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L9)。缩小幅度极小的按压反馈，松开后恢复。
- 代码配方 · [标签变色指示器 · Tab indicator with a color transition](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L221)。裁切一份激活态标签副本，使背景和文字颜色同步过渡。
- 代码配方 · [标签滑动指示器 · Tab / segmented indicator](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L282)。先测量标签位置，再用变换移动选中指示器。
- 代码配方 · [模态窗口 · Modal](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L80)。居中的弹窗以小幅缩放和淡入淡出过渡。
- 代码配方 · [浏览器原生动画 · Programmatic, without a library](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L313)。用 Web Animations API 控制可编程的元素过渡。
- 代码配方 · [滚动揭示 · Scroll reveal](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L238)。让营销版块滚入视口时出现。
- 代码配方 · [滚动收起页头 · Collapsing header on scroll](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L212)。将滚动位置映射到页头位移。

### E05-03 · Emil Kowalski Skills · 移出同时补位 至 快速甩动底部抽屉

- 代码配方 · [移出同时补位 · Together: remove the exiting element from the flow](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/RECIPES.md#L89)。退出项移出文档流，其余行可在它淡出期间补位。
- 代码配方 · [移动端通知条 · Toast](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L345)。给短通知定义独立的滑入和滑出布局动画。
- 代码配方 · [群组错时入场 · Stagger a group entrance](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L170)。列表或网格只在有意义的初次展示中按错时逐项入场。
- 代码配方 · [通知条 · Toast](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L126)。通知条进入与退出时调整位移、透明度和缩放。
- 代码配方 · [键盘同步控件 · Keyboard-synced UI](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/RECIPES.md#L254)。输入控件跟随系统键盘进度移动。
- 代码配方 · [长按确认 · Hold to confirm](https://github.com/emilkowalski/skills/blob/main/skills/animate/RECIPES.md#L197)。以持续按压完成确认，指示器显示当前按压进度。
- 动效对照 · [上传中切为上传成功 · ask-sonner](https://aiforui.dev/skills/ask-sonner#example)。将加载与成功状态更新在同一条提示内，避免重复叠出两条消息。
- 动效对照 · [侧栏滑出 · animation-performance](https://aiforui.dev/skills/animation-performance#example)。对比用外边距驱动侧栏与用 transform 驱动侧栏的两种实现。
- 动效对照 · [对话框入场 · animate](https://aiforui.dev/skills/animate#example)。将起始尺寸调整到接近最终尺寸，再以减速曲线进入。
- 动效对照 · [快速甩动底部抽屉 · gestures](https://aiforui.dev/skills/gestures#example)。对比固定位移阈值与结合松手速度的短距离快速甩动。

### E05-04 · Emil Kowalski Skills · 方向键选择列表 至 博客载入时的布局偏移

- 动效对照 · [方向键选择列表 · remove-animations](https://aiforui.dev/skills/remove-animations#example)。连续向下选择时，比较滞后的行高亮与即时跟随的视觉反馈。
- 动效对照 · [画中画甩向角落 · apple-design](https://aiforui.dev/skills/apple-design#example)。根据甩动方向与松手速度推算落点，把小窗吸到目标边角。
- 动效对照 · [触屏按钮按压反馈 · mobile-native](https://aiforui.dev/skills/mobile-native#example)。比较按压态随抬手结束与浏览器残留悬停高亮的差异。
- 动效对照 · [连续切换工具提示 · emil-design-eng](https://aiforui.dev/skills/emil-design-eng#example)。首次悬停等待提示框出现，随后移到相邻按钮立即更换标签。
- 指导对照 · [列表增删该选哪个技能 · ask-emil](https://aiforui.dev/skills/ask-emil#example)。同一条列表动画提问，对比泛列工具与按任务挑选步骤的文字答复。
- 指导对照 · [动效审计计划 · improve-animations](https://aiforui.dev/skills/improve-animations#example)。用两份审计文本对照通用建议与可独立执行的具体改进计划。
- 指导对照 · [动效走查意见 · review-animations](https://aiforui.dev/skills/review-animations#example)。对照两段评审意见，展示如何明确需修改的参数、原因与优先级。
- 指导对照 · [如何描述弹出层 · animation-vocabulary](https://aiforui.dev/skills/animation-vocabulary#example)。对照两种文字答复，展示如何准确描述弹出层从按钮处展开。
- 指导对照 · [记录设计修订 · learn-taste](https://aiforui.dev/skills/learn-taste#example)。对比会话总结如何将实际修改提炼为带原因的设计规则。
- 效果对照 · [博客载入时的布局偏移 · fix-layout-shift](https://aiforui.dev/skills/fix-layout-shift#example)。对照三个场景，观察刷新时页面内容突然移动。

### E05-05 · Emil Kowalski Skills · 高频菜单的入场 至 极端数据下的成员行

- 效果对照 · [高频菜单的入场 · find-animation-opportunities](https://aiforui.dev/skills/find-animation-opportunities#example)。用仪表盘菜单对比整组快速进入与每个菜单项依次入场。
- 界面对照 · [三种引导流程 · prototype](https://aiforui.dev/skills/prototype#example)。同一份多步骤引导需求生成三种方案，可逐个比较。
- 界面对照 · [极端数据下的成员行 · break-ui](https://aiforui.dev/skills/break-ui#example)。用异常长度的团队成员数据对比列表排版修复前后的表现。

### E06-01 · HyperFrames · Agent Cursor 至 Constellation Hub

- 动效组件 · [Agent Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/agent-cursor) · [演示](https://hyperframes.heygen.com/catalog/components/agent-cursor)。光标。可调 Agent name、Status steps、Click targets、强调色
- 动效组件 · [Annotate Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-annotate) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-annotate)。光标、标注。可调 Mark、颜色、Region left、Region top
- 动效组件 · [Before After Wipe](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/before-after-wipe) · [演示](https://hyperframes.heygen.com/catalog/components/before-after-wipe)。擦除。可调 Before label、After label、Resting split、Wipe start
- 动效组件 · [Browser Device Stage](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/browser-device-stage) · [演示](https://hyperframes.heygen.com/catalog/components/browser-device-stage)。产品演示。可调 Chrome、标题、Swap at、强调色
- 动效组件 · [Camera Scan Gate](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/camera-scan-gate) · [演示](https://hyperframes.heygen.com/catalog/components/camera-scan-gate)。相机运动。可调 Scan color、Target label、Sweep speed
- 动效组件 · [Chat Message](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/chat-message) · [演示](https://hyperframes.heygen.com/catalog/components/chat-message)。聊天消息、模拟界面。可调 类型、文字、Card title、Card domain
- 动效组件 · [Chat Thread](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/chat-thread) · [演示](https://hyperframes.heygen.com/catalog/components/chat-thread)。聊天消息、模拟界面。可调 Contact、Unread badge、Messages、Beat
- 动效组件 · [Code Terminal Run](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/code-terminal-run) · [演示](https://hyperframes.heygen.com/catalog/components/code-terminal-run)。产品演示、终端。可调 Prompt glyph、Cadence、Cues、强调色
- 动效组件 · [Comparison Split](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/comparison-split) · [演示](https://hyperframes.heygen.com/catalog/components/comparison-split)。擦除。可调 Split position、Orientation、Before label、After label
- 动效组件 · [Constellation Hub](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/constellation-hub) · [演示](https://hyperframes.heygen.com/catalog/components/constellation-hub)。逐步显现。可调 Hub label、Feature nodes、Cues、强调色

### E06-02 · HyperFrames · Context Menu Cursor 至 Gesture Tap

- 动效组件 · [Context Menu Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-context-menu) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-context-menu)。光标。可调 Menu items、Chosen item (0 = first)、Tone
- 动效组件 · [CTA Close](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cta-close) · [演示](https://hyperframes.heygen.com/catalog/components/cta-close)。可调 Action line、Button label、强调色、Exit
- 动效组件 · [CTA Lockup](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cta-lockup) · [演示](https://hyperframes.heygen.com/catalog/components/cta-lockup)。可调 Action line、Button label、Microcopy、强调色
- 动效组件 · [Dart Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/dart-cursor) · [演示](https://hyperframes.heygen.com/catalog/components/dart-cursor)。光标、运动模糊、景深。可调 Tone、First click X、First click Y、Second click X
- 动效组件 · [Device Frame Stage](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/device-frame-stage) · [演示](https://hyperframes.heygen.com/catalog/components/device-frame-stage)。可调 Device kind、Camera cutout、Body material
- 动效组件 · [Drag and Drop Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-drag-drop) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-drag-drop)。光标、产品演示。可调 Dragged card、强调色、Board tone
- 动效组件 · [Dynamic Grid](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/dynamic-grid) · [演示](https://hyperframes.heygen.com/catalog/components/dynamic-grid)。背景、网格。可调 密度、Weight、Tone
- 动效组件 · [Filmed Screen](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/filmed-screen) · [演示](https://hyperframes.heygen.com/catalog/components/filmed-screen)。相机运动、着色器。
- 动效组件 · [Focus Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/focus-swap) · [演示](https://hyperframes.heygen.com/catalog/components/focus-swap)。模糊。可调 Final focus、Unfocused blur、Unfocused opacity
- 动效组件 · [Gesture Tap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/gesture-tap) · [演示](https://hyperframes.heygen.com/catalog/components/gesture-tap)。可调 Tap label、Response label、强调色

### E06-03 · HyperFrames · Icon Morph Beat 至 Notification Stack

- 动效组件 · [Icon Morph Beat](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/icon-morph-beat) · [演示](https://hyperframes.heygen.com/catalog/components/icon-morph-beat)。产品演示、形状变换。可调 Icon pair、强调色
- 动效组件 · [Magnetic Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/magnetic-cursor) · [演示](https://hyperframes.heygen.com/catalog/components/magnetic-cursor)。光标、形状变换。可调 强调色、Tone、Buttons visited、Pressed visit
- 动效组件 · [Marquee Select Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-marquee-select) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-marquee-select)。光标、网格、产品演示。可调 强调色、Drag start X、Drag start Y、Drag end X
- 动效组件 · [Matrix Decode](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/matrix-decode) · [演示](https://hyperframes.heygen.com/catalog/components/matrix-decode)。字体排版。可调 文字、强调色、尺寸、Glow
- 动效组件 · [Multi Device Splay](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/multi-device-splay) · [演示](https://hyperframes.heygen.com/catalog/components/multi-device-splay)。可调 强调色
- 动效组件 · [Multiplayer Cursors](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/multiplayer-cursors) · [演示](https://hyperframes.heygen.com/catalog/components/multiplayer-cursors)。光标、循环。可调 Cursor count、Labels
- 动效组件 · [Native Notification Pop](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/native-notification-pop) · [演示](https://hyperframes.heygen.com/catalog/components/native-notification-pop)。产品演示、叠层、通知。可调 标题、Body、App label、OS
- 动效组件 · [Notes Typing](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/notes-typing) · [演示](https://hyperframes.heygen.com/catalog/components/notes-typing)。模拟界面。可调 标题、行数、速度
- 动效组件 · [Notification Pileup](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/notification-pileup) · [演示](https://hyperframes.heygen.com/catalog/components/notification-pileup)。通知、循环。可调 数量、速度、Unread badges
- 动效组件 · [Notification Stack](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/notification-stack) · [演示](https://hyperframes.heygen.com/catalog/components/notification-stack)。产品演示、通知、错时进场。可调 Titles、Bodies、Expand、Cues

### E06-04 · HyperFrames · Offset Path Traveler 至 Settings Toggle Flow

- 动效组件 · [Offset Path Traveler](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/offset-path-traveler) · [演示](https://hyperframes.heygen.com/catalog/components/offset-path-traveler)。产品演示、路径。可调 Path、Traveler label、强调色
- 动效组件 · [On-Screen Display Effect](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/yt-screen-warp) · [演示](https://hyperframes.heygen.com/catalog/components/yt-screen-warp)。叠层、纹理。
- 动效组件 · [Onboarding Stepper Flow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/onboarding-stepper-flow) · [演示](https://hyperframes.heygen.com/catalog/components/onboarding-stepper-flow)。官方场景 onboarding-stepper-flow
- 动效组件 · [Oversized Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/oversized-cursor) · [演示](https://hyperframes.heygen.com/catalog/components/oversized-cursor)。光标。可调 Cursor fill、Target X、Target Y、Click label
- 动效组件 · [Physical Exit](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/physical-exit) · [演示](https://hyperframes.heygen.com/catalog/components/physical-exit)。可调 模式、文字、强调色
- 动效组件 · [Press Ripple](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/press-ripple) · [演示](https://hyperframes.heygen.com/catalog/components/press-ripple)。光标、产品演示。可调 标签、Done label、Target X、Target Y
- 动效组件 · [Pull to Refresh](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/pull-to-refresh) · [演示](https://hyperframes.heygen.com/catalog/components/pull-to-refresh)。可调 Pull distance、Spinner style
- 动效组件 · [Scroll Feed](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/scroll-feed) · [演示](https://hyperframes.heygen.com/catalog/components/scroll-feed)。循环。可调 速度、Card count、Cues、Exit
- 动效组件 · [Segmentation Flood](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/segmentation-flood) · [演示](https://hyperframes.heygen.com/catalog/components/segmentation-flood)。产品演示。可调 Regions、Flood at、Flicker、强调色
- 动效组件 · [Settings Toggle Flow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/settings-toggle-flow) · [演示](https://hyperframes.heygen.com/catalog/components/settings-toggle-flow)。官方场景 settings-toggle-flow

### E06-05 · HyperFrames · Sheet Spring-Up 至 Terminal Simulator

- 动效组件 · [Sheet Spring-Up](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/sheet-spring-up) · [演示](https://hyperframes.heygen.com/catalog/components/sheet-spring-up)。模拟界面、叠层。可调 宽度、半径、Tone
- 动效组件 · [Signup Flow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/signup-flow) · [演示](https://hyperframes.heygen.com/catalog/components/signup-flow)。官方场景 signup-flow
- 动效组件 · [Soft Blob Touch](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/soft-blob-touch) · [演示](https://hyperframes.heygen.com/catalog/components/soft-blob-touch)。产品演示。可调 Touch X、Touch Y、Touch at、Grain
- 动效组件 · [Spring Stack Shuffle](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/spring-stack-shuffle) · [演示](https://hyperframes.heygen.com/catalog/components/spring-stack-shuffle)。产品演示。可调 Cards、Shuffle cues、强调色、Exit
- 动效组件 · [State Chip Rail](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/state-chip-rail) · [演示](https://hyperframes.heygen.com/catalog/components/state-chip-rail)。产品演示。可调 States、Times、Badge state、Badges
- 动效组件 · [Sticky Mock Swap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/sticky-mock-swap) · [演示](https://hyperframes.heygen.com/catalog/components/sticky-mock-swap)。产品演示。可调 Captions、强调色
- 动效组件 · [Store Badge Lockup](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/store-badge-lockup) · [演示](https://hyperframes.heygen.com/catalog/components/store-badge-lockup)。可调 标题、Show App Store、Show Google Play
- 动效组件 · [Swipe Rail](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/swipe-rail) · [演示](https://hyperframes.heygen.com/catalog/components/swipe-rail)。可调 Card count、强调色、Card label prefix
- 动效组件 · [Telemetry HUD](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/telemetry-hud) · [演示](https://hyperframes.heygen.com/catalog/components/telemetry-hud)。产品演示。可调 Readouts、Emphasize、Cues、强调色
- 动效组件 · [Terminal Simulator](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/terminal-simulator) · [演示](https://hyperframes.heygen.com/catalog/components/terminal-simulator)。代码动画。

### E06-06 · HyperFrames · Testimonial Card 至 Velocity Throw Snap

- 动效组件 · [Testimonial Card](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/testimonial-card) · [演示](https://hyperframes.heygen.com/catalog/components/testimonial-card)。评价展示。可调 Quote、Author、Handle、Rating
- 动效组件 · [Text Select Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-text-select) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-text-select)。光标。可调 标题、文字、Phrase to select、强调色
- 动效组件 · [Toggle Flip](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/toggle-flip) · [演示](https://hyperframes.heygen.com/catalog/components/toggle-flip)。可调 方向、标签、尺寸
- 动效组件 · [Touch Indicator](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/touch-indicator) · [演示](https://hyperframes.heygen.com/catalog/components/touch-indicator)。光标。可调 Gesture、Polarity、Target X、Target Y
- 动效组件 · [Tracing Beam](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/tracing-beam) · [演示](https://hyperframes.heygen.com/catalog/components/tracing-beam)。产品演示、路径。可调 Labels、强调色
- 动效组件 · [Typed Prompt](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/typed-prompt) · [演示](https://hyperframes.heygen.com/catalog/components/typed-prompt)。产品演示。可调 文字、Prompt glyph、Cadence、Caret
- 动效组件 · [Typing Indicator](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/typing-indicator) · [演示](https://hyperframes.heygen.com/catalog/components/typing-indicator)。聊天消息、模拟界面、叠层。可调 尺寸、Tone、Tail
- 动效组件 · [UI Focus Zoom](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/ui-focus-zoom) · [演示](https://hyperframes.heygen.com/catalog/components/ui-focus-zoom)。相机运动、产品演示。可调 Anchor X、Anchor Y、Zoom、Zoom at
- 动效组件 · [Vector Editor Rig](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/vector-editor-rig) · [演示](https://hyperframes.heygen.com/catalog/components/vector-editor-rig)。可调 Active tool、Path label
- 动效组件 · [Velocity Throw Snap](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/velocity-throw-snap) · [演示](https://hyperframes.heygen.com/catalog/components/velocity-throw-snap)。可调 Hero index、强调色、Card label prefix

### E06-07 · HyperFrames · Zoom Follow Cursor 至 Code Slice Hero

- 动效组件 · [Zoom Follow Cursor](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/components/cursor-zoom-follow) · [演示](https://hyperframes.heygen.com/catalog/components/cursor-zoom-follow)。光标、相机运动、产品演示。可调 图像、Zoom、Click 1 X、Click 1 Y
- 镜头模块 · [AI Answer Rank](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ai-answer-rank) · [演示](https://hyperframes.heygen.com/catalog/blocks/ai-answer-rank)。模拟界面、聊天消息。1080 × 1080 · 9 秒 · 可调 Prompt、Answer lead-in、Pick 1、Pick 2
- 镜头模块 · [AI Chat Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/ai-chat-reveal) · [演示](https://hyperframes.heygen.com/catalog/blocks/ai-chat-reveal)。模拟界面、聊天消息。1080 × 1920 · 19.3333 秒 · 可调 Assistant name、User message、Answer paragraph 1、Answer paragraph 2
- 镜头模块 · [App Showcase](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/app-showcase) · [演示](https://hyperframes.heygen.com/catalog/blocks/app-showcase)。三维。1920 × 1080 · 5.5 秒
- 镜头模块 · [ChatGPT Exchange](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/chatgpt-exchange) · [演示](https://hyperframes.heygen.com/catalog/blocks/chatgpt-exchange)。模拟界面、聊天消息。1080 × 1920 · 14.9 秒
- 镜头模块 · [Claude Exchange](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/claude-exchange) · [演示](https://hyperframes.heygen.com/catalog/blocks/claude-exchange)。模拟界面、聊天消息。1080 × 1920 · 21.4 秒
- 镜头模块 · [Code Diff](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-diff) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-diff)。代码动画。1920 × 1080 · 6 秒
- 镜头模块 · [Code Morph](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-morph) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-morph)。代码动画、形状变换。1920 × 1080 · 7 秒
- 镜头模块 · [Code Scroll To Line](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-scroll) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-scroll)。代码动画。1920 × 1080 · 6 秒
- 镜头模块 · [Code Slice Hero](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-slice-hero) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-slice-hero)。三维运动、转场、字体排版。1920 × 1080 · 8 秒

### E06-08 · HyperFrames · Code Snippet - Apple Ter 至 TikTok Follow

- 镜头模块 · [Code Snippet - Apple Terminal Pro](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-snippet-apple-terminal-pro) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-snippet-apple-terminal-pro)。终端。1920 × 1080 · 12 秒
- 镜头模块 · [Code Snippet - Dark 2026](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-snippet-dark-2026) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-snippet-dark-2026)。1920 × 1080 · 11 秒
- 镜头模块 · [Code Snippet - Dark Modern](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-snippet-dark-modern) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-snippet-dark-modern)。1920 × 1080 · 11 秒
- 镜头模块 · [Code Typing](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/code-typing) · [演示](https://hyperframes.heygen.com/catalog/blocks/code-typing)。代码动画。1920 × 1080 · 5 秒
- 镜头模块 · [Instagram Follow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/instagram-follow) · [演示](https://hyperframes.heygen.com/catalog/blocks/instagram-follow)。叠层。1080 × 1920 · 4.5 秒
- 镜头模块 · [macOS Notification](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/macos-notification) · [演示](https://hyperframes.heygen.com/catalog/blocks/macos-notification)。叠层、通知。1920 × 1080 · 5 秒
- 镜头模块 · [Message Thread Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/message-thread-reveal) · [演示](https://hyperframes.heygen.com/catalog/blocks/message-thread-reveal)。模拟界面、聊天消息。1080 × 1920 · 25.7667 秒 · 可调 Contact name、Opening question、Teaser reply、Link card image
- 镜头模块 · [Notes Reveal](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/notes-reveal) · [演示](https://hyperframes.heygen.com/catalog/blocks/notes-reveal)。模拟界面。1080 × 1920 · 24.85 秒 · 可调 Note title line 1、Note title line 2、Note body line 1、Note body line 2
- 镜头模块 · [Slack Notification Ad](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/slack-notification-ad) · [演示](https://hyperframes.heygen.com/catalog/blocks/slack-notification-ad)。模拟界面、通知。1080 × 1920 · 12 秒
- 镜头模块 · [TikTok Follow](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/tiktok-follow) · [演示](https://hyperframes.heygen.com/catalog/blocks/tiktok-follow)。叠层。1080 × 1920 · 4.5 秒

### E06-09 · HyperFrames · VPN YouTube Spot

- 镜头模块 · [VPN YouTube Spot](https://github.com/heygen-com/hyperframes/tree/d9140658f49838e5f694fc7adc1c9f496257dca3/registry/blocks/vpn-youtube-spot) · [演示](https://hyperframes.heygen.com/catalog/blocks/vpn-youtube-spot)。1920 × 1080 · 7 秒

### E07-01 · HyperFrames Launches · Claude paper launch 至 PR-to-video launch

- 发布片 · [Claude paper launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/claude-paper-launch) · [演示](https://hyperframes.dev/viewer/659498ab-d77e-48a8-a719-dd97adbbd3e5)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Cloud Render launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/cloud-render-launch) · [演示](https://hyperframes.dev/viewer/4259dc01-157a-4966-9c58-4e97faa2548e)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Codex five-hour-limit replica](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/codex-five-hour-limit-replica) · [演示](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/codex-five-hour-limit-replica/codex-five-hour-limit-replica.mp4)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Figma integration launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/figma-launch) · [演示](https://hyperframes.dev/viewer/58fdce81-6ef0-4860-899d-d6b3da692a54)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Frame.md storyboard launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/frame-md-launch-storyboard) · [演示](https://hyperframes.dev/viewer/c5198458-4eaa-4933-a4e8-029c8010a845)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [HF HeyGen × Stripe](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/HF-heygen-stripe) · [演示](https://hyperframes.dev/viewer/d6f7d40f-1e32-4b73-a551-af47cc19e8a2)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [HyperFrames launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/hyperframes-launch) · [演示](https://hyperframes.dev/viewer/9ab8d480-7507-4905-9222-ae6ea4b2fb5a)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Inspector launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/inspector-launch) · [演示](https://hyperframes.dev/viewer/87889a4c-cc67-4e4a-b576-b57dd892fee3)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Kimi K3 promo](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/k3-promo) · [演示](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/k3-promo/k3-promo.mp4)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [PR-to-video launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/pr-to-video-launch) · [演示](https://hyperframes.dev/viewer/72c9b502-0c96-4bde-9a78-9a178267c475)。可查看独立发布片工程的分镜、场景或公开成片。

### E07-02 · HyperFrames Launches · Send to HyperFrames laun 至 04-generate-reel

- 发布片 · [Send to HyperFrames launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/claude-design-send-hyperframes-launch)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [SFX music launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/sfx-music-launch) · [演示](https://hyperframes.dev/viewer/1adcf040-9df5-46b9-ab56-8e33795b5f84)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [SpaceX launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/spacex-launch) · [演示](https://hyperframes.dev/viewer/58d80c88-37fe-4527-a803-1b29c35373b7)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Variables launch](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/variables-launch) · [演示](https://hyperframes.dev/viewer/6387d7c2-3819-4e60-916c-e346a3598b67)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [VFX HeyGen combined](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/vfx-heygen-combined) · [演示](https://hyperframes.dev/viewer/3c3669b8-65d0-4f1f-8cdb-e608c1a58ff9)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片 · [Website → HyperFrames demo](https://github.com/heygen-com/hyperframes-launches/tree/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/website-to-hyperframes) · [演示](https://hyperframes.dev/viewer/85d2d8d5-bf5b-4d04-901d-7c3ae157a30a)。可查看独立发布片工程的分镜、场景或公开成片。
- 发布片模板 · [01-ui-sting](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/heygen-apple-motion/01-ui-sting/index.html)。Apple 风格发布片的可换品牌版本。
- 发布片模板 · [02-bouncy-ui](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/heygen-apple-motion/02-bouncy-ui/index.html)。Apple 风格发布片的可换品牌版本。
- 发布片模板 · [03-message-sting](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/heygen-apple-motion/03-message-sting/index.html)。Apple 风格发布片的可换品牌版本。
- 发布片模板 · [04-generate-reel](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/heygen-apple-motion/04-generate-reel/index.html)。Apple 风格发布片的可换品牌版本。

### E07-03 · HyperFrames Launches · 模板合辑

- 合辑片头 · [模板合辑 · Hero 总览](https://github.com/heygen-com/hyperframes-launches/blob/d7ac35069d74a3a437780579b3b7fe2f3eeace5f/heygen-apple-motion/hero/index.html)。Apple 风格发布片的可换品牌版本。

### E08-01 · Leaf · 剪辑与动效实验 · 多轨时间线 至 终端命令逐行输入

- 作品片段 · [多轨时间线](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。多色轨道承载画面、字体、音效，播放头穿过轨道。
- 作品片段 · [左右分屏：原片对精剪](https://x.com/i/article/2127389238341849089)。左侧原片、右侧成片，统一标题并静音重复音轨。
- 作品片段 · [玻璃界面通知卡](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。两张半透明通知叠在柔焦彩色背景前。
- 作品片段 · [生成素材后打码与分屏](https://x.com/i/article/2127389238341849089)。生成素材交给编辑器，继续排对照、遮挡及录屏。
- 作品片段 · [终端命令逐行输入](https://x.com/i/article/2127389238341849089) · [演示](https://video.twimg.com/amplify_video/2127389700960952320/vid/avc1/1920x1080/H-XNovveDjRvQ3gk.mp4?tag=29)。终端逐字打出命令并滚动显示执行信息。

### E09-01 · Lemo-Opuscar · 《贫民窟的百万富翁》 至 2000 星

- 分镜 · [《贫民窟的百万富翁》 · 答题节目演播室 + 孟买橙青](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-81) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=242.917,245.417)（242.917–245.417 秒）。从最后一道题和四个答案框切到孟买屋顶，用演播室冷色与城市暖色衔接两段经历。
- 分镜 · [《聚焦》 · 缩微胶片阅读机 · 报纸网点](https://lemomo-ai.github.io/lemo-opuscar/zh/opuscar98/#no-88) · [片段](https://lemomo-ai.github.io/lemo-opuscar/films/opuscar98.mp4#t=261.250,263.750)（261.25–263.75 秒）。把报纸档案放到缩微阅读机上，扫光和胶片横移带出下一场编辑部画面。
- 感谢片 · [2000 星 · 刷新](https://lemomo-ai.github.io/lemo-opuscar/zh/thanks/#stars2000) · [演示](https://lemomo-ai.github.io/lemo-opuscar/films/stars2000.mp4)。用同一块不断刷新的屏幕回放项目十七天的真实记录，从首次推送讲到社区留言。

### E10-01 · Motion Canvas · Motion Canvas 开源发布

- 样片 · [Motion Canvas 开源发布](https://github.com/motion-canvas/examples/tree/master/examples/motion-canvas) · [演示](https://youtu.be/H5GETOP7ivs)。发布片用界面、布局与代码画面说明工具如何制作动画。

### E11-01 · OpenMotion / Open Design · Black Friday | Moss — La 至 A release told in produc

- 参考片 · [Black Friday | Moss — Laptop Screen Type Warp](https://open-design.ai/templates/black-friday-moss-laptop-screen-type-warp-motion-design/) · [演示](https://r.open-design.ai/files/5295297401b2420b23b2d93042fb58ca4e4cd3f8475ece58c67b5eea224849dd)。Moss · Promotional Ads · 界面动画、文字动画
- 参考片 · [Black Friday | Templately — Vertical Templates and UI Showcase](https://open-design.ai/templates/black-friday-templately-vertical-templates-and-ui-showcase-motion-design/) · [演示](https://r.open-design.ai/files/e85ff960b026a1840a5243e6d440c00cc5808af2bea13c0eaae4fe7d11bced8a)。Templately · Promotional Ads · 界面动画、文字动画
- 模板 · [A brand symbol becomes a chat tool](https://open-design.ai/templates/a-brand-symbol-becomes-a-chat-tool-motion-design/) · [演示](https://r.open-design.ai/files/ee7a7dacc9ed4fdb4f14b4537a015b896a02d7d585cb2dc5a020c43654ee7218)。The Browser Company · 产品发布 · 界面动画、图形动画
- 模板 · [A briefing becomes a voice note](https://open-design.ai/templates/a-briefing-becomes-a-voice-note-motion-design/) · [演示](https://r.open-design.ai/files/833343531dadbc4285e436a5a14879e4707b9129479fa5831c5a0f3200ccf7f2)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [A configured assistant becomes a template](https://open-design.ai/templates/a-configured-assistant-becomes-a-template-motion-design/) · [演示](https://r.open-design.ai/files/23f37aa5aa76bd0496dbe7e3c7f2ee4be8df052a77f0009647b614ac1bd8f5fd)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [A desktop tool shown through focused actions](https://open-design.ai/templates/a-desktop-tool-shown-through-focused-actions-motion-design/) · [演示](https://r.open-design.ai/files/623126fb8d13b6aa39b09812add9de0a790deea3f8ab937b6cc5e26aa40dd578)。Cognition · 产品发布 · 界面动画
- 模板 · [A multi-feature workspace launch](https://open-design.ai/templates/a-multi-feature-workspace-launch-motion-design/) · [演示](https://r.open-design.ai/files/c7c17ac1e5238bac9f562e32ab389e2f7031072d09a7548c2fb225f8e5c8e090)。Genspark · Feature Overview · 界面动画
- 模板 · [A prompt becomes a branded presentation](https://open-design.ai/templates/a-prompt-becomes-a-branded-presentation-motion-design/) · [演示](https://r.open-design.ai/files/1dc064d8f934f8b8b221a207653fa1e304c9f46f957e84210fc2a1bf47b6b9a7)。Wix（Base44） · 产品发布 · 界面动画
- 模板 · [A quiet website with playful cursor trails](https://open-design.ai/templates/a-quiet-website-with-playful-cursor-trails-motion-design/) · [演示](https://r.open-design.ai/files/1fdd0c464a97c98376c125793b06ab1c017c37a211fff03d2ed95c0c82848695)。The Browser Company · 品牌 Promotion、片头与背景 · 文字动画、图形动画
- 模板 · [A release told in product chapters](https://open-design.ai/templates/a-release-told-in-product-chapters-motion-design/) · [演示](https://r.open-design.ai/files/1358bf5d82e50b63ed9f839832e3985f5c8d822342c8e1e5da1a15c62bbe7e66)。Mistral · Feature Overview · 界面动画

### E11-02 · OpenMotion / Open Design · A request and answer on 至 Airtable — Custom interf

- 模板 · [A request and answer on the lock screen](https://open-design.ai/templates/a-request-and-answer-on-the-lock-screen-motion-design/) · [演示](https://r.open-design.ai/files/34d22ead7b57cdef3a566d857cdfb962fd9d3adfc218205ad755088651678c2b)。xAI / Grok · 产品发布 · 界面动画
- 模板 · [A search box for fuller intent](https://open-design.ai/templates/a-search-box-for-fuller-intent-motion-design/) · [演示](https://r.open-design.ai/files/a76c30f874ff8d20109c88689a7263b353ec3d2c8d50207df4ce5454fc41eea8)。Google · Feature Overview · 界面动画
- 模板 · [A treasury workflow in floating panels](https://open-design.ai/templates/a-treasury-workflow-in-floating-panels-motion-design/) · [演示](https://r.open-design.ai/files/75c382d9261c40411595a2b445814d36c710a14c7d20588418f2e03673bdfbef)。Stripe · Feature Overview · 界面动画
- 模板 · [A workspace for multiple coding sessions](https://open-design.ai/templates/a-workspace-for-multiple-coding-sessions-motion-design/) · [演示](https://r.open-design.ai/files/57c458e9b9f0d65976faed734c5fd87c3c372a4873af77a08bb6b6b2d8a29828)。Anthropic · Feature Overview · 界面动画
- 模板 · [Agent feature update cadence](https://open-design.ai/templates/agent-feature-update-cadence-motion-design/) · [演示](https://r.open-design.ai/files/c5c0ca449260954382e7f6c65d3bcfe49f069c8bf47319de43c95569921e64bc)。Cursor · Feature Overview · 界面动画
- 模板 · [Agent service marketplace](https://open-design.ai/templates/agent-service-marketplace-motion-design/) · [演示](https://r.open-design.ai/files/5d531739e624b24bb50507e3aa4b33ba4289d7800ae71ce433ef2dcfa5236016)。OKX · Feature Overview · 界面动画
- 模板 · [Agent-assisted motion editing](https://open-design.ai/templates/agent-assisted-motion-editing-motion-design/) · [演示](https://r.open-design.ai/files/a2d2f2556b68cb578fa536f26b9c42a1506ef920135fbb0ec097d91b62e0eaff)。Jitter · Feature Overview · 界面动画
- 模板 · [Agent-controlled simulator](https://open-design.ai/templates/agent-controlled-simulator-motion-design/) · [演示](https://r.open-design.ai/files/96a603e8b5cc5d583cc4fe522e07424797c39e7f96d9be1546c71d8b6f2c45c4)。Cursor · Feature Overview · 界面动画
- 模板 · [Airtable — Create an app](https://open-design.ai/templates/airtable-create-an-app-motion-design/) · [演示](https://r.open-design.ai/files/114f0b8fb2bfa7eff3d19da0ba0b6f213aef6ef13433cc4191a3135eb7111421)。Airtable · Feature Overview · 界面动画
- 模板 · [Airtable — Custom interfaces](https://open-design.ai/templates/airtable-custom-interfaces-motion-design/) · [演示](https://r.open-design.ai/files/127e3c247ceb8c8cffc85cd96ca86d5bcaa49ee04e025445d7d15e7ea9a97c42)。Airtable · Feature Overview · 界面动画

### E11-03 · OpenMotion / Open Design · An agent payment with hu 至 Binary market interactio

- 模板 · [An agent payment with human approval](https://open-design.ai/templates/an-agent-payment-with-human-approval-motion-design/) · [演示](https://r.open-design.ai/files/cd60f06a2657e054e4ed9007ba12bf1f1d2a93eb419f4ae04599c028a6a3ea12)。Stripe · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [An application grows into a system](https://open-design.ai/templates/an-application-grows-into-a-system-motion-design/) · [演示](https://r.open-design.ai/files/75cc58ed5af99689688c077499242cf014f19cbe4143620669a133512ac9ec09)。Zaro · 产品发布 · 界面动画
- 模板 · [An unfolding device changes the note layout](https://open-design.ai/templates/an-unfolding-device-changes-the-note-layout-motion-design/) · [演示](https://r.open-design.ai/files/f96a715c744018a8e78af983aeeb408ef5c8fe1200da2362040a283af0125a26)。Granola · Feature Overview · 界面动画
- 模板 · [Animated media and iterative editing](https://open-design.ai/templates/animated-media-and-iterative-editing-motion-design/) · [演示](https://r.open-design.ai/files/853850d96cc15aa5f3a436de8e70cdada2a6fb8e4615655e811229170e9a46d4)。OpenAI · 产品发布 · 界面动画
- 模板 · [Annotated visual editing](https://open-design.ai/templates/annotated-visual-editing-motion-design/) · [演示](https://r.open-design.ai/files/36cb3c3486b6e0647b106f913d29f3ba328b8d5d3873f1f405c67bcff5b7f8a6)。Cursor · Feature Overview · 界面动画
- 模板 · [Apple — Across devices](https://open-design.ai/templates/apple-across-devices-motion-design/) · [演示](https://r.open-design.ai/files/f84c0c53700b5b18e7f7e8064bacb3d95286086e7b4a87fd39a6af5a47a29495)。Apple · Feature Overview · 界面动画
- 模板 · [Apple — Send a message](https://open-design.ai/templates/apple-send-a-message-motion-design/) · [演示](https://r.open-design.ai/files/0dffa15d1bf7d607ecf80d8986ab9eee923d22b7f3e0b0f3e5f49595a678b576)。Apple · Feature Overview · 界面动画
- 模板 · [Appointment chat loop](https://open-design.ai/templates/appointment-chat-loop-motion-design/) · [演示](https://r.open-design.ai/files/2cfab378576408da39361f60545908b34eed9817134b8ed0f093dd17f300bdeb)。EliseAI · Feature Overview · 界面动画
- 模板 · [Beautiful.ai — Build your presentation](https://open-design.ai/templates/beautiful-ai-build-your-presentation-motion-design/) · [演示](https://r.open-design.ai/files/e3a83748e2762a83d18221ad07dc843ee8d7afddc6a76bad9e72a99cf6af81ca)。Beautiful.ai · Feature Overview · 界面动画
- 模板 · [Binary market interaction](https://open-design.ai/templates/binary-market-interaction-motion-design/) · [演示](https://r.open-design.ai/files/945b86595270eb9a59c578fb0633d1f9746e16add435bc321b76ad5d93851e5d)。Polymarket · Feature Overview、Concept 知识讲解 · 界面动画

### E11-04 · OpenMotion / Open Design · Browser actions beside a 至 Collaborative chat build

- 模板 · [Browser actions beside agent feedback](https://open-design.ai/templates/browser-actions-beside-agent-feedback-motion-design/) · [演示](https://r.open-design.ai/files/14aaa206a51653429801a50ffe15363ae7a87d640a14a39e10780955433e4f1c)。Kimi · Feature Overview · 界面动画
- 模板 · [Cash App — Bank on Cash App.](https://open-design.ai/templates/cash-app-bank-on-cash-app-motion-design/) · [演示](https://r.open-design.ai/files/8ec233de3ccd5515b74e9e145b2d65a25c8cf49ce93d1c54a32e684b6a94fef2)。Cash App · Feature Overview · 界面动画
- 模板 · [Cash App — Make Money Moves](https://open-design.ai/templates/cash-app-make-money-moves-motion-design/) · [演示](https://r.open-design.ai/files/2198c10604ff1b5bfc5f07a74f84bccb43212d1e21f8a932b24741394c1cf215)。Cash App · 品牌 Promotion、片头与背景 · 界面动画、图形动画
- 模板 · [Chat-to-generated result](https://open-design.ai/templates/chat-to-generated-result-motion-design/) · [演示](https://r.open-design.ai/files/56d4a50b7ec568e532c8d82cdf2e80110da69f8b08abe5e87af59df2055a972f)。Manus · Feature Overview · 界面动画
- 模板 · [Cloud computer workflow](https://open-design.ai/templates/cloud-computer-workflow-motion-design/) · [演示](https://r.open-design.ai/files/c54e460713daeea894a25475103d1227fb10c2a820a0be83817195f8bec56603)。Manus · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Code becomes a shared document](https://open-design.ai/templates/code-becomes-a-shared-document-motion-design/) · [演示](https://r.open-design.ai/files/19faef006a7dc5067882afa3ac5a4381959dc9cd4504629dc794be6d833982c2)。OpenAI · Feature Overview · 界面动画
- 模板 · [Code is tested by a visible simulation](https://open-design.ai/templates/code-is-tested-by-a-visible-simulation-motion-design/) · [演示](https://r.open-design.ai/files/318a08108e1c43de84edf7681ae0a65e3b20663e658bc44f5b046fd1ee68f56e)。Mistral · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Code-driven agent operations](https://open-design.ai/templates/code-driven-agent-operations-motion-design/) · [演示](https://r.open-design.ai/files/7d08ade09918df7e2a5277044aee60b572e0801166327ba5975effe441a220fc)。Cursor · 产品发布 · 界面动画
- 模板 · [Collaboration across devices](https://open-design.ai/templates/collaboration-across-devices-motion-design/) · [演示](https://r.open-design.ai/files/f7a1c405c195dc7ceb846fe2db2bed553798dc23f7b040ad6453d091e719f5fe)。Lark · Feature Overview · 界面动画
- 模板 · [Collaborative chat building](https://open-design.ai/templates/collaborative-chat-building-motion-design/) · [演示](https://r.open-design.ai/files/68b4991f7099e630453768d91647ae1d331c415143146e9d6521dc67053d3dd5)。Lovable · Feature Overview · 界面动画

### E11-05 · OpenMotion / Open Design · Competition and rewards 至 Design-system component

- 模板 · [Competition and rewards](https://open-design.ai/templates/competition-and-rewards-motion-design/) · [演示](https://r.open-design.ai/files/f795053f013611c17b9a4b58d2060d19ad7008f7394391fa2ff8cf7f30bc859d)。Polymarket · Promotional Ads · 界面动画
- 模板 · [Concurrent task conversation](https://open-design.ai/templates/concurrent-task-conversation-motion-design/) · [演示](https://r.open-design.ai/files/43d56ac01dc00a82a29d15fa6bcdd0d16bd8ce2819276901139f6bdf08cef9f9)。Cursor · Feature Overview · 界面动画
- 模板 · [Connected Tools Evidence Chain](https://open-design.ai/templates/connected-tools-evidence-chain-motion-design/) · [演示](https://r.open-design.ai/files/3467676fc6423d7bf47ba2b78a348c8178ac454e030a016e5d96a63ce80e500a)。Anthropic · Feature Overview · 界面动画
- 模板 · [Connector-to-app cases](https://open-design.ai/templates/connector-to-app-cases-motion-design/) · [演示](https://r.open-design.ai/files/97ebc97bfd22170cb355b2f6472e3ec06446476d6866ce739ad328f46793338e)。Lovable · 品牌 Promotion · 界面动画、图形动画
- 模板 · [Controllable song composition](https://open-design.ai/templates/controllable-song-composition-motion-design/) · [演示](https://r.open-design.ai/files/35810bdb3d66bd7c5c9b85e3e8a18eeb84a3078dc8e4442610ea777cf6b3802a)。ElevenLabs · Feature Overview · 界面动画
- 模板 · [Conversation branching](https://open-design.ai/templates/conversation-branching-motion-design/) · [演示](https://r.open-design.ai/files/ebbd8b05627cddc973b385640df5b406dfae865f534c626edf2e4bcefc11740a)。Manus · Feature Overview · 界面动画
- 模板 · [Conversational Design Workflow](https://open-design.ai/templates/conversational-design-workflow-motion-design/) · [演示](https://r.open-design.ai/files/79ccb26330339704efdc79c64460dabe7a2bbdee26e468f944bdddd418db1864)。Anthropic · Feature Overview · 界面动画
- 模板 · [Creative plugin workflow](https://open-design.ai/templates/creative-plugin-workflow-motion-design/) · [演示](https://r.open-design.ai/files/45cbde909d446da412823b2f769bef12ce7515ef969803f250c13cbbb91fc850)。Higgsfield · 品牌 Promotion · 界面动画
- 模板 · [Descript — Create social clips](https://open-design.ai/templates/descript-create-social-clips-motion-design/) · [演示](https://r.open-design.ai/files/6fb1680c2ed25d82d192a4fffe2d73d394a4ac094c62e6e3501523eae5e4b26e)。Descript · Feature Overview · 界面动画
- 模板 · [Design-system component creation](https://open-design.ai/templates/design-system-component-creation-motion-design/) · [演示](https://r.open-design.ai/files/e13c00c3ced07a1e857332bc69f4469d216a68a6e6c3c27e09c3a5a4afe202b9)。Cursor · Feature Overview · 界面动画

### E11-06 · OpenMotion / Open Design · Drop an image into a not 至 Figma — Figma Motion

- 模板 · [Drop an image into a note](https://open-design.ai/templates/drop-an-image-into-a-note-motion-design/) · [演示](https://r.open-design.ai/files/8a19d0bc52c43efa7f446d73c80c33d534815551e757d6a66de6674469097610)。Raycast · Feature Overview · 界面动画
- 模板 · [Dub — Partner referrals](https://open-design.ai/templates/dub-partner-referrals-motion-design/) · [演示](https://r.open-design.ai/files/128f24d3a4c72bc42ef128efeca79d227b1035bf17915ffd880a57ad81e0cb3e)。Dub · Feature Overview · 界面动画
- 模板 · [Embedded assistant](https://open-design.ai/templates/embedded-assistant-motion-design/) · [演示](https://r.open-design.ai/files/d1a5c7b68ffb65353b8f888584222008412e079428ff11e167d1439c6d40dbc2)。Mintlify · Feature Overview · 界面动画
- 模板 · [Enterprise agent workflows](https://open-design.ai/templates/enterprise-agent-workflows-motion-design/) · [演示](https://r.open-design.ai/files/82cada1c091bda4b6e5d82284dc956df7857acaabaff600ccad14854a4b53361)。用连线将输入、任务卡、处理人员与数据源串起来，再回到可读的结果界面。 Glean · Feature Overview · 界面动画
- 模板 · [Figma — Agents on the canvas](https://open-design.ai/templates/figma-agents-on-the-canvas-motion-design/) · [演示](https://r.open-design.ai/files/411dc35d28b28659d0198c033143fba1f8929f81f4870feda7244be5a8ca46fc)。Figma · Feature Overview · 界面动画
- 模板 · [Figma — Bring code to the canvas](https://open-design.ai/templates/figma-bring-code-to-the-canvas-motion-design/) · [演示](https://r.open-design.ai/files/c125b41e1370bb3c17925a89a1c50c579a0e917838f30c293e84eb51e035115f)。Figma · Feature Overview · 界面动画
- 模板 · [Figma — Connect Google Drive](https://open-design.ai/templates/figma-connect-google-drive-motion-design/) · [演示](https://r.open-design.ai/files/392225867c51c71c2229ab6018fca38ae75154040b28b653f4df548c6946a524)。Figma · 品牌 Promotion · 界面动画
- 模板 · [Figma — Design to implementation](https://open-design.ai/templates/figma-design-to-implementation-motion-design/) · [演示](https://r.open-design.ai/files/4c449f3e5b80708a9a957b0cd901fc00cc19ccb9aadc7368c75921453d79090f)。Figma · 品牌 Promotion · 界面动画
- 模板 · [Figma — Draw inspiration](https://open-design.ai/templates/figma-draw-inspiration-motion-design/) · [演示](https://r.open-design.ai/files/9146aa9ea36464348758d7cb627a9b0f7fa977aab2ab3461632298093c3ef568)。Figma · Feature Overview · 界面动画
- 模板 · [Figma — Figma Motion](https://open-design.ai/templates/figma-figma-motion-motion-design/) · [演示](https://r.open-design.ai/files/d4b2bd6881774c3ac7b836cc4ec7ba178eecd63c9f1d9a184521b473992e8616)。播放头沿时间线移动，对象同步切换到这一刻的运动状态。 Figma · 产品发布 · 界面动画

### E11-07 · OpenMotion / Open Design · Figma — Generate, edit, 至 From prompt to a publish

- 模板 · [Figma — Generate, edit, animate](https://open-design.ai/templates/figma-generate-edit-animate-motion-design/) · [演示](https://r.open-design.ai/files/fe838a8088c83ac8ff03457f73135e49eb1ac4d5d5b9ecf5d7a4f75d4e0513a1)。Figma · Feature Overview · 界面动画
- 模板 · [Figma — Image editing](https://open-design.ai/templates/figma-image-editing-motion-design/) · [演示](https://r.open-design.ai/files/d6a9614d7541cb6f1ea927bfd596af0daaf1fd339ae14e7696402e58a52c227b)。Figma · Feature Overview · 界面动画
- 模板 · [Figma — Roundtrip between code and canvas](https://open-design.ai/templates/figma-roundtrip-between-code-and-canvas-motion-design/) · [演示](https://r.open-design.ai/files/ea88d6f0f0476c24bc581d691f482021490bc6f9d44d8e2063dc8fa3587044c8)。Figma · 品牌 Promotion · 界面动画、图形动画
- 模板 · [Figma — Specs](https://open-design.ai/templates/figma-specs-motion-design/) · [演示](https://r.open-design.ai/files/ac48a7c2093944ae7861fe257d98ca6273f95081c664cea881d94dcc4d5f9d6a)。Figma · Feature Overview · 界面动画
- 模板 · [Five components in one viewport](https://open-design.ai/templates/five-components-in-one-viewport-motion-design/) · [演示](https://r.open-design.ai/files/513c3ae4d0002f787529883cd2227d30c4b6fd1941b4e7594ad550057b76a972)。Framer · Feature Overview · 界面动画
- 模板 · [Foldable device continuity](https://open-design.ai/templates/foldable-device-continuity-motion-design/) · [演示](https://r.open-design.ai/files/0360ed8e60ffe586da6015adfafe5adde1a0d26d4cf819453c8817aee61586e0)。Manus · Feature Overview · 界面动画
- 模板 · [Four-app parallel showcase](https://open-design.ai/templates/four-app-parallel-showcase-motion-design/) · [演示](https://r.open-design.ai/files/1befa003cd44b3fd8622036976b0f1d4c0591602e6baefa730f7f720a64a8c8a)。Emergent · Feature Overview · 界面动画
- 模板 · [From a brand URL to an ad family](https://open-design.ai/templates/from-a-brand-url-to-an-ad-family-motion-design/) · [演示](https://r.open-design.ai/files/abc83f47046889dcb995a5816bf6e240a46e19a759f45508f9616410c5f205c6)。Krea · Feature Overview、Promotional Ads · 界面动画
- 模板 · [From a wish to a budget](https://open-design.ai/templates/from-a-wish-to-a-budget-motion-design/) · [演示](https://r.open-design.ai/files/7bf4e582f9e49269884d569f7342048146512d3637ff5120fe3bb942ba220e86)。Anthropic · Feature Overview · 界面动画
- 模板 · [From prompt to a published app](https://open-design.ai/templates/from-prompt-to-a-published-app-motion-design/) · [演示](https://r.open-design.ai/files/f17042b1a56b9de1a8ad8b1f5c009accbc0b9f3f47d097fcdde1d343a3730b41)。xAI / Grok · Feature Overview · 界面动画

### E11-08 · OpenMotion / Open Design · From prompt to bulk CMS 至 Live app publishing

- 模板 · [From prompt to bulk CMS updates](https://open-design.ai/templates/from-prompt-to-bulk-cms-updates-motion-design/) · [演示](https://r.open-design.ai/files/d9df26acaa94b6695519b9fe3f02996addb333fbec1803b435e583bc817d31ec)。Framer · 品牌 Promotion · 界面动画
- 模板 · [Generated budget app walkthrough](https://open-design.ai/templates/generated-budget-app-walkthrough-motion-design/) · [演示](https://r.open-design.ai/files/4f4b6ab713553b67f088921cfb1c2bc3f2192231b23e7c54d2a716bc5144ea54)。Emergent · 产品发布 · 界面动画
- 模板 · [Layered interface journey](https://open-design.ai/templates/layered-interface-journey-motion-design/) · [演示](https://r.open-design.ai/files/91203186458d57604f8cdab7d3d1c89a94286a6e5e7c487833a6436b3044ded5)。Webflow · 品牌 Promotion · 界面动画、图形动画、三维动画
- 模板 · [Legal work across connected tools](https://open-design.ai/templates/legal-work-across-connected-tools-motion-design/) · [演示](https://r.open-design.ai/files/a720499d70f92b43e1908bd101f9a11e659f2ed33fc94cd00a18b8e7c317af46)。OpenAI · Feature Overview · 界面动画
- 模板 · [Linear — At your command](https://open-design.ai/templates/linear-at-your-command-motion-design/) · [演示](https://r.open-design.ai/files/e0059069b6c50d689bdf825434f1bd5b2485d4f653c0b65b8d13c059b7066ac1)。Linear · Feature Overview · 界面动画
- 模板 · [Linear — Coding sessions on mobile](https://open-design.ai/templates/linear-coding-sessions-on-mobile-motion-design/) · [演示](https://r.open-design.ai/files/387b5e68aa599b0d45d8be0bc892e6295dd7b7685757a2d36873daf25bb81379)。Linear · Feature Overview · 界面动画
- 模板 · [Linear — Engineering meeting prep](https://open-design.ai/templates/linear-engineering-meeting-prep-motion-design/) · [演示](https://r.open-design.ai/files/35939746e6cda0d0b537a2905d8247368a9aa779175bab49cf5026e47a9f7caf)。Linear · Feature Overview · 界面动画
- 模板 · [Linear — Experience the diff](https://open-design.ai/templates/linear-experience-the-diff-motion-design/) · [演示](https://r.open-design.ai/files/98b53f1ede045d2657fb5b574842c758ab1fc6d6b502344ecc0418d9bec07c9b)。Linear · Feature Overview · 界面动画
- 模板 · [Linear — Queued](https://open-design.ai/templates/linear-queued-motion-design/) · [演示](https://r.open-design.ai/files/3f21e084c955ecc2b1f8739bc6995d80c1c43c99b37dc72a6da46576ecf67ec9)。Linear · Feature Overview · 界面动画
- 模板 · [Live app publishing](https://open-design.ai/templates/live-app-publishing-motion-design/) · [演示](https://r.open-design.ai/files/4b599c8c8536ba42cb83477cddc2213bc62f0df0da4a2e4ac7fd581e9d2f1ede)。Cursor · Feature Overview · 界面动画

### E11-09 · OpenMotion / Open Design · Mail tasks become action 至 Notion — Notion as code

- 模板 · [Mail tasks become actions](https://open-design.ai/templates/mail-tasks-become-actions-motion-design/) · [演示](https://r.open-design.ai/files/9be41d5e93ba16b3e1c6055a9e9c8fb35bb2b64bf1c1a68136d6151ce45842b7)。Google · Feature Overview · 界面动画
- 模板 · [Mobile building launch](https://open-design.ai/templates/mobile-building-launch-motion-design/) · [演示](https://r.open-design.ai/files/c8e9a3cc995b90fea5c118d4d90a54958907d2cce0ae61ba03e164921927da7a)。Emergent · 产品发布 · 界面动画
- 模板 · [Model availability announcement](https://open-design.ai/templates/model-availability-announcement-motion-design/) · [演示](https://r.open-design.ai/files/891ee5dd2b3010e2797ca16dc79ff1665e421dd9d2acf690291343c0261dd49d)。Databricks · 产品发布 · 界面动画
- 模板 · [Model inspection workflow](https://open-design.ai/templates/model-inspection-workflow-motion-design/) · [演示](https://r.open-design.ai/files/d497595e34a6f9010d293814e2898db3edb0fc3bac8645140a068f49a3ba7010)。Goodfire · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Motion design workspace](https://open-design.ai/templates/motion-design-workspace-motion-design/) · [演示](https://r.open-design.ai/files/418b35bbe01798d8ce9b5c4538fcf3cb794174b955ab83f6d6a08b6814f9d230)。Higgsfield · Feature Overview · 界面动画
- 模板 · [Music library and creation](https://open-design.ai/templates/music-library-and-creation-motion-design/) · [演示](https://r.open-design.ai/files/059ef249a862ecb3093a3913f80300ac867e0e7506c7f26c8d45610e1176c525)。ElevenLabs · 产品发布 · 界面动画
- 模板 · [Notion — Company Home](https://open-design.ai/templates/notion-company-home-motion-design/) · [演示](https://r.open-design.ai/files/081170b9a35a19dec2fc8243f53bc7524a1e3733f8f8964bef2b2e9703981961)。Notion · Feature Overview · 界面动画
- 模板 · [Notion — Edit skills together](https://open-design.ai/templates/notion-edit-skills-together-motion-design/) · [演示](https://r.open-design.ai/files/69fbd6b11319ad5e3b24edbfa76e082974744c380d5cd4c4b53812235cb79d1e)。Notion · Feature Overview · 界面动画
- 模板 · [Notion — External Agents](https://open-design.ai/templates/notion-external-agents-motion-design/) · [演示](https://r.open-design.ai/files/2bd4d34be654ead341495a04401312a9b143118ba2f3939d0455479b21888562)。Notion · Feature Overview · 界面动画
- 模板 · [Notion — Notion as code](https://open-design.ai/templates/notion-notion-as-code-motion-design/) · [演示](https://r.open-design.ai/files/af06a6a00b4fd75575d85ae67cee30d2ef1a3ab8f6aa11139b81d12b89c7874d)。Notion · Feature Overview · 界面动画

### E11-10 · OpenMotion / Open Design · Notion — Turn your best 至 Perplexity — Automate an

- 模板 · [Notion — Turn your best work into a skill](https://open-design.ai/templates/notion-turn-your-best-work-into-a-skill-motion-design/) · [演示](https://r.open-design.ai/files/79f8bb5d96e839d19fd77838f06b18fcc188a983f8389e2a19ac958add8638ad)。Notion · Feature Overview · 界面动画
- 模板 · [Notion — Your agents. Now doing more.](https://open-design.ai/templates/notion-your-agents-now-doing-more-motion-design/) · [演示](https://r.open-design.ai/files/bba3acb55122042c081657e5dd456d7d8a4b742382f32cca61b056b614805eaa)。Notion · 产品发布 · 界面动画
- 模板 · [One conversation produces several formats](https://open-design.ai/templates/one-conversation-produces-several-formats-motion-design/) · [演示](https://r.open-design.ai/files/aa94541a23228cf433707162ecd0410eb2941123cf12157cc421b16461c3f1ef)。Replit · Feature Overview · 界面动画
- 模板 · [One product across a complete launch kit](https://open-design.ai/templates/one-product-across-a-complete-launch-kit-motion-design/) · [演示](https://r.open-design.ai/files/ed5eace7235c6e3b67785a84c050b07a76babdf152ccd437dd8c4a0f7da2e6be)。Runway · Feature Overview、产品展示 · 界面动画
- 模板 · [One task across phone and desktop](https://open-design.ai/templates/one-task-across-phone-and-desktop-motion-design/) · [演示](https://r.open-design.ai/files/fcbfe5db37b7370bf11a88c4f81c386c29056ed01ebfa2dee1a796b1f95a4e4d)。Kimi · Feature Overview · 界面动画
- 模板 · [One topic across documents and designs](https://open-design.ai/templates/one-topic-across-documents-and-designs-motion-design/) · [演示](https://r.open-design.ai/files/276a2f773c18fe3cc14425e139f227489be559952a3bab8f3870f3f0c47ae20f)。Anthropic · Feature Overview · 界面动画
- 模板 · [Payment-to-reporting montage](https://open-design.ai/templates/payment-to-reporting-montage-motion-design/) · [演示](https://r.open-design.ai/files/ee870b0d25f91e2a6f32f922107a7f78e9f4ef11df2b976dafcd365d01da1bc5)。Ramp · Feature Overview · 界面动画
- 模板 · [Performance and recovery comparison](https://open-design.ai/templates/performance-and-recovery-comparison-motion-design/) · [演示](https://r.open-design.ai/files/6151c516d7f1ce93acf8a99dcada57318a5908c21b13992d7091519e8a758db2)。Cursor · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Perpetual order workflow](https://open-design.ai/templates/perpetual-order-workflow-motion-design/) · [演示](https://r.open-design.ai/files/6d16a00119d8ffd9d98c6e94b90769ea44f0b00b30495bfecccc9f9a171981f4)。Polymarket · Feature Overview · 界面动画
- 模板 · [Perplexity — Automate anything](https://open-design.ai/templates/perplexity-automate-anything-motion-design/) · [演示](https://r.open-design.ai/files/2a0fe9c8fe32f55cec6948f1c80cb88dce3402ce64d5be2a2c010f8e4f027b2e)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画

### E11-11 · OpenMotion / Open Design · Perplexity — Comet 至 Perplexity — Run tasks l

- 模板 · [Perplexity — Comet](https://open-design.ai/templates/perplexity-comet-motion-design/) · [演示](https://r.open-design.ai/files/da98ab3ca9e7bebb738bf224f8172ba8fea4b1b1cd69c8b6e4d5d0476508f3f9)。Perplexity · 片头与背景 · 界面动画
- 模板 · [Perplexity — Computer](https://open-design.ai/templates/perplexity-computer-motion-design/) · [演示](https://r.open-design.ai/files/6111c97fa8244b1c8585c33eac29fd016de252bdb3876e5ff203271085ee2375)。Perplexity · Feature Overview · 界面动画
- 模板 · [Perplexity — Computer for Counsel](https://open-design.ai/templates/perplexity-computer-for-counsel-motion-design/) · [演示](https://r.open-design.ai/files/bf11bc00d56daed35f4cbc7118b8baadd0bc11ee608d528eb78c816a4086f164)。Perplexity · Feature Overview · 界面动画
- 模板 · [Perplexity — Computer works wherever you do](https://open-design.ai/templates/perplexity-computer-works-wherever-you-do-motion-design/) · [演示](https://r.open-design.ai/files/01b8d6ae876e1c9a9abe15658665d8f81d974fbe6d1268eb232dc97c705d9a6c)。Perplexity · Feature Overview · 界面动画
- 模板 · [Perplexity — Deep Research](https://open-design.ai/templates/perplexity-deep-research-motion-design/) · [演示](https://r.open-design.ai/files/8238c10f5140e98a501d7932944e1ec59b85f77fb413b882a98b2735fafda8bc)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Perplexity — Effort controls](https://open-design.ai/templates/perplexity-effort-controls-motion-design/) · [演示](https://r.open-design.ai/files/cacf4e95ddbb1e5036df22fb59aa55cb4e66878915f478a92b7f9b3f692c6eaf)。Perplexity · Feature Overview · 界面动画
- 模板 · [Perplexity — Explore your answers visually](https://open-design.ai/templates/perplexity-explore-your-answers-visually-motion-design/) · [演示](https://r.open-design.ai/files/e58fe09096572ec48315634b0f053f53aaffca5c3384db2f2404807234d730c6)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Perplexity — Model Council](https://open-design.ai/templates/perplexity-model-council-motion-design/) · [演示](https://r.open-design.ai/files/52c8957ddb77626497a92a0ff3e4833999f46dc3095a4866b355051fdd5b9c0e)。Perplexity · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Perplexity — Projects in Computer](https://open-design.ai/templates/perplexity-projects-in-computer-motion-design/) · [演示](https://r.open-design.ai/files/a604ed665b4b85774a28d000e8c013dafafc39aa8108e687a3484287fe3f7534)。Perplexity · Feature Overview · 界面动画
- 模板 · [Perplexity — Run tasks locally](https://open-design.ai/templates/perplexity-run-tasks-locally-motion-design/) · [演示](https://r.open-design.ai/files/e97d25cc8592bac37cb2410a977d9632a13b4cba445be9d565f429e0f8da8640)。Perplexity · Feature Overview · 界面动画

### E11-12 · OpenMotion / Open Design · Perplexity — Your data h 至 Prompt, preview and publ

- 模板 · [Perplexity — Your data has answers](https://open-design.ai/templates/perplexity-your-data-has-answers-motion-design/) · [演示](https://r.open-design.ai/files/527b60e2beb45b5055f6e1c9fb4d4d725f47d7b38db245b99f56e54303599832)。Perplexity · 品牌 Promotion、Concept 知识讲解 · 界面动画
- 模板 · [Personal assistant tasks](https://open-design.ai/templates/personal-assistant-tasks-motion-design/) · [演示](https://r.open-design.ai/files/4c2031270be18d1baa64b7000697420619db4eced65d8aa57c708e8f013ccefe)。Meta · 产品发布 · 界面动画
- 模板 · [Personal-to-enterprise intelligence](https://open-design.ai/templates/personal-to-enterprise-intelligence-motion-design/) · [演示](https://r.open-design.ai/files/42a10cffcc29170b9a58dbb7b87a87b58669225b1f62fab2e2a1c1cda36594d0)。Glean · Feature Overview · 界面动画
- 模板 · [Phone to Desktop Handoff](https://open-design.ai/templates/phone-to-desktop-handoff-motion-design/) · [演示](https://r.open-design.ai/files/a643d98737b58bf1f13c75917542d0dda16658b160239ef51df1adade88e0273)。Anthropic · Feature Overview · 界面动画
- 模板 · [Phone-to-desktop agent sync](https://open-design.ai/templates/phone-to-desktop-agent-sync-motion-design/) · [演示](https://r.open-design.ai/files/2977745f0eba0952b4eb85ac6f8bbfcd437d55a9b7f30e8c8a51bfae2394a563)。Cursor · Feature Overview · 界面动画
- 模板 · [Prime Intellect — PRIME-AGENT](https://open-design.ai/templates/prime-intellect-prime-agent-motion-design/) · [演示](https://r.open-design.ai/files/a96a8d54956aaf54dadec8fd89e2090fb875bbf0fd56814d6a98a62e4f09968c)。Prime Intellect · 产品发布 · 界面动画
- 模板 · [Proactive Assistant Conversation](https://open-design.ai/templates/proactive-assistant-conversation-motion-design/) · [演示](https://r.open-design.ai/files/3ae9170f5d4bbd16d572a0afee0afc2f7ca01f782ec87da63c0d8ce32038fe38)。Anthropic · Feature Overview · 界面动画
- 模板 · [Product acceleration workflow](https://open-design.ai/templates/product-acceleration-workflow-motion-design/) · [演示](https://r.open-design.ai/files/5d841ba56feb5659d5a08ac346f1eab8b71974fb2a7d0e27886b71045c7cec1d)。Miro · Feature Overview · 界面动画
- 模板 · [Project memory across sessions](https://open-design.ai/templates/project-memory-across-sessions-motion-design/) · [演示](https://r.open-design.ai/files/21fdfdda492d6280cd28a3e574e8d4075d32c6611f4e8ca80f1293e2c283cce7)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [Prompt, preview and publish](https://open-design.ai/templates/prompt-preview-and-publish-motion-design/) · [演示](https://r.open-design.ai/files/5213099fa43669f9e02fbaf331d35b5d5b2aaebd0b94ca1c668cbf58f1d93c7f)。Cursor · Feature Overview · 界面动画

### E11-13 · OpenMotion / Open Design · Prompt-to-media workflow 至 Reusable skill library

- 模板 · [Prompt-to-media workflow](https://open-design.ai/templates/prompt-to-media-workflow-motion-design/) · [演示](https://r.open-design.ai/files/d9b0a47abf7cba1d7e65d795be947668db623bab696fc67e2f525696b0cbeb34)。ElevenLabs · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Prompt-to-result capability reel](https://open-design.ai/templates/prompt-to-result-capability-reel-motion-design/) · [演示](https://r.open-design.ai/files/754701db4d84438ffc83ba70ed8f4eb9db6fa3332b5b2e6be3ba3d46cab82a4e)。Mistral · 产品发布 · 界面动画
- 模板 · [Prompt-to-website launch](https://open-design.ai/templates/prompt-to-website-launch-motion-design/) · [演示](https://r.open-design.ai/files/4564758acd84fd2f95e35213799473c4811bead609a4ba11f846cd580c561beb)。Bolt · Feature Overview · 界面动画
- 模板 · [Question-to-proof reveal](https://open-design.ai/templates/question-to-proof-reveal-motion-design/) · [演示](https://r.open-design.ai/files/11753682f7d6727128765572a7b610e387edb32bb415e8a3285e792edee7ff33)。Lovable · Feature Overview · 界面动画
- 模板 · [QuiverAI — Arrow 2.0](https://open-design.ai/templates/quiverai-arrow-2-0-motion-design/) · [演示](https://r.open-design.ai/files/bd0cc373f3572e7ff92b0b450770d5ce200e5f75c1ef327ef682cc670c82b06c)。QuiverAI · Feature Overview · 界面动画
- 模板 · [Recording opens into a multitrack arrangement](https://open-design.ai/templates/recording-opens-into-a-multitrack-arrangement-motion-design/) · [演示](https://r.open-design.ai/files/bd1be97926b5d0a5b5feb751524949c924bef0afe4af20dc493395100ae40323)。Suno · 产品发布 · 界面动画
- 模板 · [Recurring task calendar](https://open-design.ai/templates/recurring-task-calendar-motion-design/) · [演示](https://r.open-design.ai/files/9b190bf982c2ce4a28bcd5ceefcf5504b6cd855648fdc18db00b490527086c63)。Manus · Feature Overview · 界面动画
- 模板 · [Repository lifecycle](https://open-design.ai/templates/repository-lifecycle-motion-design/) · [演示](https://r.open-design.ai/files/8bbbd14761c01ac89784e5a15fa2692190918d9107b18c1a0f69e8e1a23c3e1a)。Cursor · Feature Overview · 界面动画
- 模板 · [Research to decision table](https://open-design.ai/templates/research-to-decision-table-motion-design/) · [演示](https://r.open-design.ai/files/81a80ce727c5c3e565dbe0750265a562bfbf5c0cc2c23ee5026eae7940800925)。Parallel Web Systems · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Reusable skill library](https://open-design.ai/templates/reusable-skill-library-motion-design/) · [演示](https://r.open-design.ai/files/8c7bb01bbed13b6299c472906fdb5350289ff1dcd424515827888f14c2c26d90)。Manus · Feature Overview · 界面动画

### E11-14 · OpenMotion / Open Design · Reusable skills in a bui 至 Several creative formats

- 模板 · [Reusable skills in a builder](https://open-design.ai/templates/reusable-skills-in-a-builder-motion-design/) · [演示](https://r.open-design.ai/files/7bb522dcf5f636429c0988573e15ebe8ff0c65b4d954e4b47abd9679913fc512)。Bolt · Feature Overview · 界面动画
- 模板 · [Review before sending](https://open-design.ai/templates/review-before-sending-motion-design/) · [演示](https://r.open-design.ai/files/acf1c97481c2e6b3f6f89a16918d16cb656040184f06518aebcc988a942a3e55)。OpenAI · Feature Overview · 界面动画
- 模板 · [Review triage](https://open-design.ai/templates/review-triage-motion-design/) · [演示](https://r.open-design.ai/files/bad4053bf3326ed48eac2f640a0c0059f8d217201c3c5c0a2aaaf785f084d854)。CodeRabbit · Feature Overview · 界面动画
- 模板 · [Rive — Interactive motion](https://open-design.ai/templates/rive-interactive-motion-motion-design/) · [演示](https://r.open-design.ai/files/8c5d47dd80e1a3769a97b35db1100c8b11de1f6b0164508523c945dea843460e)。Rive · Feature Overview · 界面动画
- 模板 · [Scan to Suggested Fix](https://open-design.ai/templates/scan-to-suggested-fix-motion-design/) · [演示](https://r.open-design.ai/files/c9b1692187b2086125655c04f3a6f43a18bcfb11962a2698eb831c2704cfe05c)。Anthropic · Feature Overview · 界面动画
- 模板 · [SDK code and terminal](https://open-design.ai/templates/sdk-code-and-terminal-motion-design/) · [演示](https://r.open-design.ai/files/3dd058860ea097a33616aec188126ee17daef8509e1592fd8b03afef8569dcaf)。Cursor · Feature Overview · 界面动画
- 模板 · [Search for available services](https://open-design.ai/templates/search-for-available-services-motion-design/) · [演示](https://r.open-design.ai/files/94c9661cd854ec4b05f48eaaeb1d9234af5b4fc8bc808a32d0673c9135934761)。Google · Feature Overview · 界面动画
- 模板 · [Search integration demo](https://open-design.ai/templates/search-integration-demo-motion-design/) · [演示](https://r.open-design.ai/files/e235050836f788ebe6a68cb028cd4973644a759542848ca189d9441ea4be019e)。Exa · 品牌 Promotion · 界面动画
- 模板 · [Search, assess and hire one candidate](https://open-design.ai/templates/search-assess-and-hire-one-candidate-motion-design/) · [演示](https://r.open-design.ai/files/49918bad137a42c9edfb234ba57fb1c5922bebd6de61ba0af4f20eb2c79779f6)。Mercor · 产品发布 · 界面动画
- 模板 · [Several creative formats in one editor](https://open-design.ai/templates/several-creative-formats-in-one-editor-motion-design/) · [演示](https://r.open-design.ai/files/48f73c9e320b619d37015f9f068eeefac9b8d1ec8643267e3da9a45515ff3e08)。Canva · 产品发布 · 界面动画

### E11-15 · OpenMotion / Open Design · Slide creation and varie 至 Teach the agent a reusab

- 模板 · [Slide creation and variety](https://open-design.ai/templates/slide-creation-and-variety-motion-design/) · [演示](https://r.open-design.ai/files/bc139221f4dca9836886593d3c4a99f3e35e803a5c4ddf68db69e2b3b5445910)。Manus · 产品发布 · 界面动画
- 模板 · [Software factory overview](https://open-design.ai/templates/software-factory-overview-motion-design/) · [演示](https://r.open-design.ai/files/7f8d4ae948ffe80eb7bf9599610b2b1b10072e96c71f56f1eeb15ee95b7f1309)。Factory · 产品发布 · 界面动画
- 模板 · [Sources become a summary](https://open-design.ai/templates/sources-become-a-summary-motion-design/) · [演示](https://r.open-design.ai/files/b66bf253af69ec2adcdeafb80d7d4d903e8b1c1b210058ff433ce4771e3a5a74)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [Speech leads to an artifact](https://open-design.ai/templates/speech-leads-to-an-artifact-motion-design/) · [演示](https://r.open-design.ai/files/b1895fc174fba7c21e783b8741d1dcfcf65876abb584098e89de2c6e82166252)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [Structured transcription features](https://open-design.ai/templates/structured-transcription-features-motion-design/) · [演示](https://r.open-design.ai/files/4e34518ae7c18ab02981837b6350d74dfbbe38a7f0d80d08794ffc0f3f469a39)。ElevenLabs · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Supabase — Explorer & Notebooks](https://open-design.ai/templates/supabase-explorer-notebooks-motion-design/) · [演示](https://r.open-design.ai/files/90548043b6607fc60235ecda25785585125cf56e641e8a6a688eab541fa63018)。Supabase · Feature Overview · 界面动画
- 模板 · [Supabase — Supabase Pipelines](https://open-design.ai/templates/supabase-supabase-pipelines-motion-design/) · [演示](https://r.open-design.ai/files/02a57607b3ccdb939d84031e7079a983f12e9805b0cc133f2493f093b7de9d6b)。Supabase · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [Supabase — Supabase × Gemini](https://open-design.ai/templates/supabase-supabase-gemini-motion-design/) · [演示](https://r.open-design.ai/files/535a728f6e62a114d482f5d3dde9e1da0053e7267939ed8870049e7be010c261)。Supabase · 品牌 Promotion · 界面动画
- 模板 · [Tablet creation and review](https://open-design.ai/templates/tablet-creation-and-review-motion-design/) · [演示](https://r.open-design.ai/files/c2b7ff4ed393ff8f75a2127a5c52bee3f70cc31fa531bd4f432d5aeef2d5933c)。Cursor · Feature Overview · 界面动画
- 模板 · [Teach the agent a reusable style](https://open-design.ai/templates/teach-the-agent-a-reusable-style-motion-design/) · [演示](https://r.open-design.ai/files/67c9fa093076dcfa7073dbf29318a58b675321563c23feec0a12cca18894278a)。Framer · Feature Overview · 界面动画

### E11-16 · OpenMotion / Open Design · Telegram — Create your a 至 Wide parallel research

- 模板 · [Telegram — Create your agent](https://open-design.ai/templates/telegram-create-your-agent-motion-design/) · [演示](https://r.open-design.ai/files/e3351786d0014848211c55a3188149c0f7620d8f01a07acb21976d02c2b62da0)。Telegram · Feature Overview · 界面动画
- 模板 · [Template browsing and remixing](https://open-design.ai/templates/template-browsing-and-remixing-motion-design/) · [演示](https://r.open-design.ai/files/05bf5f86d44c0c8538a423417841bc97860579d5a1e121b08f7f2a01f7227a2d)。Bolt · Feature Overview · 界面动画
- 模板 · [Three features arrive](https://open-design.ai/templates/three-features-arrive-motion-design/) · [演示](https://r.open-design.ai/files/c34d1bb002da6fc0d9376ef506b1468972d323d3abe7dec47d6dffb07c0f59cd)。Google · Feature Overview · 界面动画
- 模板 · [Trigger and action](https://open-design.ai/templates/trigger-and-action-motion-design/) · [演示](https://r.open-design.ai/files/2e3e51f1a94c1bb6a6c2d3bbab58e5edba98814073a55f7c9660b3e7bfcc9589)。Manus · Feature Overview、Concept 知识讲解 · 界面动画
- 模板 · [User input resumes an agent task](https://open-design.ai/templates/user-input-resumes-an-agent-task-motion-design/) · [演示](https://r.open-design.ai/files/b968ba0ae7229e062b352bc3bba979b9414941881fe4fe85978aa367e6135138)。xAI / Grok · Feature Overview · 界面动画
- 模板 · [Voice Circle Reveal](https://open-design.ai/templates/voice-circle-reveal-motion-design/) · [演示](https://r.open-design.ai/files/9c917b1f71d6e3d95682b968d7254b4fe52e81dc6d9e89f5ff1c5d147ab0d27a)。Anthropic · Feature Overview · 界面动画
- 模板 · [Wabi — A new kind of messenger](https://open-design.ai/templates/wabi-a-new-kind-of-messenger-motion-design/) · [演示](https://r.open-design.ai/files/7664c7a4e61bebbe17d07cb87422612658310ca605d880358fa3a7dc14b34c71)。Wabi · 产品发布 · 界面动画
- 模板 · [Website-to-desktop app](https://open-design.ai/templates/website-to-desktop-app-motion-design/) · [演示](https://r.open-design.ai/files/9b9e3f77e28deb78b1eac3c6d5c919ebc2fc937d2eedcd8422ee73c1e7e94a12)。Manus · Feature Overview · 界面动画
- 模板 · [Whop — Move your balance](https://open-design.ai/templates/whop-move-your-balance-motion-design/) · [演示](https://r.open-design.ai/files/084abff70845f7685d5568d90d0f03ada6774af5d6d727541f8b7c1f0bea5fd2)。Whop · 产品发布 · 界面动画
- 模板 · [Wide parallel research](https://open-design.ai/templates/wide-parallel-research-motion-design/) · [演示](https://r.open-design.ai/files/3022277f486c8827c2ea561975cca629ecc3a4dbf109750d9f8e302011546da1)。Manus · Feature Overview、Concept 知识讲解 · 界面动画

### E11-17 · OpenMotion / Open Design · Xiaomi — HyperOS

- 模板 · [Xiaomi — HyperOS](https://open-design.ai/templates/xiaomi-hyperos-motion-design/) · [演示](https://r.open-design.ai/files/e33f62926a154934565bb2e94201b3bd067476b17275900bfd450e6cfa349484)。由材质微距切入手机界面。 Xiaomi · Feature Overview · 界面动画

### E12-01 · RAEA · 品牌标注 至 跟随

- 源码案例 · [品牌标注 · parts/brand/callout](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/callout.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [对比示例 · parts/brand/notthat](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/notthat.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [屏幕适配 · parts/brand/screen-fit](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/screen-fit.tsx)。可查阅这个场景或可组合部件的 TSX 实现。
- 源码案例 · [跟随 · parts/brand/follow](https://github.com/shinyobjectz/raea/blob/788444e12713ad9d1eba77489f279b8e84b200fa/examples/parts/brand/follow.tsx)。可查阅这个场景或可组合部件的 TSX 实现。

### E13-01 · React Bits · Animated List 至 Glyph Stream

- Pro 组件 · [Animated List · Pro](https://pro.reactbits.dev/docs/components/animated-list) · [演示](https://reactbits.dev/rbp/showcase/components/animated-list.webp)。通知卡片不断进入消息流，变形到相应位置。
- Pro 组件 · [Arc List · Pro](https://pro.reactbits.dev/docs/components/arc-list) · [演示](https://reactbits.dev/rbp/showcase/components/arc-list.webp)。标题列表沿弧线转动，旁边的图像随选项预览。
- Pro 组件 · [Ascii Cursor · Pro](https://pro.reactbits.dev/docs/components/ascii-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/ascii-cursor.webp)。指针拖出一串 ASCII 字符。
- Pro 组件 · [Browser Window · Pro](https://pro.reactbits.dev/docs/components/browser-window) · [演示](https://reactbits.dev/rbp/showcase/components/browser-window.webp)。浏览器窗口在页面与截图之间导航。
- Pro 组件 · [Chroma Card · Pro](https://pro.reactbits.dev/docs/components/chroma-card) · [演示](https://reactbits.dev/rbp/showcase/components/chroma-card.webp)。图卡随指针倾斜并出现 RGB 错位。
- Pro 组件 · [Code Morph · Pro](https://pro.reactbits.dev/docs/components/code-morph) · [演示](https://reactbits.dev/rbp/showcase/components/code-morph.webp)。代码窗口按词元逐段变换代码片段。
- Pro 组件 · [Custom Cursor · Pro](https://pro.reactbits.dev/docs/components/custom-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/custom-cursor.webp)。圆环与圆点组成指针，遇到目标时轮廓变形。
- Pro 组件 · [Drafting Cursor · Pro](https://pro.reactbits.dev/docs/components/drafting-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/drafting-cursor.webp)。带标尺的十字光标显示坐标，并可拖动测距。
- Pro 组件 · [Frame Border · Pro](https://pro.reactbits.dev/docs/components/frame-border) · [演示](https://reactbits.dev/rbp/showcase/components/frame-border.webp)。一圈清晰发光的边框包裹内容。
- Pro 组件 · [Glyph Stream · Pro](https://pro.reactbits.dev/docs/components/glyph-stream) · [演示](https://reactbits.dev/rbp/showcase/components/glyph-stream.webp)。字符方片组成液流，跟随指针并在点击时飞溅。

### E13-02 · React Bits · Gyroscope Cursor 至 Tessera Trail

- Pro 组件 · [Gyroscope Cursor · Pro](https://pro.reactbits.dev/docs/components/gyroscope-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/gyroscope-cursor.webp)。箭头朝指针实际行进的方向转动。
- Pro 组件 · [Magic Transform · Pro](https://pro.reactbits.dev/docs/components/magic-transform) · [演示](https://reactbits.dev/rbp/showcase/components/magic-transform.webp)。文档飞入处理区域，再以多色结果飞出。
- Pro 组件 · [Parallax Pills · Pro](https://pro.reactbits.dev/docs/components/parallax-pills) · [演示](https://reactbits.dev/rbp/showcase/components/parallax-pills.webp)。带标签的胶囊随指针弹性漂浮。
- Pro 组件 · [Preloader · Pro](https://pro.reactbits.dev/docs/components/preloader) · [演示](https://reactbits.dev/rbp/showcase/components/preloader.webp)。五种不同形式的加载开场。
- Pro 组件 · [Ribbon Trail · Pro](https://pro.reactbits.dev/docs/components/ribbon-trail) · [演示](https://reactbits.dev/rbp/showcase/components/ribbon-trail.webp)。丝带像体操彩带一样拖在指针后方。
- Pro 组件 · [Shader Card · Pro](https://pro.reactbits.dev/docs/components/shader-card) · [演示](https://reactbits.dev/rbp/showcase/components/shader-card.webp)。内容卡片背后升起一簇发光火焰。
- Pro 组件 · [Smooth Cursor · Pro](https://pro.reactbits.dev/docs/components/smooth-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/smooth-cursor.webp)。弹性的平滑拖尾跟随指针。
- Pro 组件 · [Story Player · Pro](https://pro.reactbits.dev/docs/components/story-player) · [演示](https://reactbits.dev/rbp/showcase/components/story-player.webp)。逐段进度条配合点击切换短故事。
- Pro 组件 · [Terminal Replay · Pro](https://pro.reactbits.dev/docs/components/terminal-replay) · [演示](https://reactbits.dev/rbp/showcase/components/terminal-replay.webp)。在终端窗口中回放预设的命令行操作。
- Pro 组件 · [Tessera Trail · Pro](https://pro.reactbits.dev/docs/components/tessera-trail) · [演示](https://reactbits.dev/rbp/showcase/components/tessera-trail.webp)。有弹性的字母方片组成指针尾迹。

### E13-03 · React Bits · User Cursor 至 Chroma Grid

- Pro 组件 · [User Cursor · Pro](https://pro.reactbits.dev/docs/components/user-cursor) · [演示](https://reactbits.dev/rbp/showcase/components/user-cursor.webp)。指针侧边带姓名标签，模拟协作者在场。
- Pro 组件 · [Warped Card · Pro](https://pro.reactbits.dev/docs/components/warped-card) · [演示](https://reactbits.dev/rbp/showcase/components/warped-card.webp)。指针下方的图卡局部向外鼓起。
- 组件 · [Animated Content](https://reactbits.dev/animations/animated-content) · [演示](https://reactbits.dev/assets/video/animatedcontent.mp4)。滚动到内容时依次展开子项，支持侧滑、虚焦、倾斜和遮罩。
- 组件 · [Animated List](https://reactbits.dev/components/animated-list) · [演示](https://reactbits.dev/assets/video/animatedlist.mp4)。列表行弹性入场，选中态随方向键平滑移动。
- 组件 · [Bell Toggle](https://reactbits.dev/micro/bell-toggle) · [演示](https://reactbits.dev/assets/video/belltoggle.mp4)。按下时铃铛摇动，文字交叉淡化，胶囊横向展开。
- 组件 · [Branched Menu](https://reactbits.dev/micro/branched-menu) · [演示](https://reactbits.dev/assets/video/branchedmenu.mp4)。菜单从主干展开分支，连线描向当前选项。
- 组件 · [Bubble Menu](https://reactbits.dev/components/bubble-menu) · [演示](https://reactbits.dev/assets/video/bubblemenu.mp4)。圆形悬浮菜单向外展开，选项错时显现。
- 组件 · [Call Chip](https://reactbits.dev/micro/call-chip) · [演示](https://reactbits.dev/assets/video/callchip.mp4)。工具调用标签随计时填色，成功时变绿、失败时抖动。
- 组件 · [Card Nav](https://reactbits.dev/components/card-nav) · [演示](https://reactbits.dev/assets/video/cardnav.mp4)。导航栏弹开成一排卡片，每张卡承载一组链接。
- 组件 · [Chroma Grid](https://reactbits.dev/components/chroma-grid) · [演示](https://reactbits.dev/assets/video/chromagrid.mp4)。灰度照片墙中，跟随指针的聚光灯恢复局部色彩。

### E13-04 · React Bits · Click Spark 至 Flowing Menu

- 组件 · [Click Spark](https://reactbits.dev/animations/click-spark) · [演示](https://reactbits.dev/assets/video/clickspark.mp4)。点击处迸出短线、星点或彗尾形火花。
- 组件 · [Code Slots](https://reactbits.dev/micro/code-slots) · [演示](https://reactbits.dev/assets/video/codeslots.mp4)。验证码数字弹入各自槽位，并支持粘贴与自动填充。
- 组件 · [Crosshair](https://reactbits.dev/animations/crosshair) · [演示](https://reactbits.dev/assets/video/crosshair.mp4)。十字准星显示位置坐标，靠近链接或按钮时锁定边界。
- 组件 · [Cursor Grid](https://reactbits.dev/animations/cursor-grid) · [演示](https://reactbits.dev/assets/video/cursorgrid.mp4)。指针经过的网格依次发光并淡出，点击产生脉冲。
- 组件 · [Curved Input](https://reactbits.dev/components/curved-input) · [演示](https://reactbits.dev/assets/video/curvedinput.mp4)。输入文字、插入光标和提交按钮沿弧线排布。
- 组件 · [Dock](https://reactbits.dev/components/dock) · [演示](https://reactbits.dev/assets/video/dock.mp4)。模拟 macOS 程序坞，图标依次放大并可在启动时弹跳。
- 组件 · [Dodge Field](https://reactbits.dev/micro/dodge-field) · [演示](https://reactbits.dev/assets/video/dodgefield.mp4)。子元素会躲避靠近的指针，随后滑回起点。
- 组件 · [Elastic Slider](https://reactbits.dev/components/elastic-slider) · [演示](https://reactbits.dev/assets/video/elasticslider.mp4)。拖过数值边界时滑杆像橡皮筋伸长，松开后回弹。
- 组件 · [Fade Content](https://reactbits.dev/animations/fade-content) · [演示](https://reactbits.dev/assets/video/fadecontent.mp4)。滚动入场时让内容从灰雾、颗粒或像素块中过渡到清晰画面。
- 组件 · [Flowing Menu](https://reactbits.dev/components/flowing-menu) · [演示](https://reactbits.dev/assets/video/flowingmenu.mp4)。流动色带滑向当前菜单行，行内内容展开为横向跑马灯。

### E13-05 · React Bits · Folder 至 Lattice Loader

- 组件 · [Folder](https://reactbits.dev/components/folder) · [演示](https://reactbits.dev/assets/video/folder.mp4)。文件夹翻开盖子，露出内部可选取的纸页。
- 组件 · [Fuse Button](https://reactbits.dev/micro/fuse-button) · [演示](https://reactbits.dev/assets/video/fusebutton.mp4)。按钮进入完成态后显示燃烧倒计时，可在到期前撤销。
- 组件 · [Glide Select](https://reactbits.dev/micro/glide-select) · [演示](https://reactbits.dev/assets/video/glideselect.mp4)。选单从标签角落弹开，高亮条在行间滑动。
- 组件 · [Glow Cursor](https://reactbits.dev/animations/glow-cursor) · [演示](https://reactbits.dev/assets/video/glowcursor.mp4)。光从指针处流出，拖尾漂移、冷却、消散。
- 组件 · [Gooey Nav](https://reactbits.dev/components/gooey-nav) · [演示](https://reactbits.dev/assets/video/gooeynav.mp4)。高亮胶囊分解成黏液，在导航项之间流动再汇合。
- 组件 · [Gradual Blur](https://reactbits.dev/animations/gradual-blur) · [演示](https://reactbits.dev/assets/video/gradualblur.mp4)。模糊沿边缘渐强，适用于滚动列表、字幕或轮播的边缘。
- 组件 · [Hold Button](https://reactbits.dev/micro/hold-button) · [演示](https://reactbits.dev/assets/video/holdbutton.mp4)。长按按钮使液面上涨，提前松手则回退。
- 组件 · [Image Trail](https://reactbits.dev/animations/image-trail) · [演示](https://reactbits.dev/assets/video/imagetrail.mp4)。移动指针时，照片沿轨迹连续出现。
- 组件 · [Jelly Radio](https://reactbits.dev/micro/jelly-radio) · [演示](https://reactbits.dev/assets/video/jellyradio.mp4)。选中选项鼓起，将两侧选项向外挤开。
- 组件 · [Lattice Loader](https://reactbits.dev/micro/lattice-loader) · [演示](https://reactbits.dev/assets/video/latticeloader.mp4)。任务状态旁的网格逐格点亮，秒表同步计时。

### E13-06 · React Bits · Line Sidebar 至 Pulse Heart

- 组件 · [Line Sidebar](https://reactbits.dev/components/line-sidebar) · [演示](https://reactbits.dev/assets/video/linesidebar.mp4)。侧栏项目根据与指针的距离轻移并高亮。
- 组件 · [Logo Loop](https://reactbits.dev/animations/logo-loop) · [演示](https://reactbits.dev/assets/video/logoloop.mp4)。品牌标志无缝横向循环，悬停可以暂停。
- 组件 · [Magic Bento](https://reactbits.dev/components/magic-bento) · [演示](https://reactbits.dev/assets/video/magicbento.mp4)。卡片网格按指针位置亮起边缘，点击产生波纹。
- 组件 · [Magnet](https://reactbits.dev/animations/magnet) · [演示](https://reactbits.dev/assets/video/magnet.mp4)。靠近时元素被指针吸引，移开后弹回原位。
- 组件 · [Masonry](https://reactbits.dev/components/masonry) · [演示](https://reactbits.dev/assets/video/masonry.mp4)。瀑布流照片弹性排布，容器大小改变时自动重排。
- 组件 · [Option Wheel](https://reactbits.dev/components/option-wheel) · [演示](https://reactbits.dev/assets/video/optionwheel.mp4)。选项排成弧形滚轮，滚动时边缘项目向后倾斜。
- 组件 · [Peek Rating](https://reactbits.dev/micro/peek-rating) · [演示](https://reactbits.dev/assets/video/peekrating.mp4)。星级按钮依次向指针抬起，点击时弹动确认。
- 组件 · [Pill Nav](https://reactbits.dev/components/pill-nav) · [演示](https://reactbits.dev/assets/video/pillnav.mp4)。色块从胶囊链接下方涌起，标签翻过并更新激活位置。
- 组件 · [Prompt Bar](https://reactbits.dev/micro/prompt-bar) · [演示](https://reactbits.dev/assets/video/promptbar.mp4)。聊天输入栏集成模型选择、命令菜单、语音与附件。
- 组件 · [Pulse Heart](https://reactbits.dev/micro/pulse-heart) · [演示](https://reactbits.dev/assets/video/pulseheart.mp4)。点赞心形收成一点再变色弹回，同时更新数字。

### E13-07 · React Bits · Refine Frame 至 Status Mark

- 组件 · [Refine Frame](https://reactbits.dev/micro/refine-frame) · [演示](https://reactbits.dev/assets/video/refineframe.mp4)。同一画框展示图片生成的几个阶段，保持周围布局稳定。
- 组件 · [Ribbons](https://reactbits.dev/animations/ribbons) · [演示](https://reactbits.dev/assets/video/ribbons.mp4)。丝带跟随指针弹性摆动，可形成彗尾与波浪。
- 组件 · [Rubber Segment](https://reactbits.dev/micro/rubber-segment) · [演示](https://reactbits.dev/assets/video/rubbersegment.mp4)。分段控件的橡胶滑块跨越间隙伸长，抵达后收缩。
- 组件 · [Scrub Field](https://reactbits.dev/micro/scrub-field) · [演示](https://reactbits.dev/assets/video/scrubfield.mp4)。拖动数值标签来调节数字，超限时像橡皮筋一样回拉。
- 组件 · [Slide Commit](https://reactbits.dev/micro/slide-commit) · [演示](https://reactbits.dev/assets/video/slidecommit.mp4)。滑动确认后手柄旋转表示处理中，完成时展开状态标签。
- 组件 · [Sling Button](https://reactbits.dev/micro/sling-button) · [演示](https://reactbits.dev/assets/video/slingbutton.mp4)。向后拉按钮蓄力，松手像弹弓一样发射。
- 组件 · [Spring Check](https://reactbits.dev/micro/spring-check) · [演示](https://reactbits.dev/assets/video/springcheck.mp4)。复选框填色、对勾绘制和文字删除线共用一次弹簧运动。
- 组件 · [Squish Switch](https://reactbits.dev/micro/squish-switch) · [演示](https://reactbits.dev/assets/video/squishswitch.mp4)。拨动开关时滑块随速度拉长，在端点处受挤压。
- 组件 · [Staggered Menu](https://reactbits.dev/components/staggered-menu) · [演示](https://reactbits.dev/assets/video/staggeredmenu.mp4)。开关菜单时，各选项依次进入或退出。
- 组件 · [Status Mark](https://reactbits.dev/micro/status-mark) · [演示](https://reactbits.dev/assets/video/statusmark.mp4)。任务图标从空闲圆环变为进度弧，完成后变成对勾。

### E13-08 · React Bits · Stepper 至 Warm Tooltip

- 组件 · [Stepper](https://reactbits.dev/components/stepper) · [演示](https://reactbits.dev/assets/video/stepper.mp4)。步骤指示器在多个步骤间滑移，内容随之弹性切换。
- 组件 · [Swarm Cursor](https://reactbits.dev/animations/swarm-cursor) · [演示](https://reactbits.dev/assets/video/swarmcursor.mp4)。粒子群追随指针形成涡流，遇到按钮时从两侧绕开。
- 组件 · [Swipe Row](https://reactbits.dev/micro/swipe-row) · [演示](https://reactbits.dev/assets/video/swiperow.mp4)。轻扫列表行露出动作，继续滑到底可删除整行。
- 组件 · [Swipe Toast](https://reactbits.dev/micro/swipe-toast) · [演示](https://reactbits.dev/assets/video/swipetoast.mp4)。提示条显示剩余时间的引线，向下轻扫即可关闭。
- 组件 · [Target Cursor](https://reactbits.dev/animations/target-cursor) · [演示](https://reactbits.dev/assets/video/targetcursor.mp4)。准星的四角贴合目标元素外沿。
- 组件 · [Thought Line](https://reactbits.dev/micro/thought-line) · [演示](https://reactbits.dev/assets/video/thoughtline.mp4)。推理过程实时计时，完成后将展开的步骤折为一行。
- 组件 · [Voice Pill](https://reactbits.dev/micro/voice-pill) · [演示](https://reactbits.dev/assets/video/voicepill.mp4)。录音按钮展开为胶囊，显示实时音量条和用时。
- 组件 · [Wake Slider](https://reactbits.dev/micro/wake-slider) · [演示](https://reactbits.dev/assets/video/wakeslider.mp4)。拖动滑杆时细条形成尾波，波高随拖动速度变化。
- 组件 · [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) · [演示](https://reactbits.dev/assets/video/warmtooltip.mp4)。首次悬停等待显示提示，此后移到相邻标签即可立即切换。

### E14-01 · Remotion · OpenClawd 桌面 Agent 发布片 至 新闻截图标题高亮

- 样片 · [OpenClawd 桌面 Agent 发布片](https://www.remotion.dev/prompts/launch-video-on-x)。以深色界面、琥珀色重点和终端安装画面，依次交代桌面 Agent 的使用过程。
- 样片 · [Presscut 产品界面演示](https://www.remotion.dev/prompts/product-demo-for-presscut)。重建 Presscut 的界面组件，以实际操作流程串起产品介绍。
- 样片 · [VVTerm 终端产品发布片](https://www.remotion.dev/prompts/promotion-video-for-vvterm)。以发布会式构图切换终端画面、品牌标识和功能说明。
- 样片 · [文字上的玻璃放大镜](https://www.remotion.dev/prompts/html-in-canvas-magnifying-glass)。圆镜从左到右扫过一行文字，靠局部放大与轻微折射突出当前位置。
- 样片 · [新闻截图标题高亮](https://www.remotion.dev/prompts/news-article-headline-highlight)。对原始报道截图做文字定位，镜头靠近标题，再用高亮让视线停在目标文字。

### E15-01 · Transitions.dev · Drag & drop with physics 至 精细点阵生成

- Pro 转场 · [Drag & drop with physics](https://transitions.dev/transitions/drag-drop-with-physics/) · [演示](https://transitions.dev/detail.html?t=drag-drop-with-physics)。拖入图像后，落点区域变形成为图片外框。
- Pro 转场 · [Get Pro button](https://transitions.dev/transitions/get-pro-button/) · [演示](https://transitions.dev/detail.html?t=get-pro-button)。渐变光从胶囊形升级按钮的边缘向内亮起。
- Pro 转场 · [Gooey plus menu](https://transitions.dev/transitions/gooey-plus-menu/) · [演示](https://transitions.dev/detail.html?t=gooey-plus-menu)。液态加号按钮分裂为扇形排列的操作选项。
- Pro 转场 · [Image generation placeholder](https://transitions.dev/transitions/image-generation-placeholder/) · [演示](https://transitions.dev/detail.html?t=image-generation-placeholder)。点状噪声逐渐活跃，再收束为生成图像。
- Pro 转场 · [Spinner to check morph](https://transitions.dev/transitions/spinner-to-check-morph/) · [演示](https://transitions.dev/detail.html?t=spinner-to-check-morph)。旋转加载图标弹动并转为描出的对勾。
- 交互示例 · [分析现有界面 · Analyze](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/10-analyze.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo.html)。同时用追踪框、坐标与引线标识多个区域，再跳向下一组。
- 交互示例 · [图文生成日志 · Generation texts](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/06-text-image-texts.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-editorial.html)。在图文生成过程中记录各字形与图片的处理步骤。
- 交互示例 · [带生成日志的骨架 · Skeleton + generation texts](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/02-skeleton-texts.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo.html)。在骨架生成动画旁同步显示步骤信息与日志。
- 交互示例 · [扫描现有界面 · Scan](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/09-scan.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo.html)。一条带角度的点阵带扫过界面，框出各部分并显示尺寸。
- 交互示例 · [精细点阵生成 · Generation](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/08-generation.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo.html)。用更细的点阵搭出轮廓，真实界面直接淡入。

### E15-02 · Transitions.dev · 线框生成界面 至 Learn more hover

- 交互示例 · [线框生成界面 · Skeleton](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/01-skeleton.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo.html)。从实际控件测量几何结构，用点阵、导线与扫描线逐层显现界面。
- 交互示例 · [重新生成界面 · Transform](https://github.com/Jakubantalik/transitions.dev/blob/main/skills/transitions-ui-generation/07-transform.md) · [演示](https://transitions.dev/skills/transitions-ui-generation/demo-transform.html)。旧界面的对应部件改变位置和尺寸，过渡到新设计。
- 转场 · [Accordion](https://transitions.dev/transitions/accordion/) · [演示](https://transitions.dev/detail.html?t=accordion)。内容区域沿高度展开，箭头随状态变形。
- 转场 · [Avatar group hover](https://transitions.dev/transitions/avatar-group-hover/) · [演示](https://transitions.dev/detail.html?t=avatar-group-hover)。头像随指针距离依次抬起，移开后回弹。
- 转场 · [Card resize](https://transitions.dev/transitions/card-resize/) · [演示](https://transitions.dev/detail.html?t=card-resize)。卡片在两种宽高之间连续缩放。
- 转场 · [Checkbox check](https://transitions.dev/transitions/checkbox-check/) · [演示](https://transitions.dev/detail.html?t=checkbox-check)。沿 SVG 路径画出复选框内的对勾。
- 转场 · [Dropdown menu morph](https://transitions.dev/transitions/dropdown-menu-morph/) · [演示](https://transitions.dev/detail.html?t=dropdown-menu-morph)。按钮扩大为菜单表面，加号同时转出，菜单内容滑入。
- 转场 · [Error state shake](https://transitions.dev/transitions/error-state-shake/) · [演示](https://transitions.dev/detail.html?t=error-state-shake)。输入错误时控件横向抖动数次。
- 转场 · [Icon swap](https://transitions.dev/transitions/icon-swap/) · [演示](https://transitions.dev/detail.html?t=icon-swap)。新旧图标缩放交接，用模糊弱化切换边缘。
- 转场 · [Learn more hover](https://transitions.dev/transitions/learn-more-hover/) · [演示](https://transitions.dev/detail.html?t=learn-more-hover)。悬停时箭头移位并展开，强调可继续访问。

### E15-03 · Transitions.dev · Like button 至 To-do reorder

- 转场 · [Like button](https://transitions.dev/transitions/like-button/) · [演示](https://transitions.dev/detail.html?t=like-button)。点赞心形填色，四周迸出粒子。
- 转场 · [Magnetic slider](https://transitions.dev/transitions/magnetic-slider/) · [演示](https://transitions.dev/detail.html?t=magnetic-slider)。松手后滑块向最近刻度吸附。
- 转场 · [Menu dropdown](https://transitions.dev/transitions/menu-dropdown/) · [演示](https://transitions.dev/detail.html?t=menu-dropdown)。菜单从触发控件所在的角落展开和收起。
- 转场 · [Modal open/close](https://transitions.dev/transitions/modal-open-close/) · [演示](https://transitions.dev/detail.html?t=modal-open-close)。模态窗口在淡入淡出时同步缩放。
- 转场 · [Notification badge](https://transitions.dev/transitions/notification-badge/) · [演示](https://transitions.dev/detail.html?t=notification-badge)。通知徽章沿斜线滑入，以弹性运动停稳。
- 转场 · [Panel reveal](https://transitions.dev/transitions/panel-reveal/) · [演示](https://transitions.dev/detail.html?t=panel-reveal)。侧面板沿边缘展开和收回。
- 转场 · [Skeleton loader and reveal](https://transitions.dev/transitions/skeleton-loader-and-reveal/) · [演示](https://transitions.dev/detail.html?t=skeleton-loader-and-reveal)。闪动的骨架占位与真实内容交叉淡化。
- 转场 · [Success check](https://transitions.dev/transitions/success-check/) · [演示](https://transitions.dev/detail.html?t=success-check)。确认对勾带旋转与短暂虚焦入场。
- 转场 · [Tabs sliding](https://transitions.dev/transitions/tabs-sliding/) · [演示](https://transitions.dev/detail.html?t=tabs-sliding)。胶囊形选中指示器滑向新标签页。
- 转场 · [To-do reorder](https://transitions.dev/transitions/to-do-reorder/) · [演示](https://transitions.dev/detail.html?t=to-do-reorder)。拖动一行待办时，列表为新位置腾出空位。

### E15-04 · Transitions.dev · Toast open/close 至 Tooltip open/close

- 转场 · [Toast open/close](https://transitions.dev/transitions/toast-open-close/) · [演示](https://transitions.dev/detail.html?t=toast-open-close)。提示条由下向上浮现，同时调整缩放、透明度与虚焦程度。
- 转场 · [Toggle](https://transitions.dev/transitions/toggle/) · [演示](https://transitions.dev/detail.html?t=toggle)。开关滑块横向滑动，并在终点连续回弹。
- 转场 · [Tooltip open/close](https://transitions.dev/transitions/tooltip-open-close/) · [演示](https://transitions.dev/detail.html?t=tooltip-open-close)。首次悬停延迟出现，组内移动提示框跟随，离开时立即消失。

### E16-01 · Video ShotCraft · AI 响应汇入 至 翻转网格重排

- 归档镜头 · [AI 响应汇入 · ai-stream-response](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/ai-stream-response/StreamResponse.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/ai-stream-response.mp4)。摘要先出现，带状态图标的证据逐行汇到响应面板，最后一起切到完成。
- 归档镜头 · [光标点击推近 · cursor-performance](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/input-trigger-moves/CursorPerformancePunchIn.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/cursor-performance.mp4)。光标沿弧线接近并点击，按钮下沉，机位配合推近后退回。
- 归档镜头 · [共享元素归位 · shared-element-morph](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/transition/transition-travel/SharedElementMorph.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/shared-element-morph.mp4)。全屏卡片同步缩小、移动并长出圆角，严密落入仪表盘的网格。
- 归档镜头 · [双光标对话 · dialogue-duet](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/collab-cursor-moves/CursorDialogueDuet.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/dialogue-duet.mp4)。两个具名光标互相靠近、交换位置并交替高亮，最终放大成转场遮挡。
- 归档镜头 · [命令面板召唤 · command-palette-summon](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/command-palette-summon/CommandPaletteSummon.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/command-palette-summon.mp4)。压暗并模糊底图，弹下命令面板；随着输入，候选项立即收窄。
- 归档镜头 · [多米诺连锁入场 · domino-cascade](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/montage-rhythm-moves/DominoCascade.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/domino-cascade.mp4)。标题落下触发卡片连锁弹起，最后一张把侧栏撞入画面。
- 归档镜头 · [弹跳爆点确认 · pop-burst-confirm](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/icon-performance-moves/PopBurstConfirm.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/pop-burst-confirm.mp4)。控件先蓄力回弹，再放出径向短线和圆环，确认标签随后出现。
- 归档镜头 · [线条展开面板 · line-unfold-panel](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/fui-hud-moves/LineUnfoldPanel.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/line-unfold-panel.mp4)。一根细线先横向抽开，再纵向撑成面板，退出时逆序收拢。
- 归档镜头 · [网格闪切马赛克 · grid-flash-mosaic](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/panel-grid-moves/GridFlashMosaic.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/grid-flash-mosaic.mp4)。九个格子乱序闪入，满墙后停一拍，再放大中央格。
- 归档镜头 · [翻转网格重排 · flip-grid-reflow](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/rhythm/panel-grid-moves/FlipGridReflow.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/flip-grid-reflow.mp4)。同一组卡片由横排翻转重排为矩阵，落定时依次点亮。

### E16-02 · Video ShotCraft · 选中长成药丸 至 MingList — Anonymous Ema

- 归档镜头 · [选中长成药丸 · chip-lift-to-user-pill](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/chip-lift-to-user-pill/ChipLiftToUserPill.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/chip-lift-to-user-pill.mp4)。将选中的小标签翻成深色，让周围选项散开，再把它拉长成用户姓名牌。
- 归档镜头 · [金色胶囊指引 · dashboard-glow-highlight-pill](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/effects/dashboard-glow-highlight-pill/DashboardGlowHighlightPill.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/dashboard-glow-highlight-pill.mp4)。仪表盘升起，金色亮点沿页面巡游，变成胶囊并画出弹窗轮廓。
- 归档镜头 · [键帽砸屏硬切 · keycap-smash-cut](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/interaction/input-trigger-moves/KeycapSmashCut.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/keycap-smash-cut.mp4)。键帽按下后一群卡片迎面冲来，在速度最高时切换为静止的全景。
- 归档镜头 · [骨架显影 · skeleton-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/demos/_legacy/ui-entrance/skeleton-reveal/SkeletonReveal.tsx) · [演示](https://github.com/Vincentwei1021/video-shotcraft/releases/download/gallery-media/skeleton-reveal.mp4)。页面先是手绘草稿，再换成灰色骨架，最后逐项填上头像和文字。
- 社区成片 · [AdMuse — AI-Powered Video Ad Creation Platform](https://github.com/Vincentwei1021/video-shotcraft/issues/106) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-106.mp4?v=39045409317)。广告创作平台示例，从产品链接和图片引出广告视频生成流程。
- 社区成片 · [AI穿衣助手 产品宣传](https://github.com/Vincentwei1021/video-shotcraft/issues/141) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-141.mp4?v=44072938432)。以 AI 穿衣助手为主题的产品展示，面向服装零售和家庭用户。
- 社区成片 · [ElderTV 1.1.9 更新说明](https://github.com/Vincentwei1021/video-shotcraft/issues/146) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-146.mp4?v=44076705829)。用模拟器录屏演示电视应用升级，依次展示网盘播放、分类型找片、清晰度和应用内更新。
- 社区成片 · [Loki OS · 散场以后，还有想做的事。](https://github.com/Vincentwei1021/video-shotcraft/issues/114) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-114.mp4?v=40678904800)。以个人网站为入口，串联项目巡展、射箭小游戏、封面工具和创作成果。
- 社区成片 · [MaestrIQ — 自然语言文件整理与多步任务编排 CLI](https://github.com/Vincentwei1021/video-shotcraft/issues/164) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-164.mp4?v=46048473428)。由紫色字符首屏进入三个三维终端窗口，演示文件整理、任务预演和结果核验。
- 社区成片 · [MingList — Anonymous Email Relay (30s Product Promo)](https://github.com/Vincentwei1021/video-shotcraft/issues/129) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-129.mp4?v=43055964173)。三十秒展示分类信息平台 MingList 的匿名邮件中继功能。

### E16-03 · Video ShotCraft · NeoBox — Features Promo 至 云梦小说智能体宣传片

- 社区成片 · [NeoBox — Features Promo](https://github.com/Vincentwei1021/video-shotcraft/issues/103) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-103.mp4?v=38720568146)。在多个苹果设备上展示街机模拟器的游戏库、CRT 着色和操作方式。
- 社区成片 · [PageMod Chrome Extension Agent 产品宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/73) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-73.mp4?v=34316293522)。浏览器扩展演示，以自然语言生成网页脚本并应用修改。
- 社区成片 · [Profile Finder — Public Signals. In Focus.](https://github.com/Vincentwei1021/video-shotcraft/issues/119) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-119.mp4?v=40679625115)。通过用户名和邮箱查询、实时扫描进度等界面展示 Profile Finder。
- 社区成片 · [QuantDinger promotional video](https://github.com/Vincentwei1021/video-shotcraft/issues/76) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-76.mp4?v=34697308492)。介绍交易研究平台的行情、策略、回测与模拟交易功能。
- 社区成片 · [SaaS Hunt, Discover Early, Build What's Next](https://github.com/Vincentwei1021/video-shotcraft/issues/97) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-97.mp4?v=38211461203)。结合产品分类、创作者故事和发布资源，介绍 SaaS 发现平台。
- 社区成片 · [SecTrans-同声传译 实时翻译 产品宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/69) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-69.mp4?v=33901054415)。展示识别双语对话并生成双语字幕的实时翻译产品。
- 社区成片 · [Spring Boot 整合 JWT 教程项目宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/145) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-145.mp4?v=44073635676)。通过终端实录和 Java 代码串起登录签发、访问验签及越权拦截的认证流程。
- 社区成片 · [Web Content Edit & Blur](https://github.com/Vincentwei1021/video-shotcraft/issues/77) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-77.mp4?v=1789220943)。浏览器插件示例，演示对网页内容进行修改、模糊、遮挡与标注。
- 社区成片 · [Zhong Website 个人网站宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/142) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-142.mp4?v=44073524041)。沿用个人网站的宣纸、墨色和宋体，把山林视差、笔记、典藏与主题切换接成一条浏览路线。
- 社区成片 · [云梦小说智能体宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/110) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-110.mp4?v=39391585858)。以续写一章小说为线索，展示智能体读取上下文、保持文风和作者审核等步骤。

### E16-04 · Video ShotCraft · 今天还能吃吗 至 分段控件特写

- 社区成片 · [今天还能吃吗 · 微信小程序宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/84) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-84.mp4?v=35368699175)。真实小程序截图和矢量深蹲动作配合音乐重拍，介绍饮食记录功能。
- 社区成片 · [双击 Ctrl 划词翻译 · 产品宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/133) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-133.mp4?v=43066597856)。选中文字并双击 Ctrl，译文在选区旁的玻璃弹窗出现，切点配合节拍。
- 社区成片 · [帧记视频笔记产品宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/90) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-90.mp4?v=1790443907)。展示视频笔记应用如何从链接收集素材、为时间点记笔记并保存在本地。
- 社区成片 · [快乐牛马工具坊宣传片](https://github.com/Vincentwei1021/video-shotcraft/issues/157) · [演示](https://vincentwei1021.github.io/video-shotcraft/showcase-media/showcase-157.mp4?v=46017805082)。面向个人及小企业的工具集合宣传片，围绕产品和使用场景展开。
- 镜头配方 · [三段布局重排 · mosaic-reframe](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/transition/mosaic-reframe.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/mosaic-reframe.mp4?v=1790980736833)。一组图块不断调整宽高与位置，从规则网格变为重点拼版和斜向瀑布列。
- 镜头配方 · [主题斜扫切换 · theme-sweep-toggle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/theme-switch-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/theme-sweep-toggle.mp4?v=1790980736885)。斜边亮线从画面一侧擦过，让同一界面切换到深色主题。
- 镜头配方 · [五光标群演 · cast-ensemble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/collab-cursor-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/cast-ensemble.mp4?v=1790980736791)。五个协作光标错开入场，漂移、打字，最后聚拢到同一处。
- 镜头配方 · [准星锁定 · reticle-lock-on](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/fui-hud-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/reticle-lock-on.mp4?v=1790980736805)。四角瞄准标记从画外飞向目标，轻微越过后回弹锁定。
- 镜头配方 · [减法收尾 · ui-strip-away-outro](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/ui-strip-away-outro.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/ui-strip-away-outro.mp4?v=1790980736902)。点击发布后，外围编辑器控件依次消失，只留按钮移到中央，再转入品牌定版。
- 镜头配方 · [分段控件特写 · segmented-thumb-hero](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/segmented-thumb-hero.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/segmented-thumb-hero.mp4?v=1790980736864)。光标按下放大的分段开关，白色滑块移到另一侧并切出新图标。

### E16-05 · Video ShotCraft · 刹停准星锁定 至 打字筛选

- 镜头配方 · [刹停准星锁定 · brake-reticle-lock](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/scroll-brake-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/brake-reticle-lock.mp4?v=1790980736863)。滚动内容刹车并稍微越过目标，回弹时四角准星从画外锁定。
- 镜头配方 · [前后对比拉杆 · before-after-slider-scrub](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/before-after-slider-scrub.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/before-after-slider-scrub.mp4?v=1790980736772)。拖动分界线露出叠在下方的另一版画面，先迅速扫过再减速展示差异。
- 镜头配方 · [取景括号扫描 · scan-bracket-sweep](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/scan-bracket-sweep.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/scan-bracket-sweep.mp4?v=1790980736859)。静止文档由四角框起，带渐隐尾迹的扫描光带来回扫读。
- 镜头配方 · [同心波纹手机 · radial-ripple-phone-chips](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/radial-ripple-phone-chips.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/radial-ripple-phone-chips.mp4?v=1790980736852)。手机位于同心水波中心，屏内内容滚动，两侧标签陆续弹入。
- 镜头配方 · [品牌画框硬切 · brand-frame-snap](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/brand-frame-snap.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/brand-frame-snap.mp4?v=1790980736777)。整圈品牌色边框包住录屏，边框翻色与窗口布局切换落在同一帧。
- 镜头配方 · [四角巡览指点 · cursor-flyover](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/camera/cursor-flyover.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/cursor-flyover.mp4?v=1790980736795)。镜头跟着光标飞到几个功能区，点击时出现涟漪和界面反馈，最后回到全景。
- 镜头配方 · [字段逐个落位 · product-card-progressive-assemble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/product-card-progressive-assemble.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/product-card-progressive-assemble.mp4?v=1790980736850)。光标沿商品详情卡逐项填入图片、标题、价格、正文和按钮。
- 镜头配方 · [实时声纹 · voice-waveform-live](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/voice-waveform-live.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/voice-waveform-live.mp4?v=1790980736907)。录音条跟随说话和停顿起伏，静音时收为点线，提交后胶囊缩起。
- 镜头配方 · [对焦框轮换 · avatar-bracket-carousel](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/avatar-bracket-carousel.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/avatar-bracket-carousel.mp4?v=1790980736768)。头像在固定对焦框里轮换，距离中心越远越小、越模糊，旁边角色名随之切换。
- 镜头配方 · [打字筛选 · type-and-filter](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/type-and-filter.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/type-and-filter.mp4?v=1790980736894)。搜索框输入时网格收缩到唯一匹配项，再点击进入详情。

### E16-06 · Video ShotCraft · 扫描取景标注 至 话题词实体化

- 镜头配方 · [扫描取景标注 · scanline-annotate-focus](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/scanline-annotate-focus.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/scanline-annotate-focus.mp4?v=1790980736860)。扫描线经过每个页面区块后，角标收拢定位，机器标签逐字打出。
- 镜头配方 · [扫描装配飞入 · scanline-assemble-flyin](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/effects/scanline-assemble-flyin.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/scanline-assemble-flyin.mp4?v=1790980736861)。亮线向下扫过空白蓝图，扫到的槽位随即接入从画外飞来的组件。
- 镜头配方 · [文档驻留发牌 · doc-park-left-pill-deal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/doc-park-left-pill-deal.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/doc-park-left-pill-deal.mp4?v=1790980736799)。文档向左停靠并继续滚动，右侧按讲解节拍依次发出三枚胶囊。
- 镜头配方 · [更新日志滚动刹停 · changelog-scroll-brake](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/data/scroll-brake-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/changelog-scroll-brake.mp4?v=1790980736862)。更新列表高速滚动后减速停稳，目标行抬起亮边，其余条目压暗。
- 镜头配方 · [灰闪单选反黑 · chip-grid-single-select-blackout](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/chip-grid-single-select-blackout.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/chip-grid-single-select-blackout.mp4?v=1790980736788)。一组选项逐一出现，按下其中一枚时反黑回弹，其余原地淡出。
- 镜头配方 · [玻璃胶囊听写 · glass-pill-dictation-typing](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/glass-pill-dictation-typing.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/glass-pill-dictation-typing.mp4?v=1790980736808)。玻璃胶囊弹入，暖光陪着听写文字出现，打完后渐退为磨砂表面。
- 镜头配方 · [药丸吸附轮播 · picker-carousel-feature-cycle](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/picker-carousel-feature-cycle.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/picker-carousel-feature-cycle.mp4?v=1790980736846)。固定的焦点胶囊接住竖向滚动的选项，远处选项逐层缩小褪色。
- 镜头配方 · [行倒卡上画布 · panel-to-canvas](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/canvas-materialize-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/panel-to-canvas.mp4?v=1790980736779)。列表依次勾选，选中行沿弧线飞向画布，落下时已经变成卡片。
- 镜头配方 · [行元素嵌入 · row-embed](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/row-embed.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/row-embed.mp4?v=1790980736857)。内容行从空中下降，翻平嵌入列表，接合处闪过一条亮缝。
- 镜头配方 · [话题词实体化 · hashtag-to-pill-materialize](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/hashtag-to-pill-materialize.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/hashtag-to-pill-materialize.mp4?v=1790980736817)。话题词打出后硬切成胶囊，缩小移到标签位，再揭出整页。

### E16-07 · Video ShotCraft · 调色板主题涟漪 至 间距拨盘布局

- 镜头配方 · [调色板主题涟漪 · palette-theme-ripple](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/theme-switch-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/palette-theme-ripple.mp4?v=1790980736886)。调色板回车后收起，一道从操作点扩张的光圈将界面换成新主题。
- 镜头配方 · [输入框集结成标 · input-morph-assemble](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/outro/ui-to-brand-morph.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/input-morph-assemble.mp4?v=1790980736904)。消息发送后，输入框重塑成标志框架，横条和色块逐个落位。
- 镜头配方 · [逐格点亮 · bento-light-up](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/wall-reveal-moves.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/bento-light-up.mp4?v=1790980736908)。暗色多格面板被流光逐项描边点亮，全亮后镜头轻推停住。
- 镜头配方 · [逐项找位 · list-reveal](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/ui-entrance/list-reveal.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/list-reveal.mp4?v=1790980736828)。菜单整体匀速上移，每一项依次缩放回弹，产生两个不同层级的运动。
- 镜头配方 · [间距拨盘布局 · autolayout-gap-dial](https://github.com/Vincentwei1021/video-shotcraft/blob/4f1fa2d735fae349f40500d9b77d4d478cc56609/references/shots/interaction/autolayout-gap-dial.md) · [演示](https://vincentwei1021.github.io/video-shotcraft/media/autolayout-gap-dial.mp4?v=1790980736767)。拨动间距参数时，一排链接实时分开；数值归位后组件一起回弹。

### E17-01 · iArt Motion Skills · 动画界面 至 首屏入场

- 官方演示 · [动画界面 · Web Animation Craft](https://github.com/iart-ai/web-animation-skills/blob/ed3a045192679b24d32090ee7a983871311ababd/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/web-animation-skills/ed3a045192679b24d32090ee7a983871311ababd/showcase.gif)。演示开关微交互、玻璃卡片和缓动反馈，并用网页布局串联。
- 官方演示 · [消息对话 · A Conversation Unfolds](https://github.com/iart-ai/text-message-video-skills/blob/10ae6bb32e89519c904b8f7950479ff655f839aa/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/text-message-video-skills/10ae6bb32e89519c904b8f7950479ff655f839aa/showcase.gif)。手机样式的对话界面逐句收发消息，并插入表情反馈。
- 官方演示 · [香水新品上架 · Aura Eau de Parfum](https://github.com/iart-ai/ecommerce-video-skills/blob/a430fbbb7660783c421ad0a145bcc1c98d6f0b7b/showcase.html) · [演示](https://raw.githubusercontent.com/iart-ai/ecommerce-video-skills/a430fbbb7660783c421ad0a145bcc1c98d6f0b7b/showcase.gif)。将季节新品字卡、折扣和香水商品卡接到加购按钮。
- 实例源码 · [首屏入场 · Ship it.](https://github.com/iart-ai/web-animation-skills/blob/ed3a045192679b24d32090ee7a983871311ababd/skills/gsap-web/examples/standalone-template.html)。标题上推，副标题随后浮入，行动按钮略微回弹；示例支持按时间定位。

### E18-01 · vibe-motion/skills · Moonshot AI 至 鱼眼屏摄与黄色标注

- 品牌成片 · [Moonshot AI · Product Hypercut](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/brand-launch-video-star/assets/moonshot-product-hypercut.gif) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/brand-launch-video-star/assets/moonshot-product-hypercut.gif)。将产品界面和品牌元素剪成快速的 AI 产品发布片。
- 官方演示 · [微信聊天与视频气泡](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/wechat-2d-render/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/wechat-2d-render/assets/wechat-2d-demo.gif)。以二维微信界面呈现消息和视频气泡的出现与变化。
- 官方演示 · [鱼眼屏摄与黄色标注](https://github.com/vibe-motion/skills/blob/f558ec411484b7b20893dff0a1d4408dd386044c/fisheye-motion/SKILL.md) · [演示](https://raw.githubusercontent.com/vibe-motion/skills/f558ec411484b7b20893dff0a1d4408dd386044c/fisheye-motion/assets/fisheye-demo.gif)。将桶形畸变、屏幕摩尔纹和暗角叠在截图上，再推近目标并滑入黄色标注。

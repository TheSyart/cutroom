// Generated from Cutroom motion-director V3 + code-animation-prompts 374-style catalog.
// Palette colors use rgb() strings to keep zero bare hex literals across the renderer.

export const MOTION_SCENE_PRESETS = [
  '开场钩子',
  '概念讲解',
  '数据对比',
  '代码与界面',
  '流程与时间线',
  '字效与金句',
  '转场与镜头',
  '情绪与氛围',
  '东方国风',
  '机械与3D',
  '角色与叙事',
] as const

export type MotionScenePreset = (typeof MOTION_SCENE_PRESETS)[number]

export interface MotionStyleSeries {
  readonly id: string
  readonly name: string
  readonly count: number
}

export interface MotionStyleItem {
  readonly id: string
  readonly name: string
  readonly series: string
  readonly category: string
  readonly desc: string
  readonly fit: string
  readonly tags: readonly string[]
  readonly scenes: readonly MotionScenePreset[]
  readonly useHint: string
  readonly palette: readonly [string, string, string]
  readonly ref: string
}

export const MAX_SELECTED_MOTION_STYLES = 3

export const MOTION_STYLE_SERIES: readonly MotionStyleSeries[] = [
  {
    "id": "ALL",
    "name": "全部风格",
    "count": 374
  },
  {
    "id": "CR",
    "name": "Cutroom 3D与实战",
    "count": 30
  },
  {
    "id": "AG",
    "name": "A–G 代码样片",
    "count": 27
  },
  {
    "id": "M",
    "name": "M 动态与讲解",
    "count": 40
  },
  {
    "id": "Z",
    "name": "Z 中国风",
    "count": 15
  },
  {
    "id": "H",
    "name": "H 杂志版式",
    "count": 12
  },
  {
    "id": "L",
    "name": "L 复合视觉叙事",
    "count": 59
  },
  {
    "id": "V",
    "name": "V MG动态图形",
    "count": 15
  },
  {
    "id": "X",
    "name": "X 代码视频",
    "count": 31
  },
  {
    "id": "K",
    "name": "K 卡通画风",
    "count": 39
  },
  {
    "id": "R",
    "name": "R 电影赛博",
    "count": 8
  },
  {
    "id": "O",
    "name": "O 经典电影画风",
    "count": 98
  }
]

export const MOTION_STYLE_ITEMS: readonly MotionStyleItem[] = [
  {
    "id": "MF1",
    "name": "小克手绘剪辑小剧场",
    "series": "K",
    "category": "手绘软件界面",
    "desc": "从代码窗口钻进剪辑台，拖放、剪切、字幕、调色到导出。",
    "fit": "剪辑软件演示、产品短剧",
    "tags": [
      "手绘",
      "小克",
      "剪辑",
      "剪视频",
      "软件演示",
      "Remotion",
      "MotionFace",
      "software demo",
      "code"
    ],
    "scenes": [
      "代码与界面",
      "角色与叙事",
      "开场钩子"
    ],
    "useHint": "适合工具/软件短剧与从代码进入界面的创意演示；参考其暖纸手绘描边与角色钻入时间轴的连贯转场，改写文案与界面面板即可。",
    "palette": [
      "rgb(250 247 236)",
      "rgb(205 86 65)",
      "rgb(80 191 170)"
    ],
    "ref": "references/draw.md#MF1"
  },
  {
    "id": "MF2",
    "name": "鱼眼短信 · 摩尔纹与暗角",
    "series": "R",
    "category": "镜头畸变",
    "desc": "弯曲短信平面，镜头倾斜后逐字高亮关键词。",
    "fit": "消息特写、屏幕模拟",
    "tags": [
      "鱼眼",
      "Fisheye",
      "摩尔纹",
      "暗角",
      "短信特写",
      "屏幕模拟",
      "MotionFace",
      "screen"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头",
      "字效与金句"
    ],
    "useHint": "适合聊天消息特写、关键对话揭示或屏摄感转场；保留弯曲屏幕平面、暗角与逐字高亮节奏，替换为当前剧情消息内容。",
    "palette": [
      "rgb(16 16 16)",
      "rgb(238 238 238)",
      "rgb(225 185 0)"
    ],
    "ref": "references/draw.md#MF2"
  },
  {
    "id": "IH1",
    "name": "陶瓷黑曜工作台",
    "series": "CR",
    "category": "博朗工业硬件",
    "desc": "暖陶瓷与深曜石精加工倒角、空槽落卡与信号指示灯。",
    "fit": "AI工具发布、硬件拆解、架构总览",
    "tags": [
      "博朗工业硬件",
      "陶瓷黑曜",
      "产品发布",
      "硬件拆解",
      "Cutroom原生",
      "3D/WebGL",
      "hardware",
      "product launch"
    ],
    "scenes": [
      "开场钩子",
      "机械与3D",
      "概念讲解"
    ],
    "useHint": "适合 AI 工具/芯片/硬件发布开场与架构亮相；参考其 cm.webgl 暖陶瓷+黑曜石 PBR 材质、空槽落位与朱红 LED 点亮节奏改写主体。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(19 20 24)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/industrial-hardware.md#IH1"
  },
  {
    "id": "IH2",
    "name": "光学玻璃与纯净浅色",
    "series": "CR",
    "category": "博朗工业硬件",
    "desc": "单一主光源光学高光扫掠、45%+留白与克制质感投影。",
    "fit": "产品发布、极简科技片头",
    "tags": [
      "博朗工业硬件",
      "光学玻璃",
      "纯净浅色",
      "极简科技",
      "Cutroom原生",
      "3D/WebGL",
      "glass",
      "product"
    ],
    "scenes": [
      "开场钩子",
      "机械与3D",
      "代码与界面"
    ],
    "useHint": "适合高质感极简产品发布与浅色科技片头；保留光学玻璃透射高光与克制留白，将中央展品替换为当前主角模块。",
    "palette": [
      "rgb(250 250 250)",
      "rgb(228 228 231)",
      "rgb(22 23 26)"
    ],
    "ref": "references/styles/industrial-hardware.md#IH2"
  },
  {
    "id": "IH3",
    "name": "明暗交替视觉节奏",
    "series": "CR",
    "category": "博朗工业硬件",
    "desc": "浅色开篇→深色实操→浅色架构→深色3D质检的跨幕明暗韵律。",
    "fit": "中长篇产品深度解读",
    "tags": [
      "博朗工业硬件",
      "明暗交替",
      "视觉节奏",
      "章节切换",
      "Cutroom原生",
      "hardware",
      "transition"
    ],
    "scenes": [
      "转场与镜头",
      "概念讲解",
      "开场钩子"
    ],
    "useHint": "适合中长篇科技/产品解读的章节节奏切换；参考其浅陶瓷与深曜石明暗交替过场，用单一强调色串联前后幕。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(19 20 24)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/industrial-hardware.md#IH3"
  },
  {
    "id": "CN1",
    "name": "红纸旋转镂空剪纸",
    "series": "CR",
    "category": "东方国风工艺",
    "desc": "多层红纸极坐标N等分destination-out镂空与离屏窗户纸纤维缓存。",
    "fit": "国风片头、节日祝贺、传统意象",
    "tags": [
      "东方国风",
      "红纸剪纸",
      "窗花镂空",
      "旋转展开",
      "Cutroom原生",
      "chinese",
      "papercut",
      "opener"
    ],
    "scenes": [
      "东方国风",
      "开场钩子",
      "转场与镜头"
    ],
    "useHint": "适合国风开场、节日祝贺与传统意象揭幕；参考其极坐标旋转镂空与红纸暖底反差，将纹样与中心主标题替换为当前主题。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/styles/chinese-traditional-craft.md#CN1"
  },
  {
    "id": "CN2",
    "name": "宣纸水墨飞白留白",
    "series": "CR",
    "category": "东方国风工艺",
    "desc": "固定种子谐波墨迹晕染、多丝飞白笔触与朱红印章点题。",
    "fit": "文化叙事、诗意开场、哲思金句",
    "tags": [
      "东方国风",
      "宣纸水墨",
      "飞白留白",
      "国风转场",
      "Cutroom原生",
      "chinese ink",
      "transition"
    ],
    "scenes": [
      "东方国风",
      "情绪与氛围",
      "字效与金句"
    ],
    "useHint": "适合文化叙事、诗意开场与哲思金句；参考其宣纸留白与墨韵飞白扩散层次，配合克制竖排/居中题字承载原句。",
    "palette": [
      "rgb(243 237 224)",
      "rgb(26 25 24)",
      "rgb(184 41 37)"
    ],
    "ref": "references/styles/chinese-traditional-craft.md#CN2"
  },
  {
    "id": "CN3",
    "name": "敦煌矿物青花皮影",
    "series": "CR",
    "category": "东方国风工艺",
    "desc": "石青石绿朱砂土黄矿物色、青花回纹与铜钉关节皮影戏台。",
    "fit": "国风科普、历史故事、非遗展示",
    "tags": [
      "东方国风",
      "敦煌矿物",
      "青花皮影",
      "关节叙事",
      "Cutroom原生",
      "shadow puppet",
      "story"
    ],
    "scenes": [
      "东方国风",
      "角色与叙事",
      "概念讲解"
    ],
    "useHint": "适合国风科普、历史典故与非遗故事演绎；参考其背光剪影与矿物青金配色，用分层关节道具演活剧情因果。",
    "palette": [
      "rgb(234 219 194)",
      "rgb(42 92 122)",
      "rgb(196 72 50)"
    ],
    "ref": "references/styles/chinese-traditional-craft.md#CN3"
  },
  {
    "id": "EI1",
    "name": "暖纸钢笔排线世界",
    "series": "CR",
    "category": "纸墨手绘与简报墙",
    "desc": "暖象牙纸纹、黑白钢笔交叉排线与朱红重点箭头。",
    "fit": "深度随笔、人物故事、观点评论",
    "tags": [
      "纸墨手绘",
      "暖纸钢笔",
      "排线插画",
      "随笔评论",
      "Cutroom原生",
      "editorial",
      "sketch"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适合深度随笔、人物传记与观点评论；保留暖白档案纸肌理与黑墨排线笔触，用一抹信号强调色点出核心论点。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(21 22 26)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/editorial-ink-paper.md#EI1"
  },
  {
    "id": "EI2",
    "name": "双遍笔尖跟随白板",
    "series": "CR",
    "category": "纸墨手绘与简报墙",
    "desc": "双遍错位马克笔迹与330px斜角笔尖紧跟路径末端实时绘制。",
    "fit": "零基础原理科普、概念拆解",
    "tags": [
      "纸墨手绘",
      "白板讲解",
      "双遍笔尖",
      "原理科普",
      "Cutroom原生",
      "whiteboard",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线"
    ],
    "useHint": "适合零基础原理科普与概念推导；参考其笔尖跟随路径双遍描线与先框后注的板书顺序，把图示替换为当前机制图。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/styles/editorial-ink-paper.md#EI2"
  },
  {
    "id": "EI3",
    "name": "搪瓷实物简报墙",
    "series": "CR",
    "category": "纸墨手绘与简报墙",
    "desc": "连续搪瓷白板墙、三色语义墨水、实物照片贴片与拉远全景。",
    "fit": "多方案工程对比、调查复盘",
    "tags": [
      "纸墨手绘",
      "搪瓷简报墙",
      "多方案对比",
      "调查复盘",
      "Cutroom原生",
      "briefing",
      "comparison"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线",
      "概念讲解"
    ],
    "useHint": "适合多方案对比、案件/工程复盘与证据墙推演；保留实物板墙与横移推镜语法，将卡片替换成真实对比维度与结论。",
    "palette": [
      "rgb(243 239 228)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/styles/editorial-ink-paper.md#EI3"
  },
  {
    "id": "CC1",
    "name": "斜切网点翻页漫画",
    "series": "CR",
    "category": "英雄漫画与电影景深",
    "desc": "厚墨斜切分格、Ben-Day网点纸、黄色旁白框与翻页转场。",
    "fit": "热血转折、情绪钩子、反转剧情",
    "tags": [
      "英雄漫画",
      "斜切网点",
      "漫画翻页",
      "高能反转",
      "Cutroom原生",
      "comic",
      "halftone"
    ],
    "scenes": [
      "开场钩子",
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适合热血转折、情绪钩子与剧情反转；保留斜切分格、粗黑描边与半调网点，把各格画面改成当前冲突与揭晓节拍。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/styles/comic-cel-and-cinematic.md#CC1"
  },
  {
    "id": "CC2",
    "name": "12帧手绘线条沸腾",
    "series": "CR",
    "category": "英雄漫画与电影景深",
    "desc": "赛璐珞硬边双色阴影与固定种子12fps顶点微抖Line Boil。",
    "fit": "温暖手作、人物故事、独立动画感",
    "tags": [
      "手绘动画",
      "12帧线沸腾",
      "手作温暖",
      "独立动画",
      "Cutroom原生",
      "cel",
      "line boil"
    ],
    "scenes": [
      "角色与叙事",
      "情绪与氛围"
    ],
    "useHint": "适合温暖人物故事与独立手作感旁白；参考其 12fps 限帧重绘抖动轮廓与柔和纸底，强化情绪亲近感。",
    "palette": [
      "rgb(250 246 238)",
      "rgb(24 24 27)",
      "rgb(232 93 63)"
    ],
    "ref": "references/styles/comic-cel-and-cinematic.md#CC2"
  },
  {
    "id": "CC3",
    "name": "一点透视雨夜倒影",
    "series": "CR",
    "category": "英雄漫画与电影景深",
    "desc": "无描边一点透视、指数大气雾衰减与雨打湿地面波纹倒影。",
    "fit": "赛博城市、电影感开场、夜色氛围",
    "tags": [
      "电影景深",
      "雨夜倒影",
      "一点透视",
      "赛博氛围",
      "Cutroom原生",
      "cyberpunk",
      "noir",
      "rain"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围",
      "转场与镜头"
    ],
    "useHint": "适合赛博城市、科技悬疑开场与夜色氛围空镜；保留一点透视纵深与青橙霓虹湿路倒影，将远景主标改为当前片题。",
    "palette": [
      "rgb(13 36 48)",
      "rgb(24 66 84)",
      "rgb(255 140 66)"
    ],
    "ref": "references/styles/comic-cel-and-cinematic.md#CC3"
  },
  {
    "id": "UI1",
    "name": "2.5D倾斜实景窗口光标",
    "series": "CR",
    "category": "2.5D界面与丝滑录屏",
    "desc": "精建2.5D透视产品局部UI、自然曲线光标点击波纹与实时状态联动。",
    "fit": "SaaS演示、表格数据、软件教程",
    "tags": [
      "2.5D界面",
      "实景窗口",
      "光标点击",
      "软件教程",
      "Cutroom原生",
      "software demo",
      "ui"
    ],
    "scenes": [
      "代码与界面",
      "概念讲解"
    ],
    "useHint": "适合 SaaS/产品功能演示与交互流程拆解；参考其 2.5D 倾斜窗体与真实光标点击反馈，把窗口控件改写为目标软件界面。",
    "palette": [
      "rgb(20 22 27)",
      "rgb(250 250 250)",
      "rgb(20 154 88)"
    ],
    "ref": "references/styles/live-ui-product.md#UI1"
  },
  {
    "id": "UI2",
    "name": "终端到画布MCP信号弧",
    "series": "CR",
    "category": "2.5D界面与丝滑录屏",
    "desc": "左侧终端逐字输入指令发射growPath弧线直击右侧应用灵动岛。",
    "fit": "CLI/MCP/Coding Agent协作演示",
    "tags": [
      "终端命令行",
      "MCP信号弧",
      "代码演示",
      "Agent协作",
      "Cutroom原生",
      "terminal",
      "coding",
      "cli"
    ],
    "scenes": [
      "代码与界面",
      "流程与时间线"
    ],
    "useHint": "适合 CLI、MCP、代码与 Agent 协作链路演示；保留左侧终端命令输出与发光信号弧流向右侧画布的因果连线。",
    "palette": [
      "rgb(18 20 26)",
      "rgb(244 241 234)",
      "rgb(20 154 88)"
    ],
    "ref": "references/styles/live-ui-product.md#UI2"
  },
  {
    "id": "UI3",
    "name": "零红框实录丝滑推拉变焦",
    "series": "CR",
    "category": "2.5D界面与丝滑录屏",
    "desc": "彻底去除错位红框遮罩，用边缘防漏黑sampleCam平滑推近关联控件。",
    "fit": "桌面/手机真实录屏保姆级教程",
    "tags": [
      "丝滑录屏",
      "推拉变焦",
      "零红框",
      "操作教程",
      "Cutroom原生",
      "screencast",
      "zoom"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适合真实桌面/手机录屏保姆级教程；严禁叠红框遮罩，参考其边缘钳制 `sampleCam` 丝滑推拉与停留节拍配合 cameraClips。",
    "palette": [
      "rgb(20 22 27)",
      "rgb(244 241 234)",
      "rgb(79 93 255)"
    ],
    "ref": "references/styles/live-ui-product.md#UI3"
  },
  {
    "id": "DT1",
    "name": "等宽遥测与实体图表",
    "series": "CR",
    "category": "精密遥测与几何演化",
    "desc": "tabular-nums零抖动计数、真实比例生长柱状图与实体数据堆叠。",
    "fit": "跑分对比、价格回血账单、FinOps",
    "tags": [
      "数据图表",
      "柱状图",
      "等宽遥测",
      "性能对比",
      "Cutroom原生",
      "bar chart",
      "benchmark",
      "comparison"
    ],
    "scenes": [
      "数据对比",
      "概念讲解"
    ],
    "useHint": "适合跑分对比、增长柱状图与价格账单分析；参考其建筑感高对比坐标系、实体柱体依次生长与等宽数字定格，替换真实数据。",
    "palette": [
      "rgb(17 19 22)",
      "rgb(242 244 247)",
      "rgb(20 154 88)"
    ],
    "ref": "references/styles/data-telemetry.md#DT1"
  },
  {
    "id": "DT2",
    "name": "空间航线与流场地图",
    "series": "CR",
    "category": "精密遥测与几何演化",
    "desc": "地标锚定优先、growPath航线生长与固定种子确定性矢量流场。",
    "fit": "全球架构、区域路线、历史迁徙",
    "tags": [
      "空间地图",
      "航线流场",
      "全球架构",
      "流量分布",
      "Cutroom原生",
      "map",
      "flow",
      "route"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线"
    ],
    "useHint": "适合全球架构、区域路线、迁徙与流量分布讲解；保留经纬底图、发光贝塞尔弧线与节点点亮顺序，替换为真实起止点。",
    "palette": [
      "rgb(15 23 42)",
      "rgb(226 232 240)",
      "rgb(56 189 248)"
    ],
    "ref": "references/styles/data-telemetry.md#DT2"
  },
  {
    "id": "DT3",
    "name": "3B1B几何演化与声波地形",
    "series": "CR",
    "category": "精密遥测与几何演化",
    "desc": "基向量连续线性插值形变、公式项滑移与31柱3D铝条声波夹取。",
    "fit": "数学算法原理、音频降噪与口播剪辑",
    "tags": [
      "3Blue1Brown",
      "几何演化",
      "数学曲线",
      "声波地形",
      "Cutroom原生",
      "math",
      "geometry",
      "waveform"
    ],
    "scenes": [
      "概念讲解",
      "数据对比"
    ],
    "useHint": "适合数学/AI 算法原理推导与音频波形变化演示；参考其连续几何插值变形与坐标原点锁定，让真实样本演变为结论曲线。",
    "palette": [
      "rgb(13 17 23)",
      "rgb(244 241 234)",
      "rgb(96 165 250)"
    ],
    "ref": "references/styles/data-telemetry.md#DT3"
  },
  {
    "id": "KT1",
    "name": "双年展杂志严选版式",
    "series": "CR",
    "category": "瑞士字效与画报版式",
    "desc": "羊皮纸+太阳黄+靛蓝214px大衬线网格与瑞士高反差画报排版。",
    "fit": "片头大标题、高端专题封面幕",
    "tags": [
      "瑞士排版",
      "杂志封面",
      "极简大标题",
      "高对比网格",
      "Cutroom原生",
      "minimalist",
      "kinetic typography",
      "editorial"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适合片头大标题、专题封面幕与章节主视觉；保留严格瑞士网格、2-3 色高反差杂志色板与巨幅无衬线字阶，替换核心标题。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/styles/kinetic-typography.md#KT1"
  },
  {
    "id": "KT2",
    "name": "重音快切与机械翻牌",
    "series": "CR",
    "category": "瑞士字效与画报版式",
    "desc": "口播重音硬切词卡（防频闪）与博朗机械翻牌数字定格。",
    "fit": "高能开场钩子、核心数据冲击",
    "tags": [
      "重音快切",
      "机械翻牌",
      "倒计时",
      "高能开场",
      "Cutroom原生",
      "kinetic",
      "countdown",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "数据对比"
    ],
    "useHint": "适合前 3 秒高能钩子、关键数字冲击与节拍快切；参考其随重音落拍的机械翻牌与切屏节奏，替换核心词与数字。",
    "palette": [
      "rgb(19 20 24)",
      "rgb(244 241 234)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/kinetic-typography.md#KT2"
  },
  {
    "id": "KT3",
    "name": "1080p与390px字号保底",
    "series": "CR",
    "category": "瑞士字效与画报版式",
    "desc": "严格48px标题/28px正文底线与右上角标避让排版体系。",
    "fit": "全平台横竖屏防糊字质检标准",
    "tags": [
      "字号保底",
      "手机端清晰",
      "排版规范",
      "防糊字",
      "Cutroom原生",
      "typography",
      "mobile safe"
    ],
    "scenes": [
      "字效与金句",
      "概念讲解"
    ],
    "useHint": "适合需要强信息密度的横竖屏字效与排版校验参考；确保 1080p 正文 >=28px、留足底部字幕安全区。",
    "palette": [
      "rgb(250 250 250)",
      "rgb(22 23 26)",
      "rgb(92 96 106)"
    ],
    "ref": "references/styles/kinetic-typography.md#KT3"
  },
  {
    "id": "TC1",
    "name": "离屏纸纹与孔版错位印刷",
    "series": "CR",
    "category": "触感拼贴与多层灯箱",
    "desc": "手撕纸边投影、12fps确定性定格节奏与2-3px双色油墨套印错位。",
    "fit": "深度档案、历史故事、独立杂志感",
    "tags": [
      "触感拼贴",
      "纸纹颗粒",
      "孔版印刷",
      "档案杂志",
      "Cutroom原生",
      "collage",
      "risograph"
    ],
    "scenes": [
      "情绪与氛围",
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适合深度档案、历史调查与独立刊物叙事；保留离屏缓存纸纹与双色错位套印质感，替换核心剪报与标题。",
    "palette": [
      "rgb(239 231 214)",
      "rgb(30 32 36)",
      "rgb(217 72 59)"
    ],
    "ref": "references/styles/tactile-collage-material.md#TC1"
  },
  {
    "id": "TC2",
    "name": "Z轴多层折纸视差灯箱",
    "series": "CR",
    "category": "触感拼贴与多层灯箱",
    "desc": "前中后景Z平面视差穿行、折页立起与唯一平视阅读焦平面。",
    "fit": "多层结构揭秘、调查时间线穿梭",
    "tags": [
      "多层灯箱",
      "Z轴视差",
      "折纸景深",
      "结构揭秘",
      "Cutroom原生",
      "parallax",
      "lightbox"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适合多层结构揭秘与时间线纵深穿梭；参考其前中后景 Z 轴错层投影与连续推进机位，逐层揭开核心证据。",
    "palette": [
      "rgb(243 236 224)",
      "rgb(35 38 46)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/tactile-collage-material.md#TC2"
  },
  {
    "id": "TC3",
    "name": "克制点阵雷达与双曝光",
    "series": "CR",
    "category": "触感拼贴与多层灯箱",
    "desc": "1-bit有序抖动纹理、定向雷达扫描波与高反差人物双曝光。",
    "fit": "安全检测、性能瓶颈定位、纪录片",
    "tags": [
      "点阵雷达",
      "双曝光",
      "安全检测",
      "瓶颈定位",
      "Cutroom原生",
      "radar",
      "diagnostic"
    ],
    "scenes": [
      "数据对比",
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适合安全扫描、性能瓶颈排查与纪实推理镜头；保留克制光学点阵雷达扫掠与精准定位标注，避免炫光滥用。",
    "palette": [
      "rgb(17 19 22)",
      "rgb(244 245 247)",
      "rgb(20 154 88)"
    ],
    "ref": "references/styles/tactile-collage-material.md#TC3"
  },
  {
    "id": "M3D1",
    "name": "CSS 3D活体啮合机械台",
    "series": "CR",
    "category": "活体机械与真3D长廊",
    "desc": "机械抬杆闸门、电动双开气闸、真6面旋转沙盒魔方、液压压板与三齿轮。",
    "fit": "多条命令/规则/系统机制可视化",
    "tags": [
      "3D机械",
      "啮合装置",
      "系统机制",
      "Cutroom原生",
      "3D/WebGL",
      "mechanical",
      "apparatus"
    ],
    "scenes": [
      "机械与3D",
      "概念讲解"
    ],
    "useHint": "适合多条规则、协议或底层系统机制的物理隐喻可视化；参考其 cm.webgl 啮合机械部件联动与状态灯反馈改写因果机构。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(27 29 36)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/mechanical-3d-objects.md#M3D1"
  },
  {
    "id": "M3D2",
    "name": "Three.js PBR连续飞行长廊",
    "series": "CR",
    "category": "活体机械与真3D长廊",
    "desc": "离线cm.webgl原生Three.js PBR材质雕塑长廊+镜头不停飞行+3D投影标注钉。",
    "fit": "多章节5分钟+重头科普/权益拆解长片",
    "tags": [
      "3D长廊",
      "PBR材质",
      "连续飞行镜头",
      "重头科普",
      "Cutroom原生",
      "3D/WebGL",
      "gallery",
      "flythrough"
    ],
    "scenes": [
      "机械与3D",
      "开场钩子",
      "转场与镜头"
    ],
    "useHint": "适合多章节长片主舞台与一镜到底展品串联；参考其 cm.webgl Three.js PBR 飞行机位与 `view.project` 锐利标注锚点。",
    "palette": [
      "rgb(239 236 228)",
      "rgb(27 29 36)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/mechanical-3d-objects.md#M3D2"
  },
  {
    "id": "M3D3",
    "name": "等距爆炸拆解与旋转手机QA",
    "series": "CR",
    "category": "活体机械与真3D长廊",
    "desc": "三层等距轴向拆解+安全线激光卡尺，以及10层钛金属旋转手机与放大镜。",
    "fit": "分层架构讲解、移动端适配展示",
    "tags": [
      "爆炸拆解",
      "等距3D",
      "硬件剖面",
      "手机展示",
      "Cutroom原生",
      "3D/WebGL",
      "teardown",
      "exploded"
    ],
    "scenes": [
      "机械与3D",
      "概念讲解"
    ],
    "useHint": "适合硬件拆解、层级架构剖面与终端设备展示；参考其 cm.webgl 分层拉开与旋转检视机位，清晰呈现每层组件职责。",
    "palette": [
      "rgb(19 20 24)",
      "rgb(229 231 236)",
      "rgb(20 154 88)"
    ],
    "ref": "references/styles/mechanical-3d-objects.md#M3D3"
  },
  {
    "id": "PN1",
    "name": "人像安全小窗stage_pip协同",
    "series": "CR",
    "category": "真人包装与捧哏小人",
    "desc": "保护人脸手势安全区，80%高能2.5D/3D舞台搭配无遮挡人像画中画。",
    "fit": "真人口播讲解、知识博主精剪",
    "tags": [
      "口播包装",
      "画中画",
      "stage_pip",
      "人像安全区",
      "Cutroom原生",
      "talking head",
      "pip"
    ],
    "scenes": [
      "角色与叙事",
      "代码与界面"
    ],
    "useHint": "适合真人出镜口播与动效舞台同框；遵循人像安全小窗避让与主视觉焦点协同，不遮挡人脸与底部字幕。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(22 23 26)",
      "rgb(79 93 255)"
    ],
    "ref": "references/styles/presenter-and-narrative.md#PN1"
  },
  {
    "id": "PN2",
    "name": "8姿态参数化捧哏小人气泡",
    "series": "CR",
    "category": "真人包装与捧哏小人",
    "desc": "抱头/侦探/震惊/顿悟/暴富/拍桌警告8姿态SVG活体小人+安全区吐槽气泡。",
    "fit": "无真人出镜中长干货/避坑吐槽片",
    "tags": [
      "捧哏小人",
      "吐槽气泡",
      "无出镜科普",
      "角色陪伴",
      "Cutroom原生",
      "mascot",
      "explainer"
    ],
    "scenes": [
      "角色与叙事",
      "概念讲解"
    ],
    "useHint": "适合无真人出镜的中长篇避坑/科普视频；参考其多姿态参数化小人与高反差吐槽气泡，停靠在字幕安全线以上增强节奏。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(24 25 30)",
      "rgb(200 53 14)"
    ],
    "ref": "references/styles/presenter-and-narrative.md#PN2"
  },
  {
    "id": "PN3",
    "name": "纪实档案与环绕景深群像",
    "series": "CR",
    "category": "真人包装与捧哏小人",
    "desc": "四段式纪录片起承转合与前后分层不穿模轨道环绕人物群像。",
    "fit": "行业趋势综述、群像故事与收尾升华",
    "tags": [
      "纪实档案",
      "环绕景深",
      "群像展示",
      "历史叙事",
      "Cutroom原生",
      "archive",
      "crowd"
    ],
    "scenes": [
      "角色与叙事",
      "情绪与氛围",
      "流程与时间线"
    ],
    "useHint": "适合多人物/多案例群像盘点与纪实专题；参考其环绕景深层级排布与防裁切镜头调度，依次聚焦核心主体。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(232 76 30)"
    ],
    "ref": "references/styles/presenter-and-narrative.md#PN3"
  },
  {
    "id": "A1",
    "name": "字雨",
    "series": "AG",
    "category": "A 字",
    "desc": "话像雨一样落下来，越积越多。",
    "fit": "被说教、重复的话、压力",
    "tags": [
      "字雨",
      "落下",
      "堆积",
      "字",
      "字效与金句",
      "代码样片",
      "motion demo",
      "代码与界面"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/字效与金句（被说教、重复的话、压力）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#A1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#A1"
  },
  {
    "id": "A2",
    "name": "光标打字",
    "series": "AG",
    "category": "A 字",
    "desc": "黑底一个光标，一字一字打，打了又删。",
    "fit": "说不出口的话、心里的独白",
    "tags": [
      "打字",
      "光标",
      "删掉",
      "字",
      "代码与界面",
      "字效与金句",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/字效与金句（说不出口的话、心里的独白）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#A2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#A2"
  },
  {
    "id": "A3",
    "name": "大字冲击",
    "series": "AG",
    "category": "A 字",
    "desc": "一个词一个词砸进画面，跟着节拍。",
    "fit": "情绪爆发、金句、MV 副歌",
    "tags": [
      "大字",
      "砸下来",
      "跟节拍",
      "字",
      "字效与金句",
      "情绪与氛围",
      "动态字效",
      "kinetic typography"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（情绪爆发、金句、MV 副歌）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#A3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#A3"
  },
  {
    "id": "A4",
    "name": "字的隧道",
    "series": "AG",
    "category": "A 字",
    "desc": "字排成一圈一圈，镜头往里钻。",
    "fit": "想不通、越想越深",
    "tags": [
      "隧道",
      "旋转",
      "往里钻",
      "字",
      "字效与金句",
      "转场与镜头",
      "镜头运动",
      "camera"
    ],
    "scenes": [
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于字效与金句/转场与镜头（想不通、越想越深）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#A4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#A4"
  },
  {
    "id": "A5",
    "name": "字散了再聚",
    "series": "AG",
    "category": "A 字",
    "desc": "一句话散成粒子，聚成另一句话。",
    "fit": "转念、换一种理解",
    "tags": [
      "散开",
      "聚成",
      "变成",
      "字",
      "字效与金句",
      "粒子动效",
      "particle",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/字效与金句（转念、换一种理解）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#A5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#A5"
  },
  {
    "id": "B1",
    "name": "流动的丝线",
    "series": "AG",
    "category": "B 粒子",
    "desc": "无数细线跟着看不见的风流动。",
    "fit": "思绪、情绪在流、平静下来",
    "tags": [
      "流动",
      "丝线",
      "风",
      "粒子",
      "情绪与氛围",
      "粒子动效",
      "particle",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（思绪、情绪在流、平静下来）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#B1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B1"
  },
  {
    "id": "B2",
    "name": "萤火光尘",
    "series": "AG",
    "category": "B 粒子",
    "desc": "暖色光点慢慢往上飘，有远有近。",
    "fit": "温暖、回忆、找回光",
    "tags": [
      "萤火",
      "光尘",
      "暖",
      "粒子",
      "概念讲解",
      "情绪与氛围",
      "粒子动效",
      "particle"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（温暖、回忆、找回光）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#B2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B2"
  },
  {
    "id": "B3",
    "name": "粒子聚形",
    "series": "AG",
    "category": "B 粒子",
    "desc": "粒子聚成心、房子、人，再散开。",
    "fit": "讲具体的东西：家、关系、一个人",
    "tags": [
      "聚成",
      "形状",
      "散开",
      "粒子",
      "概念讲解",
      "情绪与氛围",
      "粒子动效",
      "particle"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（讲具体的东西：家、关系、一个人）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#B3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B3"
  },
  {
    "id": "B4",
    "name": "星空连线",
    "series": "AG",
    "category": "B 粒子",
    "desc": "点和点连成网，中间那颗暖的是你。",
    "fit": "人和人的关系、联结、孤独",
    "tags": [
      "星座",
      "连线",
      "网",
      "粒子",
      "概念讲解",
      "情绪与氛围",
      "粒子动效",
      "particle"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（人和人的关系、联结、孤独）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#B4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B4"
  },
  {
    "id": "B5",
    "name": "呼吸的圆",
    "series": "AG",
    "category": "B 粒子",
    "desc": "一团粒子跟着呼吸胀大、缩小。",
    "fit": "安抚、慢下来、冥想",
    "tags": [
      "呼吸",
      "胀缩",
      "慢",
      "粒子",
      "概念讲解",
      "情绪与氛围",
      "粒子动效",
      "particle"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（安抚、慢下来、冥想）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#B5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B5"
  },
  {
    "id": "C1",
    "name": "水墨晕开",
    "series": "AG",
    "category": "C 线与墨",
    "desc": "墨在宣纸上一团一团晕开。",
    "fit": "中国感、回忆、哀伤",
    "tags": [
      "水墨",
      "晕开",
      "宣纸",
      "线与墨",
      "东方国风",
      "ink wash",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "代码与界面",
      "东方国风"
    ],
    "useHint": "适用于代码与界面/东方国风（中国感、回忆、哀伤）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#C1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#C1"
  },
  {
    "id": "C2",
    "name": "一笔画",
    "series": "AG",
    "category": "C 线与墨",
    "desc": "一根线慢慢画出山、太阳和一个小人。",
    "fit": "讲一个人、一件事的轮廓",
    "tags": [
      "一笔画",
      "线描",
      "生长",
      "连续线描",
      "线与墨",
      "角色与叙事",
      "线条形变",
      "morph"
    ],
    "scenes": [
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适用于转场与镜头/角色与叙事（讲一个人、一件事的轮廓）（属「连续线描」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#C2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#C2"
  },
  {
    "id": "C3",
    "name": "心里的等高线",
    "series": "AG",
    "category": "C 线与墨",
    "desc": "像地图上的等高线，一直在起伏。",
    "fit": "情绪起伏、心里的地形",
    "tags": [
      "等高线",
      "地形",
      "起伏",
      "线与墨",
      "数据对比",
      "情绪与氛围",
      "地图路线",
      "map"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于数据对比/流程与时间线（情绪起伏、心里的地形）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#C3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#C3"
  },
  {
    "id": "C4",
    "name": "涟漪",
    "series": "AG",
    "category": "C 线与墨",
    "desc": "一滴落下，一圈圈荡开。",
    "fit": "一句话的影响、余波",
    "tags": [
      "涟漪",
      "水滴",
      "扩散",
      "线与墨",
      "概念讲解",
      "情绪与氛围",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（一句话的影响、余波）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#C4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#C4"
  },
  {
    "id": "D1",
    "name": "雨窗",
    "series": "AG",
    "category": "D 光与天气",
    "desc": "玻璃上的雨滴，后面是虚化的夜灯。",
    "fit": "等待、夜里、想念",
    "tags": [
      "雨窗",
      "夜",
      "虚化灯光",
      "光与天气",
      "机械与3D",
      "高端质感",
      "glass",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "机械与3D"
    ],
    "useHint": "适用于代码与界面/机械与3D（等待、夜里、想念）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#D1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#D1"
  },
  {
    "id": "D2",
    "name": "窗光与尘",
    "series": "AG",
    "category": "D 光与天气",
    "desc": "一束光从窗照进来，灰尘在光里飘。",
    "fit": "安静、时间、老房子",
    "tags": [
      "窗光",
      "灰尘",
      "光束",
      "光与天气",
      "概念讲解",
      "情绪与氛围",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（安静、时间、老房子）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#D2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#D2"
  },
  {
    "id": "D3",
    "name": "雪与火星",
    "series": "AG",
    "category": "D 光与天气",
    "desc": "雪往下落，几点火星往上飘。",
    "fit": "告别、结束、冷里的一点热",
    "tags": [
      "雪",
      "火星",
      "往上飘",
      "光与天气",
      "概念讲解",
      "情绪与氛围",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（告别、结束、冷里的一点热）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#D3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#D3"
  },
  {
    "id": "D4",
    "name": "天亮",
    "series": "AG",
    "category": "D 光与天气",
    "desc": "天从深蓝慢慢变暖，太阳升起来。",
    "fit": "结尾、希望、重新开始",
    "tags": [
      "日出",
      "渐变",
      "天亮",
      "光与天气",
      "概念讲解",
      "情绪与氛围",
      "代码样片",
      "motion demo"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（结尾、希望、重新开始）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#D4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#D4"
  },
  {
    "id": "E1",
    "name": "极简几何",
    "series": "AG",
    "category": "E 图形与纸",
    "desc": "圆、方、半圆在纯色上滚、落、长出来。",
    "fit": "把复杂的事讲清楚",
    "tags": [
      "几何",
      "扁平",
      "色块",
      "图形与纸",
      "概念讲解",
      "情绪与氛围",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（把复杂的事讲清楚）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#E1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#E1"
  },
  {
    "id": "E2",
    "name": "剪纸层叠",
    "series": "AG",
    "category": "E 图形与纸",
    "desc": "一层层纸片有阴影，前快后慢地移动。",
    "fit": "童年、故事、温柔的段落",
    "tags": [
      "剪纸",
      "纸片",
      "层叠",
      "分层剪纸",
      "图形与纸",
      "东方国风",
      "角色与叙事",
      "papercut"
    ],
    "scenes": [
      "东方国风",
      "角色与叙事"
    ],
    "useHint": "适用于东方国风/角色与叙事（童年、故事、温柔的段落）（属「分层剪纸」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#E2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#E2"
  },
  {
    "id": "E3",
    "name": "字符画",
    "series": "AG",
    "category": "E 图形与纸",
    "desc": "画面全是字符拼成的，像老电脑屏幕。",
    "fit": "科技、冷、记忆碎片",
    "tags": [
      "字符画",
      "终端",
      "像素",
      "图形与纸",
      "代码与界面",
      "字效与金句",
      "角色与叙事",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句",
      "角色与叙事"
    ],
    "useHint": "适用于代码与界面/字效与金句（科技、冷、记忆碎片）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#E3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#E3"
  },
  {
    "id": "F1",
    "name": "图表生长",
    "series": "AG",
    "category": "F 讲解",
    "desc": "柱子一根根长出来，数字跳动，再连成线。",
    "fit": "讲数据、研究结论",
    "tags": [
      "图表生长",
      "柱状图",
      "折线图",
      "数据可视化",
      "bar chart",
      "data growth"
    ],
    "scenes": [
      "数据对比",
      "概念讲解"
    ],
    "useHint": "适合指标增长、业绩与性能数据展示；参考其坐标轴先行、数据柱/线平滑生长与终值定格节奏，填入真实数值与单位。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#F1"
  },
  {
    "id": "F2",
    "name": "关系图",
    "series": "AG",
    "category": "F 讲解",
    "desc": "人和人之间的箭头一条条画出来，箭头上写着那句话。",
    "fit": "家里的关系、因果",
    "tags": [
      "节点",
      "箭头",
      "关系图",
      "讲解",
      "概念讲解",
      "知识科普",
      "explainer",
      "代码样片"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（家里的关系、因果）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#F2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#F2"
  },
  {
    "id": "F3",
    "name": "分屏对比",
    "series": "AG",
    "category": "F 讲解",
    "desc": "左边以前，右边现在，中间一条线。",
    "fit": "以前和现在、父母和孩子",
    "tags": [
      "分屏对比",
      "双栏PK",
      "方案对照",
      "优缺点对比",
      "split screen",
      "comparison"
    ],
    "scenes": [
      "数据对比",
      "概念讲解"
    ],
    "useHint": "适合两套方案、前后效果或竞品参数同屏对比；保留左右强反差分区与逐项高亮对照，清晰突出胜负关键点。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#F3"
  },
  {
    "id": "G1",
    "name": "老胶片",
    "series": "AG",
    "category": "G 质感",
    "desc": "颗粒、闪烁、划痕、边上的漏光。",
    "fit": "回忆、旧时光、整片的统一质感",
    "tags": [
      "胶片",
      "颗粒",
      "漏光",
      "质感",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（回忆、旧时光、整片的统一质感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#G1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#G1"
  },
  {
    "id": "G2",
    "name": "信号故障",
    "series": "AG",
    "category": "G 质感",
    "desc": "画面错位、颜色分离，突然闪一下。",
    "fit": "崩溃、混乱、话被打断",
    "tags": [
      "故障",
      "错位",
      "干扰",
      "质感",
      "转场与镜头",
      "故障风",
      "glitch",
      "代码样片"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适用于代码与界面/转场与镜头（崩溃、混乱、话被打断）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#G2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#G2"
  },
  {
    "id": "B6",
    "name": "光速穿梭·爆炸·重聚",
    "series": "AG",
    "category": "B 粒子",
    "desc": "一镜到底3D隧道光速加速、连闯5环焦距顶推、急刹吸聚爆炸并重聚为标题字。",
    "fit": "高燃片头、科技发布、一镜到底震撼转场",
    "tags": [
      "一镜到底",
      "光速穿梭",
      "空间隧道",
      "镜头推进",
      "one-take",
      "tunnel",
      "transition"
    ],
    "scenes": [
      "转场与镜头",
      "开场钩子"
    ],
    "useHint": "适合高能开场穿梭或大跨度章节衔接；保留连续 `camZ` 纵深飞越与速度线拉伸，将沿途停靠节点替换为当前章节主题。",
    "palette": [
      "rgb(11 16 32)",
      "rgb(125 249 255)",
      "rgb(255 213 154)"
    ],
    "ref": "references/catalog/series-ag.md#B6"
  },
  {
    "id": "M1",
    "name": "白板手绘讲解",
    "series": "M",
    "category": "讲解类",
    "desc": "白底，一只手（或一支笔）一边讲一边画，线条先画出来再上色。",
    "fit": "讲概念、讲原理的段落。比如\"大语言模型是大脑，Harness 是手脚\"。",
    "tags": [
      "白板手绘",
      "马克笔讲解",
      "逐步画图",
      "科普教学",
      "whiteboard",
      "explainer",
      "handdrawn"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线"
    ],
    "useHint": "适合零基础概念与机制拆解；保留白板暖底、黑红双色马克笔逐步描线与笔尖跟随节奏，将演示图形替换为当前原理图。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M1"
  },
  {
    "id": "M2",
    "name": "纸感手写笔记",
    "series": "M",
    "category": "讲解类",
    "desc": "米白纸面，马克笔批注一笔一笔画出来，手写字，大号粗体标题字，偶尔整个画面\"啪\"一下切到深色。",
    "fit": "列要点、讲方法、\"你可以这样做\"的段落。",
    "tags": [
      "手账笔记",
      "讲解类",
      "概念讲解",
      "字效与金句",
      "notebook",
      "几何图形",
      "geometric",
      "线条形变"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/字效与金句（列要点、讲方法、\"你可以这样做\"的段落）（属「手账笔记」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M2"
  },
  {
    "id": "M18",
    "name": "数学/科学讲解（3Blue1Brown 那种）",
    "series": "M",
    "category": "讲解类",
    "desc": "深色背景，公式和图形一点点变形、推导，讲得很清楚。",
    "fit": "感知科普线，讲原理、讲数据。",
    "tags": [
      "数学讲解",
      "3Blue1Brown",
      "几何变形",
      "公式推演",
      "科学科普",
      "math",
      "3b1b",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "数据对比"
    ],
    "useHint": "适合算法、物理与数学原理深度科普；参考其深邃黑板/几何连续变形与坐标映射，用动态图形讲透因果而非静态列公式。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M18"
  },
  {
    "id": "M19",
    "name": "零基础科普",
    "series": "M",
    "category": "讲解类",
    "desc": "不限画风，重点是讲法：从生活里的例子讲起，一步步讲到专业词。",
    "fit": "感知科普线的整期，或者感受线里\"先说清楚 X 是什么\"那一段。",
    "tags": [
      "讲解类",
      "概念讲解",
      "知识科普",
      "explainer",
      "动态讲解"
    ],
    "scenes": [
      "概念讲解"
    ],
    "useHint": "适用于概念讲解（感知科普线的整期，或者感受线里\"先说清楚 X 是什么\"那一段）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M19 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M19"
  },
  {
    "id": "M20",
    "name": "时间线/历史",
    "series": "M",
    "category": "讲解类",
    "desc": "一条时间轴往前走，每个节点弹出一件事。",
    "fit": "\"这三个月我是怎么走过来的\"、\"AI 是怎么发展到今天的\"。",
    "tags": [
      "时间线",
      "历史演变",
      "年代脉络",
      "发展史",
      "timeline",
      "history"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适合技术演进史、事件发展脉络与里程碑盘点；保留横向/纵深时间轴推进与关键年份节点放大定格，替换真实年代事件。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M20"
  },
  {
    "id": "M21",
    "name": "原理拆解（它是怎么工作的）",
    "series": "M",
    "category": "讲解类",
    "desc": "把一个东西拆开，一步一步演示里面怎么运转。",
    "fit": "抓公告那个例子（定时、抓取、筛选、总结、提醒），讲\"它到底是怎么做到的\"。",
    "tags": [
      "原理拆解",
      "结构分解",
      "工作机制",
      "科普",
      "mechanism",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "机械与3D",
      "流程与时间线"
    ],
    "useHint": "适合解释“它是怎么工作的”技术/商业机制；保留先整体后拆解、逐级亮起因果路径的演示节奏。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M21"
  },
  {
    "id": "M22",
    "name": "配方式步骤",
    "series": "M",
    "category": "讲解类",
    "desc": "像做鸡尾酒教程，从空杯子开始，每加一样东西就标出名字和分量，最后成品。",
    "fit": "\"你只要这几步就能做出一个小工具\"这种教学段落。",
    "tags": [
      "讲解类",
      "概念讲解",
      "流程与时间线",
      "字效与金句",
      "几何图形",
      "geometric",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于概念讲解/流程与时间线（\"你只要这几步就能做出一个小工具\"这种教学段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M22 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M22"
  },
  {
    "id": "M23",
    "name": "五幕讲解（万能讲解模板）",
    "series": "M",
    "category": "讲解类",
    "desc": "五个画面讲完一件事。",
    "fit": "一期科普的骨架，或者感受线里讲一个工具的段落。",
    "tags": [
      "讲解类",
      "概念讲解",
      "知识科普",
      "explainer",
      "动态讲解"
    ],
    "scenes": [
      "概念讲解"
    ],
    "useHint": "适用于概念讲解（一期科普的骨架，或者感受线里讲一个工具的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M23 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M23"
  },
  {
    "id": "M24",
    "name": "四段式发布片",
    "series": "M",
    "category": "讲解类",
    "desc": "大环境、痛点、解决办法、好处，四段，最后 logo 动画收尾。",
    "fit": "介绍一个新工具、一个 skill 的段落。",
    "tags": [
      "讲解类",
      "开场钩子",
      "概念讲解",
      "知识科普",
      "explainer",
      "片头开场",
      "opener",
      "动态讲解"
    ],
    "scenes": [
      "开场钩子",
      "概念讲解"
    ],
    "useHint": "适用于开场钩子/概念讲解（介绍一个新工具、一个 skill 的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M24 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M24"
  },
  {
    "id": "M8",
    "name": "口播 + 逐字字幕",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "白底，一种字体，字幕跟着说话一个词一个词打出来，配真实的图片，镜头慢慢漂。",
    "fit": "全片的主线。有人讲解、口播的片子，字幕必须对上。",
    "tags": [
      "情绪与氛围",
      "概念讲解",
      "字效与金句",
      "转场与镜头",
      "镜头运动",
      "camera",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/字效与金句（全片的主线。有人讲解、口播的片子，字幕必须对上）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M8"
  },
  {
    "id": "M9",
    "name": "情绪弧线：混乱、掌控、清晰",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "全片一条弧线。开头画面乱，中间慢慢理顺，最后干干净净落在一句话上。转场靠同一个形状变过去，不硬切。",
    "fit": "整期的结构。",
    "tags": [
      "情绪与氛围",
      "转场与镜头",
      "节奏转场",
      "transition",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/转场与镜头（整期的结构）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M9"
  },
  {
    "id": "M10",
    "name": "把一个抽象概念、一种情绪做成画面",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "没有具体的人和物，用形状、文字、颜色的变化表现一种感觉。",
    "fit": "讲恐惧、焦虑、不安、\"想太多\"这种情绪的段落。",
    "tags": [
      "情绪与氛围",
      "字效与金句",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/字效与金句（讲恐惧、焦虑、不安、\"想太多\"这种情绪的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M10"
  },
  {
    "id": "M11",
    "name": "人生循环",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "同一个人从小到老，最后无缝接回开头。",
    "fit": "\"学无止境\"、\"一直在学\"这种讲长时间的段落。",
    "tags": [
      "情绪与氛围",
      "动态讲解",
      "explainer",
      "2D动效",
      "motion",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（\"学无止境\"、\"一直在学\"这种讲长时间的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M11"
  },
  {
    "id": "M12",
    "name": "剪纸皮影",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "纸剪的剪影在光后面演戏，配轻轻的声音。",
    "fit": "讲\"家\"、讲回忆、讲温暖的段落。竖屏很合适。",
    "tags": [
      "皮影戏",
      "情绪与氛围",
      "东方国风",
      "剪纸",
      "papercut",
      "shadow puppet",
      "动态讲解",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（讲\"家\"、讲回忆、讲温暖的段落。竖屏很合适）（属「皮影戏」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M12"
  },
  {
    "id": "M13",
    "name": "手绘定格，第一人称",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "手绘的、一帧一帧有点抖的定格动画，画面里的东西自己开口说话。",
    "fit": "让一个东西替你说话。比如让\"那个抓公告的小工具\"自己介绍自己。",
    "tags": [
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "黏土定格",
      "clay",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（让一个东西替你说话。比如让\"那个抓公告的小工具\"自己介绍自己）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M13"
  },
  {
    "id": "M27",
    "name": "无对白短片，声音讲一半",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "没有台词，全靠画面和声音讲故事。",
    "fit": "片头、片尾，或者两段之间的过渡小片段。",
    "tags": [
      "情绪与氛围",
      "开场钩子",
      "角色与叙事",
      "电影美学",
      "cinematic",
      "片头开场",
      "opener",
      "动态讲解"
    ],
    "scenes": [
      "开场钩子",
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/概念讲解（片头、片尾，或者两段之间的过渡小片段）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M27 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M27"
  },
  {
    "id": "M28",
    "name": "对称暖色的电影感空镜",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "画面左右对称，粉嫩暖色，像一个精致的小舞台。比如火车窗外四季流过，桌上一杯咖啡。",
    "fit": "讲时间流逝、讲停下来想一想的段落。比如\"停播这段时间\"。",
    "tags": [
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（讲时间流逝、讲停下来想一想的段落。比如\"停播这段时间\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M28 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M28"
  },
  {
    "id": "M29",
    "name": "日落天空的 3D 空镜加一句话",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "3D 场景，日落、紫色的云、海面反光，镜头慢慢飞，画面上写一句短话。",
    "fit": "情绪最高的那一句话，比如\"现在不就是最好的时候吗\"。",
    "tags": [
      "3D/WebGL",
      "情绪与氛围",
      "转场与镜头",
      "机械与3D",
      "镜头运动",
      "camera",
      "动态讲解",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/转场与镜头（情绪最高的那一句话，比如\"现在不就是最好的时候吗\"）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#M29 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M29"
  },
  {
    "id": "M30",
    "name": "东方意境",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "古典诗词里的画面，比如月夜、江水、楼阁，可以配可交互的网页。",
    "fit": "讲心境、讲文化的段落，也适合做片头。",
    "tags": [
      "情绪与氛围",
      "开场钩子",
      "几何图形",
      "geometric",
      "电影美学",
      "cinematic",
      "片头开场",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/情绪与氛围（讲心境、讲文化的段落，也适合做片头）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M30 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M30"
  },
  {
    "id": "M31",
    "name": "粘土定格 MV",
    "series": "M",
    "category": "情绪与氛围",
    "desc": "粘土小人一帧一帧动，手作感很强。",
    "fit": "轻松、好玩的段落；你自己的歌也可以做成这种 MV。",
    "tags": [
      "黏土定格",
      "情绪与氛围",
      "角色与叙事",
      "clay",
      "角色卡通",
      "character",
      "动态讲解",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（轻松、好玩的段落；你自己的歌也可以做成这种 MV）（属「黏土定格」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M31 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M31"
  },
  {
    "id": "M3",
    "name": "文字建筑（口播金句专用）",
    "series": "M",
    "category": "文字和金句类",
    "desc": "只用文字。每个词有一个\"结构上的角色\"：有的是梁，有的是柱子，有的是地板。前面的词搭起来，最后一句话\"站\"在前面搭好的东西上。",
    "fit": "结尾金句\"学习，相信自己\"。全片最值得做的一段。",
    "tags": [
      "文字和金句类",
      "字效与金句",
      "角色与叙事",
      "动态字效",
      "kinetic typography",
      "角色卡通",
      "character",
      "动态讲解"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/字效与金句（结尾金句\"学习，相信自己\"。全片最值得做的一段）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M3"
  },
  {
    "id": "M25",
    "name": "歌词卡点",
    "series": "M",
    "category": "文字和金句类",
    "desc": "歌词跟着人声和节拍一个字一个字跳出来。",
    "fit": "你自己的歌，或者片子里有一段唱的部分。",
    "tags": [
      "歌词卡点",
      "逐字重音",
      "节奏字幕",
      "高能金句",
      "kinetic typography",
      "beat sync"
    ],
    "scenes": [
      "字效与金句",
      "开场钩子"
    ],
    "useHint": "适合强节拍金句、片头态度宣言与鼓点卡点段落；参考其逐字落拍放大与留白对比，紧贴口播重音时间点。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M25"
  },
  {
    "id": "M36",
    "name": "破框",
    "series": "M",
    "category": "文字和金句类",
    "desc": "一张海报里的东西冲出了海报的边框。",
    "fit": "\"跳出原来的想法\"、\"不再觉得跟我没关系\"这种转折。",
    "tags": [
      "文字和金句类",
      "开场钩子",
      "字效与金句",
      "动态字效",
      "kinetic typography",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "开场钩子",
      "概念讲解",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/概念讲解（\"跳出原来的想法\"、\"不再觉得跟我没关系\"这种转折）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M36 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M36"
  },
  {
    "id": "M4",
    "name": "一个元素串全片",
    "series": "M",
    "category": "结构与镜头",
    "desc": "一个小东西（一个橙色圆点、一个白球）贯穿所有场景：它先是开关，再变成字母上的点，再变成曲线，再变成一个图形，最后回到结尾。",
    "fit": "混搭风格时的\"线\"。比如可以用一个小圆点代表\"公告\"、代表\"想法\"，从头跟到尾。",
    "tags": [
      "结构与镜头",
      "字效与金句",
      "转场与镜头",
      "几何图形",
      "geometric",
      "镜头运动",
      "camera",
      "动态讲解"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/字效与金句（混搭风格时的\"线\"。比如可以用一个小圆点代表\"公告\"、代表\"想法\"，从头跟到尾）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M4"
  },
  {
    "id": "M5",
    "name": "一镜到底",
    "series": "M",
    "category": "结构与镜头",
    "desc": "从头到尾不切镜头，每个场景都是从上一个场景里\"长\"出来的。",
    "fit": "讲变化的段落，比如\"以前要自己推，现在坐进去它自己走\"，一个画面变到另一个画面。",
    "tags": [
      "结构与镜头",
      "转场与镜头",
      "镜头运动",
      "camera",
      "节奏转场",
      "transition",
      "动态讲解",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（讲变化的段落，比如\"以前要自己推，现在坐进去它自己走\"，一个画面变到另一个画面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M5"
  },
  {
    "id": "M33",
    "name": "从一个点拉远到宇宙",
    "series": "M",
    "category": "结构与镜头",
    "desc": "黑屏上一个点，慢慢展开成画面，再一直拉远，整个桌面变成太空里的一个点，再推进到另一个画面。",
    "fit": "讲尺度、讲\"从一个小工具到一个系统\"。",
    "tags": [
      "结构与镜头",
      "转场与镜头",
      "镜头运动",
      "camera",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（讲尺度、讲\"从一个小工具到一个系统\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M33 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M33"
  },
  {
    "id": "M38",
    "name": "一个形状变到底",
    "series": "M",
    "category": "结构与镜头",
    "desc": "同一个形状不停变：按钮、加载圈、播放器、滑块、开关……每次变都是鼠标真的点了一下。",
    "fit": "一口气列很多例子的段落，比如\"整理表格、写周报、批量改文件、做自媒体\"。",
    "tags": [
      "形状接力",
      "结构与镜头",
      "转场与镜头",
      "镜头运动",
      "camera",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（一口气列很多例子的段落，比如\"整理表格、写周报、批量改文件、做自媒体\"）（属「形状接力」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M38 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M38"
  },
  {
    "id": "M37",
    "name": "Logo 慢慢拼出来（片头片尾）",
    "series": "M",
    "category": "结构与镜头",
    "desc": "碎片慢慢聚拢，拼成 logo。",
    "fit": "每期的片头或片尾，做一次以后反复用。",
    "tags": [
      "结构与镜头",
      "开场钩子",
      "转场与镜头",
      "电影美学",
      "cinematic",
      "镜头运动",
      "camera",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/转场与镜头（每期的片头或片尾，做一次以后反复用）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M37 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M37"
  },
  {
    "id": "M6",
    "name": "苹果发布会风",
    "series": "M",
    "category": "节奏和快剪类",
    "desc": "柔和、白、亮蓝、玻璃质感，镜头从不停在静止画面上切。",
    "fit": "展示工具、展示界面的段落。",
    "tags": [
      "节奏和快剪类",
      "开场钩子",
      "代码与界面",
      "转场与镜头",
      "界面演示",
      "software ui",
      "高端质感",
      "glass"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/代码与界面（展示工具、展示界面的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M6"
  },
  {
    "id": "M7",
    "name": "极简卡点",
    "series": "M",
    "category": "节奏和快剪类",
    "desc": "一个镜头只讲一件事，大量留白，只用一个强调色，每一刀都在重拍上。",
    "fit": "节奏快的段落，比如\"你每天要整理的表格、你每周要写的周报……\"。",
    "tags": [
      "节奏和快剪类",
      "转场与镜头",
      "镜头运动",
      "camera",
      "节奏转场",
      "transition",
      "动态讲解",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（节奏快的段落，比如\"你每天要整理的表格、你每周要写的周报……\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M7"
  },
  {
    "id": "M32",
    "name": "竖屏快节奏 POV",
    "series": "M",
    "category": "节奏和快剪类",
    "desc": "竖屏，节奏很快、很碎，第一人称视角，动作和音效都很满。",
    "fit": "竖屏版的开头 3 秒，抓住人。",
    "tags": [
      "节奏和快剪类",
      "转场与镜头",
      "节奏转场",
      "transition",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（竖屏版的开头 3 秒，抓住人）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M32 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M32"
  },
  {
    "id": "M34",
    "name": "新闻快讯盘点",
    "series": "M",
    "category": "节奏和快剪类",
    "desc": "像新闻节目一样，一条一条过，每条点出看点。",
    "fit": "以后做\"这周 AI 圈有什么新东西\"这种盘点。",
    "tags": [
      "节奏和快剪类",
      "转场与镜头",
      "节奏转场",
      "transition",
      "动态讲解",
      "explainer",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（以后做\"这周 AI 圈有什么新东西\"这种盘点）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M34 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M34"
  },
  {
    "id": "M14",
    "name": "像素视差跑道",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "多层像素场景随奔跑错速滚动",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "像素视差跑道",
      "概念讲解",
      "转场与镜头",
      "角色与叙事",
      "像素风",
      "pixel",
      "节奏转场"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M14 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M14"
  },
  {
    "id": "M15",
    "name": "狭缝扫描",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "移动物体在连续时间切片中拉成长带",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "狭缝扫描",
      "概念讲解",
      "转场与镜头",
      "节奏转场",
      "transition",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M15"
  },
  {
    "id": "M16",
    "name": "磁性翻点屏",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "双面圆片按列翻转形成图案",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "磁性翻点屏",
      "概念讲解",
      "转场与镜头",
      "几何图形",
      "geometric",
      "节奏转场",
      "transition"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M16 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M16"
  },
  {
    "id": "M17",
    "name": "焦散折射",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "波纹折射把交错光纹投射到纸面",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "焦散折射",
      "概念讲解",
      "转场与镜头",
      "节奏转场",
      "transition",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M17 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M17"
  },
  {
    "id": "M26",
    "name": "节拍切片",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "声音瞬态触发切片错时复位",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "节拍切片",
      "概念讲解",
      "转场与镜头",
      "节奏转场",
      "transition",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M26 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M26"
  },
  {
    "id": "M35",
    "name": "时差摄影",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "同一角色沿时间轨迹重叠再合一",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "时差摄影",
      "概念讲解",
      "转场与镜头",
      "角色与叙事",
      "角色卡通",
      "character",
      "节奏转场"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M35 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M35"
  },
  {
    "id": "M39",
    "name": "投影接力",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "同一物体从一块投影平面传到下一块",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "投影接力",
      "概念讲解",
      "转场与镜头",
      "节奏转场",
      "transition",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M39 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M39"
  },
  {
    "id": "M40",
    "name": "反向剖切",
    "series": "M",
    "category": "Cutroom 原创补充",
    "desc": "扫描面依次还原立体内部结构",
    "fit": "动态讲解与转场",
    "tags": [
      "原创",
      "反向剖切",
      "概念讲解",
      "转场与镜头",
      "机械与3D",
      "节奏转场",
      "transition",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "机械与3D"
    ],
    "useHint": "适用于概念讲解/转场与镜头（动态讲解与转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#M40 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(251 250 247)",
      "rgb(27 27 27)",
      "rgb(229 67 43)"
    ],
    "ref": "references/catalog/series-m.md#M40"
  },
  {
    "id": "K1",
    "name": "扁平矢量",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "线条粗细一致，平涂没有阴影，颜色干净明亮",
    "fit": "扁平矢量角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "扁平矢量",
      "角色形象与IP",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（扁平矢量角色出镜、个人IP形象与轻松科普演绎）（属「扁平矢量」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K1"
  },
  {
    "id": "K2",
    "name": "Q 版",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "大头小身子，短手短脚，大眼睛，颜色软",
    "fit": "Q 版角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration",
      "概念讲解",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（Q 版角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K2"
  },
  {
    "id": "K3",
    "name": "卡哇伊",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "圆滚滚，豆豆眼，小嘴巴，粉嫩色",
    "fit": "卡哇伊角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "角色与叙事",
      "几何图形",
      "geometric",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（卡哇伊角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K3"
  },
  {
    "id": "K4",
    "name": "极简线条小人",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "几根线就是一个人，背景空",
    "fit": "极简线条小人角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration",
      "概念讲解",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（极简线条小人角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K4"
  },
  {
    "id": "K5",
    "name": "孟菲斯扁平人",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "大公司宣传图里那种手脚很长的扁平小人",
    "fit": "孟菲斯扁平人角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration",
      "概念讲解",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（孟菲斯扁平人角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K5"
  },
  {
    "id": "K6",
    "name": "清线漫画",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "线条均匀，平涂，像《丁丁历险记》",
    "fit": "清线漫画角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "角色与叙事",
      "漫画风",
      "comic",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（清线漫画角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K6"
  },
  {
    "id": "K7",
    "name": "日式动画",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "大眼睛，头发有造型，线条干净，镜头感强",
    "fit": "日式动画角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "角色形象与IP",
      "转场与镜头",
      "角色与叙事",
      "镜头运动",
      "camera",
      "角色卡通",
      "character",
      "卡通画风"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/转场与镜头（日式动画角色出镜、个人IP形象与轻松科普演绎）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K7"
  },
  {
    "id": "K8",
    "name": "绘本",
    "series": "K",
    "category": "角色形象与IP",
    "desc": "形状软，有纸的纹理，暖色",
    "fit": "绘本角色出镜、个人IP形象与轻松科普演绎",
    "tags": [
      "暖纸绘本",
      "角色形象与IP",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration",
      "概念讲解"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（绘本角色出镜、个人IP形象与轻松科普演绎）（属「暖纸绘本」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K8"
  },
  {
    "id": "K9",
    "name": "涂鸦",
    "series": "K",
    "category": "画面风格",
    "desc": "线条松、歪，能看见草稿线",
    "fit": "讲\"以前的我\"、自嘲",
    "tags": [
      "画面风格",
      "角色与叙事",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（讲\"以前的我\"、自嘲）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K9"
  },
  {
    "id": "K10",
    "name": "粉笔黑板",
    "series": "K",
    "category": "画面风格",
    "desc": "黑底彩色粉笔，手绘的温度",
    "fit": "讲道理、科普",
    "tags": [
      "画面风格",
      "概念讲解",
      "手绘质感",
      "handdrawn",
      "知识科普",
      "explainer",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（讲道理、科普）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K10"
  },
  {
    "id": "K11",
    "name": "手账笔记",
    "series": "K",
    "category": "画面风格",
    "desc": "像学生笔记，有勾画、有便利贴",
    "fit": "列方法、列步骤",
    "tags": [
      "手账笔记",
      "画面风格",
      "流程与时间线",
      "notebook",
      "几何图形",
      "geometric",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/角色与叙事（列方法、列步骤）（属「手账笔记」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K11"
  },
  {
    "id": "K12",
    "name": "报纸四格",
    "series": "K",
    "category": "画面风格",
    "desc": "黑白线条，几格讲一个小笑话",
    "fit": "轻松的小段子",
    "tags": [
      "画面风格",
      "字效与金句",
      "情绪与氛围",
      "杂志排版",
      "editorial",
      "电影美学",
      "cinematic",
      "卡通画风"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（轻松的小段子）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K12"
  },
  {
    "id": "K13",
    "name": "美漫网点",
    "series": "K",
    "category": "画面风格",
    "desc": "粗线条，网点，速度线，对比强",
    "fit": "讲\"卖课的人\"这种带点讽刺的段落",
    "tags": [
      "画面风格",
      "数据对比",
      "漫画风",
      "comic",
      "对比分屏",
      "comparison",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "数据对比",
      "角色与叙事"
    ],
    "useHint": "适用于数据对比/角色与叙事（讲\"卖课的人\"这种带点讽刺的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K13"
  },
  {
    "id": "K14",
    "name": "波普",
    "series": "K",
    "category": "画面风格",
    "desc": "粗线，圆点，对话框，红黄蓝",
    "fit": "抓眼球的转折",
    "tags": [
      "画面风格",
      "角色与叙事",
      "几何图形",
      "geometric",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（抓眼球的转折）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K14 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K14"
  },
  {
    "id": "K15",
    "name": "橡皮管 1930",
    "series": "K",
    "category": "画面风格",
    "desc": "手脚像橡皮管，饼形眼睛，黑白或旧色",
    "fit": "复古、好玩",
    "tags": [
      "橡皮管动画",
      "画面风格",
      "情绪与氛围",
      "角色与叙事",
      "电影美学",
      "cinematic",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（复古、好玩）（属「橡皮管动画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K15"
  },
  {
    "id": "K16",
    "name": "中世纪现代",
    "series": "K",
    "category": "画面风格",
    "desc": "几何、平、颜色少而大胆，像 50 年代广告",
    "fit": "有设计感的讲解",
    "tags": [
      "画面风格",
      "概念讲解",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线"
    ],
    "useHint": "适用于概念讲解/流程与时间线（有设计感的讲解）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K16 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K16"
  },
  {
    "id": "K17",
    "name": "几何",
    "series": "K",
    "category": "画面风格",
    "desc": "用圆、方、三角拼出来",
    "fit": "讲结构、讲系统",
    "tags": [
      "画面风格",
      "角色与叙事",
      "几何图形",
      "geometric",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（讲结构、讲系统）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K17 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K17"
  },
  {
    "id": "K18",
    "name": "水彩",
    "series": "K",
    "category": "画面风格",
    "desc": "边缘晕开，纸纹，颜色淡",
    "fit": "讲情绪、讲回忆",
    "tags": [
      "水彩晕染",
      "画面风格",
      "情绪与氛围",
      "watercolor",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（讲情绪、讲回忆）（属「水彩晕染」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K18 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K18"
  },
  {
    "id": "K19",
    "name": "厚涂",
    "series": "K",
    "category": "画面风格",
    "desc": "能看见笔触，层次丰富",
    "fit": "情绪高的画面",
    "tags": [
      "厚涂油画",
      "画面风格",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（情绪高的画面）（属「厚涂油画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K19 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K19"
  },
  {
    "id": "K20",
    "name": "剪纸",
    "series": "K",
    "category": "画面风格",
    "desc": "一层层纸片，边缘看得见，有一点阴影",
    "fit": "讲故事",
    "tags": [
      "分层剪纸",
      "画面风格",
      "东方国风",
      "角色与叙事",
      "剪纸",
      "papercut",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "东方国风",
      "角色与叙事"
    ],
    "useHint": "适用于东方国风/角色与叙事（讲故事）（属「分层剪纸」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K20 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K20"
  },
  {
    "id": "K21",
    "name": "手工纸艺",
    "series": "K",
    "category": "画面风格",
    "desc": "手作、纸工艺的质感",
    "fit": "温暖的科普",
    "tags": [
      "画面风格",
      "概念讲解",
      "知识科普",
      "explainer",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（温暖的科普）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K21 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K21"
  },
  {
    "id": "K22",
    "name": "折纸",
    "series": "K",
    "category": "画面风格",
    "desc": "折出来的纸",
    "fit": "讲变化、讲\"折叠\"",
    "tags": [
      "画面风格",
      "角色与叙事",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（讲变化、讲\"折叠\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K22 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K22"
  },
  {
    "id": "K23",
    "name": "拼贴",
    "series": "K",
    "category": "画面风格",
    "desc": "撕边、照片、混材料",
    "fit": "讲很多东西混在一起的段落",
    "tags": [
      "拼贴剪报",
      "画面风格",
      "角色与叙事",
      "拼贴档案",
      "collage",
      "卡通画风",
      "illustration",
      "流程与时间线"
    ],
    "scenes": [
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/角色与叙事（讲很多东西混在一起的段落）（属「拼贴剪报」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K23 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K23"
  },
  {
    "id": "K24",
    "name": "粘土",
    "series": "K",
    "category": "画面风格",
    "desc": "手指印，手作纹理，圆润",
    "fit": "轻松好玩",
    "tags": [
      "黏土定格",
      "画面风格",
      "角色与叙事",
      "clay",
      "几何图形",
      "geometric",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（轻松好玩）（属「黏土定格」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K24 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K24"
  },
  {
    "id": "K25",
    "name": "皮克斯式 3D",
    "series": "K",
    "category": "画面风格",
    "desc": "比例夸张、大眼睛、圆润、质感好",
    "fit": "角色高光时刻",
    "tags": [
      "3D/WebGL",
      "画面风格",
      "数据对比",
      "机械与3D",
      "角色与叙事",
      "几何图形",
      "geometric",
      "角色卡通"
    ],
    "scenes": [
      "数据对比",
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于数据对比/机械与3D（角色高光时刻）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#K25 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K25"
  },
  {
    "id": "K26",
    "name": "卡通渲染 3D",
    "series": "K",
    "category": "画面风格",
    "desc": "3D 模型但阴影是硬边，有黑描边",
    "fit": "想要 3D 但要卡通感",
    "tags": [
      "3D/WebGL",
      "画面风格",
      "机械与3D",
      "角色与叙事",
      "角色卡通",
      "character",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于机械与3D/角色与叙事（想要 3D 但要卡通感）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#K26 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K26"
  },
  {
    "id": "K27",
    "name": "低多边形",
    "series": "K",
    "category": "画面风格",
    "desc": "很少的面拼出来的 3D",
    "fit": "科技感",
    "tags": [
      "3D/WebGL",
      "低多边形",
      "画面风格",
      "机械与3D",
      "low poly",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于机械与3D/角色与叙事（科技感）（属「低多边形」家族）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#K27 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K27"
  },
  {
    "id": "K28",
    "name": "像素",
    "series": "K",
    "category": "画面风格",
    "desc": "方块像素，颜色少",
    "fit": "游戏感、复古",
    "tags": [
      "像素动画",
      "画面风格",
      "情绪与氛围",
      "角色与叙事",
      "像素风",
      "pixel",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（游戏感、复古）（属「像素动画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K28 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K28"
  },
  {
    "id": "K29",
    "name": "蓝图",
    "series": "K",
    "category": "画面风格",
    "desc": "技术图纸，等距视角",
    "fit": "讲工具的结构",
    "tags": [
      "工程蓝图",
      "画面风格",
      "概念讲解",
      "机械与3D",
      "blueprint",
      "等距2.5D",
      "isometric",
      "卡通画风"
    ],
    "scenes": [
      "概念讲解",
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/机械与3D（讲工具的结构）（属「工程蓝图」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K29 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K29"
  },
  {
    "id": "K30",
    "name": "说明书线稿",
    "series": "K",
    "category": "画面风格",
    "desc": "像宜家说明书，极简线条",
    "fit": "讲步骤",
    "tags": [
      "装配说明",
      "画面风格",
      "概念讲解",
      "流程与时间线",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/流程与时间线（讲步骤）（属「装配说明」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K30 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K30"
  },
  {
    "id": "K31",
    "name": "平铺整理",
    "series": "K",
    "category": "画面风格",
    "desc": "东西整整齐齐摆在桌面上，俯拍",
    "fit": "展示\"我的工具箱\"",
    "tags": [
      "画面风格",
      "角色与叙事",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（展示\"我的工具箱\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K31 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K31"
  },
  {
    "id": "K32",
    "name": "积木",
    "series": "K",
    "category": "画面风格",
    "desc": "乐高一样的积木",
    "fit": "讲\"一块块搭起来的系统\"",
    "tags": [
      "积木搭建",
      "画面风格",
      "机械与3D",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于机械与3D/角色与叙事（讲\"一块块搭起来的系统\"）（属「积木搭建」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K32 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K32"
  },
  {
    "id": "K33",
    "name": "地铁图",
    "series": "K",
    "category": "画面风格",
    "desc": "像地铁线路图",
    "fit": "讲流程、讲路线",
    "tags": [
      "地铁线路",
      "画面风格",
      "流程与时间线",
      "地图路线",
      "map",
      "卡通画风",
      "illustration",
      "数据对比"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于数据对比/流程与时间线（讲流程、讲路线）（属「地铁线路」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K33 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K33"
  },
  {
    "id": "K34",
    "name": "赛博霓虹",
    "series": "K",
    "category": "画面风格",
    "desc": "深色底，霓虹光",
    "fit": "讲未来",
    "tags": [
      "画面风格",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（讲未来）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K34 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K34"
  },
  {
    "id": "K35",
    "name": "旧学院风",
    "series": "K",
    "category": "画面风格",
    "desc": "泛黄、棕褐、老书的感觉",
    "fit": "讲历史",
    "tags": [
      "画面风格",
      "流程与时间线",
      "时间轴",
      "timeline",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/角色与叙事（讲历史）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K35 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K35"
  },
  {
    "id": "K36",
    "name": "丝网印刷",
    "series": "K",
    "category": "画面风格",
    "desc": "套色、平涂、有点错位",
    "fit": "有设计感的海报画面",
    "tags": [
      "孔版印刷",
      "画面风格",
      "开场钩子",
      "字效与金句",
      "卡通画风",
      "illustration",
      "角色与叙事"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "角色与叙事"
    ],
    "useHint": "适用于开场钩子/字效与金句（有设计感的海报画面）（属「孔版印刷」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K36 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K36"
  },
  {
    "id": "K37",
    "name": "哥特",
    "series": "K",
    "category": "画面风格",
    "desc": "细长、尖、黑紫暗红",
    "fit": "讲恐惧、讲黑暗面",
    "tags": [
      "画面风格",
      "角色与叙事",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（讲恐惧、讲黑暗面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K37 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K37"
  },
  {
    "id": "K38",
    "name": "情景喜剧",
    "series": "K",
    "category": "画面风格",
    "desc": "像《辛普森一家》，平涂，动作少",
    "fit": "生活小场景",
    "tags": [
      "画面风格",
      "角色与叙事",
      "卡通画风",
      "illustration"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（生活小场景）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#K38 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(255 248 238)",
      "rgb(30 32 40)",
      "rgb(255 107 74)"
    ],
    "ref": "references/catalog/series-k.md#K38"
  },
  {
    "id": "Z1",
    "name": "水墨",
    "series": "Z",
    "category": "中国风",
    "desc": "水墨晕染，留白，竹林 / ink wash, negative space",
    "fit": "水墨国风视觉、文化叙事与诗意转场",
    "tags": [
      "水墨写景",
      "中国风",
      "转场与镜头",
      "东方国风",
      "水墨",
      "ink wash",
      "水彩晕染",
      "watercolor"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（水墨国风视觉、文化叙事与诗意转场）（属「水墨写景」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z1"
  },
  {
    "id": "Z2",
    "name": "工笔",
    "series": "Z",
    "category": "中国风",
    "desc": "细腻笔触，色彩鲜艳，牡丹 / gongbi, fine brushwork",
    "fit": "工笔国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（工笔国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z2"
  },
  {
    "id": "Z3",
    "name": "写意",
    "series": "Z",
    "category": "中国风",
    "desc": "大笔挥洒，意到笔不到 / xieyi, expressive brush",
    "fit": "写意国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（写意国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z3"
  },
  {
    "id": "Z4",
    "name": "山水",
    "series": "Z",
    "category": "中国风",
    "desc": "壮丽山景，流水，古亭 / shan shui, mountains, pavilions",
    "fit": "山水国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "代码与界面",
      "转场与镜头",
      "东方国风",
      "界面演示",
      "software ui",
      "节奏转场",
      "transition"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于代码与界面/转场与镜头（山水国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z4"
  },
  {
    "id": "Z5",
    "name": "剪纸",
    "series": "Z",
    "category": "中国风",
    "desc": "红纸镂空，民间纹样 / Chinese paper cutting",
    "fit": "剪纸国风视觉、文化叙事与诗意转场",
    "tags": [
      "红纸窗花",
      "中国风",
      "转场与镜头",
      "东方国风",
      "剪纸",
      "papercut",
      "节奏转场",
      "transition"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（剪纸国风视觉、文化叙事与诗意转场）（属「红纸窗花」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z5"
  },
  {
    "id": "Z6",
    "name": "年画",
    "series": "Z",
    "category": "中国风",
    "desc": "红灯笼，对联，喜庆 / New Year woodblock print",
    "fit": "年画国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "版画印刷",
      "print",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "字效与金句",
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于字效与金句/转场与镜头（年画国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z6"
  },
  {
    "id": "Z7",
    "name": "皮影",
    "series": "Z",
    "category": "中国风",
    "desc": "镂空剪影，光后面演，关节能动 / shadow puppetry（动起来见 M12）",
    "fit": "皮影国风视觉、文化叙事与诗意转场",
    "tags": [
      "皮影戏",
      "中国风",
      "转场与镜头",
      "东方国风",
      "剪纸",
      "papercut",
      "shadow puppet",
      "节奏转场"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（皮影国风视觉、文化叙事与诗意转场）（属「皮影戏」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z7"
  },
  {
    "id": "Z8",
    "name": "敦煌",
    "series": "Z",
    "category": "中国风",
    "desc": "壁画色，飞天，矿物颜料 / Dunhuang mural",
    "fit": "敦煌国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（敦煌国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z8"
  },
  {
    "id": "Z9",
    "name": "青花",
    "series": "Z",
    "category": "中国风",
    "desc": "白底蓝花，瓷器纹样 / blue and white porcelain",
    "fit": "青花国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（青花国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z9"
  },
  {
    "id": "Z10",
    "name": "木版画",
    "series": "Z",
    "category": "中国风",
    "desc": "木刻线条，套色 / woodblock print",
    "fit": "木版画国风视觉、文化叙事与诗意转场",
    "tags": [
      "木刻版画",
      "中国风",
      "转场与镜头",
      "东方国风",
      "版画印刷",
      "print",
      "节奏转场",
      "transition"
    ],
    "scenes": [
      "字效与金句",
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于字效与金句/转场与镜头（木版画国风视觉、文化叙事与诗意转场）（属「木刻版画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z10"
  },
  {
    "id": "Z11",
    "name": "京剧脸谱",
    "series": "Z",
    "category": "中国风",
    "desc": "脸谱纹样，浓烈色块 / Peking opera mask",
    "fit": "京剧脸谱国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "几何图形",
      "geometric",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（京剧脸谱国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z11"
  },
  {
    "id": "Z12",
    "name": "书法",
    "series": "Z",
    "category": "中国风",
    "desc": "毛笔字一笔笔写出来 / calligraphy stroke animation",
    "fit": "书法国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "字效与金句",
      "转场与镜头",
      "东方国风",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "字效与金句",
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于字效与金句/转场与镜头（书法国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z12"
  },
  {
    "id": "Z13",
    "name": "水墨漫画",
    "series": "Z",
    "category": "中国风",
    "desc": "毛笔线条加水墨晕染的漫画 / ink-brush comic",
    "fit": "水墨漫画国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "角色与叙事",
      "水墨",
      "ink wash",
      "漫画风",
      "comic"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风",
      "角色与叙事"
    ],
    "useHint": "适用于转场与镜头/东方国风（水墨漫画国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z13"
  },
  {
    "id": "Z14",
    "name": "彩铅手绘",
    "series": "Z",
    "category": "中国风",
    "desc": "彩铅排线，纸张纹理 / colored pencil on textured paper",
    "fit": "彩铅手绘国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "转场与镜头",
      "东方国风",
      "手绘质感",
      "handdrawn",
      "节奏转场",
      "transition",
      "chinese"
    ],
    "scenes": [
      "转场与镜头",
      "东方国风"
    ],
    "useHint": "适用于转场与镜头/东方国风（彩铅手绘国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z14 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z14"
  },
  {
    "id": "Z15",
    "name": "温暖水彩科普卡",
    "series": "Z",
    "category": "中国风",
    "desc": "柔和水彩晕染，友好易懂的造型，适合做科普卡片 / warm friendly watercolor educational card",
    "fit": "温暖水彩科普卡国风视觉、文化叙事与诗意转场",
    "tags": [
      "中国风",
      "概念讲解",
      "转场与镜头",
      "情绪与氛围",
      "水彩晕染",
      "watercolor",
      "节奏转场",
      "transition"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/转场与镜头（温暖水彩科普卡国风视觉、文化叙事与诗意转场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#Z15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(241 232 212)",
      "rgb(200 16 46)",
      "rgb(143 11 34)"
    ],
    "ref": "references/catalog/series-z.md#Z15"
  },
  {
    "id": "H1",
    "name": "Biennale Yellow",
    "series": "H",
    "category": "现成版式",
    "desc": "暖羊皮纸底，太阳黄光晕，衬线大标题，靛蓝墨色，细线",
    "fit": "Biennale Yellow杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Biennale Yellow杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H1"
  },
  {
    "id": "H2",
    "name": "BlockFrame",
    "series": "H",
    "category": "现成版式",
    "desc": "新粗野主义，粗黑边框，硬投影，糖果色点缀",
    "fit": "BlockFrame杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（BlockFrame杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H2"
  },
  {
    "id": "H3",
    "name": "Blue Professional",
    "series": "H",
    "category": "现成版式",
    "desc": "羊皮纸底，钴蓝主色，Space Grotesk 标题",
    "fit": "Blue Professional杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Blue Professional杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H3"
  },
  {
    "id": "H4",
    "name": "Bold Poster",
    "series": "H",
    "category": "现成版式",
    "desc": "倾斜的花体大字，奶油底红色强调，杂志封面感",
    "fit": "Bold Poster杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "动态字效",
      "kinetic typography",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Bold Poster杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H4"
  },
  {
    "id": "H5",
    "name": "Broadside",
    "series": "H",
    "category": "现成版式",
    "desc": "工业报纸海报，奶油色配墨色，火橙色点缀",
    "fit": "Broadside杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "机械与3D",
      "工业机械",
      "hardware",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "机械与3D"
    ],
    "useHint": "适用于开场钩子/字效与金句（Broadside杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H5"
  },
  {
    "id": "H6",
    "name": "Capsule",
    "series": "H",
    "category": "现成版式",
    "desc": "胶囊形状，奶油纸，糖果配色，Bodoni 衬线标题",
    "fit": "Capsule杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Capsule杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H6"
  },
  {
    "id": "H7",
    "name": "Cartesian",
    "series": "H",
    "category": "现成版式",
    "desc": "极简留白，暖羊皮纸，墨色标题，灰褐点缀，细线",
    "fit": "Cartesian杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Cartesian杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H7"
  },
  {
    "id": "H8",
    "name": "Cobalt Grid",
    "series": "H",
    "category": "现成版式",
    "desc": "羊皮纸加钴蓝网格，Newsreader 标题",
    "fit": "Cobalt Grid杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Cobalt Grid杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H8"
  },
  {
    "id": "H9",
    "name": "Coral",
    "series": "H",
    "category": "现成版式",
    "desc": "全大写 Bebas Neue 标题，奶油底珊瑚色",
    "fit": "Coral杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Coral杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H9"
  },
  {
    "id": "H10",
    "name": "Creative Mode",
    "series": "H",
    "category": "现成版式",
    "desc": "奶油底，饱和糖果色，Archivo Black 大字",
    "fit": "Creative Mode杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "动态字效",
      "kinetic typography",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Creative Mode杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H10"
  },
  {
    "id": "H11",
    "name": "Daisy Days",
    "series": "H",
    "category": "现成版式",
    "desc": "阳光花园粉彩，3px 炭灰描边，硬投影，圆体字",
    "fit": "Daisy Days杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "几何图形",
      "geometric",
      "杂志排版",
      "editorial",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Daisy Days杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H11"
  },
  {
    "id": "H12",
    "name": "Editorial Forest",
    "series": "H",
    "category": "现成版式",
    "desc": "绿、粉、奶油的杂志配色，衬线标题，细线",
    "fit": "Editorial Forest杂志海报排版、观点开场与章节封面",
    "tags": [
      "现成版式",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "片头开场",
      "opener",
      "layout"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（Editorial Forest杂志海报排版、观点开场与章节封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#H12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(242 233 210)",
      "rgb(246 194 62)",
      "rgb(29 42 104)"
    ],
    "ref": "references/catalog/series-h.md#H12"
  },
  {
    "id": "L1",
    "name": "字幕新闻",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "美国一年死掉 130 万箱蜜蜂，总数却涨了 6%：静音也能看懂的新闻。",
    "fit": "不开声音也能看懂，适合竖屏版",
    "tags": [
      "剪辑与纪实",
      "字效与金句",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "字效与金句"
    ],
    "useHint": "适用于字效与金句（不开声音也能看懂，适合竖屏版）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L1"
  },
  {
    "id": "L2",
    "name": "1920 年代新闻片",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "1926 年报纸说查尔斯顿会跳坏膝盖，福特工人野餐会上的孩子照跳不误。",
    "fit": "讲\"以前\"，怀旧",
    "tags": [
      "剪辑与纪实",
      "字效与金句",
      "情绪与氛围",
      "时间轴",
      "timeline",
      "杂志排版",
      "editorial",
      "复合叙事"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（讲\"以前\"，怀旧）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L2"
  },
  {
    "id": "L3",
    "name": "倒计时分屏",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "阿尔忒弥斯二号发射的最后一分钟，一秒不剪：格子从 1 开到 9，点火合成 1。",
    "fit": "对比、倒计时，比如\"三个月\"",
    "tags": [
      "剪辑与纪实",
      "开场钩子",
      "数据对比",
      "对比分屏",
      "comparison",
      "动态字效",
      "kinetic typography",
      "复合叙事"
    ],
    "scenes": [
      "开场钩子",
      "数据对比",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/数据对比（对比、倒计时，比如\"三个月\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L3"
  },
  {
    "id": "L4",
    "name": "延时摄影交响",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "纽约的一天：延时光河、踩着十六分音符的网格，1899 年和今天并排。",
    "fit": "时间过去、城市节奏",
    "tags": [
      "剪辑与纪实",
      "概念讲解",
      "情绪与氛围",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（时间过去、城市节奏）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L4"
  },
  {
    "id": "L5",
    "name": "视觉调查",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "新闻片、照片、证词和调查报告排上同一条时间轴，五路来源指向一处。",
    "fit": "几个来源对到一条时间线上，科普里讲来龙去脉",
    "tags": [
      "剪辑与纪实",
      "概念讲解",
      "流程与时间线",
      "时间轴",
      "timeline",
      "知识科普",
      "explainer",
      "复合叙事"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线"
    ],
    "useHint": "适用于概念讲解/流程与时间线（几个来源对到一条时间线上，科普里讲来龙去脉）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L5"
  },
  {
    "id": "L6",
    "name": "构成主义蒙太奇",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "帝国大厦的小册子写着建造者，工地实拍和老照片给出答案：每天 2,500 人。",
    "fit": "有力量的号召",
    "tags": [
      "剪辑与纪实",
      "概念讲解",
      "情绪与氛围",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（有力量的号召）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L6"
  },
  {
    "id": "L7",
    "name": "体育战术板",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "半场 0–3，费内巴切 12 分钟连进三球：冻住画面、画线、分屏、射门图。",
    "fit": "定格、画线讲解，拆一个瞬间",
    "tags": [
      "剪辑与纪实",
      "概念讲解",
      "数据对比",
      "黏土定格",
      "clay",
      "对比分屏",
      "comparison",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "数据对比",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/数据对比（定格、画线讲解，拆一个瞬间）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-1.md#L7"
  },
  {
    "id": "L8",
    "name": "电视新闻包装",
    "series": "L",
    "category": "剪辑与纪实",
    "desc": "一周四条 AI 新闻，一整套电视台包装：串联单、标题条、翻牌价格表、规格卡。",
    "fit": "新闻快讯式的开场",
    "tags": [
      "剪辑与纪实",
      "开场钩子",
      "数据对比",
      "字效与金句",
      "动态字效",
      "kinetic typography",
      "片头开场",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "数据对比",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/数据对比（新闻快讯式的开场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L8"
  },
  {
    "id": "L9",
    "name": "卫星地图简报",
    "series": "L",
    "category": "实证影像",
    "desc": "卫星照着地图去找咸海，找到的是沙漠；只有筑了坝的那一块回来了。",
    "fit": "讲地点、范围",
    "tags": [
      "实证影像",
      "数据对比",
      "地图路线",
      "map",
      "复合叙事",
      "visual craft",
      "流程与时间线"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线"
    ],
    "useHint": "适用于数据对比/流程与时间线（讲地点、范围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L9"
  },
  {
    "id": "L10",
    "name": "工程方案比较墙",
    "series": "L",
    "category": "实证影像",
    "desc": "一条河要架桥，四种桥型在一面简报墙上逐个受检，拍板的是桥下要过的船。",
    "fit": "几个方案放在一起比",
    "tags": [
      "实证影像",
      "概念讲解",
      "情绪与氛围",
      "几何图形",
      "geometric",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（几个方案放在一起比）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L10"
  },
  {
    "id": "L11",
    "name": "激光点云扫描",
    "series": "L",
    "category": "实证影像",
    "desc": "激光点云剥掉一片森林的树冠，露出当年农田的石墙：3.4 公里。",
    "fit": "科技感，\"扫一遍\"",
    "tags": [
      "实证影像",
      "概念讲解",
      "情绪与氛围",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（科技感，\"扫一遍\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L11"
  },
  {
    "id": "L12",
    "name": "白模投影",
    "series": "L",
    "category": "实证影像",
    "desc": "投影机把数据一层层刷上鹿特丹白模：从 1940 年的空洞到今天的塔楼。",
    "fit": "把数据投到白色模型上",
    "tags": [
      "3D/WebGL",
      "实证影像",
      "数据对比",
      "机械与3D",
      "数据图表",
      "data chart",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "数据对比",
      "机械与3D"
    ],
    "useHint": "适用于数据对比/机械与3D（把数据投到白色模型上）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#L12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L12"
  },
  {
    "id": "L13",
    "name": "数据实体化",
    "series": "L",
    "category": "实证影像",
    "desc": "十二年风电和太阳能装机叠成实物，绕表盘升成两条螺旋，2021 年太阳能反超。",
    "fit": "数字变成一堆实物",
    "tags": [
      "实证影像",
      "数据对比",
      "字效与金句",
      "数据图表",
      "data chart",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "数据对比",
      "字效与金句"
    ],
    "useHint": "适用于数据对比/字效与金句（数字变成一堆实物）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L13"
  },
  {
    "id": "L14",
    "name": "爆炸图拆解",
    "series": "L",
    "category": "实证影像",
    "desc": "开源键盘的一半在一次环绕中逐层拆开，看到主控再合拢，标上真实尺寸。",
    "fit": "拆开看里面，比如 AI 由哪几部分组成",
    "tags": [
      "爆炸图拆解",
      "零件分解",
      "工业结构",
      "硬件拆解",
      "exploded view",
      "hardware teardown"
    ],
    "scenes": [
      "机械与3D",
      "概念讲解"
    ],
    "useHint": "适合硬件内部构造、分层架构与组件关系讲解；保留中心主体沿轴向匀速分离并带出引线标注的拆解动作。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L14"
  },
  {
    "id": "L15",
    "name": "显微镜故事",
    "series": "L",
    "category": "实证影像",
    "desc": "一镜从肝组织玻片推到单个细胞核，两个圆逐像素数出 2.4 倍的蓝。",
    "fit": "一层层放大，讲眼睛、神经这类感知科普很合适",
    "tags": [
      "实证影像",
      "概念讲解",
      "角色与叙事",
      "像素风",
      "pixel",
      "几何图形",
      "geometric",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/角色与叙事（一层层放大，讲眼睛、神经这类感知科普很合适）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L15"
  },
  {
    "id": "L16",
    "name": "档案灯箱",
    "series": "L",
    "category": "实证影像",
    "desc": "电报说最长飞了 57 秒；放大镜下，莱特兄弟的底片和档案说是 59 秒。",
    "fit": "翻旧资料、回忆",
    "tags": [
      "实证影像",
      "流程与时间线",
      "拼贴档案",
      "collage",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "流程与时间线"
    ],
    "useHint": "适用于流程与时间线（翻旧资料、回忆）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L16 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L16"
  },
  {
    "id": "L17",
    "name": "蜡笔儿童绘本",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "月亮失眠了，小女孩爬上屋顶给它唱摇篮曲。",
    "fit": "温暖、童年、回忆",
    "tags": [
      "手绘与绘画",
      "角色与叙事",
      "手绘质感",
      "handdrawn",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（温暖、童年、回忆）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L17 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-2.md#L17"
  },
  {
    "id": "L18",
    "name": "水彩笔刷",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "跟着降雨从澳洲红色腹地一路画到绿色海岸，一镜到底。",
    "fit": "情绪段，温柔",
    "tags": [
      "水彩晕染",
      "手绘与绘画",
      "转场与镜头",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "watercolor",
      "镜头运动"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（情绪段，温柔）（属「水彩晕染」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L18 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L18"
  },
  {
    "id": "L19",
    "name": "中国水墨",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "侠客踏水过江，一剑断流。",
    "fit": "东方意境，和 Z1、M30 一起看",
    "tags": [
      "水墨写景",
      "手绘与绘画",
      "东方国风",
      "水墨",
      "ink wash",
      "手绘质感",
      "handdrawn",
      "几何图形"
    ],
    "scenes": [
      "东方国风"
    ],
    "useHint": "适用于东方国风（东方意境，和 Z1、M30 一起看）（属「水墨写景」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L19 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L19"
  },
  {
    "id": "L20",
    "name": "油画厚涂",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "灰色雨中广场，第一把红伞撑开，圆舞曲把整个广场刷上颜色。",
    "fit": "浓烈的情绪",
    "tags": [
      "厚涂油画",
      "手绘与绘画",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "油画笔触",
      "oil paint",
      "几何图形"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（浓烈的情绪）（属「厚涂油画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L20 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L20"
  },
  {
    "id": "L21",
    "name": "一笔画",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "一根不离纸的线画完一个人的一生，再把笔交给孩子。",
    "fit": "一条线讲到底，和样片库 C2、M4 一起看",
    "tags": [
      "连续线描",
      "手绘与绘画",
      "概念讲解",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "线条形变",
      "morph"
    ],
    "scenes": [
      "概念讲解",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/转场与镜头（一条线讲到底，和样片库 C2、M4 一起看）（属「连续线描」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L21 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L21"
  },
  {
    "id": "L22",
    "name": "白板讲解",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "手机怎么知道你在哪：GPS、原子钟，和相对论每天多出的 38 微秒。",
    "fit": "讲道理、讲步骤，就是你发来的那条",
    "tags": [
      "白板讲解",
      "手绘与绘画",
      "概念讲解",
      "流程与时间线",
      "whiteboard",
      "手绘质感",
      "handdrawn",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线"
    ],
    "useHint": "适用于概念讲解/流程与时间线（讲道理、讲步骤，就是你发来的那条）（属「白板讲解」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L22 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L22"
  },
  {
    "id": "L23",
    "name": "钢笔淡彩",
    "series": "L",
    "category": "手绘与绘画",
    "desc": "公园只是一张钢笔速写，风把草帽吹到哪里，哪里才有颜色。",
    "fit": "生活记录、城市速写",
    "tags": [
      "手绘与绘画",
      "概念讲解",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（生活记录、城市速写）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L23 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L23"
  },
  {
    "id": "L24",
    "name": "皮影戏",
    "series": "L",
    "category": "东方传统",
    "desc": "十日炙烤大地，后羿张弓射日。",
    "fit": "讲故事，和 M12 一起看",
    "tags": [
      "皮影戏",
      "东方传统",
      "东方国风",
      "角色与叙事",
      "shadow puppet",
      "几何图形",
      "geometric",
      "chinese"
    ],
    "scenes": [
      "东方国风",
      "角色与叙事"
    ],
    "useHint": "适用于东方国风/角色与叙事（讲故事，和 M12 一起看）（属「皮影戏」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L24 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L24"
  },
  {
    "id": "L25",
    "name": "浮世绘",
    "series": "L",
    "category": "东方传统",
    "desc": "旅人走向远山，每个镜头都是一幅版画；巨浪是高潮，结尾是远山与整幅画轴拉远。",
    "fit": "日式、海浪",
    "tags": [
      "东方传统",
      "转场与镜头",
      "版画印刷",
      "print",
      "几何图形",
      "geometric",
      "镜头运动",
      "camera"
    ],
    "scenes": [
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于字效与金句/转场与镜头（日式、海浪）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L25 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L25"
  },
  {
    "id": "L26",
    "name": "红色窗花剪纸",
    "series": "L",
    "category": "东方传统",
    "desc": "除夕年兽进村，小女孩剪出的大窗花照亮全村，把它吓跑。",
    "fit": "年味、中国风",
    "tags": [
      "红纸窗花",
      "东方传统",
      "东方国风",
      "剪纸",
      "papercut",
      "几何图形",
      "geometric",
      "chinese"
    ],
    "scenes": [
      "东方国风"
    ],
    "useHint": "适用于东方国风（年味、中国风）（属「红纸窗花」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L26 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L26"
  },
  {
    "id": "L27",
    "name": "纸雕灯影",
    "series": "L",
    "category": "东方传统",
    "desc": "一枚月饼讲中秋的团圆与思念，纸雕灯箱层层透光。",
    "fit": "一层层透光，温暖",
    "tags": [
      "纸雕灯箱",
      "东方传统",
      "概念讲解",
      "情绪与氛围",
      "拼贴档案",
      "collage",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/流程与时间线（一层层透光，温暖）（属「纸雕灯箱」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L27 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L27"
  },
  {
    "id": "L28",
    "name": "Risograph 丝网印刷",
    "series": "L",
    "category": "印刷与版画",
    "desc": "周日早晨骑车穿过城市：面包店、公园、河边，每到一处加一版油墨，最后三版套印。",
    "fit": "杂志感、潮",
    "tags": [
      "孔版印刷",
      "印刷与版画",
      "字效与金句",
      "版画印刷",
      "print",
      "杂志排版",
      "editorial",
      "复合叙事"
    ],
    "scenes": [
      "字效与金句"
    ],
    "useHint": "适用于字效与金句（杂志感、潮）（属「孔版印刷」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L28 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L28"
  },
  {
    "id": "L29",
    "name": "复古半调案卷",
    "series": "L",
    "category": "印刷与版画",
    "desc": "橘猫胖橘被立案审查：测试重力、凌晨跑酷，最后无罪释放。",
    "fit": "揭秘、档案",
    "tags": [
      "印刷与版画",
      "流程与时间线",
      "字效与金句",
      "情绪与氛围",
      "版画印刷",
      "print",
      "拼贴档案",
      "collage"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（揭秘、档案）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L29 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-3.md#L29"
  },
  {
    "id": "L30",
    "name": "木刻版画",
    "series": "L",
    "category": "印刷与版画",
    "desc": "村子用一整个冬天铸一口钟，钟声第一次响起，雪停了。",
    "fit": "粗犷、有力量",
    "tags": [
      "木刻版画",
      "印刷与版画",
      "字效与金句",
      "东方国风",
      "版画印刷",
      "print",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "字效与金句",
      "东方国风"
    ],
    "useHint": "适用于字效与金句/东方国风（粗犷、有力量）（属「木刻版画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L30 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L30"
  },
  {
    "id": "L31",
    "name": "铜版画",
    "series": "L",
    "category": "印刷与版画",
    "desc": "一张博物志图版自己刻出来：雕刀推开铜版，蜜蜂一线线成形，最后手工水彩上色。",
    "fit": "精细，像老科普书插图",
    "tags": [
      "印刷与版画",
      "概念讲解",
      "字效与金句",
      "情绪与氛围",
      "水彩晕染",
      "watercolor",
      "版画印刷",
      "print"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/字效与金句（精细，像老科普书插图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L31 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L31"
  },
  {
    "id": "L32",
    "name": "丝印旅行海报",
    "series": "L",
    "category": "印刷与版画",
    "desc": "三条步道各一张丝印海报，一色一刮印出来，再沿山脊一镜到底从正午爬到黄昏。",
    "fit": "海报、标题、封面",
    "tags": [
      "印刷与版画",
      "开场钩子",
      "字效与金句",
      "转场与镜头",
      "版画印刷",
      "print",
      "镜头运动",
      "camera"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/字效与金句（海报、标题、封面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L32 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L32"
  },
  {
    "id": "L33",
    "name": "瑞士动态排版",
    "series": "L",
    "category": "图形与排版",
    "desc": "一张音乐会海报按瑞士设计的五条规则自己排版，第五条是只打破一条。",
    "fit": "干净的文字排版",
    "tags": [
      "图形与排版",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/字效与金句（干净的文字排版）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L33 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L33"
  },
  {
    "id": "L34",
    "name": "60s 间谍片头",
    "series": "L",
    "category": "图形与排版",
    "desc": "虚构 1964 年间谍片的片头：追一把被偷的钥匙，几何碎片最后拼成片名。",
    "fit": "片头、悬念",
    "tags": [
      "图形与排版",
      "开场钩子",
      "字效与金句",
      "几何图形",
      "geometric",
      "杂志排版",
      "editorial",
      "电影美学"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（片头、悬念）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L34 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L34"
  },
  {
    "id": "L35",
    "name": "装饰艺术",
    "series": "L",
    "category": "图形与排版",
    "desc": "1930 年的大饭店，门童赶在午夜前把一封信送上顶楼。",
    "fit": "华丽",
    "tags": [
      "图形与排版",
      "字效与金句",
      "杂志排版",
      "editorial",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "字效与金句"
    ],
    "useHint": "适用于字效与金句（华丽）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L35 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L35"
  },
  {
    "id": "L36",
    "name": "蓝图 / 工程制图",
    "series": "L",
    "category": "图形与排版",
    "desc": "发明家的蓝图自己画出一台接云机器，修订云线变成了真的雨云。",
    "fit": "讲原理、讲结构",
    "tags": [
      "工程蓝图",
      "制图线稿",
      "尺寸标注",
      "架构拆解",
      "blueprint",
      "schematic",
      "hardware"
    ],
    "scenes": [
      "概念讲解",
      "机械与3D"
    ],
    "useHint": "适合工程架构、机械/芯片结构与严谨技术拆解；参考其深蓝晒图底色、细白制图网格与逐层勾勒标注。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L36"
  },
  {
    "id": "L37",
    "name": "彩色玻璃窗",
    "series": "L",
    "category": "图形与排版",
    "desc": "阳光从清晨移到黄昏，照到哪一格花窗，哪一格的故事就动起来。",
    "fit": "光、庄重",
    "tags": [
      "图形与排版",
      "字效与金句",
      "机械与3D",
      "角色与叙事",
      "高端质感",
      "glass",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "字效与金句",
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于字效与金句/机械与3D（光、庄重）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L37 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L37"
  },
  {
    "id": "L38",
    "name": "象形运动图形",
    "series": "L",
    "category": "图形与排版",
    "desc": "2026 亚运会 43 个大项，几何象形人卡着节拍快闪。",
    "fit": "小图标卡点，讲步骤、讲数字",
    "tags": [
      "图形与排版",
      "流程与时间线",
      "字效与金句",
      "转场与镜头",
      "几何图形",
      "geometric",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于流程与时间线/字效与金句（小图标卡点，讲步骤、讲数字）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L38 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L38"
  },
  {
    "id": "L39",
    "name": "ASCII / CRT 终端",
    "series": "L",
    "category": "图形与排版",
    "desc": "月球基地的 AI 沉睡 40 年后被唤醒，用字符画出“家”来回复。",
    "fit": "讲代码、讲 AI，和样片库 E3 字符画一起看",
    "tags": [
      "终端显示",
      "图形与排版",
      "代码与界面",
      "字效与金句",
      "代码终端",
      "terminal",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/字效与金句（讲代码、讲 AI，和样片库 E3 字符画一起看）（属「终端显示」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L39 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L39"
  },
  {
    "id": "L40",
    "name": "数据叙事",
    "series": "L",
    "category": "信息与发布",
    "desc": "一百年的夏季气温，图表本身就是故事。",
    "fit": "用图表讲故事",
    "tags": [
      "信息与发布",
      "开场钩子",
      "数据对比",
      "角色与叙事",
      "数据图表",
      "data chart",
      "片头开场",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "数据对比",
      "角色与叙事"
    ],
    "useHint": "适用于开场钩子/数据对比（用图表讲故事）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L40 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L40"
  },
  {
    "id": "L41",
    "name": "等距信息图",
    "series": "L",
    "category": "信息与发布",
    "desc": "一杯咖啡从种植园到你手里的旅程。",
    "fit": "一个小世界、一套流程",
    "tags": [
      "等距信息场景",
      "信息与发布",
      "开场钩子",
      "流程与时间线",
      "机械与3D",
      "等距2.5D",
      "isometric",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "机械与3D"
    ],
    "useHint": "适用于开场钩子/流程与时间线（一个小世界、一套流程）（属「等距信息场景」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L41 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-4.md#L41"
  },
  {
    "id": "L42",
    "name": "暗色科技发布",
    "series": "L",
    "category": "信息与发布",
    "desc": "虚构 app Tidy 的发布片：被埋掉的光标一键把几百个窗口归位。",
    "fit": "发布会感",
    "tags": [
      "暗色科技发布",
      "发布会开场",
      "旗舰亮相",
      "光影聚焦",
      "tech launch",
      "keynote",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "机械与3D",
      "代码与界面"
    ],
    "useHint": "适合科技新品、AI 模型与重大功能发布开场；保留深邃暗场聚光与大字阶主标浮现，把中心视觉聚焦到核心产品。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L42"
  },
  {
    "id": "L43",
    "name": "活体实机录屏",
    "series": "L",
    "category": "信息与发布",
    "desc": "像素小人 Clawd 搬进 Claude 应用，一镜到底演示 Plan 模式和自检。",
    "fit": "录屏加一个动画角色，演示\"我\"怎么用 AI 工具",
    "tags": [
      "信息与发布",
      "开场钩子",
      "代码与界面",
      "转场与镜头",
      "像素风",
      "pixel",
      "界面演示",
      "software ui"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/代码与界面（录屏加一个动画角色，演示\"我\"怎么用 AI 工具）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L43 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L43"
  },
  {
    "id": "L44",
    "name": "科幻全息界面",
    "series": "L",
    "category": "信息与发布",
    "desc": "电助力车被扫描成全息线框，目标框依次锁定电池、电机、刹车。",
    "fit": "未来感",
    "tags": [
      "信息与发布",
      "开场钩子",
      "代码与界面",
      "界面演示",
      "software ui",
      "片头开场",
      "opener",
      "复合叙事"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面"
    ],
    "useHint": "适用于开场钩子/代码与界面（未来感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L44 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L44"
  },
  {
    "id": "L45",
    "name": "1930s 橡皮管卡通",
    "series": "L",
    "category": "卡通与动画",
    "desc": "一只咖啡杯满厨房追一块逃跑的方糖。",
    "fit": "复古卡通、搞笑",
    "tags": [
      "橡皮管动画",
      "卡通与动画",
      "情绪与氛围",
      "角色与叙事",
      "几何图形",
      "geometric",
      "角色卡通",
      "character"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（复古卡通、搞笑）（属「橡皮管动画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L45 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L45"
  },
  {
    "id": "L46",
    "name": "80 年代赛璐璐动画",
    "series": "L",
    "category": "卡通与动画",
    "desc": "快递少女骑车穿过雨后霓虹都市，赶在黎明发射前送到一盘磁带。",
    "fit": "霓虹城市、怀旧",
    "tags": [
      "卡通与动画",
      "情绪与氛围",
      "角色与叙事",
      "赛博霓虹",
      "cyberpunk",
      "时间轴",
      "timeline",
      "角色卡通"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（霓虹城市、怀旧）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L46 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L46"
  },
  {
    "id": "L47",
    "name": "科幻情景喜剧卡通",
    "series": "L",
    "category": "卡通与动画",
    "desc": "厌世天才开传送门只想买杯咖啡，却穿过越来越离谱的平行宇宙。",
    "fit": "轻松搞笑",
    "tags": [
      "卡通与动画",
      "角色与叙事",
      "角色卡通",
      "character",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（轻松搞笑）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L47 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L47"
  },
  {
    "id": "L48",
    "name": "50s 扁平卡通",
    "series": "L",
    "category": "卡通与动画",
    "desc": "用 50 年代教育片的口吻，三步教你装好一台扫地机。",
    "fit": "老科普片的感觉，感知科普很合适",
    "tags": [
      "卡通与动画",
      "概念讲解",
      "角色与叙事",
      "时间轴",
      "timeline",
      "角色卡通",
      "character",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/流程与时间线（老科普片的感觉，感知科普很合适）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L48 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L48"
  },
  {
    "id": "L49",
    "name": "16-bit 像素 RPG",
    "series": "L",
    "category": "游戏",
    "desc": "勇士在最终 Boss 门前存档，存档画面闪回一路冒险。",
    "fit": "学习像打怪升级",
    "tags": [
      "游戏",
      "角色与叙事",
      "像素风",
      "pixel",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（学习像打怪升级）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L49 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L49"
  },
  {
    "id": "L50",
    "name": "HD-2D",
    "series": "L",
    "category": "游戏",
    "desc": "灯塔熄灭，孙女提着最后一簇火穿过夜林、爬上风暴悬崖。",
    "fit": "像素加光影，有电影感",
    "tags": [
      "游戏",
      "情绪与氛围",
      "角色与叙事",
      "像素风",
      "pixel",
      "高端质感",
      "glass",
      "电影美学"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（像素加光影，有电影感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L50 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L50"
  },
  {
    "id": "L51",
    "name": "微游戏快闪",
    "series": "L",
    "category": "游戏",
    "desc": "见习宇航员闯五秒训练营，越来越快，Boss 关亲手降落回地球。",
    "fit": "快节奏，一连串小场景",
    "tags": [
      "游戏",
      "概念讲解",
      "情绪与氛围",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（快节奏，一连串小场景）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L51 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L51"
  },
  {
    "id": "L52",
    "name": "综艺节奏扁平",
    "series": "L",
    "category": "游戏",
    "desc": "把 AI 发展史做成一局节奏游戏，模型踩着拍登场，最后发成绩单。",
    "fit": "综艺感",
    "tags": [
      "游戏",
      "概念讲解",
      "情绪与氛围",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（综艺感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L52 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-5.md#L52"
  },
  {
    "id": "L53",
    "name": "1920s 默片",
    "series": "L",
    "category": "电影与时代",
    "desc": "面包店学徒追一个滚走的面包，最后掰成两半分给饿肚子的小女孩。",
    "fit": "字幕卡、怀旧",
    "tags": [
      "电影与时代",
      "字效与金句",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（字幕卡、怀旧）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L53 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L53"
  },
  {
    "id": "L54",
    "name": "后室 / 新怪谈",
    "series": "L",
    "category": "电影与时代",
    "desc": "新夜班员工拍下入职第一晚：无尽的黄色办公空间，和墙上的员工守则。",
    "fit": "不安、对未知的害怕",
    "tags": [
      "电影与时代",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（不安、对未知的害怕）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L54 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L54"
  },
  {
    "id": "L55",
    "name": "积木玩具",
    "series": "L",
    "category": "材质与 3D",
    "desc": "积木宇航员用零件拼出火箭，飞向积木月亮。",
    "fit": "一块块搭，\"搭自己的系统\"",
    "tags": [
      "3D/WebGL",
      "积木搭建",
      "材质与 3D",
      "机械与3D",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "机械与3D"
    ],
    "useHint": "适用于机械与3D（一块块搭，\"搭自己的系统\"）（属「积木搭建」家族）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#L55 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L55"
  },
  {
    "id": "L56",
    "name": "纸片立体书",
    "series": "L",
    "category": "材质与 3D",
    "desc": "立体书在书桌上打开，小精灵 Pip 在纸片世界冒险，最后跳出书外。",
    "fit": "翻书讲故事",
    "tags": [
      "材质与 3D",
      "机械与3D",
      "角色与叙事",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于机械与3D/角色与叙事（翻书讲故事）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L56 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L56"
  },
  {
    "id": "L57",
    "name": "移轴微缩",
    "series": "L",
    "category": "材质与 3D",
    "desc": "玩具城的早高峰，一切都像模型。",
    "fit": "小人国，俯看日常生活",
    "tags": [
      "材质与 3D",
      "机械与3D",
      "角色与叙事",
      "角色卡通",
      "character",
      "复合叙事",
      "visual craft"
    ],
    "scenes": [
      "机械与3D",
      "角色与叙事"
    ],
    "useHint": "适用于机械与3D/角色与叙事（小人国，俯看日常生活）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#L57 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L57"
  },
  {
    "id": "L58",
    "name": "低多边形等距",
    "series": "L",
    "category": "材质与 3D",
    "desc": "空海里一格格长出小岛和村庄，每放一块响一个音符，直到星空。",
    "fit": "小岛、小世界",
    "tags": [
      "3D/WebGL",
      "低多边形",
      "材质与 3D",
      "机械与3D",
      "low poly",
      "等距2.5D",
      "isometric",
      "复合叙事"
    ],
    "scenes": [
      "机械与3D"
    ],
    "useHint": "适用于机械与3D（小岛、小世界）（属「低多边形」家族）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#L58 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L58"
  },
  {
    "id": "L59",
    "name": "玻璃质感产品",
    "series": "L",
    "category": "材质与 3D",
    "desc": "虚构玻璃耳机 Aura 的开箱与特写。",
    "fit": "高级的产品感",
    "tags": [
      "玻璃质感产品",
      "磨砂折射",
      "高端产品",
      "3D/WebGL",
      "glass",
      "product showcase"
    ],
    "scenes": [
      "开场钩子",
      "机械与3D"
    ],
    "useHint": "适合高端消费电子与精致软件产品亮相；参考其 cm.webgl 玻璃高光与柔和折射材质，突出纯净工业美感。",
    "palette": [
      "rgb(244 241 234)",
      "rgb(28 30 34)",
      "rgb(29 95 167)"
    ],
    "ref": "references/catalog/series-l-6.md#L59"
  },
  {
    "id": "V1",
    "name": "逐帧手绘 / 抖动线条",
    "series": "V",
    "category": "MG动态图形",
    "desc": "手绘感，温暖",
    "fit": "手绘感，温暖",
    "tags": [
      "手绘线沸腾",
      "MG动态图形",
      "概念讲解",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（手绘感，温暖）（属「手绘线沸腾」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V1"
  },
  {
    "id": "V2",
    "name": "等距 2.5D",
    "series": "V",
    "category": "MG动态图形",
    "desc": "一个小世界慢慢长出来",
    "fit": "一个小世界慢慢长出来",
    "tags": [
      "等距信息场景",
      "MG动态图形",
      "机械与3D",
      "等距2.5D",
      "isometric",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "机械与3D"
    ],
    "useHint": "适用于机械与3D（一个小世界慢慢长出来）（属「等距信息场景」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V2"
  },
  {
    "id": "V3",
    "name": "扁平矢量",
    "series": "V",
    "category": "MG动态图形",
    "desc": "扁平的\"我\"（K1）",
    "fit": "扁平的\"我\"（K1）",
    "tags": [
      "扁平矢量",
      "MG动态图形",
      "概念讲解",
      "情绪与氛围",
      "角色卡通",
      "character",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（扁平的\"我\"（K1））（属「扁平矢量」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V3"
  },
  {
    "id": "V4",
    "name": "线条画",
    "series": "V",
    "category": "MG动态图形",
    "desc": "一条线画下去",
    "fit": "一条线画下去",
    "tags": [
      "连续线描",
      "MG动态图形",
      "概念讲解",
      "情绪与氛围",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（一条线画下去）（属「连续线描」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V4"
  },
  {
    "id": "V5",
    "name": "3D 渲染",
    "series": "V",
    "category": "MG动态图形",
    "desc": "柔和的 3D，要装 Blender",
    "fit": "柔和的 3D，要装 Blender",
    "tags": [
      "3D/WebGL",
      "MG动态图形",
      "机械与3D",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "机械与3D"
    ],
    "useHint": "适用于机械与3D（柔和的 3D，要装 Blender）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#V5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V5"
  },
  {
    "id": "V6",
    "name": "形变",
    "series": "V",
    "category": "MG动态图形",
    "desc": "一个形状接连变成 6–8 个有意义的图标，比如咖啡杯→太阳→海上日落→海鸥→纸飞机→定位针→心，和 M38 一起看",
    "fit": "一个形状接连变成 6–8 个有意义的图标，比如咖啡杯→太阳→海上日落→海鸥→纸飞机→定位针→心，和 M38 一起看",
    "tags": [
      "形状接力",
      "MG动态图形",
      "转场与镜头",
      "情绪与氛围",
      "线条形变",
      "morph",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（一个形状接连变成 6–8 个有意义的图标，比如咖啡杯→太阳→海上日落→海鸥→纸飞机→定位针→心，和 M38 一起看）（属「形状接力」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V6"
  },
  {
    "id": "V7",
    "name": "贴纸讲解",
    "series": "V",
    "category": "MG动态图形",
    "desc": "轻松的讲解",
    "fit": "轻松的讲解",
    "tags": [
      "MG动态图形",
      "概念讲解",
      "手账笔记",
      "notebook",
      "知识科普",
      "explainer",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解"
    ],
    "useHint": "适用于概念讲解（轻松的讲解）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V7"
  },
  {
    "id": "V8",
    "name": "赛博朋克界面",
    "series": "V",
    "category": "MG动态图形",
    "desc": "科幻界面",
    "fit": "科幻界面",
    "tags": [
      "MG动态图形",
      "代码与界面",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "界面演示",
      "software ui",
      "MG动效"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（科幻界面）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V8"
  },
  {
    "id": "V9",
    "name": "拼贴 / 剪贴",
    "series": "V",
    "category": "MG动态图形",
    "desc": "剪报、回忆",
    "fit": "剪报、回忆",
    "tags": [
      "拼贴剪报",
      "MG动态图形",
      "概念讲解",
      "情绪与氛围",
      "拼贴档案",
      "collage",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/流程与时间线（剪报、回忆）（属「拼贴剪报」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V9"
  },
  {
    "id": "V10",
    "name": "极光与毛玻璃",
    "series": "V",
    "category": "MG动态图形",
    "desc": "柔和发光，安静的段落",
    "fit": "柔和发光，安静的段落",
    "tags": [
      "MG动态图形",
      "机械与3D",
      "高端质感",
      "glass",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "机械与3D"
    ],
    "useHint": "适用于机械与3D（柔和发光，安静的段落）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V10"
  },
  {
    "id": "V11",
    "name": "包豪斯几何",
    "series": "V",
    "category": "MG动态图形",
    "desc": "几何、设计感",
    "fit": "几何、设计感",
    "tags": [
      "MG动态图形",
      "概念讲解",
      "情绪与氛围",
      "几何图形",
      "geometric",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（几何、设计感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V11"
  },
  {
    "id": "V12",
    "name": "80 年代合成波 / VHS",
    "series": "V",
    "category": "MG动态图形",
    "desc": "复古霓虹、录像带",
    "fit": "复古霓虹、录像带",
    "tags": [
      "MG动态图形",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "时间轴",
      "timeline",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（复古霓虹、录像带）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V12"
  },
  {
    "id": "V13",
    "name": "像素",
    "series": "V",
    "category": "MG动态图形",
    "desc": "回忆、游戏感",
    "fit": "回忆、游戏感",
    "tags": [
      "像素动画",
      "MG动态图形",
      "角色与叙事",
      "像素风",
      "pixel",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "角色与叙事"
    ],
    "useHint": "适用于角色与叙事（回忆、游戏感）（属「像素动画」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V13"
  },
  {
    "id": "V14",
    "name": "液态流动",
    "series": "V",
    "category": "MG动态图形",
    "desc": "柔软的转场、情绪流动",
    "fit": "柔软的转场、情绪流动",
    "tags": [
      "MG动态图形",
      "转场与镜头",
      "情绪与氛围",
      "节奏转场",
      "transition",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（柔软的转场、情绪流动）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V14 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V14"
  },
  {
    "id": "V15",
    "name": "综艺花字",
    "series": "V",
    "category": "MG动态图形",
    "desc": "9:16 竖屏的综艺花字，竖屏版字幕可以参考",
    "fit": "9:16 竖屏的综艺花字，竖屏版字幕可以参考",
    "tags": [
      "MG动态图形",
      "字效与金句",
      "MG动效",
      "motion graphics"
    ],
    "scenes": [
      "字效与金句"
    ],
    "useHint": "适用于字效与金句（9:16 竖屏的综艺花字，竖屏版字幕可以参考）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#V15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(247 245 240)",
      "rgb(22 23 26)",
      "rgb(255 90 54)"
    ],
    "ref": "references/catalog/series-v.md#V15"
  },
  {
    "id": "X1",
    "name": "手绘",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲解、记录",
    "fit": "讲解、记录",
    "tags": [
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "手绘质感",
      "handdrawn",
      "代码终端",
      "terminal",
      "知识科普"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（讲解、记录）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X1"
  },
  {
    "id": "X2",
    "name": "品牌动态图形",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "频道片头",
    "fit": "频道片头",
    "tags": [
      "代码驱动视觉",
      "开场钩子",
      "代码与界面",
      "代码终端",
      "terminal",
      "电影美学",
      "cinematic",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/代码与界面（频道片头）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X2"
  },
  {
    "id": "X3",
    "name": "沙画",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "回忆、情绪，感受讲解很合适",
    "fit": "回忆、情绪，感受讲解很合适",
    "tags": [
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "情绪与氛围",
      "代码终端",
      "terminal",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（回忆、情绪，感受讲解很合适）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X3"
  },
  {
    "id": "X4",
    "name": "歌词 MV",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "金句、配乐段",
    "fit": "金句、配乐段",
    "tags": [
      "歌词卡点",
      "代码驱动视觉",
      "代码与界面",
      "字效与金句",
      "代码终端",
      "terminal",
      "动态字效",
      "kinetic typography"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于代码与界面/字效与金句（金句、配乐段）（属「歌词卡点」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X4"
  },
  {
    "id": "X5",
    "name": "卡点素材剪辑",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "快剪",
    "fit": "快剪",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "转场与镜头",
      "代码终端",
      "terminal",
      "节奏转场",
      "transition",
      "代码视频"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适用于代码与界面/转场与镜头（快剪）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X5"
  },
  {
    "id": "X6",
    "name": "界面形变",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "演示工具",
    "fit": "演示工具",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "转场与镜头",
      "代码终端",
      "terminal",
      "界面演示",
      "software ui",
      "线条形变"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头"
    ],
    "useHint": "适用于代码与界面/转场与镜头（演示工具）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X6"
  },
  {
    "id": "X7",
    "name": "英雄漫画",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "热血、转折",
    "fit": "热血、转折",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "角色与叙事",
      "漫画风",
      "comic",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "代码与界面",
      "角色与叙事"
    ],
    "useHint": "适用于代码与界面/角色与叙事（热血、转折）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X7"
  },
  {
    "id": "X8",
    "name": "手账剪贴本",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "记录这三个月",
    "fit": "记录这三个月",
    "tags": [
      "手账笔记",
      "代码驱动视觉",
      "代码与界面",
      "notebook",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（记录这三个月）（属「手账笔记」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X8"
  },
  {
    "id": "X9",
    "name": "撕纸拼贴",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "回忆、拼凑",
    "fit": "回忆、拼凑",
    "tags": [
      "拼贴剪报",
      "代码驱动视觉",
      "代码与界面",
      "拼贴档案",
      "collage",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "代码与界面",
      "流程与时间线"
    ],
    "useHint": "适用于代码与界面/流程与时间线（回忆、拼凑）（属「拼贴剪报」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X9"
  },
  {
    "id": "X10",
    "name": "粒子",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "氛围",
    "fit": "氛围",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "情绪与氛围",
      "粒子动效",
      "particle",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X10"
  },
  {
    "id": "X11",
    "name": "翻牌显示板",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "机场那种翻牌，适合标题和数字",
    "fit": "机场那种翻牌，适合标题和数字",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "字效与金句",
      "代码终端",
      "terminal",
      "动态字效",
      "kinetic typography",
      "代码视频"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/字效与金句（机场那种翻牌，适合标题和数字）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X11"
  },
  {
    "id": "X12",
    "name": "霓虹灯牌",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "金句",
    "fit": "金句",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "字效与金句",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "代码终端",
      "terminal"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/字效与金句（金句）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X12"
  },
  {
    "id": "X13",
    "name": "16-bit 街机",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "游戏感",
    "fit": "游戏感",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（游戏感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X13"
  },
  {
    "id": "X14",
    "name": "CRT 终端",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲代码、讲 AI",
    "fit": "讲代码、讲 AI",
    "tags": [
      "CRT终端",
      "命令行",
      "代码演示",
      "扫描线",
      "极客复古",
      "terminal",
      "cli",
      "coding"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适合开发者工具、脚本执行与极客风格开场；保留磷光字符逐行回显与克制扫描线，将命令替换为真实执行步骤。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X14"
  },
  {
    "id": "X15",
    "name": "热敏小票",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "清单、\"算一笔账\"",
    "fit": "清单、\"算一笔账\"",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "流程与时间线",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面",
      "流程与时间线"
    ],
    "useHint": "适用于代码与界面/流程与时间线（清单、\"算一笔账\"）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X15"
  },
  {
    "id": "X16",
    "name": "地铁线路图",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲一路怎么走过来的，适合 04 段",
    "fit": "讲一路怎么走过来的，适合 04 段",
    "tags": [
      "地铁线路",
      "代码驱动视觉",
      "代码与界面",
      "流程与时间线",
      "地图路线",
      "map",
      "代码终端",
      "terminal"
    ],
    "scenes": [
      "数据对比",
      "代码与界面",
      "流程与时间线"
    ],
    "useHint": "适用于数据对比/代码与界面（讲一路怎么走过来的，适合 04 段）（属「地铁线路」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X16 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X16"
  },
  {
    "id": "X17",
    "name": "蓝图",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲结构",
    "fit": "讲结构",
    "tags": [
      "工程蓝图",
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "blueprint",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（讲结构）（属「工程蓝图」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X17 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X17"
  },
  {
    "id": "X18",
    "name": "漫画书",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "分格讲故事",
    "fit": "分格讲故事",
    "tags": [
      "漫画翻页",
      "代码驱动视觉",
      "代码与界面",
      "角色与叙事",
      "漫画风",
      "comic",
      "代码终端",
      "terminal"
    ],
    "scenes": [
      "代码与界面",
      "转场与镜头",
      "角色与叙事"
    ],
    "useHint": "适用于代码与界面/转场与镜头（分格讲故事）（属「漫画翻页」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X18 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X18"
  },
  {
    "id": "X19",
    "name": "纪录片",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "认真讲一件事",
    "fit": "认真讲一件事",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（认真讲一件事）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X19 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X19"
  },
  {
    "id": "X20",
    "name": "博物馆展览",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "把东西一件件摆出来讲",
    "fit": "把东西一件件摆出来讲",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（把东西一件件摆出来讲）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X20 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X20"
  },
  {
    "id": "X21",
    "name": "突发新闻",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "快讯开场",
    "fit": "快讯开场",
    "tags": [
      "代码驱动视觉",
      "开场钩子",
      "代码与界面",
      "代码终端",
      "terminal",
      "片头开场",
      "opener",
      "代码视频"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面"
    ],
    "useHint": "适用于开场钩子/代码与界面（快讯开场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X21 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X21"
  },
  {
    "id": "X22",
    "name": "侦探线索板",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "把线索连起来，科普推理",
    "fit": "把线索连起来，科普推理",
    "tags": [
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "代码终端",
      "terminal",
      "知识科普",
      "explainer",
      "代码视频"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（把线索连起来，科普推理）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X22 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X22"
  },
  {
    "id": "X23",
    "name": "绘本",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "温暖地讲故事",
    "fit": "温暖地讲故事",
    "tags": [
      "暖纸绘本",
      "代码驱动视觉",
      "代码与界面",
      "角色与叙事",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面",
      "角色与叙事"
    ],
    "useHint": "适用于代码与界面/角色与叙事（温暖地讲故事）（属「暖纸绘本」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X23 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X23"
  },
  {
    "id": "X24",
    "name": "RPG 任务",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "学习像做任务",
    "fit": "学习像做任务",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（学习像做任务）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X24 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X24"
  },
  {
    "id": "X25",
    "name": "天气预报",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "用天气讲情绪，感受讲解很合适",
    "fit": "用天气讲情绪，感受讲解很合适",
    "tags": [
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "情绪与氛围",
      "代码终端",
      "terminal",
      "知识科普",
      "explainer"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/代码与界面（用天气讲情绪，感受讲解很合适）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X25 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X25"
  },
  {
    "id": "X26",
    "name": "电视购物",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讽刺卖课的，06 段可以试",
    "fit": "讽刺卖课的，06 段可以试",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（讽刺卖课的，06 段可以试）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X26 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X26"
  },
  {
    "id": "X27",
    "name": "体育直播",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "解说感",
    "fit": "解说感",
    "tags": [
      "代码驱动视觉",
      "代码与界面",
      "代码终端",
      "terminal",
      "代码视频",
      "programmatic"
    ],
    "scenes": [
      "代码与界面"
    ],
    "useHint": "适用于代码与界面（解说感）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X27 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X27"
  },
  {
    "id": "X28",
    "name": "组装说明书",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲步骤，宜家说明书那种",
    "fit": "讲步骤，宜家说明书那种",
    "tags": [
      "装配说明",
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "流程与时间线",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "流程与时间线"
    ],
    "useHint": "适用于概念讲解/代码与界面（讲步骤，宜家说明书那种）（属「装配说明」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X28 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X28"
  },
  {
    "id": "X29",
    "name": "白板讲课",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "讲道理",
    "fit": "讲道理",
    "tags": [
      "白板讲解",
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "whiteboard",
      "代码终端",
      "terminal",
      "代码视频"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（讲道理）（属「白板讲解」家族）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X29 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X29"
  },
  {
    "id": "X30",
    "name": "电影预告片",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "下期预告、频道预告，11 段可以试",
    "fit": "下期预告、频道预告，11 段可以试",
    "tags": [
      "代码驱动视觉",
      "开场钩子",
      "代码与界面",
      "情绪与氛围",
      "代码终端",
      "terminal",
      "电影美学",
      "cinematic"
    ],
    "scenes": [
      "开场钩子",
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/代码与界面（下期预告、频道预告，11 段可以试）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X30 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X30"
  },
  {
    "id": "X31",
    "name": "数学证明讲课",
    "series": "X",
    "category": "代码驱动视觉",
    "desc": "一步步推出结论",
    "fit": "一步步推出结论",
    "tags": [
      "代码驱动视觉",
      "概念讲解",
      "代码与界面",
      "代码终端",
      "terminal",
      "知识科普",
      "explainer",
      "代码视频"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面"
    ],
    "useHint": "适用于概念讲解/代码与界面（一步步推出结论）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#X31 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(244 236 214)",
      "rgb(20 20 20)",
      "rgb(226 59 46)"
    ],
    "ref": "references/catalog/series-x.md#X31"
  },
  {
    "id": "R1",
    "name": "霓虹雨夜 · 电影感",
    "series": "R",
    "category": "赛博朋克",
    "desc": "一点透视的雨夜窄街，两边挂满竖招牌，青色的雾越远越浓，街尽头一团暖光；湿地面上的倒影占了半个画面。",
    "fit": "霓虹雨夜 · 电影感科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "霓虹雨夜",
      "电影感",
      "夜景开场",
      "cyberpunk",
      "neon",
      "rain",
      "intro"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围"
    ],
    "useHint": "适合科幻/AI 未来感开场与情绪转折；保留霓虹湿路倒影、雨丝纵深与冷暖双色光晕，控制霓虹占比避免淹没前景字。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R1"
  },
  {
    "id": "R2",
    "name": "80–90 年代复古日漫",
    "series": "R",
    "category": "赛博朋克",
    "desc": "赛璐珞画的人和车在夜里的高架上飞驰，仰着看的高楼，尾灯拖出两条光带，整片像老录像带放出来的。",
    "fit": "80–90 年代复古日漫科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "时间轴",
      "timeline",
      "流程与时间线",
      "开场钩子"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/流程与时间线（80–90 年代复古日漫科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R2"
  },
  {
    "id": "R3",
    "name": "美式漫画 · 潮流涂鸦",
    "series": "R",
    "category": "赛博朋克",
    "desc": "黄底，品红和青的闪电劈开画面，网点、喷漆、往外炸的速度线；粗黑描边的人一拳打出画面，旁边一个大拟声字。",
    "fit": "美式漫画 · 潮流涂鸦科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "字效与金句",
      "情绪与氛围",
      "角色与叙事",
      "赛博霓虹",
      "cyberpunk",
      "漫画风",
      "comic"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/字效与金句（美式漫画 · 潮流涂鸦科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R3"
  },
  {
    "id": "R4",
    "name": "末日工业 · 暗黑科幻",
    "series": "R",
    "category": "赛博朋克",
    "desc": "几乎只有绿；巨大的机械结构一层层叠进雾里，远处一个大圆环，顶上漏下光柱；走道上一个穿红衣、背着包的小人背对镜头。",
    "fit": "末日工业 · 暗黑科幻科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "转场与镜头",
      "情绪与氛围",
      "机械与3D",
      "赛博霓虹",
      "cyberpunk",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "开场钩子",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/转场与镜头（末日工业 · 暗黑科幻科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R4"
  },
  {
    "id": "R5",
    "name": "像素赛博 · 复古游戏",
    "series": "R",
    "category": "赛博朋克",
    "desc": "俯看一条满是招牌的街，天桥横过去，街尽头一块\"不夜城\"大屏，打伞的人、小车、飞车，下着像素雨。",
    "fit": "像素赛博 · 复古游戏科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "情绪与氛围",
      "角色与叙事",
      "赛博霓虹",
      "cyberpunk",
      "像素风",
      "pixel",
      "开场钩子"
    ],
    "scenes": [
      "开场钩子",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/转场与镜头（像素赛博 · 复古游戏科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R5"
  },
  {
    "id": "R6",
    "name": "东方赛博 · 国风幻想",
    "series": "R",
    "category": "赛博朋克",
    "desc": "纸色的天，一轮大红日头，一行鹤飞过；水边一座五层飞檐楼阁，身上挂着\"不夜城\"\"酒家\"霓虹竖招牌和一块屏，塔尖套着青色的全息光环；后面是淡墨的未来塔楼和山，电缆上挂着一串串小红灯笼；水上一叶小船、一个戴斗笠的人，倒影像水墨一样化开。",
    "fit": "东方赛博 · 国风幻想科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "情绪与氛围",
      "东方国风",
      "水墨",
      "ink wash",
      "赛博霓虹",
      "cyberpunk",
      "几何图形"
    ],
    "scenes": [
      "开场钩子",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/转场与镜头（东方赛博 · 国风幻想科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R6"
  },
  {
    "id": "R7",
    "name": "扁平插画 · 黄昏屋顶",
    "series": "R",
    "category": "赛博朋克",
    "desc": "黄昏的大渐变天，三层平涂的城市剪影，屋顶上一块\"夜城\"大霓虹字，一个人和一只猫坐在楼边，后面一列轻轨开过。",
    "fit": "扁平插画 · 黄昏屋顶科幻/赛博开场、高能转场与夜景氛围",
    "tags": [
      "赛博朋克",
      "字效与金句",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "开场钩子",
      "转场与镜头",
      "节奏转场"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/字效与金句（扁平插画 · 黄昏屋顶科幻/赛博开场、高能转场与夜景氛围）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#R7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(11 26 36)",
      "rgb(22 53 71)",
      "rgb(255 59 127)"
    ],
    "ref": "references/catalog/series-r.md#R7"
  },
  {
    "id": "O1",
    "name": "翼",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "用 three.js 搭的一战空战，按 1927 年正色片拷贝调色：天空发白、黑位很深、整体琥珀染色、片门抖动和划痕。《翼》最出名的是把摄影机绑在飞机上拍的空战，所以这里大部分机位都装在飞机上。",
    "fit": "默片 3D 空战 · 正色片黑白 + 琥珀染色",
    "tags": [
      "3D·B&W",
      "3D/WebGL",
      "情绪与氛围",
      "机械与3D",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（默片 3D 空战 · 正色片黑白 + 琥珀染色）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O1 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O1"
  },
  {
    "id": "O2",
    "name": "百老汇旋律",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "会动的黑金银装饰艺术歌舞海报：喷枪渐变、阶梯形台口、镀铬电容麦克风。1929 年的百老汇正是装饰艺术盛期，这部又是有声片降临的一部，所以让声波从麦克风里一圈圈放出来。",
    "fit": "黑金银装饰艺术歌舞海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（黑金银装饰艺术歌舞海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O2 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O2"
  },
  {
    "id": "O3",
    "name": "西线无战事",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "珂勒惠支式木刻：大块的黑、刀刻的白轮廓、粗糙木纹，Clawd 用单独一块橙色版套印。珂勒惠支 1921–22 年的反战版画，和这部片出自同一场战争、同一种悲痛。",
    "fit": "珂勒惠支式反战木刻",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "东方国风",
      "版画印刷",
      "print",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（珂勒惠支式反战木刻）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O3 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O3"
  },
  {
    "id": "O4",
    "name": "壮志千秋",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "1889 年的金调色蛋白印相全景：柔焦、轻微的横向拖影、奶油高光和暖褐暗部、银盐颗粒，只有 Clawd 手工上色。片子开场就是 1889 年俄克拉何马圈地狂奔，用那一年的照片质感来拍，这一章也保持单色。",
    "fit": "1889 棕褐蛋白印相全景",
    "tags": [
      "2D·Sepia",
      "开场钩子",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "片头开场",
      "opener",
      "经典电影"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/情绪与氛围（1889 棕褐蛋白印相全景）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O4 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O4"
  },
  {
    "id": "O5",
    "name": "大饭店",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "用 three.js 建的圆形大堂，按米高梅的银色黑白调色，Clawd 的橙是唯一的颜色。这部片最出名的是从顶上笔直往下拍、回廊一圈圈收进去的镜头，整个布景就按这一镜来建。",
    "fit": "米高梅银色黑白 3D 大堂",
    "tags": [
      "3D·B&W",
      "3D/WebGL",
      "转场与镜头",
      "情绪与氛围",
      "机械与3D",
      "几何图形",
      "geometric",
      "电影美学"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（米高梅银色黑白 3D 大堂）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O5 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O5"
  },
  {
    "id": "O6",
    "name": "乱世春秋",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "慕夏式新艺术装饰画：膨胀的褐色轮廓线、粉彩平涂、马赛克底，中心人物身后一个光环。电影开场就是 1899 年跨年夜一家人举杯迎接新世纪，所以光环做成敲十二点的钟面。",
    "fit": "慕夏新艺术装饰画",
    "tags": [
      "2D平面",
      "开场钩子",
      "情绪与氛围",
      "角色与叙事",
      "电影美学",
      "cinematic",
      "片头开场",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于开场钩子/情绪与氛围（慕夏新艺术装饰画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O6 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O6"
  },
  {
    "id": "O7",
    "name": "一夜风流",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "1934 年的黑白橡皮管卡通：粗细变化的墨线、饼切眼、白手套，赛璐璐平涂叠在灰阶水彩背景上，带胶片颗粒。和电影同一年，公路喜剧的笑点也适合卡通的节奏。",
    "fit": "30 年代黑白橡皮管卡通",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "角色与叙事",
      "水彩晕染",
      "watercolor",
      "时间轴",
      "timeline",
      "电影美学"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（30 年代黑白橡皮管卡通）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O7 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O7"
  },
  {
    "id": "O8",
    "name": "叛舰喋血记",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "18 世纪英国海军部海图的铜版画：恒向线、罗盘玫瑰、水深数字、手工淡彩，邦蒂号是图上的一幅船舶插画。这部片讲的是一次航行，所以整段都留在海图上。",
    "fit": "海军部海图铜版画",
    "tags": [
      "2D平面",
      "字效与金句",
      "情绪与氛围",
      "版画印刷",
      "print",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（海军部海图铜版画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O8 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O8"
  },
  {
    "id": "O9",
    "name": "歌舞大王齐格飞",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "用 three.js 建的旋转螺旋“婚礼蛋糕”舞台，米高梅银色黑白：缎面、雪纺和鸵鸟羽毛衬在深黑里，只有 Clawd 是颜色。《A Pretty Girl Is Like a Melody》那座 175 级的螺旋舞台是这部片的名场面。",
    "fit": "银色黑白 3D 螺旋婚礼蛋糕舞台",
    "tags": [
      "3D·B&W",
      "3D/WebGL",
      "情绪与氛围",
      "机械与3D",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（银色黑白 3D 螺旋婚礼蛋糕舞台）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O9 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O9"
  },
  {
    "id": "O10",
    "name": "左拉传",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "报纸活字印刷加 1890 年代线刻插图：木活字大标题、密排铅字正文，泛黄新闻纸上的油墨外扩和缺墨，人物用排线画。这部片最有名的画面就是 1898 年 1 月 13 日《震旦报》的《我控诉》头版。",
    "fit": "报纸活字印刷 + 线刻插图",
    "tags": [
      "2D·B&W",
      "字效与金句",
      "情绪与氛围",
      "角色与叙事",
      "时间轴",
      "timeline",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（报纸活字印刷 + 线刻插图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O10 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O10"
  },
  {
    "id": "O11",
    "name": "浮生若梦",
    "series": "O",
    "category": "默片与有声 1927–1938",
    "desc": "30 年代 WPA 丝网海报：六色不透明平涂油墨、分色渐变、轻微套印错位，印在棉浆纸上。1936–39 年联邦艺术计划的海报就是这部片同年代的美国平面语言，也和第 10 部的报纸拉开距离。",
    "fit": "WPA 丝网海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "时间轴",
      "timeline",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（WPA 丝网海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O11 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O11"
  },
  {
    "id": "O12",
    "name": "乱世佳人",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "厚涂油画：刮刀色块、颜料堆起的棱，Technicolor 的热度——从金色烧到血红的天空、红土、黑色剪影。全片的色彩从《乱世佳人》开始降临，第一张满色画面就是夕阳下的塔拉。",
    "fit": "Technicolor 厚涂油画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "几何图形",
      "geometric",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（Technicolor 厚涂油画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O12 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O12"
  },
  {
    "id": "O13",
    "name": "蝴蝶梦",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "粗纹纸上的炭笔画：天鹅绒般的黑、抹开的灰，月光和雾用橡皮擦出来。希区柯克的《蝴蝶梦》是一场黑白哥特梦，庄园先在雾里、后在火里，炭笔两样都画得出来。",
    "fit": "哥特炭笔画",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema",
      "复古影史"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（哥特炭笔画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O13 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O13"
  },
  {
    "id": "O14",
    "name": "青山翠谷",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "用 1941 年原海报金黄加绿配色的不透明水粉：扎实的色块、煤黑的渣山、Kyffin Williams 式厚重的深色山体和断续描边。用水粉而不用木刻，和第 3 部区分开；画的是矿工唱着歌走下山谷回家。",
    "fit": "威尔士山谷水粉",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "版画印刷",
      "print",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（威尔士山谷水粉）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O14 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O14"
  },
  {
    "id": "O15",
    "name": "忠勇之家",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "二战英国本土战线的石印海报：砖红、深绿、奶油、灰蓝的有限套色，阴影是石版蜡笔颗粒。配影片结尾：被炸穿屋顶的乡村教堂里全村唱诗，喷火式战机从破洞上方飞过。",
    "fit": "英国战时石印海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "版画印刷",
      "print",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（英国战时石印海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O15 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O15"
  },
  {
    "id": "O16",
    "name": "卡萨布兰卡",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "影片本身的样子：Arthur Edeson 的片厂黑白，画成精修剧照：带眼神光的柔焦特写、百叶窗投影、烟雾里的光柱。扮里克的 Clawd 是唯一的颜色。",
    "fit": "好莱坞片厂柔光黑白",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema",
      "复古影史"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（好莱坞片厂柔光黑白）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O16 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O16"
  },
  {
    "id": "O17",
    "name": "与我同行",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "逆光的哥特彩色玻璃：铅条拼起的色玻璃、灰调描出的人脸、沙特尔蓝和宝石红边框，彩光洒在教堂地上。奥马利神父和唱诗班嵌在窗里，头顶是金色星章。",
    "fit": "逆光哥特彩色玻璃窗",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "机械与3D",
      "高端质感",
      "glass",
      "经典电影",
      "cinema",
      "复古影史"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（逆光哥特彩色玻璃窗）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O17 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O17"
  },
  {
    "id": "O18",
    "name": "失去的周末",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "画面是打出来的：等宽字符落在 pica 网格上，灰阶靠字符疏密和叠打，色带墨色不匀。唐抱着打字机去当铺，于是整条街由打字机打出；Clawd 用橙色色带打。",
    "fit": "打字机字符画",
    "tags": [
      "2D·B&W",
      "字效与金句",
      "情绪与氛围",
      "经典电影",
      "cinema",
      "复古影史"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（打字机字符画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O18 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O18"
  },
  {
    "id": "O19",
    "name": "黄金时代",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "1946 年画报的新闻摄影跨页：铜版纸上的粗黑网点、中缝折痕、叠印的图片说明。深焦里拆光的 B-17 排到地平线；Clawd 单独印在专色橙版上，是唯一的颜色。",
    "fit": "画报新闻摄影半调跨页",
    "tags": [
      "2.5D·B&W",
      "概念讲解",
      "情绪与氛围",
      "东方国风",
      "漫画风",
      "comic",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "概念讲解",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/字效与金句（画报新闻摄影半调跨页）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O19 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O19"
  },
  {
    "id": "O20",
    "name": "君子协定",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "40 年代杂志插画式的石墨铅笔：先打构图线，再一遍遍平行排线，擦抹暗部、橡皮提亮。画面围绕酒店前台一次客气的拒绝逐步画出，只有 Clawd 是彩色铅笔。",
    "fit": "40 年代杂志铅笔插画",
    "tags": [
      "2D·B&W",
      "字效与金句",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "时间轴",
      "timeline",
      "杂志排版"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（40 年代杂志铅笔插画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O20 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O20"
  },
  {
    "id": "O21",
    "name": "王子复仇记",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "实时 3D 的艾尔西诺，高反差深焦黑白：体积雾、湿石头、碎成蕾丝白沫的海浪、银盐颗粒。照奥利维耶片中的城堡、雾中城垛和礁石来拍；Clawd 是唯一的颜色。",
    "fit": "黑白 3D 雾中城堡",
    "tags": [
      "3D·B&W",
      "3D/WebGL",
      "情绪与氛围",
      "机械与3D",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（黑白 3D 雾中城堡）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O21 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O21"
  },
  {
    "id": "O22",
    "name": "国王班底",
    "series": "O",
    "category": "彩色与战争 1939–1949",
    "desc": "南方竞选海报的木活字凸版：红、蓝、黑三色油墨印在米黄纸上，实地有木纹，供墨不匀，版间错位，肖像走半调网点。这是斯塔克的竞选集会，Clawd 用第四版橙墨印。",
    "fit": "南方竞选木活字海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "漫画风",
      "comic",
      "几何图形",
      "geometric"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（南方竞选木活字海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O22 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O22"
  },
  {
    "id": "O23",
    "name": "彗星美人",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "艾尔·赫希菲尔德的百老汇漫画：粗细变化的流畅墨线、黑块对白、大量留白，每人只抓一个夸张特征。这部片讲剧场，派对就画成报纸剧场版漫画；Clawd 是唯一的颜色。",
    "fit": "赫希菲尔德一笔画漫画",
    "tags": [
      "2D·B&W",
      "字效与金句",
      "情绪与氛围",
      "角色与叙事",
      "漫画风",
      "comic",
      "杂志排版",
      "editorial"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（赫希菲尔德一笔画漫画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O23 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O23"
  },
  {
    "id": "O24",
    "name": "一个美国人在巴黎",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "拉乌尔·杜飞的水彩：快速的蓝黑墨线，底下是钴蓝、柠檬黄、玫瑰红的透明色块，线和色永远对不齐。影片结尾的芭蕾布景就是照杜飞画的，协和广场和舞者都用他的画法。",
    "fit": "杜飞水彩芭蕾",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "水彩晕染",
      "watercolor",
      "几何图形",
      "geometric",
      "电影美学",
      "cinematic"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（杜飞水彩芭蕾）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O24 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O24"
  },
  {
    "id": "O25",
    "name": "戏王之王",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "Strobridge 马戏团彩色石印：铬黄、朱红、钴蓝平涂，粗黑轮廓，带网点、错版和石版颗粒。德米尔的大帐篷画成三圈海报，Clawd 扮塞巴斯蒂安做空中接人。",
    "fit": "Strobridge 马戏团彩色石印",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "漫画风",
      "comic",
      "版画印刷",
      "print"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（Strobridge 马戏团彩色石印）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O25 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O25"
  },
  {
    "id": "O26",
    "name": "乱世忠魂",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "1953 年的高调黑白：硬朗阳光、压暗的天空、泛白的浪沫、映着天的湿沙，银盐颗粒和光晕。拍哈洛纳海湾浪里那一吻；坐在熔岩上吹军号的 Clawd 是唯一的颜色。",
    "fit": "高调海滩黑白银幕",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（高调海滩黑白银幕）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O26 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O26"
  },
  {
    "id": "O27",
    "name": "码头风云",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "本·沙恩的社会现实主义：颤抖的转印墨线，下面是错开的平涂蛋彩色块，大手长脸的工人，颜色克制在灰蓝、砖红、赭黄。沙恩画的就是码头工人和工会，正是这部片的世界。",
    "fit": "本·沙恩社会现实主义",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "几何图形",
      "geometric",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（本·沙恩社会现实主义）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O27 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O27"
  },
  {
    "id": "O28",
    "name": "君子好逑",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "1955 年的电视录像，在布朗克斯暖色客厅的电视里播：扫描线、荧光晕、圆角凸屏、雪花，只有 Clawd 有颜色。原作是直播电视剧，所以当电视拍。",
    "fit": "50 年代电视显像管录像",
    "tags": [
      "2D (B&W screen)",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（50 年代电视显像管录像）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O28 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O28"
  },
  {
    "id": "O29",
    "name": "环游地球八十天",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "50 年代平面几何卡通：色块和墨线错位套印、墨线断续、奶油纸上的蜡笔颗粒。本片 6 分钟的片尾动画就出自 Saul Bass，正是这种现代主义画法。",
    "fit": "50 年代 UPA 现代主义卡通",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "角色与叙事",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline",
      "电影美学"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（50 年代 UPA 现代主义卡通）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O29 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O29"
  },
  {
    "id": "O30",
    "name": "桂河大桥",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "钉在绘图桌上的总布置图：普鲁士蓝底上的白线、折痕、水渍和红铅笔修改。电影讲一个执意把桥造好的上校，所以把桥画成他的工程图。",
    "fit": "氰版工程蓝图",
    "tags": [
      "2D平面",
      "概念讲解",
      "情绪与氛围",
      "工程蓝图",
      "blueprint",
      "手绘质感",
      "handdrawn",
      "电影美学"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（氰版工程蓝图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O30 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O30"
  },
  {
    "id": "O31",
    "name": "金粉世界",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "图卢兹-罗特列克式彩色石印：大块平涂、飞白轮廓、用喷溅墨点代替网点、讽刺漫画式面孔。琪琪的高光时刻是走进马克西姆餐厅、全巴黎回头盯着她，正是罗特列克画过的巴黎。",
    "fit": "罗特列克美好年代石印",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "角色与叙事",
      "漫画风",
      "comic",
      "版画印刷",
      "print",
      "时间轴"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（罗特列克美好年代石印）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O31 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O31"
  },
  {
    "id": "O32",
    "name": "宾虚",
    "series": "O",
    "category": "宽银幕 1950–1959",
    "desc": "程序生成的 3D 大竞技场，宽银幕史诗光感：沙漠烈日、沙尘、大理石和金色，特艺七彩调色加 65mm 颗粒。战车赛是全片最有名的段落，就直接拍比赛，头顶是海报上的金色巨神。",
    "fit": "3D 大竞技场战车赛 · 65mm 史诗",
    "tags": [
      "3D/WebGL",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（3D 大竞技场战车赛 · 65mm 史诗）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O32 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O32"
  },
  {
    "id": "O33",
    "name": "桃色公寓",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "Saul Bass 式的白线在黑底上滑入，搭出电影最有名的一点透视无尽办公大厅，再填上灰调。本片片头就是 Bass 做的；全画面唯一的暖色是 Clawd 和钥匙牌。",
    "fit": "Saul Bass 线条片头 · 黑白",
    "tags": [
      "2D·B&W",
      "开场钩子",
      "情绪与氛围",
      "时间轴",
      "timeline",
      "电影美学",
      "cinematic",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/流程与时间线（Saul Bass 线条片头 · 黑白）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O33 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O33"
  },
  {
    "id": "O34",
    "name": "西区故事",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "红橙特艺七彩晚霞下的上西区 3D 街区，饱和、舞台化：红砖、之字形消防梯、屋顶水塔、能摆姿势的舞者人偶。重演电影的俯拍开场、Jets 打响指和海报上那一跃。",
    "fit": "特艺七彩 3D 舞台",
    "tags": [
      "3D/WebGL",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "时间轴",
      "timeline",
      "电影美学",
      "cinematic"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（特艺七彩 3D 舞台）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O34 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O34"
  },
  {
    "id": "O35",
    "name": "阿拉伯的劳伦斯",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "看得见笔触方向的史诗海报水粉，冷暖对比强烈：琥珀色沙漠对钴蓝天空。《阿拉伯的劳伦斯》原海报就是 Howard Terpning 用这种画法画的。",
    "fit": "Terpning 史诗海报水粉",
    "tags": [
      "2D平面",
      "开场钩子",
      "数据对比",
      "字效与金句",
      "几何图形",
      "geometric",
      "对比分屏",
      "comparison"
    ],
    "scenes": [
      "开场钩子",
      "数据对比",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/数据对比（Terpning 史诗海报水粉）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O35 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O35"
  },
  {
    "id": "O36",
    "name": "汤姆·琼斯",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "乔治王时代的讽刺版画：霍加斯式粗细变化的刻线和有方向的排线，上面刷罗兰森式鲜艳的手工淡彩，稍稍出线，再加一个对白气泡。电影本身就在模仿霍加斯笔下的 18 世纪英国。",
    "fit": "手工上色讽刺铜版画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "版画印刷",
      "print",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（手工上色讽刺铜版画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O36 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O36"
  },
  {
    "id": "O37",
    "name": "窈窕淑女",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "快速、带飞白的墨线，配粉色和品红水彩晕染、甩点，四周化进白纸。1964 年原海报就是 Bob Peak 的墨线加粉彩；场景是 Cecil Beaton 设计的黑白阿斯科特。",
    "fit": "Bob Peak 时装插画",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "水彩晕染",
      "watercolor",
      "时间轴",
      "timeline"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（Bob Peak 时装插画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O37 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O37"
  },
  {
    "id": "O38",
    "name": "音乐之声",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "绘本感的 3D 程序阿尔卑斯：饱和的翠绿、钴蓝、雪白，雕塑感的山脊，棉花团积云，风吹过草地的草浪。重演开场的直升机航拍，最后落到山顶转圈的玛丽亚。",
    "fit": "绘本感 3D 阿尔卑斯航拍",
    "tags": [
      "3D/WebGL",
      "开场钩子",
      "机械与3D",
      "角色与叙事",
      "时间轴",
      "timeline",
      "片头开场",
      "opener"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "机械与3D"
    ],
    "useHint": "适用于开场钩子/流程与时间线（绘本感 3D 阿尔卑斯航拍）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O38 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O38"
  },
  {
    "id": "O39",
    "name": "日月精忠",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "古典大师油画肖像：平滑罩染塑形、一根根画出的毛领、天鹅绒高光、逐环刻画的金链，再加旧光油和龟裂纹。霍尔拜因 1527 年亲手画过托马斯·莫尔，这里用的就是他的构图。",
    "fit": "霍尔拜因都铎肖像油画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "角色与叙事",
      "油画笔触",
      "oil paint",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（霍尔拜因都铎肖像油画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O39 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O39"
  },
  {
    "id": "O40",
    "name": "炎热的夜晚",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "三色 Risograph 印刷：深蓝、海报橙红、荧光粉，带网点、颗粒和套色错位；光是用「少上墨」印出来的。呼应 1967 年海报的橙红热浪底和黑色剪影。",
    "fit": "三色 Risograph 夜景",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "漫画风",
      "comic",
      "版画印刷",
      "print",
      "时间轴"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（三色 Risograph 夜景）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O40 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O40"
  },
  {
    "id": "O41",
    "name": "雾都孤儿",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "维多利亚玩具纸剧场：手工上色的石印卡纸人物留着剪刀白边，景片分层插在滑杆上，镀金台口下的烛光脚灯把影子投上景片。《雾都孤儿》是歌舞片，正好搬上维多利亚家庭小舞台。",
    "fit": "维多利亚玩具纸剧场",
    "tags": [
      "2.5D",
      "角色与叙事",
      "版画印刷",
      "print",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（维多利亚玩具纸剧场）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O41 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O41"
  },
  {
    "id": "O42",
    "name": "午夜牛郎",
    "series": "O",
    "category": "摇摆年代 1960–1969",
    "desc": "沃霍尔的照片丝网：黑色网点照片层印得不匀，错位地压在松散的平涂色块上，底是银色，画面重复两次、三次。片里就有沃霍尔工厂式的派对，而他画的猫王正是牛仔。",
    "fit": "沃霍尔照片丝网 · Double Elvis",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "漫画风",
      "comic",
      "几何图形",
      "geometric",
      "时间轴"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（沃霍尔照片丝网 · Double Elvis）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O42 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O42"
  },
  {
    "id": "O43",
    "name": "巴顿将军",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "仿 1940 年代美军战争债券海报的石印画法：分级平涂的褶皱、深色轮廓、网点阴影、泛黄的纸。对应《巴顿将军》开场：小小的将军站在一面占满舞台的巨幅国旗前训话。",
    "fit": "二战战争债券石印海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "漫画风",
      "comic",
      "版画印刷",
      "print"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（二战战争债券石印海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O43 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O43"
  },
  {
    "id": "O44",
    "name": "法国贩毒网",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "整条布鲁克林高架铁下的大街用 3D 建出来，再调成粗颗粒 16mm：冷灰、暗部偏青、高反差、片门抖动。这部片最有名的就是高架铁下的追车，3D 才拍得出那种速度。",
    "fit": "高架铁下追车 · 16mm 颗粒 3D",
    "tags": [
      "3D/WebGL",
      "转场与镜头",
      "机械与3D",
      "镜头运动",
      "camera",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（高架铁下追车 · 16mm 颗粒 3D）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O44 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O44"
  },
  {
    "id": "O45",
    "name": "教父",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "深琥珀和赭褐的油画，只有顶光落下的地方是暖的：暗部是透明的薄罩染，受光边缘是厚涂。重现戈登·威利斯在“I believe in America”那间书房里的顶光。",
    "fit": "伦勃朗顶光明暗油画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "几何图形",
      "geometric",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（伦勃朗顶光明暗油画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O45 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-1.md#O45"
  },
  {
    "id": "O46",
    "name": "骗中骗",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "Leyendecker、Rockwell 一路的杂志插画：块面受光、平行笔触、利落的深色轮廓。片中章节卡就仿《星期六晚邮报》封面，1936 年的下注厅也照这个画。",
    "fit": "《星期六晚邮报》插画",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "杂志排版",
      "editorial",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（《星期六晚邮报》插画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O46 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O46"
  },
  {
    "id": "O47",
    "name": "教父2",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "世纪之交的调色银盐照片，手工刷色：棕褐调、柔焦、银盐颗粒、霉斑、裂角，局部淡淡的红、蓝、铜绿。画的是 1901 年少年维托抵达埃利斯岛，像 Lewis Hine 的照片。",
    "fit": "手工上色棕褐老照片",
    "tags": [
      "2.5D",
      "情绪与氛围",
      "转场与镜头",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（手工上色棕褐老照片）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O47 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O47"
  },
  {
    "id": "O48",
    "name": "飞越疯人院",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "仿爱德华·霍珀的安静写实：大块平整的淡绿墙面、低角度晨光投下的硬边平行四边形、彼此隔开的人。正合《飞越疯人院》的病房：日光灯下的秩序，被一次出逃打破。",
    "fit": "霍珀式美国写实油画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（霍珀式美国写实油画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O48 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O48"
  },
  {
    "id": "O49",
    "name": "洛奇",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "清晨的费城整个做成 3D，从肉库到博物馆 72 级台阶，调成 70 年代 35mm：冷蓝天、低低的金色太阳、长影子、薄雾、细颗粒。跑上台阶和顶上的环绕升镜是这部片的记忆点。",
    "fit": "费城台阶日出 3D · 35mm 调色",
    "tags": [
      "3D/WebGL",
      "机械与3D",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema",
      "流程与时间线",
      "情绪与氛围"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（费城台阶日出 3D · 35mm 调色）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O49 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O49"
  },
  {
    "id": "O50",
    "name": "安妮·霍尔",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "《纽约客》单格漫画：灵动的钢笔墨线、几块克制的淡彩、大量白纸，画下面一行手写图说。伍迪·艾伦的喜剧和这本杂志是一个调子，龙虾那场戏正好是一格笑话漫画。",
    "fit": "《纽约客》单格漫画 · 墨线淡彩",
    "tags": [
      "2D平面",
      "字效与金句",
      "角色与叙事",
      "漫画风",
      "comic",
      "手绘质感",
      "handdrawn",
      "杂志排版"
    ],
    "scenes": [
      "字效与金句",
      "角色与叙事"
    ],
    "useHint": "适用于字效与金句/角色与叙事（《纽约客》单格漫画 · 墨线淡彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O50 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O50"
  },
  {
    "id": "O51",
    "name": "猎鹿人",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "仿安德鲁·怀斯的蛋彩：干燥细密的交叉短笔，低饱和的草黄、赭褐、灰绿，草叶一根根画出来，天空苍白。怀斯是宾州画家，“一枪”猎鹿就在宾州钢铁小镇上方的山里。",
    "fit": "安德鲁·怀斯蛋彩",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "几何图形",
      "geometric",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（安德鲁·怀斯蛋彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O51 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O51"
  },
  {
    "id": "O52",
    "name": "克莱默夫妇",
    "series": "O",
    "category": "新好莱坞 1970–1979",
    "desc": "孩子用蜡笔画的厨房：歪扭的线、用力涂进纸纹又涂出边界的颜色、标签和箭头、带笑脸的太阳。这是比利眼里他和爸爸做法式吐司的样子。",
    "fit": "儿童蜡笔画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（儿童蜡笔画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O52 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O52"
  },
  {
    "id": "O53",
    "name": "普通人",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "层层叠色的透明水彩：湿画法的天空和湖面、水渍边线、回流花、留白的纸当高光，秋天的金和锈红配上冷灰蓝。对上影片开场那个安静又带点忧伤的 Lake Forest 秋天。",
    "fit": "秋日透明水彩",
    "tags": [
      "2D平面",
      "开场钩子",
      "情绪与氛围",
      "水彩晕染",
      "watercolor",
      "时间轴",
      "timeline",
      "片头开场"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/流程与时间线（秋日透明水彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O53 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O53"
  },
  {
    "id": "O54",
    "name": "烈火战车",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "仿 Jean Droit 1924 巴黎奥运海报的四色石印：古典人体、有限油墨、成团的石版颗粒、参差套色。《烈火战车》讲的是 1924 年奥运，海滩长跑像那张海报活了过来。",
    "fit": "1924 巴黎奥运石印海报",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "版画印刷",
      "print",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（1924 巴黎奥运石印海报）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O54 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O54"
  },
  {
    "id": "O55",
    "name": "甘地传",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "棉布上的手工木刻印花：靛蓝、茜草红、姜黄加黑色雕版轮廓，版缝处套色错位，染料顺着经纬渗开。手纺土布是甘地的象征，所以食盐进军就印成一块布。",
    "fit": "拉贾斯坦手工木刻印花布",
    "tags": [
      "2D平面",
      "东方国风",
      "版画印刷",
      "print",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（拉贾斯坦手工木刻印花布）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O55 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O55"
  },
  {
    "id": "O56",
    "name": "母女情深",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "摊开的家庭相册，里面是褪色的宝丽来和柯达快照：发青的黑、奶油色高光、白边。其中一张宝丽来活过来，变成海滩飞车的追拍照片。《母女情深》讲的是母女三十年。",
    "fit": "家庭相册宝丽来",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema",
      "流程与时间线"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（家庭相册宝丽来）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O56 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O56"
  },
  {
    "id": "O57",
    "name": "莫扎特传",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "黑纸剪成的侧面人像镶着金边，坐满马蹄形的金色包厢和红丝绒，对着星空布景的舞台。《莫扎特传》的高光是首演之夜，一个画面装下乐池、舞台、观众和暗处的萨列里。",
    "fit": "洛可可剪影 · 烛光金色歌剧院",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema",
      "流程与时间线"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（洛可可剪影 · 烛光金色歌剧院）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O57 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O57"
  },
  {
    "id": "O58",
    "name": "走出非洲",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "实时 3D 的低空飞行：铬黄色双翼机掠过苏打湖，上万只火烈鸟惊起，琥珀色薄雾光。这部片最被记住的就是丹尼斯带凯伦飞越肯尼亚，和她向后座伸出的那只手。",
    "fit": "3D 双翼机飞越东非裂谷",
    "tags": [
      "3D/WebGL",
      "机械与3D",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema",
      "流程与时间线",
      "情绪与氛围"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（3D 双翼机飞越东非裂谷）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O58 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O58"
  },
  {
    "id": "O59",
    "name": "野战排",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "快而有力的钢笔线，橄榄绿、土黄、烟灰和火光橙的淡彩，速写本纸四边留白。像随军画家在现场画下的，贴近这部片从步兵眼里看越战的视角。",
    "fit": "越战随军速写 · 钢笔淡彩",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "手绘质感",
      "handdrawn",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（越战随军速写 · 钢笔淡彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O59 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O59"
  },
  {
    "id": "O60",
    "name": "末代皇帝",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "绢本上的铁线描和层层渲染的石青、石绿、朱砂、泥金，界画的宫殿，几千名跪拜的百官。小皇帝的登基是清宫仪典，就用清宫画师记录仪典的画法来画。",
    "fit": "工笔重彩 · 绢本宫廷画",
    "tags": [
      "2D平面",
      "东方国风",
      "时间轴",
      "timeline",
      "chinese",
      "经典电影",
      "cinema",
      "流程与时间线"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（工笔重彩 · 绢本宫廷画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O60 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O60"
  },
  {
    "id": "O61",
    "name": "雨人",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "平滑的喷枪渐变、硬边遮罩、镀铬高光和粉绿霓虹，叠一层细细的青色计数标注。80 年代画风配上雷蒙眼里的世界：82、82、82，共 246 根牙签，还有牌桌算牌。",
    "fit": "80 年代喷枪插画 + 雷蒙的计数",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（80 年代喷枪插画 + 雷蒙的计数）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O61 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O61"
  },
  {
    "id": "O62",
    "name": "为黛西小姐开车",
    "series": "O",
    "category": "大片年代 1980–1989",
    "desc": "扎实温暖的洛克威尔写实：边缘干净、笔触可见，午后阳光穿过橡树，邻居各忙各的。这部片就是 50 年代亚特兰大一辆车里的两个人，本身就像一张《星期六晚邮报》封面。",
    "fit": "洛克威尔式油画插画",
    "tags": [
      "2D平面",
      "开场钩子",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/流程与时间线（洛克威尔式油画插画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O62 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O62"
  },
  {
    "id": "O63",
    "name": "与狼共舞",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "一个军人的野外日记：轻重有变化的铅笔线、透明水彩、泛黄的布浆纸、墨水手写和页边的铅笔批注。邓巴在片中一直写画日记，所以草原是从他的速写里活过来的。",
    "fit": "邓巴日记 · 铅笔 + 透明水彩",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "水彩晕染",
      "watercolor",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（邓巴日记 · 铅笔 + 透明水彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O63 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O63"
  },
  {
    "id": "O64",
    "name": "沉默的羔羊",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "细密的铜版排线和点刻，上面薄薄地手工上色，图版编号和拉丁文标签印在泛黄的纸上。海报上的鬼脸天蛾本就该钉在标本图版上，同样冷峻的铜版画法一直延伸到莱克特的囚室。",
    "fit": "手工上色的博物学铜版画",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "版画印刷",
      "print",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（手工上色的博物学铜版画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O64 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O64"
  },
  {
    "id": "O65",
    "name": "不可饶恕",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "两种调子的厚涂西部油画：雷明顿金红晚霞下的平原，和他晚年被暖黄窗光点亮的蓝绿夜景。《不可饶恕》以夕阳下坟前的剪影开场和收尾，决战发生在雨夜的小镇。",
    "fit": "雷明顿西部油画 · 晚霞与雨夜",
    "tags": [
      "2D平面",
      "开场钩子",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "片头开场",
      "opener",
      "经典电影"
    ],
    "scenes": [
      "开场钩子",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/情绪与氛围（雷明顿西部油画 · 晚霞与雨夜）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O65 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O65"
  },
  {
    "id": "O66",
    "name": "辛德勒的名单",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "冷灰、高反差的黑白，粗颗粒，高光晕开；只有小女孩的红大衣和 Clawd 的橙色有颜色。这正是斯皮尔伯格的手法：红大衣和安息日烛火是全片仅有的彩色。",
    "fit": "黑白胶片 · 唯一的红大衣",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "电影美学",
      "cinematic",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（黑白胶片 · 唯一的红大衣）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O66 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O66"
  },
  {
    "id": "O67",
    "name": "阿甘正传",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "平行折立起来的印刷卡片，白色纸芯、灰色纸板边、层与层之间的投影和浅景深，放在胡桃木书桌上。阿甘坐在长椅上把一生讲成故事，翻开一页就立起一段经历。",
    "fit": "立体书 · 真实书桌上的纸艺",
    "tags": [
      "2.5D",
      "字效与金句",
      "机械与3D",
      "角色与叙事",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（立体书 · 真实书桌上的纸艺）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O67 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O67"
  },
  {
    "id": "O68",
    "name": "勇敢的心",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "一页中世纪手抄本：带冲压点的磨光金箔、青金石蓝、朱红、哥特体字，中间一幅窗口似的战役细密画。《勇敢的心》是苏格兰传奇，片尾那声 FREEDOM 做成泥金首字母。",
    "fit": "泥金手抄本 · 贴金细密画",
    "tags": [
      "2D平面",
      "代码与界面",
      "字效与金句",
      "界面演示",
      "software ui",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "代码与界面",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/字效与金句（泥金手抄本 · 贴金细密画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O68 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O68"
  },
  {
    "id": "O69",
    "name": "英国病人",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "贴在旧书里的水彩速写，夹着地图、照片、便条和压花，整体是海报的琥珀褐。艾玛殊那本塞满画和笔记的希罗多德是全片的框架，镜头就穿过一张水彩进入游泳者洞穴。",
    "fit": "探险家剪贴本水彩",
    "tags": [
      "2D平面",
      "开场钩子",
      "数据对比",
      "字效与金句",
      "水彩晕染",
      "watercolor",
      "手账笔记",
      "notebook"
    ],
    "scenes": [
      "开场钩子",
      "数据对比",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/数据对比（探险家剪贴本水彩）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O69 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O69"
  },
  {
    "id": "O70",
    "name": "泰坦尼克号",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "普鲁士蓝晒图纸上的白线立起来、长出透视，再显影成夕阳下全彩的 3D 船，一路入夜。船本身就是这部片的标志，所以船厂图纸和实景用的是同一艘模型。",
    "fit": "蓝图显影成 3D 实景",
    "tags": [
      "3D/WebGL",
      "概念讲解",
      "机械与3D",
      "工程蓝图",
      "blueprint",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "概念讲解",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于概念讲解/情绪与氛围（蓝图显影成 3D 实景）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O70 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O70"
  },
  {
    "id": "O71",
    "name": "莎翁情史",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "学尼古拉斯·希利亚德的伊丽莎白时代宫廷细密画：羊皮纸上的不透明水彩、群青底、贝壳金题字、白色野蔷薇。影片发生在莎士比亚的伦敦，细密画正是那个宫廷自己的肖像形式。",
    "fit": "希利亚德伊丽莎白细密画",
    "tags": [
      "2D平面",
      "字效与金句",
      "情绪与氛围",
      "角色与叙事",
      "水彩晕染",
      "watercolor",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "字效与金句",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于字效与金句/情绪与氛围（希利亚德伊丽莎白细密画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O71 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O71"
  },
  {
    "id": "O72",
    "name": "美国丽人",
    "series": "O",
    "category": "世纪末 1990–1999",
    "desc": "两种画面剪在一起：先是干净饱和、正面对称的郊区住宅（红门、红玫瑰），再切到带 REC 界面的低清 DV 录像。对应影片里莱斯特体面的郊区和里基拍下的那段塑料袋录像。",
    "fit": "郊区对称电影画面 + DV 录像",
    "tags": [
      "2D平面",
      "代码与界面",
      "情绪与氛围",
      "界面演示",
      "software ui",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（郊区对称电影画面 + DV 录像）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O72 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O72"
  },
  {
    "id": "O73",
    "name": "角斗士",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "整幅画用方形石子和玻璃嵌片铺成：轮廓边的石子顺着形体排，平面处一行行直排，金箔玻璃片会闪。影片本身就在罗马，所以斗兽场和极乐麦田都做成罗马地面马赛克。",
    "fit": "罗马地面马赛克",
    "tags": [
      "2D平面",
      "机械与3D",
      "几何图形",
      "geometric",
      "高端质感",
      "glass",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（罗马地面马赛克）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O73 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O73"
  },
  {
    "id": "O74",
    "name": "美丽心灵",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "两种表面上的手写数学：哥特式图书馆窗玻璃上的白色油性笔、黑板上的粉笔，数字亮起，被金线连起来。这是片中纳什看见规律的方式：是他脑中的光，不是电脑界面。",
    "fit": "窗上公式与黑板粉笔 + 金色连线",
    "tags": [
      "2D平面",
      "概念讲解",
      "代码与界面",
      "字效与金句",
      "几何图形",
      "geometric",
      "界面演示",
      "software ui"
    ],
    "scenes": [
      "概念讲解",
      "代码与界面",
      "字效与金句"
    ],
    "useHint": "适用于概念讲解/代码与界面（窗上公式与黑板粉笔 + 金色连线）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O74 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O74"
  },
  {
    "id": "O75",
    "name": "芝加哥",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "黑色舞台被硬边聚光切开：六间牢房里是勾红边的女囚剪影，背后霓虹 C，亮片和烟雾，Clawd 在白色追光里。这是电影版的「Cell Block Tango」，用海报的红黑。",
    "fit": "福斯舞台：红黑聚光剪影",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "电影美学",
      "cinematic"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于开场钩子/字效与金句（福斯舞台：红黑聚光剪影）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O75 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O75"
  },
  {
    "id": "O76",
    "name": "指环王：王者无敌",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "柔和的水彩加铅笔风景，空气透视很深，再加一张羊皮纸上的墨线地图。电影的概念画就是艾伦·李和约翰·豪画的，所以这段旅程按三部曲最初被画出来的样子来讲。",
    "fit": "艾伦·李式水彩 + 托尔金地图",
    "tags": [
      "2D平面",
      "数据对比",
      "情绪与氛围",
      "手绘质感",
      "handdrawn",
      "水彩晕染",
      "watercolor",
      "地图路线"
    ],
    "scenes": [
      "数据对比",
      "流程与时间线",
      "情绪与氛围"
    ],
    "useHint": "适用于数据对比/流程与时间线（艾伦·李式水彩 + 托尔金地图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O76 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O76"
  },
  {
    "id": "O77",
    "name": "百万美元宝贝",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "原创的 16-bit 街机格斗游戏画面：血条、回合计时、ROUND 1 / FIGHT!、连击数、命中停顿和巨大的 K.O.。一部拳击冠军赛的电影，变成用街机语法打完的一回合。",
    "fit": "16-bit 像素格斗游戏",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "角色与叙事",
      "像素风",
      "pixel",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于情绪与氛围/角色与叙事（16-bit 像素格斗游戏）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O77 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O77"
  },
  {
    "id": "O78",
    "name": "撞车",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "用代码画的精修夜景照片：高架上白色和红色的车灯光轨、钠灯橙对霓虹青、湿路面反光、焦外光斑，还有只在光里才看得见的雪。《撞车》的结尾正是洛杉矶难得的一场雪。",
    "fit": "洛杉矶夜景光轨 + 飘雪",
    "tags": [
      "2D平面",
      "代码与界面",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "代码终端",
      "terminal",
      "经典电影"
    ],
    "scenes": [
      "代码与界面",
      "情绪与氛围"
    ],
    "useHint": "适用于代码与界面/情绪与氛围（洛杉矶夜景光轨 + 飘雪）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O78 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O78"
  },
  {
    "id": "O79",
    "name": "无间行者",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "平涂的多层喷漆模板，有喷雾毛边和流挂，漆吃进砖缝，旁边一张撕破的糊贴海报。《无间行者》最后一个镜头是老鼠爬过州议会金顶下的栏杆，街头模板涂鸦也一直爱画老鼠。",
    "fit": "波士顿红砖墙模板涂鸦",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "转场与镜头",
      "镜头运动",
      "camera",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/字效与金句（波士顿红砖墙模板涂鸦）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O79 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O79"
  },
  {
    "id": "O80",
    "name": "老无所依",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "实时 3D 的西德州黄昏荒原：太阳压在地平线上，长影子朝着镜头，低饱和的土黄和灰绿，细颗粒。照着迪金斯为科恩兄弟拍的光，和海报上逆光里提着箱子的人。",
    "fit": "3D 西德州荒原黄昏（迪金斯光）",
    "tags": [
      "3D/WebGL",
      "开场钩子",
      "字效与金句",
      "转场与镜头",
      "镜头运动",
      "camera",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "开场钩子",
      "字效与金句",
      "转场与镜头"
    ],
    "useHint": "适用于开场钩子/字效与金句（3D 西德州荒原黄昏（迪金斯光））；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O80 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O80"
  },
  {
    "id": "O81",
    "name": "贫民窟的百万富翁",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "蓝紫色加金色高光的电视演播室，摇头灯光束、镜头光斑；然后切到饱和橙青色的孟买屋顶。影片本身就在答题节目的最后一题和贾马尔出身的贫民窟之间来回切。",
    "fit": "答题节目演播室 + 孟买橙青",
    "tags": [
      "2D平面",
      "转场与镜头",
      "镜头运动",
      "camera",
      "经典电影",
      "cinema",
      "情绪与氛围"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（答题节目演播室 + 孟买橙青）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O81 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O81"
  },
  {
    "id": "O82",
    "name": "拆弹部队",
    "series": "O",
    "category": "新千年 2000–2009",
    "desc": "一页美军拆弹手册：均匀黑线、排线阴影、点描沙土、带圈编号和引线、IED 分解图，只有一点橄榄绿和沙色。《拆弹部队》讲高压下的程序，手册图就是画出来的程序。",
    "fit": "拆弹教范线图",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（拆弹教范线图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O82 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O82"
  },
  {
    "id": "O83",
    "name": "国王的演讲",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "墙面肌理很重的油画质感室内：罗格诊室那面冷灰绿的多层斑驳墙，再到琥珀金的软包广播间、弹簧吊着的话筒和细细的金色声波。照着 Eve Stewart 设计的墙和海报的金黄。",
    "fit": "斑驳墙 + 金色广播间",
    "tags": [
      "2D平面",
      "开场钩子",
      "字效与金句",
      "情绪与氛围",
      "油画笔触",
      "oil paint",
      "时间轴",
      "timeline"
    ],
    "scenes": [
      "开场钩子",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于开场钩子/流程与时间线（斑驳墙 + 金色广播间）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O83 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O83"
  },
  {
    "id": "O84",
    "name": "艺术家",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "干净发亮的黑白：高光明亮、灰阶柔和，装饰艺术边框的字幕卡，轻微闪烁和颗粒；Clawd 是唯一的颜色。《艺术家》是 2011 年写给默片好莱坞的情书，所以比第 1 部更精致。",
    "fit": "2011 精致默片黑白",
    "tags": [
      "2D·B&W",
      "字效与金句",
      "情绪与氛围",
      "时间轴",
      "timeline",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "字效与金句",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/字效与金句（2011 精致默片黑白）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O84 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O84"
  },
  {
    "id": "O85",
    "name": "逃离德黑兰",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "摊在制片桌上的 70 年代柯比漫画：粗墨线、柯比能量泡、泛黄新闻纸上的四色网点。片中那部假科幻片用的正是柯比画的概念图，所以漫画从假史诗一路翻到真实的跑道出逃。",
    "fit": "杰克·柯比 70 年代漫画页",
    "tags": [
      "2D平面",
      "角色与叙事",
      "漫画风",
      "comic",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "角色与叙事"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（杰克·柯比 70 年代漫画页）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O85 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O85"
  },
  {
    "id": "O86",
    "name": "为奴十二年",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "铜框丝绒盒里的 1850 年代银版照片，从空白显影：椅子上靠着小提琴，Clawd 低头站在旁边。这是所罗门·诺瑟普那个年代的照相术，只用一件物件讲这部片，不画人。",
    "fit": "显影中的银版老照片",
    "tags": [
      "2D·B&W",
      "情绪与氛围",
      "转场与镜头",
      "时间轴",
      "timeline",
      "经典电影",
      "cinema",
      "现代电影感"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（显影中的银版老照片）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O86 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O86"
  },
  {
    "id": "O87",
    "name": "鸟人",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "细致的 3D 百老汇剧院后台，用手持长镜头拍：暖钨丝灯对冷日光灯，最后冲进时代广场的强光。《鸟人》最出名的就是假装一镜到底，所以这段的风格就是那条运镜。",
    "fit": "3D 后台走廊长镜头",
    "tags": [
      "3D/WebGL",
      "转场与镜头",
      "机械与3D",
      "时间轴",
      "timeline",
      "镜头运动",
      "camera",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（3D 后台走廊长镜头）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O87 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O87"
  },
  {
    "id": "O88",
    "name": "聚焦",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "印成报纸网点的画面，放到缩微胶片阅读机的灰绿屏幕上：扫描线、滚动的扫描光带、玻璃上的灰尘。片中记者就在这种档案里挖出真相，换镜头也做成胶片横移。",
    "fit": "缩微胶片阅读机 · 报纸网点",
    "tags": [
      "2D平面",
      "代码与界面",
      "流程与时间线",
      "字效与金句",
      "漫画风",
      "comic",
      "手绘质感",
      "handdrawn"
    ],
    "scenes": [
      "代码与界面",
      "流程与时间线",
      "字效与金句"
    ],
    "useHint": "适用于代码与界面/流程与时间线（缩微胶片阅读机 · 报纸网点）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O88 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O88"
  },
  {
    "id": "O89",
    "name": "月光男孩",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "饱满的青绿、品红和月光蓝油画肖像，雕出来的头像再用顺着形体的笔触重新画一遍。直接照着片名那句「月光下，黑人男孩看起来是蓝色的」来画。",
    "fit": "月光蓝调油画肖像",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "东方国风",
      "角色与叙事",
      "油画笔触",
      "oil paint",
      "时间轴",
      "timeline"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（月光蓝调油画肖像）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O89 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O89"
  },
  {
    "id": "O90",
    "name": "水形物语",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "实时 3D 的被淹浴室和实验室水箱，整片浸在青绿里：流动的焦散、从上方落下的光束、气泡和几盏暖色灯。德尔·托罗这部片就泡在这种水里，所以整段在水中拍。",
    "fit": "3D 水下青绿焦散",
    "tags": [
      "3D/WebGL",
      "东方国风",
      "机械与3D",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "东方国风"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（3D 水下青绿焦散）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O90 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-2.md#O90"
  },
  {
    "id": "O91",
    "name": "绿皮书",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "一张「南方问候」亚麻纹明信片活了过来：布纹纸、喷枪上的饱和色、镀铬上的星形闪光。影片是 1962 年穿越美国南方的公路旅行，走的正是这种明信片上的路。",
    "fit": "60 年代亚麻纹明信片",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "几何图形",
      "geometric",
      "时间轴",
      "timeline",
      "经典电影"
    ],
    "scenes": [
      "流程与时间线",
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于流程与时间线/转场与镜头（60 年代亚麻纹明信片）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O91 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O91"
  },
  {
    "id": "O92",
    "name": "寄生虫",
    "series": "O",
    "category": "独立年代 2010–2019",
    "desc": "一张剖开首尔山坡的建筑剖面图：山顶的玻璃豪宅、地下的秘密掩体、一路通到被淹的半地下室，细线、柔和的材质色。《寄生虫》建在这种上下的阶级落差上，一张图装下整部片。",
    "fit": "建筑剖面轴测图",
    "tags": [
      "2D平面",
      "机械与3D",
      "时间轴",
      "timeline",
      "高端质感",
      "glass",
      "经典电影",
      "cinema"
    ],
    "scenes": [
      "流程与时间线",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于流程与时间线/情绪与氛围（建筑剖面轴测图）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O92 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O92"
  },
  {
    "id": "O93",
    "name": "无依之地",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "灰紫色纸上的粉质色粉笔触，一片开阔的平原和一辆旧房车，天空从金黄变成玫瑰色再到紫色。《无依之地》就活在黄昏那条又长又空的地平线上，色粉让它安静、柔和。",
    "fit": "魔幻时刻色粉画",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "经典电影",
      "cinema",
      "现代电影感"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（魔幻时刻色粉画）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O93 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O93"
  },
  {
    "id": "O94",
    "name": "健听女孩",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "橡木桌上一颗抛光的抹香鲸牙，刻着细密的黑线，点缀红、蓝、黄：格洛斯特的渔船、收网的一家人、船头唱歌的鲁比。这是影片所在的新英格兰海岸自己的民间工艺。",
    "fit": "鲸牙骨雕（Scrimshaw）",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "转场与镜头",
      "经典电影",
      "cinema",
      "现代电影感"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（鲸牙骨雕（Scrimshaw））；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O94 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O94"
  },
  {
    "id": "O95",
    "name": "瞬息全宇宙",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "四个宇宙四种画法，全部实时光线步进：冷绿的国税局、广告光下的热狗手指钢琴、贴大眼睛石头的寂静峡谷、变成黑洞的万物贝果。像电影里一样，靠大眼睛贴纸在宇宙间跳转。",
    "fit": "光线步进多元宇宙跳切",
    "tags": [
      "3D/WebGL",
      "情绪与氛围",
      "机械与3D",
      "手账笔记",
      "notebook",
      "电影美学",
      "cinematic",
      "经典电影"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（光线步进多元宇宙跳切）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O95 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O95"
  },
  {
    "id": "O96",
    "name": "奥本海默",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "用实时 3D 重建黎明前的三位一体试验场：约 72 万粒子的火球、轨道和波组成的量子幻象，深蓝夜色对橙金火光，加 IMAX 式颗粒。《奥本海默》就围着这一道光展开。",
    "fit": "3D 粒子火球 · IMAX 颗粒",
    "tags": [
      "3D/WebGL",
      "机械与3D",
      "粒子动效",
      "particle",
      "经典电影",
      "cinema",
      "现代电影感",
      "情绪与氛围"
    ],
    "scenes": [
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于情绪与氛围/机械与3D（3D 粒子火球 · IMAX 颗粒）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O96 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O96"
  },
  {
    "id": "O97",
    "name": "阿诺拉",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "粉、青、橙的霓虹灯管发着光，倒影拖在湿栈道上，落进飘雪里，加上辉光、虚焦光斑和颗粒。《阿诺拉》从布莱顿海滩的俄文霓虹走到维加斯的婚礼招牌，整段都用灯管照亮。",
    "fit": "雪夜霓虹",
    "tags": [
      "2D平面",
      "情绪与氛围",
      "赛博霓虹",
      "cyberpunk",
      "经典电影",
      "cinema",
      "现代电影感"
    ],
    "scenes": [
      "情绪与氛围"
    ],
    "useHint": "适用于情绪与氛围（雪夜霓虹）；采用离线 2D Canvas/矢量绘制，参考 references/draw.md#O97 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O97"
  },
  {
    "id": "O98",
    "name": "一战再战",
    "series": "O",
    "category": "此时此刻 2020–2025",
    "desc": "实时 3D 的沙漠公路，像过山车一样一起一伏，三辆车翻着一道道坡追逐，用超长焦拍，带热浪、漂白的强光和细颗粒。复刻的是这部片最有名的段落：起伏公路追车。",
    "fit": "3D 起伏公路追车 · 长焦压缩",
    "tags": [
      "3D/WebGL",
      "转场与镜头",
      "机械与3D",
      "镜头运动",
      "camera",
      "经典电影",
      "cinema",
      "现代电影感"
    ],
    "scenes": [
      "转场与镜头",
      "情绪与氛围",
      "机械与3D"
    ],
    "useHint": "适用于转场与镜头/情绪与氛围（3D 起伏公路追车 · 长焦压缩）；采用 cm.webgl Three.js 实时 3D 渲染，参考 references/draw.md#O98 的构图、色板与节奏改写主体内容。",
    "palette": [
      "rgb(28 25 23)",
      "rgb(231 223 209)",
      "rgb(201 147 66)"
    ],
    "ref": "references/catalog/series-o-3.md#O98"
  }
]

export const MOTION_STYLE_BY_ID: ReadonlyMap<string, MotionStyleItem> = new Map(
  MOTION_STYLE_ITEMS.map((item) => [item.id, item]),
)

export function getMotionStyleById(id: string): MotionStyleItem | undefined {
  return MOTION_STYLE_BY_ID.get(id)
}

export function filterMotionStyles(
  seriesId: string,
  query: string,
): readonly MotionStyleItem[] {
  const needle = query.trim().toLowerCase()
  return MOTION_STYLE_ITEMS.filter((item) => {
    if (seriesId !== 'ALL' && item.series !== seriesId) return false
    if (!needle) return true
    const haystack =
      `${item.id} ${item.name} ${item.category} ${item.desc} ${item.fit} ${item.tags.join(' ')} ${item.scenes.join(' ')} ${item.useHint}`.toLowerCase()
    return haystack.includes(needle)
  })
}

export function formatMotionStyleDirective(ids: readonly string[]): string {
  const items = ids
    .slice(0, MAX_SELECTED_MOTION_STYLES)
    .map((id) => getMotionStyleById(id))
    .filter((item): item is MotionStyleItem => item !== undefined)
  if (items.length === 0) return ''
  const summary = items
    .map(
      (s) =>
        `${s.id} ${s.name} (motion-director: ${s.ref}, references/draw.md#${s.id}; 场景:${s.scenes.join('/')})`,
    )
    .join(' + ')
  return `[指定动效风格：${summary}｜先调用 video_resource_search/video_resource_read(detail) 或读取对应 draw.md 源码吸收材质配色与运动语法，在 video_motion_begin 的 designBrief.referenceIds 中登记参考 ID]`
}

export function prependMotionStyleDirective(
  content: string,
  ids: readonly string[],
): string {
  const directive = formatMotionStyleDirective(ids)
  if (!directive) return content
  if (content.trimStart().startsWith('[指定动效风格：')) return content
  return `${directive}\n${content}`
}

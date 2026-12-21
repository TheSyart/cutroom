# 剪辑工作区布局

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[EditorPage](../../desktop/src/renderer/src/components/editing/EditorPage.vue)

打开工程后，工作区保持极简三段式布局，不再挂载传统多轨时间线、右侧参数检查器或分散的 Todo/草稿栏：

1. **顶栏与灵动岛**左侧显示返回和工程名，中央统一呈现内置或外部 Agent 的思考、剪辑与后台任务，右侧依次为「创作库」、设置、明暗主题与导出。在[创作库](../../desktop/src/renderer/src/components/editing/CreativeLibrary.vue)内搜索四类内容、查看创作记忆、进入素材管理或浏览动效系列。关闭后可在对话框取消暂选。
2. **主画布（导演 3 层结构树）**：默认展示「素材与大纲 → 成片总览 → 幕 / 场景卡」，场景卡内以轻角标汇总字幕/动效/声音数；展开场景默认仅露「动效 / 字幕 / 声音」3 个可微调子卡，底层原子片段与帧交界收进默认关闭的「结构透视」开关。点击节点画面可在卡内悬停划帧、就地播放或脱出为悬浮画中画；节点旁提供字幕预设与封面快速切换。
3. **底部工程对话与方向核定座**：承载自然语言对话、手动 `@` 引用画布节点、模型套餐/CLI 切换，以及暂停等待用户拍板的 Takeover 决策卡（提问、叙事结构确认、精剪方案审阅）。

[工作台](../../desktop/src/renderer/src/components/editing/EditorPage.vue) · [成片结构树](../../desktop/src/renderer/src/components/editing/FilmStructureTree.vue)

# 剪辑工作区布局

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-05<br>
> 事实源：[EditorPage](../../desktop/src/renderer/src/components/editing/EditorPage.vue)

打开工程后，主画布直接显示导演结构树。点击成片、章节或场景卡片的画面可以播放。展开场景下的「动效嵌套层」和「场景合成」，可向右查看对象，再展开有部件的对象查看各个部件。底部输入框接收手动添加的引用，保留待答问题、模型与权限选择，输入框上方只显示最近一次发送的要求与本轮回复。文字和底色向上同步渐隐，长回复可滚动。发送下一条时切换本轮，完整对话历史从「＋」打开。右上角固定展开本次任务的 Todo，新任务开始时清空旧清单。顶栏可以收起对话。当前工程与候选草稿共用结构树，回看候选草稿时直接切换画布。[工作台](../../desktop/src/renderer/src/components/editing/EditorPage.vue) · [成片结构树](../../desktop/src/renderer/src/components/editing/FilmStructureTree.vue)

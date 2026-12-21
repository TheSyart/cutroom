# 组件与编辑状态

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[组件实现](../../desktop/src/renderer/src/components/editing/)、[编辑状态](../../desktop/src/renderer/src/components/editing/editingStore.ts)

Cutroom 仅保留面向创作者的审片、方向核定与轻量样式微调组件，不暴露底层视频参数表单：

- **素材与重连**：工程素材树负责导入、来源浏览、候选收藏与离线原片重连。
- **播放器与划帧**：零重挂载单播放器在结构树 16:9 视口与悬浮画中画间无缝切换，按当前时间线合成画面、动效与字幕。
- **统一动态观察**：画布空间光标与节点微动效（思考呼吸、抽帧扫描、听声波纹、绘制流光）和顶部灵动岛共享同一 `video_agent_activity` 事件流，同时覆盖内置 Agent 与外部 MCP。
- **创作库与暂选**由 [CreativeLibrary](../../desktop/src/renderer/src/components/editing/CreativeLibrary.vue) 共用目录、筛选和详情。素材管理和动效系列沿用专用组件。[暂选状态](../../desktop/src/renderer/src/components/editing/shotSelection.ts) 按会话保存，发送成功只清除随该请求发出的临时引用。用户在等待期间新增的选择仍然保留。
- **创作记忆**显示适用范围和来源。用户可暂停学习，修正或遗忘偏好。个人记忆与案例的管理独立于时间线撤销。
- **样式与交付**通过统一工程命令提交字幕样式、封面等改动。导出视频、音频或字幕依据所选工程快照执行。内外 Agent 均按当前授权和实际可用工具工作。

画布节点引用必须携带对象身份与时间范围，确保自然语言指代精准；外部 MCP 改动在灵动岛和行动流中清晰标明来源并支持一键撤销。

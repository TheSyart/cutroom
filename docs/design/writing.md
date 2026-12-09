# 剪辑界面文案

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-09<br>
> 事实源：[编辑器](../../desktop/src/renderer/src/components/editing/)、[叙事审阅卡](../../desktop/src/renderer/src/components/conversation/takeover/NarrativeReviewCard.vue)、[导出窗口](../../desktop/src/renderer/src/components/editing/EditorExportModal.vue)、[设置导航](../../desktop/src/renderer/src/components/settings/settingsSections.ts)

文案遵循**创作者语言优先、去工程术语**原则：

- **动作与引导**：动作名称直接说明创作意图，例如「导入素材」「微调样式」「发给 Agent」「一键撤销本轮」。避免在主界面暴露「r24 / 草稿代数 / 素材已读 100% / 帧号 / JSON」等内部工程术语；模型未配置提示须面向全部模型套餐与本地 CLI，不绑定单一厂商名称。
- **设置路径**：使用界面标签并放在中文引号内，例如「设置 › 工作区与缓存 › 媒体代理与渲染缓存」「设置 › 开放平台」。
- **审阅剪法时**：用「新的第一句」或「保留的开场」交代开头，用「改变的剪接点」指出需要对读的位置；用户可以「采用这个剪法」或「退回修改」。
- **极简交付时**：提供「推荐成片（1080P）」「4K 超清」「仅导出音频」三档用途描述，附带「同时导出 .srt 字幕文件」与「添加 Cutroom 片尾（2 秒 · 静音）」两项开关。
- **模型与外部 Agent 回执**：清楚标注操控来源（如「Cutroom Agent」或外部「Codex MCP」），让用户随时知道是谁执行了当前改动。[模型回执](../../desktop/src/renderer/src/components/editing/CliModelReceipt.vue)

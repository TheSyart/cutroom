# 剪辑界面文案

> 文档状态：Active<br>
> 面向读者：设计者、开发者<br>
> 最后核验：2026-12-05<br>
> 事实源：[编辑器](../../desktop/src/renderer/src/components/editing/)、[叙事审阅卡](../../desktop/src/renderer/src/components/conversation/takeover/NarrativeReviewCard.vue)、[导出窗口](../../desktop/src/renderer/src/components/editing/EditorExportModal.vue)、[设置导航](../../desktop/src/renderer/src/components/settings/settingsSections.ts)

动作名称直接说明操作对象，例如「导入素材」「清理缓存」「添加到对话」。时间读数注明源素材时间或工程时间。出错时给出用户可判断的原因和可执行的下一步，例如重新定位源文件、检查 FFmpeg 或安装本地模型套件。

设置路径使用界面标签并放在中文引号内，例如「设置 › 媒体与转写 › 本地模型套件」。工程、草稿、源素材、转写与呈现字幕各有不同的保存与编辑含义，在说明中沿用界面名称。

- **审阅剪法时**，用「新的第一句」或「保留的开场」交代开头，用「改变的剪接点」指出需要对读的位置。「时间线字幕」按成片时间显示，「原声转写」标明素材名和源时间。用户可以「采用这个剪法」或「退回修改」。
- **导出时**，选项写作「添加 Cutroom 片尾」，旁边注明「2 秒 · 静音」。导出详情用「成片时长」显示包含已选片尾的视频总长。只导出音频时显示「音频时长」，同时导出视频和独立音频时分别列出两者的时长。

模型回执显示本工程中对应提供方最近一次调用的记录。「选择」和「发送」分别列出当时选定和实际传给 CLI 的型号，缺省时显示「CLI 默认」。「服务端确认」列出提供方回报的型号，未回报时显示「尚未回报」。[模型回执](../../desktop/src/renderer/src/components/editing/CliModelReceipt.vue)

# Cutroom 版本记录

## [未发布]

- 将最近工程、素材库、多轨时间线、预览、参数检查器、项目 Agent 与导出放在同一个剪辑工作区。
- 支持本地 Whisper 和阿里云 Fun-ASR、字幕编辑、口播与画面精剪、草稿复核及动效绘制。
- 工程持久数据集中在 `.cutroom/`，可重建的代理、缩略图、波形和抽帧归属本机媒体缓存。
- 正式用户配置迁移至 `~/Library/Application Support/Cutroom`，日志迁移至 `~/Library/Logs/Cutroom`。升级过程保留旧版源文件。详见[备份与迁移](../architecture/global-state-store.md)。
- 新增外部 Agent 插件体系与多商店上架构建：通过首次启动液态玻璃授权卡、工作台初始化第 4 项与「设置 › 外部 Agent 插件」一键授权装卸 Antigravity / Claude Code / Codex / Cursor / Claude Desktop 插件包（10 项 `cutroom-*` 命名空间技能，含 `script-writer` 与 `concept-explainer`、自动商店去重与旧裸配置迁移），并支持 `npm run build:marketplace-plugins` 编译校验三大商店发布包。
- 外部 MCP 协议自举与传输层加固：新增握手 `initialize.instructions` 与免绑工程只读工具 `cutroom_skill`（`#ID` 切片与 `.cutroom/skills` 工程私有技能继承）；`cutroom-mcp` 支持跨平台数据目录寻址与 `--bootstrap` 优雅引导态；本地 stdio 桥接切换至 `node:http`（960s 窗口）、禁止超时重发写操作并在重启后自动恢复已绑定工程。
- 剪辑、动效与封面 MCP 实战修复：`video_cover` 支持 `background: true` 后台异步扩图与轻量 `status` 本地文件路径查询；同轨相邻片段新增 `<= 5ms` 亚帧浮点自动吸附；`video_motion_inspect` 新增 `overlay_backdrop_occludes_video` 全屏底幕遮挡视频告警。
- 品牌视觉统一 SVG 化与即开即用体验：新增 [cutroom-app-icon.svg](../../assets/brand/cutroom-app-icon.svg) 与全新 DS-04 暗房版 [repository-cover.webp](../../assets/brand/repository-cover.webp)，将桌面端应用图标统一为平面「暗房光圈花」SVG 渲染；彻底移除开屏视频动画（`LaunchFilm` 及 3 个 MP4，减少约 35.7 MB 打包体积）与多余连接提示卡，打开应用零闪屏直达主工作台。
- 封面技能聚焦电影感真人科技风（`cinematic-tech`）：清理 `video-cover` 其余旧风格，收敛为「顶部斜体白字压发梢 / 用户指定真人暖金逆光 / 电影景深背景 / 白瓷亮釉立体 Logo / 明黄干刷黑字小标题」五大视觉支柱与三大构图母型，并同步升级 `cover-brief.ts` 五比例重构图提示词。

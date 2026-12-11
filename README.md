# Cutroom

![Cutroom · AI 视频剪辑工作台](assets/brand/repository-cover.webp)

Cutroom 是 macOS 上的开源 AI 视频剪辑工作台。导入口播或录屏，告诉 Agent 哪些内容值得保留。在场景画布回看剪口和字幕，可以继续提修改，也可以让 Agent 完全托管剪辑、审片和交付。

[从源码启动](#从源码启动) · [第一次剪辑](docs/user/getting-started.md) · [文档中心](docs/README.md)

## 剪第一条视频

1. **导入素材。** 在首页新建工程，点「导入素材」选择视频、图片或音频。做无素材动效短片时，也可以直接在底部输入第一幕的内容。
2. **告诉 Agent 怎么剪。** 在「设置 › ACP」或「设置 › API Key」配置模型。在工程底部的对话中说「把这段口播里的重复试讲剪掉，保留最后一次完整演示，给保留下来的台词加字幕」。选择「完全权限」可在对话里确认剪法，选择「完全托管」由 Agent 完成剪辑和审片。
3. **回看并导出。** 点选一幕回看，或点「查看成片」播放整个工程。要改某处，点选对应片段、字幕或动效部件，再告诉 Agent 怎么改。可以从顶栏「导出」指定文件格式和位置。

## 让 Agent 在画面上绘制动效

在底部对话里描述要演示的过程，例如「在这句口播旁边画出请求从 Agent 发到工具、再返回的过程」。模型选择器中的「动效强度」可设为无、低、中或高。

「成片结构」按幕列出已有画面。点「放大查看整幕」播放完整合成，也可单看对象和可编辑部件。例如选中银河恒星盘的旋臂，提出「让它转 90 度，持续 4 秒」。勾选「跟随 Agent」可看到工程操作所涉及的目标，回读结果会写入同一对话。

## 在外部 Agent 中操控同一工程

除了在应用内对话，Cutroom 也支持把官方插件包（`cutroom-mcp` 35 项剪辑/动效/封面工具 + 8 项 `cutroom-*` 导演/运镜/动效/封面技能）一键装载到本机 **Antigravity、Claude Code、Codex、Cursor、Claude Desktop** 中。首次启动检测到本机外部 Agent 时可一键授权装载，也可以随时在「设置 › 外部 Agent 插件」管理安装、热更新与零残留卸载，或复制通用 `npx -y cutroom-mcp --stdio --launch --bootstrap` 配置接入任意 MCP 客户端。外部 Agent 的每一步操作都会实时演播在 Cutroom 画布与顶部灵动岛，并可通过导演备忘录随时切回应用内无缝续剪。

## 从源码启动

准备一台 Mac，安装 Git、Node.js 22 或更新版本，以及 Xcode 26 或更新版本和配套的 macOS SDK。在终端运行：

```sh
git clone https://github.com/TheSyart/cutroom.git
cd cutroom
./启动.command
```

首次启动会安装项目依赖、构建桌面应用并打开工作台。手动剪辑可以直接开始。使用转写、配音、生图与导出时，在「设置 › 媒体引擎」检查云端媒体凭据与工具：

| 用途             | 需要准备的内容                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| 导出 MP4         | 通过 `brew install ffmpeg-full` 安装 FFmpeg 和 ffprobe，烧录字幕需要 subtitles 滤镜。                             |
| 云端语音转字幕   | 在「设置 › 媒体引擎」配置阿里云百炼（`qwen-audio-3.1-asr-flash-filetrans`）或火山引擎（`volc.seedasr.auc`）凭据。 |
| 生图、视频与配音 | 复用 ACP 原生生图，或在同一页面配置阿里云百炼与火山引擎按量凭据（双云能力可独立混搭）。                           |

## 工程保存在哪里

每个工程都是一个文件夹。`timeline.json` 保存时间线，`assets/` 保存导入的素材，隐藏目录 `.cutroom/` 保存工程修订、转写、动效和精剪草稿。备份时复制整个工程文件夹。模型配置、会话和可重建的媒体缓存有各自的本机位置，见[存储与迁移](docs/architecture/global-state-store.md)。

## 开发与许可

本地运行 `make check` 检查代码并执行测试。开发环境、模块分工和真实 Electron 验收命令见[开发指南](docs/development/README.md)。安装预览版前，可按[安装包核验说明](docs/release/unsigned-preview-notice.md)检查下载文件。

Cutroom 采用 [MIT 许可证](LICENSE)。应用图标、字标与封面见[品牌素材](assets/brand/README.md)。

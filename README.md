[![Cutroom · AI 原生剪辑工作台，点击观看宣传片《心跳 Ⅱ》](assets/brand/readme/cutroom.svg)](https://cutroom.shanchen.space/media/Heartbeat-II-52s-zh.mp4)

<h1 align="center">AI 原生剪辑工作台</h1>

<p align="center">
  <strong>你来导演，AI 来剪。</strong>
</p>

<p align="center">
  <a href="https://cutroom.shanchen.space/media/Heartbeat-II-52s-zh.mp4">▶ 宣传片《心跳 Ⅱ》 · 52 秒</a> ·
  <a href="https://cutroom.shanchen.space/media/Heartbeat-II-52s-en.mp4">English</a><br>
  <a href="https://github.com/TheSyart/cutroom/releases/latest"><strong>下载 Mac 版</strong></a> ·
  <a href="https://cutroom.shanchen.space/">官网</a> ·
  <a href="#开始剪辑">上手</a> ·
  <a href="docs/user/README.md">手册</a> ·
  <a href="#从源码启动">源码</a>
</p>

Cutroom 是一款开源的 macOS 视频剪辑应用。**你在画布上决定剪什么、怎么剪，Agent 负责执行。** Cutroom 为你选择的 Agent 提供专业剪辑工具、制作技能和本地创作记忆。

**画布和 Agent 共享同一个工程。** 在画布上选中一幕，Agent 能直接定位到对应的素材、字幕和动效。在外部客户端改完这一幕，回到 Cutroom 就能播放和撤销。换一个 Agent，也可以从当前版本、导演备忘录和审片意见接着剪。

## 01　剪辑工作台

![Cutroom 示例工程，画布从左到右展示素材、大纲、成片总览、段落和场景，底部是 Agent 对话框](assets/brand/readme/workspace.webp)

工作台把时间线按影片结构展开。你可以先看全片，再沿着段落找到某一幕，最后定位到一句字幕或一个动效部件。

- **素材与大纲**　查看原片、图片和音频的使用情况，在同一块画布上核对剪辑大纲和分镜。
- **场景与对象**　从「成片总览」展开段落和场景。在场景卡点「发给 Agent」，或把动效部件添加到对话，指明返修范围。
- **执行与跟踪**　顶部显示当前任务，画布标出 Agent 正在处理的节点。开启「跟随」可跟踪操作，切到「对比」查看改动。
- **决策与撤销**　「完全权限」在需要取舍时向你提问。「完全托管」由 Agent 连续剪辑、审片和交付。可在工作台撤销修改或恢复托管前的版本。

[工作台上手指南](docs/user/getting-started.md) · [接入外部 Agent](#接入外部-agent)

## 02　Agent 接入与制作技能

|                                              外部插件配置                                              |                                             制作技能管理                                             |
| :----------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------: |
| [![为外部客户端安装 Cutroom 插件](assets/brand/readme/plugins.webp)](assets/brand/readme/plugins.webp) | [![在设置中查看内置及自定义 Skills](assets/brand/readme/roles.webp)](assets/brand/readme/roles.webp) |

应用内外的 Agent 使用同一套工具和技能。工具负责读写工程，技能提供制作方法和审片标准。

- **应用内对话 · ACP**　在 Cutroom 中调用本机已登录的 Codex、Claude Code、Antigravity 或 Grok。可以切换模型，继续当前工程对话。
- **外部客户端 · MCP**　在支持 MCP 的 Agent 中打开授权工程。完整桌面端提供 35 项工具，支持读取、预演、写入和回读。修改会同步到工作台。
- **制作技能 · Skills**　10 个角色覆盖文稿、概念讲解、剪辑导演、口播精剪、声音设计、字幕制作、动效导演、运镜与转场、视频封面和平台发布。可按项目补充自己的技能。

[工具与技能指南](docs/user/cutroom-agent-tools-and-skills.md) · [查看技能源文件](skills/)

## 03　创作库与本地记忆

|                                           动效参考 · 模型评分柱                                           |                                           镜头预览 · 白模环绕                                           |
| :-------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------: |
| [![模型评分柱和帕累托前沿的改写参考](assets/brand/readme/effects.webp)](assets/brand/readme/effects.webp) | [![环绕镜头预览、机位示意和适用场景](assets/brand/readme/camera.webp)](assets/brand/readme/camera.webp) |

创作库统一管理素材、动效、镜头和案例。点「暂选」能把参考带进下一条对话。Agent 根据本期素材和表达目的改写，浏览和暂选不会改动时间线。

- **动效参考**　内置 376 款参考。模型评分柱需要按本期数据重建标尺，帕累托前沿需要重新计算成本与得分。库中示意用于说明设计和动作顺序。
- **镜头设计**　19 个示范按表达目的、手法和载体筛选。15 个白模镜头可独立预览，另有平面重新取景、分层强调、数字匹配和遮挡转场。
- **案例收纳**　Agent 可将有原件、经过独立复核的优质结果收进个人库。案例保留来源和预览，原工程仍保留制作源时，可直接继续修改。
- **创作记忆**　本机记录明确的长期要求和同系列中反复采用的做法。获编辑授权的 Agent 按任务获取相关摘要。你可以查看依据、更正偏好、暂停学习或遗忘。

[创作库使用指南](docs/user/creative-library.md) · [镜头目录](skills/camera-and-transitions/references/shot-library.md)

## 04　画面、声音与混合制作

剪辑、字幕和分层动效可以在工程内完成。需要专业渲染的镜头可以单独交给外部工具，返修时只更新受影响的部分。

| 制作模块 | Agent 如何处理                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| 文稿分镜 | 同步维护口播正文和逐幕设计，把讲解内容对应到画面、动作和声音。                                                |
| 口播精剪 | 按词定位原声，删去口误、重复和多余停顿。重排叙事时可对读原稿与候选稿，试听剪接点。                            |
| 配音字幕 | 分开处理原词、语气和停顿。局部重录后试听前后接缝，按新时长联动字幕、高亮和镜头。                              |
| 分层动效 | 在工程内编辑画面对象、文字、节拍和运镜。改动单个部件时可以保留其他图层。                                      |
| 外部渲染 | Cutroom 可调用本机已登记的 Blender 流程，渲染三维材质、灯光和镜头运动。Agent 也能用其他工具交回源文件和试片。 |
| 版本替换 | 制作源与试片按版本关联。先预览，再决定是否替换时间线上的内容，旧版可回看和恢复。                              |

[逐幕文稿示例](docs/examples/曝光时间-双视图文稿.md) · [配音制作流程](skills/audio-designer/references/narration.md) · [混合制作架构](docs/architecture/hybrid-production.md)

## 05　审片与交付

|                                            全屏审片 · 引用片段                                            |                                             成片导出 · 交付规格                                             |
| :-------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------: |
| [![全屏播放器可引用当前片段和画面对象](assets/brand/readme/review.webp)](assets/brand/readme/review.webp) | [![导出面板提供视频、音频和独立字幕选项](assets/brand/readme/output.webp)](assets/brand/readme/output.webp) |

- **定位返修**　在全屏播放器引用当前片段或对象，把修改意见发给 Agent。外部 Agent 也可以生成本机审片页，对照新旧版本，按时间点提交批注。
- **导出成片**　顶栏「导出」提供 1080P MP4、4K MP4 和仅音频 MP3。可附带独立 SRT 字幕，预览或关闭品牌片尾。
- **保存工程**　工程文件夹保留时间线、制作源和修订记录。导入的视频链接到原片，备份时需一并保存。个人创作库和记忆在本机另行管理。

[存储与迁移](docs/architecture/global-state-store.md) · [常见问题](docs/user/diagnostics-troubleshooting.md)

## 开始剪辑

1. **安装应用。** [官网下载](https://cutroom.shanchen.space/#download)提供 Apple 芯片版，[GitHub Releases](https://github.com/TheSyart/cutroom/releases/latest) 提供 Apple 芯片和 Intel 版本。当前安装包未经 Apple 开发者身份签名与公证，请按[安装说明](docs/release/unsigned-preview-notice.md)核对 SHA-256。
2. **连接 Agent。** 在「设置 › ACP」检测已登录的本机命令行工具，勾选模型并点「同步并启用」。也可通过下方的外部插件接入。
3. **准备媒体服务。** 在「设置 › 媒体引擎」按需配置转写、配音、图片和视频生成服务。导出需要本机可用的 FFmpeg 和 ffprobe。
4. **完成首次剪辑。** 从顶栏导入素材，在底部对话说明要保留和删减的内容。从「成片总览」播放、返修，确认后导出。[查看完整教程](docs/user/getting-started.md)

### 接入外部 Agent

保持桌面端运行，在「设置 › 外部 Agent 插件」为 Codex、Claude Code、Antigravity、Cursor 或 Claude Desktop 授权安装。新开会话，指定 Cutroom 工程并授权编辑。

其他支持 MCP 的客户端可使用[通用连接配置](packages/cutroom-mcp/README.md)。从源码启动连接器时，客户端命令填 `node`，参数填下方脚本的绝对路径和 `--stdio`。

```sh
node packages/cutroom-mcp/bin/cutroom-mcp.mjs --stdio
```

### 从源码启动

需要 macOS、Git、Node.js 22 或更新版本、Xcode 26 或更新版本及配套 macOS SDK。

```sh
git clone https://github.com/TheSyart/cutroom.git
cd cutroom
./启动.command
```

首次启动会安装依赖并构建应用。运行 `make check` 执行代码检查和测试。

[文档中心](docs/README.md) · [架构总览](docs/architecture/overview.md) · [开发指南](docs/development/README.md) · [品牌素材](assets/brand/README.md) · [MIT 许可证](LICENSE)

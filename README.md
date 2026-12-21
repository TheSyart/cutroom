# Cutroom

![Cutroom · AI 原生视频剪辑工作台](assets/brand/repository-cover.webp)

**Cutroom 是一款运行在 Mac 上的开源 AI 原生剪辑应用。你选择 Agent，Cutroom 提供专业剪辑工具、制作技能和能持续积累的创作经验。**

用你熟悉的 Agent 写稿、剪口播、做动效，回到 Cutroom 看画面、听声音、标出想改的地方。工程保存在本机。换一个支持 MCP 的 Agent，仍能读到同一条时间线、上一版的制作源和导演备忘录。

[下载 Mac 版](https://github.com/TheSyart/cutroom/releases/latest) · [开始剪辑](#开始剪辑) · [接入外部 Agent](#接入外部-agent) · [从源码启动](#从源码启动) · [使用手册](docs/user/README.md) · [文档中心](docs/README.md)

## 开始剪辑

从[官网](https://cutroom.shanchen.space/#download)下载 Apple 芯片版，或到 [GitHub Releases](https://github.com/TheSyart/cutroom/releases/latest) 选择 `arm64`（Apple 芯片）或 `x64`（Intel Mac）的 DMG。当前安装包未经 Apple 开发者身份签名与公证。按发布说明核对 SHA-256，再把 Cutroom 拖入「应用程序」。升级时建议先备份工程文件夹和链接的原片。

1. **建一个工程。** 从首页新建工程，导入口播、录屏或照片。只有想法也能开始，先让 Agent 写稿、拆镜头。
2. **选择执行者。** 在「设置 › ACP」连接本机 CLI 并同步模型，或直接在外部 Agent 里打开这个工程。需要一起定方向时选「完全权限」，愿意交给 Agent 连续制作时选「完全托管」。
3. **说清要留下什么。** 比如「把三次试讲剪成一次。保留最后一次完整演示和原声，给讲到价格的地方加字幕。先给我看这一段。」
4. **看完继续改。** 在画布点选一幕、一句字幕或一个动效部件，直接说「这里让观众看清 55 分，多停一下」。确认后可从顶栏导出视频，也可以另存音频或字幕。

初次使用可跟着[第一次剪辑](docs/user/getting-started.md)操作。想从一句选题开始，可以看看[从口播文稿到逐幕设计的例子](docs/examples/曝光时间-双视图文稿.md)。

## 做下一期时，留下上一期最有用的部分

> 这期仍然比较四个模型。沿用上次评分柱的材质和推镜，先讲同分时谁更便宜，再画预算下的选择。分数以我这次给的表为准。

- **创作库。** 一个入口找素材、动效、镜头和案例。先选想表达的意思，再看适合截图、分层图表、三维场景或转场的拍法。暂选的参考会跟着下一条对话发送。
- **专业制作。** 10 个制作角色覆盖文稿、剪辑、配音、字幕、动效、运镜、封面和发布等工作。内置 376 款动效参考和 19 个镜头示范。评分柱与帕累托前沿由 Agent 读懂原作后，按本期数据重新设计。
- **混合渲染。** 字幕和分层动效可以直接在工程里编辑。复杂灯光、材质与摄影机运动可以交给 Blender。Cutroom 能执行本机已登记的制作流程，保存源版本和试片。能用其他本地工具的 Agent 也可以交回制作源和结果。
- **局部返修。** 比如把丙从 55 分更正为 56 分。Agent 重新计算前沿，调整受影响的旁白、字幕和镜头，预演时长变化后再替换。需要保护音乐卡点时可以限定总长。替换支持整组撤销。
- **本机创作记忆。** 明确偏好和反复采用的做法可以延续到同类任务。获得工程编辑授权的 Agent 按本次请求读取相关摘要和允许复用的案例。你可以更正、暂停学习或遗忘。旧片的分数、价格仍属于旧片。

了解[创作库、配音与记忆](docs/user/creative-library.md)，或查看[混合制作的工程约定](docs/architecture/hybrid-production.md)。

## 接入外部 Agent

保持 Cutroom 桌面端运行。在「设置 › 外部 Agent 插件」中，可以为 **Codex、Claude Code、Antigravity、Cursor 和 Claude Desktop** 装载插件。其他支持 MCP 的客户端可以使用[通用连接配置](packages/cutroom-mcp/README.md)。从仓库直接启动本地连接器时，客户端的命令填 `node`，参数填下列脚本的绝对路径和 `--stdio`。

```sh
node packages/cutroom-mcp/bin/cutroom-mcp.mjs --stdio
```

在外部 Agent 的新会话里试一句话。

> 打开 Cutroom 的「本周评测」，先看工程和上次的导演备忘录。只把开场第二句的字幕改成「每次任务要花多少钱？」，预演后保存，告诉我改了哪里。先别导出。

回到 Cutroom 核对这句字幕，还可以继续说「旁白保持原样，价格出现时再切到柱图」。外部连接默认在后台工作。完整桌面端的 MCP 接口包含 35 项工具，具体可用项以当前连接返回的清单为准。独立审片、媒体生成和托管交付各有宿主与依赖要求。详见[跨 Agent 使用指南](docs/user/cutroom-agent-tools-and-skills.md)。

## 从源码启动

准备 macOS、Git、Node.js 22 或更新版本，以及 Xcode 26 或更新版本和配套 macOS SDK。

```sh
git clone https://github.com/TheSyart/cutroom.git
cd cutroom
./启动.command
```

首次启动会安装依赖、构建应用并打开工作台。按需要准备媒体工具。

| 要做的事             | 本机准备                                                                            |
| -------------------- | ----------------------------------------------------------------------------------- |
| 视频导出和字幕烧录   | FFmpeg 与 ffprobe。烧录字幕需支持 subtitles 滤镜，可使用 `brew install ffmpeg-full` |
| 转写、配音和生成素材 | 在「设置 › 媒体引擎」检查所选服务和凭据，也可使用宿主支持的原生生成能力             |
| 专业外部渲染         | 按制作源准备 Blender、Node.js、字体及依赖。执行自定义多步流程前先在本机核验并登记   |

## 保存与开发

每个工程是一个文件夹。`timeline.json` 保存时间线，`production/` 保存制作文件，`.cutroom/` 保存修订、草稿和版本数据。备份整个目录时也要保留链接的原片。个人创作库、创作记忆和本机设置另行备份，见[存储与迁移](docs/architecture/global-state-store.md)。

本地运行 `make check` 检查代码与测试。参见[开发指南](docs/development/README.md)、[架构总览](docs/architecture/overview.md)和[安装包核验说明](docs/release/unsigned-preview-notice.md)。

Cutroom 采用 [MIT 许可证](LICENSE)。应用图标、字标与封面见[品牌素材](assets/brand/README.md)。

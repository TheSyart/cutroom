# 存储、备份与迁移

> 文档状态：Active<br>
> 面向读者：用户、开发者、支持人员<br>
> 最后核验：2026-12-21<br>
> 事实源：[工程读写与撤销](../../packages/core/src/editing/project-store.ts)、[工程设置与谱系](../../packages/core/src/editing/project-manifest.ts)、[导出作业](../../packages/core/src/editing/export-jobs.ts)、[输出回执与素材扫描](../../packages/core/src/editing/workspace-inputs.ts)、[制作资料索引](../../packages/core/src/editing/production-artifacts.ts)、[精剪任务](../../packages/core/src/editing/edit-run.ts)、[旧工程迁移](../../packages/core/src/editing/project-layout.ts)、[用户配置迁移](../../packages/core/src/runtime/cutroom-profile-migration.ts)、[桌面配置](../../desktop/src/main/config.ts)、[媒体缓存](../../packages/core/src/editing/media-cache.ts)

## 复制、备份工程

复制整个工程文件夹，包括隐藏的 `.cutroom/`、素材目录 `assets/` 和时间线。新导入的视频在 `assets/` 内使用指向原片的链接，搬迁时还要复制实际原片。重新打开后如导入的视频显示离线，点「重新链接」并选择原片或所在文件夹。新工程写入 `timeline.json`，旧工程继续兼容 `video-edit.json`（优先读取先匹配的既有清单，不破坏旧工程）。导出到工程外的视频和独立音频需要单独备份。

从「创作库 › 素材」引入的个人素材可能仍引用本机原件。备份时还要保存本机数据目录下的 `resource-library/`，其中含目录数据库和原件。[资源库实现](../../packages/core/src/media/resource-library.ts)

### 工程内文件事实源、触发条件与恢复边界

| 工程内的位置                                           | 类别           | 事实源 / 镜像角色                                                                                                                                                                                                                                        | 产生条件                                        | 备份与恢复边界                                                                |
| ------------------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `timeline.json`（新工程）/ `video-edit.json`（旧兼容） | **必需**       | **唯一剪辑事实源**：资产清单、轨道、片段、字幕、镜头、动效场景、`narrationBindings` 与可选持久化 `structure`（已确认大纲/章节/场景；未保存时结构树按时间线实时推导）。                                                                                   | 工程创建与每次编辑保存                          | 必须备份。普通编辑的撤销/重做栈在 Core 进程内存中，重开后从已保存时间线继续。 |
| `.cutroom/project.json`                                | **必需**       | **工程元数据与设置事实源**：名称、画幅、帧率、默认导出设置（含 `brandOutro`、`exportSrt`）、封面摘要、统计快照及可选 `lineage`（同题变体来源工程 ID、基准修订与说明；未知历史关系保持缺省）。                                                            | 工程创建、设置更新与保存同步                    | 必须备份。与 `timeline.json` 的 `projectId` 一致。                            |
| `.cutroom/workspace.json`                              | **必需**       | **会话绑定与轻量镜像**：绑定 `chatSessionId`、`manifest`（指向 `timeline.json` 或 `video-edit.json`）、编辑权限及同步后的 `motionEnabled` 布尔授权镜像（读取旧工程 `motionIntensity` 时自动无损迁移）。                                                  | 打开/绑定工程会话                               | 必须备份；会话正文位于本机数据目录 `sessions/<chatSessionId>/log.jsonl`。     |
| `.cutroom/director-notes.json`                         | 按功能生成     | **跨端导演备忘录**：内置 Agent 与外部 MCP 共享的阶段目标、风格指令与交接摘要。                                                                                                                                                                           | 调用 `video_handoff_note`                       | 建议随工程备份。                                                              |
| `production/`                                          | 按制作任务生成 | 输入文件和取出的工作副本                                                                                                                                                                                                                                 | 登记、修改或使用外部工具                        | 保留可编辑源、配音、绘制代码及依赖说明                                        |
| `.cutroom/production/`                                 | 有制作源时必需 | 按内容摘要存放的已登记源和试片媒体，对应时间线中的制作记录                                                                                                                                                                                               | 登记版本或核验试片                              | 连同清单备份。不能仅凭预览代理重建                                            |
| `.cutroom/production-index.json`                       | 按功能生成     | **制作资料角色索引**：按逻辑角色（`script` / `shotbook` / `brief` / `review` / `delivery` / `reference`）、格式、确认状态与对应修订登记工程内自定义文件名（如 `generated-inputs/口播.json`、`production/SHOTBOOK.md`）；旧工程缺索引时按安全白名单回退。 | 登记制作资料（`video_handoff_note`）            | 建议随工程备份；不复制整份时间线。                                            |
| `.cutroom/export-jobs/<jobId>.json`                    | 按功能生成     | **正式导出作业历史**：每次手动/Agent/托管导出的参数、路径、大小、音视频流信息与 SHA-256，用于查询导出历史与核验文件是否变动。                                                                                                                            | 每次正式 `video_export` 或托管交付              | 建议随工程备份；外部路径成片需另行备份文件本体。                              |
| `.cutroom/output-receipts.json`                        | 按功能生成     | **工程内输出指纹表**：记录工程内已导出成片的相对路径、文件指纹与 SHA-256，用于在扫描工作区素材时把既有成片归入 `outputs` 而非 `unresolved` 待导入素材。                                                                                                  | 工程内导出或显式校验登记旧 `导出回执.json`      | 建议随工程备份；文件字节被篡改或替换后自动失效。                              |
| `.cutroom/precision/film.json` 与 `<runId>/run.json`   | 按功能生成     | **自主精剪运行记录**：`film.json` 为采用版本指针（`{ runId, revision }`），`latest.json` 指向最近任务，`<runId>/run.json` 保存带本机 HMAC 签名的基础时间线、草稿代次与审片证据。                                                                         | 启动自主精剪或完成托管交付                      | 恢复既有未完成精剪或「恢复开工前版本」须同时保留本机 `precision-run.key`。    |
| `covers/`、伴随 `.srt`、`.cutroom/skills/`             | 按功能生成     | 封面版本集、显式导出的伴随字幕与项目专用 Skill 覆盖。                                                                                                                                                                                                    | 显式生成封面、开启 `exportSrt` 或添加工程 Skill | 随工程目录一并备份。                                                          |
| `.cutroom/analysis/transcripts/`                       | **可重建缓存** | 单素材转写与词级时间戳缓存（按文件签名与内容摘要校验）。                                                                                                                                                                                                 | 调用 `video_transcribe` 或语音审计              | 可删除重建，不影响已保存的时间线与字幕。                                      |

> 宿主动效触发指引（`templates/agent/motion/SKILL.md`）随应用打包并在绑定工程会话时由宿主注入运行时上下文，不属于工程目录内的持久文件。

普通时间线的撤销、重做栈保存在 Core 进程内存中。重启应用或在新进程中打开备份后，从已保存的时间线继续编辑。完全托管成功交付后，若工程仍是交付时的修订且没有正在运行的剪辑任务，可从「新成片」恢复开工前的时间线。要保留可独立打开的版本，需备份工程目录及所链接的原片。

首次打开旧工程时，程序将 `.video-edit-agent/` 中的持久数据及旧项目的 `.emperor/skills/` 校验复制到 `.cutroom/`。源目录保留。新旧目录之间有冲突时会提示处理。预览代理与抽帧可以重建。与本机签名绑定的既有精剪授权需要原来的 `precision-run.key`，移动机器或恢复配置时应一并保管。

## 本机数据

默认配置下，模型、转写、网络搜索与生图设置写入数据目录的 `cutroom.config.json`。备份时连同 `secrets/local.key` 一起保存。若通过 `CUTROOM_CONFIG_PATH` 将这份配置指定到了目录外的绝对路径，还须备份该文件。[统一配置迁移](../../packages/core/src/config/cutroom-config.ts) · [配置路径解析](../../packages/core/src/config/cutroom-config-io.ts)

| 位置                                            | 包含的内容                                                                                                        | 备份方式                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `~/Library/Application Support/Cutroom`         | 模型与转写设置、加密密钥、精剪签名密钥、会话、附件、Token 记录、用户 Skills、项目索引、界面偏好及本地开源语音缓存 | 退出应用后复制整个目录。单独复制模型配置无法恢复其加密凭据。 |
| `~/Library/Caches/com.video-edit-agent.desktop` | 按配置与工程分隔的代理、缩略图、波形、抽帧                                                                        | 可重建。在「设置 › 工作区与缓存 › 媒体代理与渲染缓存」清理。 |
| `~/Library/Logs/Cutroom`                        | 正式配置的桌面与 Core 日志                                                                                        | 仅在排查时保留需要的日志。                                   |

可重建媒体缓存在缓存根下按配置路径哈希、工程路径哈希、类别建立子目录，类别为 `proxies/`、`thumbnails/`、`waveforms/` 和 `frames/`。

最近工程索引保存访问位置，迁移时还需复制这些位置上的工程文件夹。新建工程在默认配置下使用 `~/.cutroom/projects/`，指定独立数据目录时默认使用 `<数据目录>/user-projects/`。若已在设置里选择新建项目位置，以选定的目录为准。[工作区路径解析](../../packages/core/src/api/core-api.ts)

云端媒体与语音凭据加密保存在 `<数据目录>/media_suite_config.json` 中，角色音色样本与云端音色 ID 保存在 `<数据目录>/resource-library/`，迁移新电脑后可在「设置 › 媒体引擎」校验连通性。用户安装的 Skills 位于本机数据目录的 `skills/`，项目专用 Skills 位于工程内。外部 Agent 插件授权记录与首次引导免打扰状态保存在 `<数据目录>/external-agent-plugins.json`，各外部宿主内由 Cutroom 托管写入的插件/技能目录均附带 `.cutroom-manifest.json` 校验清单，用于商店版去重、版本热更新与一键零残留卸载（不触碰宿主账号登录态或用户自有技能）。

### 个人创作库和创作记忆

退出应用后整体复制下列目录，保留同目录下的数据库辅助文件。迁移前应回读已收取的试片和工程引用。

- `resource-library/` 存放个人原件、角色音色与目录。`reuse-v1/` 下的 `ledger.sqlite` 记录使用和案例依据，`cases/` 存放去声预览。案例只能在相符的来源工程中返回对应源引用。[案例实现](../../packages/core/src/editing/reuse/cases.ts)
- `creator-memory/` 存放 [本地创作记忆](../../packages/core/src/memory/creator.ts) 的 `creator.sqlite`。它和工程、导演备忘录、私有 Skill 分开保存。转交单个工程不会附上整个偏好库。
- 进程内的长渲染作业随退出结束。换机时重新检查工具、字体与本机信任的清单。仅有工程目录不授予执行外部脚本的权限。[混合制作](hybrid-production.md)

## 旧版配置升级

1. 退出旧版 Video Edit Agent。默认启动时，Cutroom 检查 `~/Library/Application Support/Video Edit Agent`。显式指定数据目录的实例只使用指定目录。
2. 迁移器取得写锁，在同一磁盘暂存并校验副本。旧版 `computer-use/secrets/local.key` 的保留用途是解密凭据，迁移后位置为 `secrets/local.key`。密封的模型和 Fun-ASR 凭据经解密验证后才发布新目录。旧版文件保留原位置。
3. 在新版中检查最近工程、会话、模型、转写设置和主题。再次启动时，已完成的迁移由回执识别。首次复制中断时，下一次启动会核对暂存目录归属并重试。旧版与新版同时写入时会阻止迁移。

如果新旧两个配置目录都有数据且缺少迁移回执，请先退出应用，分别备份。核对后将需要保留但本次不使用的整份配置移到另外的位置，再启动。请勿混合两份 `local.key`、加密设置与精剪签名文件。找不到原密钥时，保留原始数据，恢复对应备份后重试。上游 Emperor 的个人配置不属于自动迁移源。

## 隔离启动

在启动前设置 `CUTROOM_DATA_DIR` 指定独立配置，必要时再设置 `CUTROOM_CACHE_DIR` 指定缓存根。试用配置的日志保存在 `<数据目录>/logs/`。兼容别名按 `CUTROOM_DATA_DIR`、`VIDEO_EDIT_AGENT_DATA_DIR`、`EMPEROR_CONFIG_DIR` 的顺序选择。不要将试用配置指向现有工作数据目录。

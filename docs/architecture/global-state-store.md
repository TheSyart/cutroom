# 存储、备份与迁移

> 文档状态：Active<br>
> 面向读者：用户、开发者、支持人员<br>
> 最后核验：2026-12-09<br>
> 事实源：[工程读写与撤销](../../packages/core/src/editing/project-store.ts)、[工程设置](../../packages/core/src/editing/project-manifest.ts)、[精剪任务](../../packages/core/src/editing/edit-run.ts)、[旧工程迁移](../../packages/core/src/editing/project-layout.ts)、[用户配置迁移](../../packages/core/src/runtime/cutroom-profile-migration.ts)、[桌面配置](../../desktop/src/main/config.ts)、[媒体缓存](../../packages/core/src/editing/media-cache.ts)

## 复制、备份工程

复制整个工程文件夹，包括隐藏的 `.cutroom/`、素材目录 `assets/` 和时间线。新导入的视频在 `assets/` 内使用指向原片的链接，搬迁时还要复制实际原片。重新打开后如导入的视频显示离线，点「重新链接」并选择原片或所在文件夹。新工程写入 `timeline.json`，旧工程可以继续使用 `video-edit.json`。导出到其他位置的视频和独立音频需要单独备份。

通过「全局资源库」添加的素材引用资源库中的原件。备份时还要保存本机数据目录下的 `resource-library/`，其中含目录数据库和原件。[资源库实现](../../packages/core/src/media/resource-library.ts)

| 工程内的位置                                         | 恢复后可取回的内容                                                                                                |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `.cutroom/project.json`                              | 工程名称、画幅、帧率、动效强度和默认导出设置，包括是否添加品牌片尾。                                              |
| `.cutroom/workspace.json`                            | 绑定工程的 `chatSessionId`、时间线文件名及动效强度。会话正文位于数据目录的 `sessions/<chatSessionId>/log.jsonl`。 |
| `.cutroom/precision/`                                | 精剪任务记录。`latest.json` 指向最近任务，每个任务的 `run.json` 保存带签名的基础时间线、草稿和任务状态。          |
| `.cutroom/analysis/transcripts/`、`.cutroom/skills/` | 工程转写结果和项目专用 Skills。                                                                                   |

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

云端媒体与语音凭据加密保存在 `<数据目录>/media_suite_config.json` 中，角色音色样本与云端音色 ID 保存在 `<数据目录>/resource-library/`，迁移新电脑后可在「设置 › 媒体引擎」校验连通性。用户安装的 Skills 位于本机数据目录的 `skills/`，项目专用 Skills 位于工程内。

## 旧版配置升级

1. 退出旧版 Video Edit Agent。默认启动时，Cutroom 检查 `~/Library/Application Support/Video Edit Agent`。显式指定数据目录的实例只使用指定目录。
2. 迁移器取得写锁，在同一磁盘暂存并校验副本。旧版 `computer-use/secrets/local.key` 的保留用途是解密凭据，迁移后位置为 `secrets/local.key`。密封的模型和 Fun-ASR 凭据经解密验证后才发布新目录。旧版文件保留原位置。
3. 在新版中检查最近工程、会话、模型、转写设置和主题。再次启动时，已完成的迁移由回执识别。首次复制中断时，下一次启动会核对暂存目录归属并重试。旧版与新版同时写入时会阻止迁移。

如果新旧两个配置目录都有数据且缺少迁移回执，请先退出应用，分别备份。核对后将需要保留但本次不使用的整份配置移到另外的位置，再启动。请勿混合两份 `local.key`、加密设置与精剪签名文件。找不到原密钥时，保留原始数据，恢复对应备份后重试。上游 Emperor 的个人配置不属于自动迁移源。

## 隔离启动

在启动前设置 `CUTROOM_DATA_DIR` 指定独立配置，必要时再设置 `CUTROOM_CACHE_DIR` 指定缓存根。试用配置的日志保存在 `<数据目录>/logs/`。兼容别名按 `CUTROOM_DATA_DIR`、`VIDEO_EDIT_AGENT_DATA_DIR`、`EMPEROR_CONFIG_DIR` 的顺序选择。不要将试用配置指向现有工作数据目录。

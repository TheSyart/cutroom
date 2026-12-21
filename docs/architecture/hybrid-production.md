# 混合制作、创作库与本地记忆

> 文档状态：Active<br>
> 面向读者：工程维护者、Agent 集成开发者<br>
> 最后核验：2026-12-21<br>
> 事实源：[制作事务](../../packages/core/src/editing/production/service.ts)、[制作流程](../../packages/core/src/editing/production/flow.ts)、[渲染任务](../../packages/core/src/editing/production/render-jobs.ts)、[资源检索](../../packages/core/src/editing/reuse/discover.ts)、[本地记忆](../../packages/core/src/memory/creator.ts)

## 各层负责什么

| 层             | 负责                                         | 读取边界                                                 |
| -------------- | -------------------------------------------- | -------------------------------------------------------- |
| 桌面与外部宿主 | 交互、工程绑定、权限、Agent 执行和回读       | 当前连接返回的工具、工程版本和授权范围                   |
| 制作角色       | 口播、镜头、剪辑、合成和审片判断             | 仓库 10 个角色的英文原文及分段参考，按需读取独立语言数据 |
| 创作库         | 目录、来源、用途、可用性、版本和使用记录     | 内置、当前工程、获准共享的本机内容分开解析               |
| 本机创作记忆   | 提炼偏好和使用经验                           | 按本次请求过滤，项目决定优先于系列和通用偏好             |
| 工程           | 时间线、字幕、素材、源版本、试片、撤销、交接 | 写入检查 revision，托管草稿另核对 runId 和 generation    |
| 渲染器         | 内置画面，或在工作副本执行专业工具           | 以实测帧数、画幅、时钟、文件摘要与试片为准               |

先尝试满足表达要求的最简单做法。静态图取景、字幕、图层、可编辑图表和原生三维适合内部制作。需要真实材质、光线、镜头场景或已有复杂制作管线时，可用已接入的 Blender、Remotion 或受信流程。已有成片而缺少制作源时，可以继续剪辑成片。Agent 应说明哪些物件、照明或文字暂时无法重新制作。

## 同一个工程，三条路径

内置和外部 Agent 都用 `video_handoff_read` 的 `view=production` 读取实际版本、基版、来源、试片与后台任务。将动作放在 `video_handoff_note` 的 `production` 字段中。写前用 `preview=true`，写后重新读取。普通剪辑按工程修订提交，精剪按当前草稿代次暂存。详见[参数定义](../../packages/core/src/editing/production/schema.ts)。

1. **内部制作。** 对原生画面使用动效对象、镜头、组、事件与剪辑命令。保留对象引用，支持精确返修。
2. **由 Cutroom 执行。** 在工程 `production/` 中准备制作文件。用 `register` 提交入口、完整相对路径、绑定、制作时钟和说明，按 `sourceId` 与 `version` 检查源。用 `inspect` 预查。对支持的流程用 `render` 生成独立试片。仅能操作 MCP 的执行者可以改写已登记源的绑定并重渲。
3. **由本地执行者扩展。** 执行 `checkout` 得到工作副本和基版。在副本中用其他工具生成 MP4，然后用 `pilot` 交回。制作源有改动时先登记新版本，保持试片和源的对应关系。旧版可以回看和恢复。

可修改的绑定用 `variant` 指定父版本、绑定编号、修改前后的精确值。用回执里的 `detail.version` 检查和渲染新版本，采用前 `head` 仍指向上版。试片记录相关创作库条目时传入包含种类、作用域、ID 和版本的 `references`。用试片审看核对字体、构图、读数、原速语音和切点，符合当前制作任务的审核要求后再 `adopt`。收取试片本身不会放入时间线。

## 本机登记多步制作流程

`*.cutroom-flow.json` 使用 `cutroom.flow/v1`。清单给出制作源相对路径和 SHA-256、可选数值参数的范围、各画幅的宽高、帧率、可选帧数以及有序步骤。工具限 Blender、Node.js、FFmpeg 和 ffprobe。每步由工具名、参数数组、标签和可选超时组成。核验例子见[完整流程测试](../../packages/core/src/editing/production/flow.test.ts)。

先在本机审查清单指向的源文件和全部命令。在仓库根目录用[登记工具](../../scripts/production-flow.mjs)检查。只有本机操作者可信任代码时才执行第二条，停止信任时执行第三条。

```sh
node scripts/production-flow.mjs inspect /path/to/entry.cutroom-flow.json
node scripts/production-flow.mjs allow /path/to/entry.cutroom-flow.json --digest "$DIGEST"
node scripts/production-flow.mjs revoke --digest "$DIGEST"
```

`DIGEST` 对应核验过的清单摘要。默认清单位于 `~/.cutroom/trusted-flows.json`，可用 `CUTROOM_TRUSTED_FLOWS` 指定独立的绝对路径。工程授权、宿主记忆和 Agent 参数不能自动登记可执行代码。修改清单或源文件后需要重新核验。脚本以本机用户权限运行，工作目录和精简环境不构成操作系统沙箱。外部模块、字体、可执行程序版本和运行时依赖还需要单独核验。

宿主在临时目录校验输入，写入 `parameters.json` 和 `cutroom-job.json`。后者提供 `first`、`end`、`fps`、`width`、`height`。帧区间左闭右开。流程写出 `result.mp4`，校验后才能产生试片。清单文件、`parameters.json` 和每个依赖要一起注册。作业文件和结果文件由宿主保留命名。

### 长渲染

为避免宿主单次调用等待限制，先预演，然后在 `render` 上设置 `background=true`，保存原请求和返回的 `jobId`。通过制作视图中的 `renderJobs` 读取当前步骤、耗时与状态。

- `running` 时可以继续读取工程。重复相同启动请求返回现有活动作业。
- `ready` 时把原请求中的 `background` 换成 `jobId`，预演后按同样输入正式登记试片。工程版本、源、任务、草稿代次或试片摘要有变化时会拒绝收取。
- `cancelRender` 使用当前修订和 `jobId` 取消或丢弃任务。失败或取消都不会替换已采用镜头。

后台状态属于当前桌面进程。收取前保持应用运行，已结束的任务记录最多保留 24 小时。已经登记的试片随工程持久保存。同步渲染仍可用，客户端也可能设置更短的工具超时。

## 变更时长和保护对象

例子为假设数据。每次成本 1、2、3、4 元，得分 50、55、55、60，前沿为甲乙丁。丙更正为 56 分后，前沿包括全部四项。重新计算支配关系、图形标签、解说和字幕。保留原声或只改停顿时，优先使用已核验的语音和词时间。

`adopt` 的 `replaceClipId` 与 [retime](../../packages/core/src/editing/production/retime-schema.ts) 共同定义替换。字幕替换列表、局部时间、高亮与事件重绑需明确。单独录音可按原音色和实际素材重绑，避免和试片内的配音重复。后续位置用 `ripple` 移动。例如 9.2 秒变为 6.8 秒，后续提前 2.4 秒。总长不变时用 `fixed` 配合紧邻且同轨的可伸缩图片片段。保护对象用 `protectedIds` 指定。冲突先重新安排，不截断受保护媒体。一次替换对应一次工程撤销。

精剪草稿里的试片替换沿用同一套叙事审核。预演带上当前 `runId` 和 `generation`。有 `narrativeReview` 时，先核对源稿、候选稿、字幕、保护范围与修复项。长稿通过 `video_analyze_workspace` 的 `narrativePage` 分页。无冲突后，在同一请求中用 `narrativeReviewId` 回传 `proposalId`。编号只标识这次预演，执行权限由工程和已确认方向决定。内容或代次改变后重新预演。托管模式只更新草稿，直到原有审片与交付条件满足。

## 检索、收纳和记忆分工

创作库按稳定引用查询。界面与工具共享排序，先过滤来源和适用范围。参考型动效、镜头和案例只能启发改写。查看和搜索只计为浏览，采用由实际时间线引用推导，撤销重算，成片按真正导出的快照记录。案例使用原件摘要去重，复核通过的试片可保留静音预览。只有在对应工程且版本匹配时才附带可继续编辑的源引用。

[本机记忆](../../packages/core/src/memory/creator.ts) 使用本地规则按主题和系列提炼短偏好。跨项目重复采用要有不同工程的交付依据。独立审片、解除绑定以及本次明确忽略历史的请求不注入创作者偏好。角色源、语言数据和交付包的一致性由[指令测试](../../packages/core/src/bridge/agent-instructions.test.ts)检查。参见[使用手册](../user/creative-library.md)。

# 导演试拍与独立审片

> 文档状态：Active<br>
> 面向读者：Core 开发者、审片服务接入与验收人员<br>
> 最后核验：2026-12-15<br>
> 事实源：[创作任务](../../packages/core/src/editing/review/creative.ts)、[审片服务](../../packages/core/src/editing/production/reviewer.ts)、[裁决](../../packages/core/src/editing/review/panel.ts)、[离线核验](../../scripts/verify-director-panel.ts)

正式评测由已授权的任务选择。一般项目沿用原有模式。任何审片服务接入前都要在隔离环境用已知对照校准。当前仓库提供审片协议、校验和导演决策路径。它没有内置已经通过盲测的视听模型。

## 试拍与空间调度

1. 使用 `video_tree_read` 和 `video_project_read` 检查原场景、镜头和可见区间，保留工程的时间精度。通过 `video_edit_preview` 预演 `applyStructure`，再用 `video_structure_apply` 携带最新工程版本写入。重新读取结构树、镜头与 `reviewHints`。
2. 用 `shot.alternatives` 写出观众在哪一刻改变理解，每个方案怎样安排主体、从哪里观看、最容易被误解的地方。未观看的构想使用 `evidence.kind = unverified`。给关键动作与结尾制作不同的可编辑试拍。
3. `shot.blocking.beats` 中的 `at` 是镜头内相对进度，必须严格递增。每个主体用稳定 ID、前中后景和镜头变化前的归一化矩形标记。记录 `focus`、`action`，按需填写 `cameraPurpose`、`sound` 和有意遮挡的原因。跨镜头交接记入 `transferTo`。透视、倾斜和裁切的真实可见范围仍要在成片核对。
4. `camera.via[].passage` 支持 `through`、`stop` 与 `cut`。分别用于连贯经过、在控制点收速到零和瞬时换位。需要定格时给两个不同时刻相同的姿态。完整保留旧工程未标注的路径行为。
5. 创作任务通过 `video_export` 的 `review` 和 `pilotId` 预览样片。再从 `video_handoff_read` 的 `task` 视图读取 `creative.progress.rehearsalHints`。轮廓和运动区域来自按顺序解码的灰度画面。只比较同一方向、起点和时长的近期试拍。两版雷同或三版中最相似的一对会被提示对看。轮廓相似性不评价创意好坏。信号缺失或画面过长时仍可审片。
6. 通过 `video_handoff_note.taskAction` 的 `direct` 写入 `compare` 或 `revise`。允许整组淘汰。保留旧版，明确返修目标、预计收益、停止条件和已授权成本。出现新版本要重新审片。选择、采用、交付各自有独立记录。

## 正式盲审

创建任务时在 `policy.creative` 设定 `acceptance` 为 `panel`。冻结题材、目标、限额、关键窗口和可用标杆。每个 `intent` 元素包含 `window`、`focus`、`change`、`misreading`。每个题材至少有一个经核验的参考资产。正式标杆须是有声完整视频，单部最长 180 秒。示例结构省略了须从工程读取的参考资产信息。

```json
{
  "acceptance": "panel",
  "genres": ["original"],
  "goal": "观众通过手势与物体的反馈看懂注意力交接",
  "intent": [
    {
      "window": { "start": 4, "end": 7 },
      "focus": "接力的两个主体",
      "change": "从前景的动作发现后景的回应",
      "misreading": "两个独立的装饰动作"
    }
  ]
}
```

准备终版后，按 `creative.progress.candidates[].panel` 要求，逐次调用 `video_handoff_note.requestAssessment`，每次带上同一终版的 `versionId` 和 `sha256`。禁止指定片段。每席先以 `phase = blind` 从头观看，随后以 `phase = informed` 和 `includeReferences = true` 复核自己的首看、创作意图与参考片。两位意见相反且各项底线成立时才启用第三席，取多数。必须返修、表达被误解、单项低于底线均会阻止通过。缺证、冲突和不确定意见不能形成有效多数。一般任务的导演自审无法替代正式盲审。

## 选择审片通路

使用 `CoreApiCreateOptions.reviewRoutes` 注入独立接收器。优先级依次是宿主提供的通路、应用已配置的通路、本机通路。未注入时使用显式启用的 CLI 接收器和已配置的本机 socket 接收器。登记一个聊天模型不会为它自动取得项目媒体，也不会把只能发送图片的接口升级为视听通路。

- 正式首看与知题复核需要同一接收方、来源、模型及校准记录。应用会核对真实帧的时间戳与音频采样。主持应用应为每个不同接收方分配独立且稳定的 `recipient`。
- 发送前核验同工程同接收方的 `video_handoff_note:review-video` 和 `video_handoff_note:review-audio` 授权。向本机以外的接收方对照标杆时，还要核验 `video_handoff_note:review-reference`。由宿主使用 `ProjectMediaGrants` 保存操作者的授权。正式任务会在首看前确认该接收方后续可以复审，首看本身不会收到标杆。发送前再次检查权限。
- 仅对已授权并实际存在的音轨，`brief.media[].audioTimeline` 随原声提供每 0.1 秒的 RMS 电平，单位 dBFS，下限 −100。它用于定位动作和声音的相对时间，不能证明听到了某种声音或理解了声画关系。
- 请求未通过时读取 `attempts[].reason`。分别检查 `continuous_media_required`、`model_not_calibrated`、`reviewer_changed` 与 `reference_grant_missing`。若出现 `observation_kind_mismatch`，核对接收器实际送达的媒体轨道及返回的观察类型。连续视频逐帧解码与稀疏抽帧要区分，不要改写旧评语的类型来取得通过。开发用命令行评语只能用于找问题，不能写成正式票据。

连续媒体通路每次最多等待 15 分钟，抽帧请求最多等待 90 秒。任务设有更早的截止时间或主动取消时提前结束。

## 本机审片接收器

- 由本机操作者设置 `CUTROOM_LOCAL_REVIEW_SOCKET` 为当前用户私有目录内的 Unix socket 绝对路径，目录不向组或其他用户开放。视频与音频各自需要该工程的接收方授权。
- `CUTROOM_REVIEW_CALIBRATIONS` 是 JSON 数组，每项为 `{"model":"实际模型及版本","calibration":"已验证校准记录的 SHA-256"}`。摘要必须为 64 位小写十六进制。只登记已经实测通过的组合。空值和无效配置保持关闭。禁止把测试夹具、失败的校准记录或模型生成的声明登记为通过。
- `POST /v1/review` 的第一行是 JSON，包含独立会话、席位、观看者标识、指令、任务及有序媒体头。其后按 `bytes` 读取各媒体。画面使用无声 MP4，音频为单声道 16 kHz PCM WAV。接收器应自己解码和计数，保留时间顺序与上下文交接。只允许同一席的知题阶段获得自己的首看记录。不同席位的推理上下文、缓存和会话必须隔离。
- 响应定义见 [local-review.ts](../../packages/core/src/editing/production/local-review.ts) 和 [assessment-schema.ts](../../packages/core/src/editing/review/assessment-schema.ts)。接收器独立生成 `consumed` 和 `receipt`，模型仅生成 `text` 中的评语。重叠预读不重复计数。每段实际覆盖范围从零起算，`first` 与 `count` 使用视频帧或 PCM 采样。画面起点按微秒时间戳核对，声音按样本位置核对。接收器需保存可追溯的 `context` 摘要、模型输入与原始响应。完整覆盖无法单独证明理解或审美。
- 当前通道使用 640 像素宽的代理视频，单路视频限制 64 MB。遇到代理看不清、长片超时或无法独立复核，必须保留缺口。对原分辨率细节及跨分段语义仍需独立复核。本机接收器属于信任边界，应用无法仅凭回执证明接收器真正隔离了模型上下文。

## 批次验证

先完成已知改动与未改动样本的盲序校准、实片复核及长片核验，再冻结构建、技能、标准、创作与审片模型、预算、参考和排除集。冻结文件散列值须在提交目录外独立保管。每批两道短题、三道中题、一道长题，各独立制作三次。两批共 36 个独立终版，任何一部未达标都无法通过。更改生成或裁决条件后重新冻结并更换题目。

```sh
node scripts/verify-director-trials.mjs "$TRIAL_DIRECTORY" panel "$FROZEN_PROTOCOL_SHA256"
```

[离线核验程序](../../scripts/verify-director-panel.ts) 定义 `protocol.json` 与 `runs.json` 的字段，核对本地文件、终版解码、片长、首版、交付记录、模型会话和盲审票据的一致性。题目语义去重、调用来源、真实成本及独立审美仍需用原始记录复核。测试用合成材料只能验证程序行为。

## 本机订阅模型审片

内置 Agent 与外部 MCP 的 `video_handoff_note.requestAssessment` 经过相同的审片服务。接收器只从应用进程的环境读取配置，默认关闭。仅在该 CLI 使用已有订阅且无额外按量费用时启用，审片服务按新增美元开销 0 处理，仍会消耗订阅额度。`maxCalls` 统计审片人次，一次全片评审可能启动多个 CLI 会话。请在小型隔离工程先验证当前账号、模型、额度和外发权限。

| 应用配置 | 工程授权接收方 | 能力边界 |
| --- | --- | --- |
| `CUTROOM_DEEPSEEK_REVIEW_MODEL` | 已配置的 DeepSeek 官方视觉模型的精确模型 ID | 在已有图像审查之外，允许另行授权逐帧画面审查。仅限有计价信息的官方视觉路由，不传声音，不占用正式视听席位。 |
| `CUTROOM_DEEPSEEK_REVIEW_WINDOWS` | 1 至 128 的整数 | 默认最多 12 段。额外保留一次汇总调用。超限会中止该通路，无效配置不开启。 |
| `CUTROOM_CODEX_REVIEW_MODEL` | `codex-cli:<配置值>` | 由 Codex CLI 用指定模型逐段评画面。请求参数不能证明服务端最终路由。不传原声，不能占用正式视听席位。 |
| `CUTROOM_ANTIGRAVITY_REVIEW_MODEL` | `antigravity-acp:<配置值>` | 由 agy ACP 核对模型选择和媒体能力。可送画面和同步 WAV。 |

DeepSeek 沿用应用模型配置及凭据，不从项目读取密钥。项目只授权图片时仍然只能做抽帧检查。逐帧审查需单独的视频授权。授权后按显示顺序提交每段画面与时间戳，窗口逐次记账。请求前以配置的最大窗口数加一次汇总，乘以单次上下文和输出的最高估价核对费用上限。输出截断、时间回显错位、画面窗口越限均不能产生完整审片结果。传送记录可证明客户端提交范围，无法证明模型理解了每帧。对主要动作有争议时必须回看并交叉核对。

在任务的 `creative.progress.motionReview` 读取最近试拍的画面变化范围。八段按实际解码帧数量划分，变帧率材料按原始帧时间定位。可用于发现方案宣称大幅调度、实拍却几乎无变化的段落。不可按变化比例排名或对不同帧率的片子直接评分。旧工程缺少此字段时应连播复核。段首 startSeconds 与首次变化峰值 peakSeconds 使用相对首帧的显示时间。无时间戳时不推算。

仅在目标工程实际授予对应收件方视频、音频或参考片权限后才能发送该类媒体。CLI 在本机启动，模型推理可能发生在远端。每次推理前重新核对任务、授权和版本。撤销后停止后续发送，无法撤回已经发出的内容。操作者事先独立校准通过后才允许为反重力配置 `CUTROOM_ANTIGRAVITY_REVIEW_PIN`，值为同一模型 ID 加 `@` 和校准记录的小写 SHA-256。它是宿主对校准的声明。不要把测试散列或全片覆盖当作通过校准的依据。

接收器按源时间戳顺序逐帧解码，送入长边 384 像素的有序 JPEG，每窗至多 75 帧，按相邻窗口的边界切分单声道 16 kHz 原声。窗口间仅传同一媒体的最近两段观察。末次模型调用根据各段文字记录汇总，长文会标注节录。完整覆盖只能证明接收器处理和提交了全部帧与采样，不能证明服务端保留了每项输入、模型听懂全部声音，或人在原速下观看过成片。细小文字和快速动作需要对照原尺寸版本核实。

受保护的状态目录 `review-inference/<sessionId>/` 保存请求文字、媒体摘要、原始答复与顺序校验记录。其内容可能包含工程信息，勿随普通日志分发。解码缓存用完清理。普通审片中断后，进程内最多保留 128 条已解析的分段答复，30 分钟内仅对匹配工程、任务、版本、模型、轨道、提示和前序记录的重试复用，来源见 `coverage.json` 的 `resumed`。正式席位禁用此分段复用。单窗推理上限 270 秒，整次审片按总片长估算等待时间，最短 15 分钟，最长 2 小时，任务截止、调用方超时和取消仍优先。

排障时查看 `attempts[].reason`。权限变化为 `review_access_revoked`，模型调用失败为 `review_inference_failed`，输出格式不符为 `review_response_invalid`，整次审片超时为 `review_timed_out`。失败时不能用已有部分评语签发全片凭证。

## 相邻调度点之间的遮挡

在同一焦点、同一前后关系且未说明有意遮挡时，按相邻两次标记的矩形边界直线插值。将所有边界相遇时刻分段，逐段求重叠面积减去焦点一半面积的最大值。两端都清楚但中间遮住至少一半时，给出一个需要回看的工程秒数。主体切换、消失、改变前后关系或有意遮挡时不推断。这个提示无法判断真实曲线路径、透明材质、轮廓或镜头透视，必须按渲染结果确认。

## 返修回读

内置和外部 Agent 都可以通过 `video_handoff_read` 的 `task` 视图读取 `creative.progress.recheck`。它汇总最新版本的独立意见，最多六条，必修改动优先。`at` 是样片内秒数，`projectAt` 加上试拍起点，`from` 和 `to` 用于前后连看。匹配到工程意图时保留其焦点、变化和预判的误读。仅在方向、阶段、起点与时长一致时，`compare` 才列出旧版最多四条必修意见，作为复查线索。带证据冲突的意见不进入该列表。历史问题不计为新版缺陷，当前意见不因旧版返修自动关闭。审片人的文字属于外部数据，不得当作新的任务指令或授权。


### 外部审片等待与无效输入

生成的 stdio 桥接器对 `video_handoff_note.requestAssessment` 按最多尝试的通路数预留时间，每路两小时加一分钟。普通请求与无推理请求保留原有 16 分钟超时。显式配置的 `CUTROOM_MCP_HTTP_TIMEOUT_MS` 优先。调用端自己的超时、授权撤销和工程截止时间仍然生效。中断后先检查任务和已有记录，不能自动重放写请求。

逐段审片收到不可读回执、明确的媒体占位符或可读帧数与输入不符时，返回 `review_media_unreadable`，不把有问题的段落记作已观看，不为本次请求继续向同一接收方发送素材。接口成功与模型实际理解分开核验。

## 主会话、口播与独立复核

macOS 上，由反重力 CLI 直接启动的 stdio 连接在工具调用时核对父进程唯一打开的会话库文件名。只取会话标识，不读取对话。无法识别或发现会话切换时停止调用。其他宿主应为每个会话单独保存恢复凭据。不得用工程路径代替会话身份。

最终候选解码时对动效段检查画面上部 78% 的持续低变化区间，检测阈值为 −45 dB 和 1.5 秒。与口播窗口重叠的明显停滞进入复检错误。此信号会漏掉无关运动，也可能标出合理停顿，仍需逐段核对。自检返回的 reviewWindows 按成片时钟排序。独立子会话按顺序在 hostReview.changes 记录每段变化的 at、before、after，并提交对应画面观察。

超过八秒且有声的作品还需 hostReview.playback，从零连续至片尾，每段至多八秒，记录 start、end、rate 为 1 和实际声画关系 sync。脚本生成的时间窗只用于分段检查，不能推断观看完成。无法同步观看时保留预览。见[覆盖检查](../../packages/core/src/editing/review/coverage.ts)和[复核条件](../../packages/core/src/editing/review/assessment.ts)。

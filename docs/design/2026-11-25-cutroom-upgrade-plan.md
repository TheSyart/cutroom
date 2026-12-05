# Cutroom 会话缺陷修复与订阅生图升级完整实施计划

> 文档状态：Active<br>
> 面向读者：Cutroom 开发者、测试人员<br>
> 最后核验：2026-12-05<br>
> 事实源：[剪辑工具](../../packages/core/src/editing/)、[宿主注册与门控](../../packages/core/src/harness/host/host.ts)、[订阅生图服务](../../packages/core/src/media/image-gen/)及[桌面设置](../../desktop/src/renderer/src/components/settings/)

- **文档日期**：2026-11-25
- **审计基线会话**：`b33cce6d771c4b3b`，原作者本机的私有日志位于 `~/Library/Application Support/Cutroom/sessions/b33cce6d771c4b3b/log.jsonl`。该日志未随仓库分发。原审计分析截至 11 月 25 日第 15 回合结束（`seq=43608`）的事件。
- **关联测试工程**：`~/.cutroom/projects/20261125-未命名剪辑-2/`。原审计使用 `timeline.json` revision 27。11 月 28 日回读为 revision 61、56 个片段、71 条字幕、6 幕动效。
- **测试模型路由**：`GPT-6.2-Astra`（`openai-codex` OAuth 订阅模式，`reasoningEffort: xhigh`，上下文窗口 272K）
- **实施状态**：Phase 1、2 的权限、取证、传输、动效事务、原声锚点与修订保护均有源码实现。Phase 3A 的四个设置入口和 Phase 3B 的双订阅后端、素材登记与重绘也已接入。关联工程内有 10 个标记为 `gpt_subscription / codex_cli` 的 PNG，逐项核对了文件头和元数据中的素材 ID。其中 4 个请求了透明背景，对应文件均同时含有可见像素和透明或半透明像素。11 月 25 日记录的 Gemini 容量错误保留作历史记录。11 月 28 日在另一份真实工程副本上完成了双订阅生图、素材入轨及 1080p 导出，结果见第四节。
- **12 月 3 日核对**。剪辑工作台提供「完全权限」和「完全托管」。前者可在对话中确认方案，后者将精剪草稿渲染、审片并在成功交付时自动采用。下文的权限图、计划模式和订阅通道方案记录 11 月 25 日的设计与当时验收。当前工程可见工具及官方 CLI 接入范围见[工具和 Skill 清单](../user/cutroom-agent-tools-and-skills.md)

---

## 0. 已确认的核心产品与架构决策

1. **权限与审核模型（已确认）**：
   - 将原 `ApprovalService('ask' | 'never')` 解耦为三条正交门控：
     - **安全/沙箱提权门控**：`'ask' | 'auto-allow' | 'deny'`。交互式「完全访问（`danger-full-access`）」绑定 `'auto-allow'`，旧版 `never` 事件按沙箱策略迁移。受限子代理或无人值守请求会被单独拒绝。
     - **创意方案签字门控（`video_propose_treatment`、`video_motion_propose`、`exit_plan_mode`）**：方案审核独立于沙箱权限。精剪使用计划审核卡，动效提案使用问答卡；同一会话在当前或紧接的下一回合可一次性承接已签字的相同方案。需要叙事结构审核的精剪提案仍出示专门审核卡。
     - **工程媒体披露与生成门控（`video_inspect_frames`、`video_synthesize_speech`、`video_generate_image`）**：在「完全访问」或存在该工程、工具和接收方的有效授权时可放行。
2. **AI 生图工具定位（已确认）**：
   - **沿用 Cutroom 现有 `web_search` 的配置和显隐方式**（`WebSearchConfigStore` + 动态工具可见性 + `DeepSeekWebSearchGroup.vue` 设置区块），提供开箱即用的内置生图工具 `video_generate_image`。
   - **仅内置双订阅套餐生图（零 API Key）**：
     - **GPT 订阅套餐生图**：直接复用 Cutroom 已有的 `openai_codex` OAuth / 本机 `~/.codex/auth.json` 登录（`CodexSubscriptionAuth` 封装本地订阅存储与刷新锁），通过 `https://chatgpt.com/backend-api/codex/responses` 原生内置 `image_generation` 工具出图。
     - **Gemini 订阅套餐生图**：直接复用本机已登录的官方订阅 CLI（首选 `agy` Antigravity CLI 原生生图能力，次选支持生图的 `gemini` CLI 订阅桥接），严格遵守零凭证触碰原则。
   - **明确不做**：不增加任何 API Key 输入框，不接入 Gemini API Key、OpenAI API Key 或其他第三方 API Key 生图通道。
3. **UI 改动前置门禁（遵守 `AGENTS.md` 与用户长期规则）**：
   - Phase 3 修改正式前端 `.vue` 代码前，**必须先制作独立的 DS-02 暖影金风格可交互 HTML 浏览器审核原型**（支持明暗双主题与关键状态切换），通过本地静态服务预览并等待用户浏览器确认后，再落盘正式前端代码。

---

## 一、审计基线与测试会话全量复核摘要

11 月 25 日从会话创建到第 15 回合结束（17:27:58 至 20:37:10）共约 3 小时 9 分钟。第 16 回合于 11 月 26 日 00:33:17 开始。原审计在 revision 27 记录了 52 个片段、111.13 秒、50 条字幕及 6 幕 16:9 的 `stage_pip` 动效，并归纳出 **11 项问题（4 项 P0、4 项 P1、3 项 P2）**。下表中的行号和缺失行为均指当时版本；P1-4 的修订来源为当时的排查假设。

| 编号     | 级别 | 缺陷概述                                                                                       | 会话现场证据（`log.jsonl`）                                                                                                                                                                                   | 源码根因定位                                                                                                                                         |
| -------- | ---- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0-1** | P0   | 完全访问模式导致思路审核连续 4 次自动拒绝                                                      | `seq=5` 设为 `never`。Turn 4/6/8/10（`seq=4707/6798/7702/8466`）从 `approval/asked` 到 `approval/decided` 分别为 5、6、5、5 毫秒。首末两次相隔约 11 分钟，随后手动切回 `ask`（`seq=8546`）。                  | `packages/core/src/harness/approval/presets.ts:48-53`、`service.ts:45-46, 173`、`packages/core/src/editing/precision-tools.ts:713-748`               |
| **P0-2** | P0   | `projectRecipientImages` 单步即焚 + 误导性「授权提示」文案，引发 26 步死循环与模型自我否定幻觉 | Turn 13 Step 13–38 连续 26 个步骤反复调用 `video_read_evidence` 并触发 28 次 `image/offload`；Turn 14 Step 3 已看到画面却在 Step 4 撤回声称“只返回授权提示”；Turn 15 终稿误报“未目检确认”                     | `packages/core/src/llm/content.ts:57-79`（`canSend = index > boundary` 单步即删，且占位文案写为 `[关键帧授权仅适用于已确认的模型与当前分析请求。]`） |
| **P0-3** | P0   | `WebSocket error` 漏分类为非重试 `PI_AI_ERROR` + Codex 传输高频抖动                            | Turn 1（`seq=241`）刚输出表格首个 `\|` 即因 `WebSocket error (PI_AI_ERROR)` 直接中断回合，用户被迫手打 `retry`；审计时段另有 11 条涉及 WebSocket 或 TRANSPORT 的 `llm/retry` 事件                             | `packages/core/src/llm/adapters/pi-ai/stream.ts:72-84`（`\bsocket\b` 与 `WebSocket closed unexpectedly` 均未匹配 `WebSocket error`）                 |
| **P0-4** | P0   | `video_motion_object` 单个脚本报错即销毁整幕 `WorkSession`，且 `cm` 缓动不兼容字符串别名       | Turn 15 `seq=26550` 调用 `cm.segment(..., 'none')` 报 `easeFn is not a function`；后续重试与 `video_motion_cancel`（`seq=27158`）全部报 `制作步骤已过期`                                                      | `desktop/src/main/motion-painter.ts:89-96, 121-124` + `packages/core/src/editing/motion-authoring.ts:392, 619-630`                                   |
| **P1-1** | P1   | `exit_plan_mode` 批准后 20 秒内二次弹出几乎相同的精剪/动效审批卡                               | Turn 3→4 与 Turn 15（`seq=25204` 批准计划后 `seq=25795` 再弹 `video_motion_propose`）                                                                                                                         | `packages/core/src/harness/host/host.ts` 缺少 Plan-to-Execution 签字透传令牌                                                                         |
| **P1-2** | P1   | `speechAnchors` 静态区间不可微调，合法剪除 1.27s 重复起头后永久锁死 `speech_missing` 阻断交付  | Turn 12/13 剪除“那由于这个硬要”重复起头后，`video_review_draft` 始终报 `error`；最终整个精剪 Run (`d957b175`) 以 `cancelled` 结束                                                                             | `packages/core/src/editing/speech-audit.ts:234-292` + 无收缩锚点工具                                                                                 |
| **P1-3** | P1   | Turn 12 上下文急剧膨胀与 10 次压缩死循环                                                       | Turn 12 单回合耗时 43 分钟 / 74 步 / 229 次工具调用 / 10 次 compaction；单回合重复加载 `skill` 5+ 次、重读源区间与整片 111s 草稿两遍                                                                          | `packages/core/src/harness/compaction/engine.ts` 无确定性工作状态头 + `video_read_video` 无粗扫低帧率模式                                            |
| **P1-4** | P1   | Turn 15 提交的第二幕 `nj-02-clinic` 在随后读取的 `rev 22` 中消失                               | 19:04:27 提交 `nj-02`（`seq=31049`，rev 21）。19:05:34 开始 `nj-03`，约 12 秒后报时间线已更新（`seq=31641`）。19:05:50 回读 rev 22（`seq=31651`），距提交约 82 秒。后续问答等待约 82 分钟（19:06 至 20:28）。 | 当时 `packages/core/src/editing/project-store.ts` 缺修订来源记录，无法仅凭该日志确认 rev 22 的写入者。                                               |
| **P2-1** | P2   | `video_start_precision_edit(mode: "revise_treatment")` 状态误判 + `source_notes` schema 摩擦   | Turn 4 拒绝后 Turn 5 调 `revise_treatment` 报 `没有等待修改的剪辑思路`；Turn 4 `video_record_source_notes` 因单条漏 `userQuote` 整批失败                                                                      | `packages/core/src/editing/edit-run.ts:761-769`                                                                                                      |
| **P2-2** | P2   | Turn 2 助手输出跨步拼接导致同气泡内前后观点自相矛盾                                            | Turn 2 前半段重复 Turn 1 试探结论（“人反倒成了 AI 的手”），后半段拼接确认结论（“同在 AI 时代…”）                                                                                                              | 前端气泡渲染与中断流/跨步文本隔离不足                                                                                                                |
| **P2-3** | P2   | 成片工艺与字幕联检缺口（`timeline.json` rev 27 实测）                                          | 2 处极短碎片片段（`d84d47b5` 0.399s、`5317cb0a` 0.420s）；11/50 条字幕超 22 字（最长 27 字）；`bc74aeb3` 残留 0.73s 静音；动效审片未叠加真实工程字幕；草稿 ASR 偶发同音误识（`上周五→上周末`、`27B→7b`）      | `desktop/src/main/motion-painter.ts`、`packages/core/src/editing/speech-cleanup.ts`                                                                  |

---

## 二、核心架构设计图

### 2.1 三类门控解耦架构（解决 P0-1 & P1-1）

```mermaid
flowchart TD
    Action["Agent 发起操作"] --> Type{"操作语义分类"}

    Type -->|"1. 安全/文件/命令提权"| SecGate["Sandbox & Escalation Gate"]
    SecGate -->|"read-only / workspace-write"| SecAsk["ask: 越界时弹窗确认"]
    SecGate -->|"danger-full-access (交互会话)"| SecAllow["auto-allow: 自动放行"]
    SecGate -->|"headless / 受限子代理"| SecDeny["deny: Fail-Closed 自动拒绝"]

    Type -->|"2. 创意/剪辑方案签字\n(treatment / motion / exit_plan)"| EditGate["Editorial Review Gate\n(始终走 UserQuestionService / Review Card)"]
    EditGate -->|"命中近期同作用域 exit_plan 签字令牌"| EditCarry["自动承接 Plan 签字，免二次重复弹窗"]
    EditGate -->|"首次提交或方案实质变更"| EditCard["始终弹出可交互审核卡（不受 danger-full-access 拒绝）"]

    Type -->|"3. 工程内媒体发送与外调生成\n(看帧 / 配音 / AI 生图)"| MediaGate["Media & Generation Gate"]
    MediaGate -->|"danger-full-access 或 已选本工程允许"| MediaAllow["自动放行"]
    MediaGate -->|"workspace-write / read-only 首次"| MediaAsk["弹窗确认（提供「仅本次 / 本工程允许」）"]
```

### 2.2 内置订阅生图架构（复用设置与动态显隐模式，零 API Key）

```mermaid
flowchart LR
    subgraph Settings["DS-02 设置侧栏（四个同级入口，已审核）"]
        MUI["模型 · 当前模型、已配置模型与执行策略"]
        PUI["套餐 · GPT 订阅登录与 Gemini 官方 CLI 接入"]
        WUI["网络搜索 · DeepSeekWebSearchGroup.vue"]
        IUI["生图 · ImageGenerationSection.vue"]
        PUI -.订阅就绪状态.-> IUI
    end

    subgraph CoreConfig["Core 配置与动态可见性"]
        IStore["ImageGenerationConfigStore\n(cutroom.config.json → imageGeneration)"]
    end

    subgraph SubChannels["内置双订阅通道 (零 API Key)"]
        GeminiSub["Gemini 订阅通道\n首选: agy CLI (内置生图)\n次选: gemini CLI 订阅桥接"]
        GptSub["GPT 订阅通道\n复用 CodexSubscriptionAuth (openai_codex)\nchatgpt.com/backend-api/codex/responses\ntools: [image_generation]"]
    end

    subgraph ToolAndProject["内置工具与工程闭环"]
        Tool["video_generate_image\n(任一订阅就绪且开关开启即自动暴露)"]
        Disk["工程落盘\nassets/generated/ 下的 PNG 和 .meta.json"]
        Import["VideoProjectService.importAssets()\n(kind='image' + 推送刷新)"]
    end

    IUI <-->|"配置 getConfig / setConfig"| IStore
    IUI -->|"imageGeneration.test"| Generate["ImageGenerationService"]
    Redraw["素材库：重绘为新素材"] -->|"imageGeneration.redraw"| Generate
    IStore -->|"检测就绪状态"| GeminiSub
    IStore -->|"检测就绪状态"| GptSub
    IStore -->|"isActive() 动态控制可见性"| Tool
    Tool --> Generate
    CoverTool["video_cover · 按画幅制作封面"] --> Generate
    Generate -->|"auto / gemini_subscription"| GeminiSub
    Generate -->|"auto / gpt_subscription"| GptSub
    GeminiSub -->|"工程请求返回图片"| Import
    GptSub -->|"工程请求返回图片"| Import
    Import --> Disk
    Import --> Timeline["时间线 B-roll / 叠加轨\n(FFmpeg image2 原生导出)"]
    Import --> Motion["动效 motionScenes.assets\n(cm.asset(key) 注入 SVG/HTML)"]
    CoverTool --> Gallery["封面版本索引 .cutroom/covers.json"]
    Gallery -->|"显式设为主封面"| Cover["工程缩略图 .cutroom/cover.jpg"]
```

---

## 三、分阶段详细施工规格

以下沿用 11 月 25 日的任务编号和预估工期，并以当前源码校正接口、数据路径和适用条件。

### Phase 1：P0 阻塞级缺陷止血修复（预估 1–2 天）

#### 任务 1.1：权限三门控解耦与思路审核修复 `[P0-1]`

- **修改文件**：
  - `packages/core/src/harness/approval/presets.ts`
  - `packages/core/src/harness/approval/service.ts`
  - `packages/core/src/editing/precision-tools.ts`
  - `packages/core/src/editing/motion-tools.ts`
  - `packages/core/src/editing/tools.ts`
  - `packages/core/src/harness/host/host.ts`
  - `packages/core/src/harness/memory/memory.ts`
- **实现要求**：
  1. 将 `ApprovalPolicy` 扩展为 `'ask' | 'auto-allow' | 'deny'`；反序列化历史会话事件中的 `'never'` 时，根据当前 `sandbox` 归一化（`danger-full-access` → `'auto-allow'`，其余 → `'deny'`）。
  2. `presets.ts` 中 `danger-full-access` 预设绑定 `{ sandbox: 'danger-full-access', approval: 'auto-allow' }`。
  3. `ApprovalService.standingDecision()` 先拒绝受限子代理、无人值守或 `deny` 请求，缺少交互入口时返回 `unavailable`。其余交互式 `auto-allow` 请求返回 `allowed-once`。
  4. `host.ts` 将 `video_propose_treatment` 接至 `planMode.review`，将 `video_motion_propose` 接至 `UserQuestionService.ask`。任务 2.1 列出可承接已有签字的条件。
  5. 统一媒体披露/外调生成门控：`video_inspect_frames`、`video_synthesize_speech`、`video_generate_image` 在 `auto-allow` 或本工程已记住授权时自动放行；在 `ask` 模式下首次确认提供「仅本次 / 本工程允许」。
  6. 移除 `memory.ts` 中针对 `danger-full-access` 的临时硬编码特判，统一由 `auto-allow` 承接。

#### 任务 1.2：修复 `projectRecipientImages` 单步即焚与误导文案 `[P0-2]`

- **修改文件**：
  - `packages/core/src/llm/content.ts`
  - `packages/core/src/llm/client.ts`
  - `packages/core/src/editing/precision-tools.ts`
  - `packages/core/src/llm/llm.test.ts`
- **实现要求**：
  1. 重构 `projectRecipientImages(messages, permittedScope)`（`packages/core/src/llm/content.ts`）：
     - **同路由不再 1-step 销毁**：当 `image.recipientScope === permittedScope`（同一模型与端点、且 `options.purpose === undefined`）时，允许当前用户回合内最近 4 个工具步的结果帧保持可见，并行工具调用算一个步；历史过旧图像的体积释放交给 `offloadImages`（默认 20 MiB 请求预算，`packages/core/src/harness/agent/image-offload.ts`）统一淘汰。
     - **严格区分两种占位符文案**：
       - 跨模型/跨端点未授权（`image.recipientScope !== permittedScope`）：`[该关键帧仅授权给原模型路由，切换模型后已隐藏。]`
       - 同路由历史帧超窗或预算省略：`[该帧已在前序步骤中呈现，为节省上下文此处省略原图；除非草稿版本更新，请勿重复读取。]`
  2. 升级 `video_read_evidence`：将单次 `times` 上限从 6 帧扩展至 12 帧（最多 6 帧按单帧返回，7–12 帧按每页 2 列 × 3 行分页，带时间码；超过 12 个检查点需分批读取）。

#### 任务 1.3：修复 `WebSocket error` 分类漏判与 Codex SSE 降级 `[P0-3]`

- **修改文件**：
  - `packages/core/src/llm/adapters/pi-ai/stream.ts`
  - `packages/core/src/llm/adapters/pi-ai/adapter.ts`
- **实现要求**：
  1. `stream.ts`：在 `classifyPiAiError` 的 `'TRANSPORT'` 分支中增加 `/websocket/i`、`upstream connect error`、`reset before headers` 匹配，杜绝 `"WebSocket error"` 落入不可重试的 `'PI_AI_ERROR'`。
  2. `adapter.ts`：为 `openai-codex` 路由维护会话级传输降级标记；当 WebSocket 遭遇传输错误（含 `after_message_stream_start` 中途断流）时，在重试请求中显式指定 `transport: 'sse'`，若未触发工具副作用则清理残缺输出无缝重跑。

#### 任务 1.4：动效字符串缓动兼容与单步事务回滚 `[P0-4]`

- **修改文件**：
  - `desktop/src/main/motion-painter.ts`
  - `packages/core/src/editing/motion-authoring.ts`
- **实现要求**：
  1. `motion-painter.ts`：新增 `resolveEase(easeFn, fallback)`，兼容函数与 GSAP 常用字符串别名（`'none'`, `'linear'`, `'expoOut'`, `'expo.out'`, `'power3Out'`, `'power3.out'`, `'power3In'`, `'power3.in'`, `'power2InOut'`, `'power2.inOut'`, `'backOut'`, `'back.out'`），未知字符串回落 `ease.linear` 并在日志告警，不再抛出 `easeFn is not a function`。
  2. `motion-authoring.ts` 的 `change()` 与 `cancel()`：
     - 将 `object()` 中的对象脚本校验/渲染异常改为**单步事务回滚**：不调用 `this.end(..., 'failed')`、不删除 `this.sessions` 条目、保留前序已验证对象与原 `seq`，返回具体报错信息与修复提示供模型原地重试。
     - 对象和检查步骤遇到普通错误时保留会话；中断、目标修订变化，以及提交步骤失败时会结束当前制作会话。
     - `cancel()` 改为幂等：当本会话仍保有目标 `workId` 的终态回执且状态为 `cancelled` / `failed` / `committed` 时返回当前状态回执，不再报错“制作步骤已过期”。

---

### Phase 2：P1 稳定性、上下文效率与成片工艺升级（预估 2–3 天）

#### 任务 2.1：Plan-to-Execution 签字透传 `[P1-1]`

- **实现文件**：`packages/core/src/editing/approved-plan.ts`、`packages/core/src/harness/host/host.ts`、`packages/core/src/editing/precision-tools.ts`、`packages/core/src/editing/motion-tools.ts`
- **实现要求**：
  - `exit_plan_mode` 批准后，宿主调用 `ApprovedEditingPlans.record()`，按会话保存签字时的回合、工程作用域、计划正文及可选的完整执行参数。下一次提案经 `host.ts` 的 `consumeEditingPlan()` 调用 `ApprovedEditingPlans.consume()`，取出并清除该记录。
  - 当前回合或下一回合的 `video_propose_treatment` 或 `video_motion_propose` 须在相同工程、修订、画布、动效强度和模型接收范围内，执行参数与签字明细一致（或匹配受支持的完整格式化计划）才可承接一次授权（正常落盘 `editing-brief.md` / `grantMotionConsent` 并输出简洁已承接回执），不再连续弹第二次审核卡。

#### 任务 2.2：可微调 `speechAnchors` 与重录容错 `[P1-2]`

- **修改文件**：`packages/core/src/editing/speech-audit.ts`、`packages/core/src/editing/edit-run.ts`、`packages/core/src/editing/precision-tools.ts`
- **实现要求**：
  1. 精剪工具 `video_adjust_speech_anchor` 要求当前 runId、generation 和原锚点起止时间，宿主以源素材词级转写核对口误或重录，将起点移至 `cleanStart`，终点保持原值，并记录调整前后区间。
  2. `speech-audit.ts:findMissingSpeechAnchors` 检查归一化后的成片转写文本：当能匹配完整原句时，将 `speech_missing` 降级为 `warning`，避免阻断 `video_finish_draft` 正常交付。

#### 任务 2.3：结构化压缩状态头与分级视频阅读 `[P1-3]`

- **修改文件**：`packages/core/src/harness/compaction/engine.ts`、`packages/core/src/editing/precision-tools.ts`
- **实现要求**：
  1. **Pinned Compaction Header**：每次 compaction 自动前置一块宿主生成的确定性状态头（已加载 `skill` 名单、已读源视频覆盖区间合并表、活跃 `runId/generation/revision` 与已审检查点），并在 `skill` 工具增加同会话已读去重提示，让模型在压缩后能继续读取剩余区间。
  2. **分级 `video_read_video`**：新增 `mode: 'skim' | 'detail'`；粗扫 `skim` 最长 32 秒，每 4 秒取一个常规采样并补切镜帧；省略起点时从第一个未读区间续看。`detail` 默认 2 fps，可选 4 或 8 fps。原计划估算的 65% 视觉 token 降幅仍需以同一素材、路由和审片任务做对照测量。

#### 任务 2.4：时间线修订溯源、状态衔接与成片工艺加固 `[P1-4, P2-1..P2-3]`

- **修改文件**：`packages/core/src/editing/project-store.ts`、`packages/core/src/editing/edit-run.ts`、`desktop/src/main/motion-painter.ts`、`desktop/src/renderer/src/components/editing/editingStore.ts`
- **实现要求**：
  1. **防陈旧 UI 覆盖**：`project-store.ts` 记录每次修订的 `lastMutation: { revision, source: 'agent-motion' | 'agent-edit' | 'user-ui' | 'user-undo', summary, at }`；时间线编辑通过 `expectedRevision` 比较修订；`editingStore.writeRevision` 仅在命令可安全重放时刷新并有限重试，冲突无法消解时交由用户处理；`motion_target_changed` 返回 `lastMutation.source`，便于 Agent 区分“用户主动 Undo”与“并发同步”。
  2. **修订已有提案**：`edit-run.ts` 持久化 `lastProposedTreatment`。上次任务已暂停、阻塞或取消，存在未批准提案且路由与转写引擎匹配时，`revise_treatment` 可续接。`video_record_source_notes` 对用户提供的事实检查 `userQuote`，并在错误中指出相应笔记。
  3. **成片与动效联合质检**：
     - `motion-painter.ts` 审片时叠加该帧实际工程字幕（`hideProjectCaptions !== true`）做真实遮挡碰撞检测；
     - `video_speech_audit` 对 `<0.45s` 极短碎片片段增加告警；
     - 精剪按保留原声生成字幕时，从素材笔记读取专名并在结果中返回 `captionTermChecks` 供核对；
     - 对话渲染层 `processModel.ts` 用回合和步骤标识区分助手回复；可见的中间说明单独显示。

---

### Phase 3：内置订阅生图工具（镜像 `web_search` · 仅 Gemini & GPT 订阅）

#### 任务 3A（强制前置，0.5 天）：DS-02 浏览器审核原型

- **交付物**：独立单文件可交互 HTML 原型（本机审核稿位于 `docs/qa/2026-11-25-cutroom-image-review/index.html`，该目录被 Git 忽略），经用户浏览器审核确认后再动正式 `.vue` 文件：
  - 严格遵循 DS-02 暖影金语义 Token，支持**明暗双主题切换**；
  - 根据 2026-11-25 浏览器审核反馈，设置侧栏提供四个同级入口「模型」「套餐」「网络搜索」「生图」。模型页直接展示已配置模型列表，在列表内标记当前选项；移除独立的「当前剪辑模型」展示卡。列表下方保留执行策略。套餐页管理 GPT 订阅登录和 Gemini 官方 CLI 连接。网络搜索页管理 DeepSeek 搜索开关、密钥和测试。
  - 独立的「生图」页提供总开关、状态徽章（双订阅就绪 / 仅 GPT 就绪 / 仅 Gemini 就绪 / 未连接引导）、首选引擎（自动 / Gemini 订阅配官方 SVG Logo / GPT 订阅配官方 SVG Logo）、默认画质（标准 / 高清）和测试反馈。连接操作跳转至「套餐」，生图页无 API Key 输入框。
  - 演示 **素材库 AI 生成角标与元数据预览态**（展示 prompt、来源订阅通道与重绘提示）。

#### 任务 3B（核心引擎与前后端落盘，2–3 天）

1. **配置与状态存储（镜像 `packages/core/src/config/web-search-config.ts`）**：
   - 新增 `packages/core/src/config/image-generation-config.ts`。`ImageGenerationConfigStore` 优先从统一的 `cutroom.config.json` 的 `imageGeneration` 节读取。旧配置通过 `image-generation.json` 兼容迁移；运行时开关为 `localConfig.mediaTools.imageGeneration`，默认开启。
   - 配置返回值示意（正式类型见 `config/image-generation-config.ts` 与 `media/image-gen/types.ts`）：
     ```ts
     export type SubscriptionImageProvider =
       'gemini_subscription' | 'gpt_subscription'
     export type ImageGenerationPreference = 'auto' | SubscriptionImageProvider
     export type ImageGenerationQuality = 'standard' | 'high'

     export interface ImageGenerationConfigPayload {
       enabled: boolean
       active: boolean // enabled && 至少一个订阅通道 ready
       preferredProvider: ImageGenerationPreference
       defaultQuality: ImageGenerationQuality
       providers: {
         gemini_subscription: {
           ready: boolean
           source: 'antigravity_cli' | 'gemini_cli' | 'none'
           label: string
           error: string | null
         }
         gpt_subscription: {
           ready: boolean
           source: 'cutroom_oauth' | 'codex_cli' | 'none'
           label: string
           error: string | null
         }
       }
     }
     ```
   - 在 `packages/core/src/harness/host/services.ts`、`packages/core/src/api/core-api.ts`、`packages/core/src/api/operations.ts` 注册对称 Core API：
     - `imageGeneration.getConfig`
     - `imageGeneration.setConfig`
     - `imageGeneration.test`（绑定工程时保存测试图，无工程时返回预览）
     - `imageGeneration.redraw`（以素材 ID 和当前修订生成独立新素材）

2. **双订阅后端适配器（零 API Key；独立生图请求）**：
   - 新增 `packages/core/src/media/image-gen/types.ts`
   - 新增 `packages/core/src/media/image-gen/gpt-subscription-backend.ts`：
     - 复用 `CodexSubscriptionAuth.getAccessToken({ forceRefresh })`（含 401 强制刷新与 `~/.codex/auth.json` 共享锁）；
     - 向 `https://chatgpt.com/backend-api/codex/responses` 发起独立单轮请求（`store: false`），携带 `tools: [{ type: 'image_generation', size, quality, background, output_format: 'png' }]`、`tool_choice: { type: 'image_generation' }`；
     - 支持 `referenceImages` 以 `input_image` 传入；解析 `image_generation_call.result` base64 落盘并返回 `revisedPrompt`；
     - 账号配额或套餐受限时返回结构化错误码 `SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT` 供自动回落。
   - 新增 `packages/core/src/media/image-gen/gemini-subscription-backend.ts`：
     - 严格零凭证触碰：首选检测并调用本机已登录的 `agy`（Antigravity CLI），次选具备生图能力的 `gemini` CLI；
     - 在 `<project>/.cutroom/image-gen-staging/<jobId>/` 创建隔离目录，按需放入获准的参考图或视频抽帧。11 月 25 日记录的 CLI 版本为 agy 1.5.17。当前适配器探测 CLI 参数、原生 `generate_image` 能力及本地账户状态，再以专用 agent、沙箱和一次性授权钩子执行无头 JSON 调用。
     - 适配器校验生成文件及尺寸，服务用 FFmpeg 校验输出或转为 PNG，然后由工程服务登记素材。成功和失败都会清理该任务的暂存目录。
   - 新增 `packages/core/src/media/image-gen/service.ts`（`ImageGenerationService`）：
     - 智能路由（`provider === 'auto'`）：
       1. `transparentBackground === true` 且 GPT 订阅就绪 → 优先 **GPT 订阅**（原生透明底 PNG，适配动效贴纸/主体层）；
       2. 若用户在设置页锁定了固定首选订阅且就绪 → 走该订阅；
       3. 然后尝试当前对话的同源订阅；多参考图或提示词命中中文排版要求时优先考虑 Gemini，最后按 GPT、Gemini 补足候选。以上按就绪状态去重。自动模式下，后端或图像校验失败可尝试下一条通道，并分别请求授权；显式指定 `provider` 时只尝试该通道。
     - 工程内的生成结果由 `VideoProjectService.importAssets` 登记为 `kind: 'image'`，写入 `assets/generated/<YYYYMMDD-HHmmss>-<slug>-<uuid>.png` 和同名 `.meta.json`，随后推送 `video_project_changed`。工具返回素材 ID、实际通道和尺寸；对视觉模型另附最长边不超过 640 像素的缩略图。

3. **内置工具注册与剪辑全链路打通**：
   - `packages/core/src/editing/image-generation-tool.ts` 定义 `video_generate_image`，由 `editing/tools.ts` 组装，再经宿主注册。支持文生图、工程参考图或视频源帧、透明背景，默认采用工程画幅。
   - 在 `packages/core/src/harness/host/host.ts`：
     - 动态可见性：`isEditingAgent(agent) && imageGenerationConfig.isActive()`（开关关闭或双订阅均未就绪时自动隐藏，与 `web_search` 一致）；
     - 纳入 `planGuard`（计划模式下禁止调用，方案获批后解锁）。
   - `skills/motion-director/SKILL.md`、`skills/precision-editing/SKILL.md` 指引 Agent 在获批后用 `video_generate_image` 补插画或道具，以 `assetId` 接入时间线或绑定到 `video_motion_begin.assets`，再用 `cm.asset(key)` 绘制。用户明确要求封面时加载 `skills/video-cover/SKILL.md` 并调用 `video_cover`。各画幅和版本登记在 `.cutroom/covers.json`，选定版本设为主封面时才更新 `.cutroom/cover.jpg`。

4. **前端设置页组件（镜像 `DeepSeekWebSearchGroup.vue`）**：
   - 浏览器审核通过后调整设置侧栏、分区标题和路由。保留现有模型深链，仍可从对话框打开添加模型；将订阅与官方 CLI 接入迁至「套餐」，将 DeepSeek 搜索配置迁至「网络搜索」，同步修正相关入口与错误提示。
   - 在独立「生图」分区挂载 `ImageGenerationSection.vue`。套餐连接状态采用同一数据源，在套餐页连接、断开或刷新后同步到生图页。既有 Skills、语音输入、媒体与转写、Token 用量保留原入口。
   - 素材库以 `AI` 角标识别生成素材，可在其菜单选择「重绘为新素材」。原始提示词、实际通道和参考素材记录在工程素材的 `generation` 字段及同名 `.meta.json` 中。详细元数据面板属于 3A 原型演示；当前 `AssetLibraryPanel.vue` 可核实的是角标和重绘入口。

---

## 四、验收测试与回归门禁

以下命令从仓库根目录执行。各条列出已有自动化用例；真实订阅请求和导出验收另按本节第 3 项记录。

### 1. Core 单元测试（`npm test --workspace @emperor/core`）

- **权限与签字**。交互式完全访问、三项媒体工具授权、历史 `never` 映射和工程级授权作用域见 [approval/service.test.ts](../../packages/core/src/harness/approval/service.test.ts)。签字参数、作用域和回合有效期见 [approved-plan.test.ts](../../packages/core/src/editing/approved-plan.test.ts)。
- **视觉帧与传输**。同路由四步窗口、跨路由占位、预算卸载见 [llm.test.ts](../../packages/core/src/llm/llm.test.ts)。分页取证用例依赖 FFmpeg；WebSocket 分类与按会话切至 SSE 有独立测试。[evidence-tool.test.ts](../../packages/core/src/editing/evidence-tool.test.ts) · [codex-transport.test.ts](../../packages/core/src/llm/adapters/pi-ai/codex-transport.test.ts)
- **动效与原声**。对象报错原位重试、终态取消回执见 [motion-authoring.test.ts](../../packages/core/src/editing/motion-authoring.test.ts)。原声锚点和短片段审查分别见 [speech-audit.test.ts](../../packages/core/src/editing/speech-audit.test.ts) 和 [speech-cleanup.test.ts](../../packages/core/src/editing/speech-cleanup.test.ts)。
- **订阅生图**。四个 Core 操作均在 [operations.ts](../../packages/core/src/api/operations.ts) 注册。配置和工具显隐用例见 [image-generation-config.test.ts](../../packages/core/src/config/image-generation-config.test.ts)。[service.test.ts](../../packages/core/src/media/image-gen/service.test.ts) 覆盖测试图、重绘新素材、授权、回落和工程登记。两条后端分别使用模拟响应或 CLI 夹具。[GPT 后端测试](../../packages/core/src/media/image-gen/gpt-subscription-backend.test.ts) · [Gemini 后端测试](../../packages/core/src/media/image-gen/gemini-subscription-backend.test.ts)

### 2. Desktop 测试（`npm --prefix desktop run test`）

- 动效画板用例比较字符串缓动与对应函数的结果，并核对审片帧合成活动字幕、缓存预览时区分有无字幕的画面。[motion-validated-frame.test.ts](../../desktop/src/main/motion-validated-frame.test.ts)
- 生图设置用例覆盖四种订阅就绪组合、开关、首选订阅、默认画质、无工程预览及工程内测试图入口。素材库用例覆盖卡片菜单中的重绘操作。[ImageGenerationSection.test.ts](../../desktop/src/renderer/src/components/settings/ImageGenerationSection.test.ts) · [AssetLibraryPanel.test.ts](../../desktop/src/renderer/src/components/editing/AssetLibraryPanel.test.ts)

### 3. 真机端到端冒烟验收（2026-11-28 通过）

在 macOS 上复制《Cutroom Agent 介绍 · 原生绘制版》工程，取原始口播开头 35.90 秒作为连续工作素材。以下步骤在同一副本完成。原工程时间线和工程清单的 SHA-256 在验收前后一致。

| 验收项      | 实际结果                                                                                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 自主精剪    | 交互式完全访问模式下，Agent 读完 35.90 秒原片。验收操作者核对四句顺剪方案并确认一次。Agent 完成粗剪、精剪、字幕和渲染审片，修正字幕字号后回看完整草稿，6 条字幕全部检查，最终进入 `delivered`。               |
| Gemini 订阅 | 显式指定 `gemini_subscription`，实际连接为 `antigravity_cli`。生成 1376×774 的 16:9 短剧画面，素材 ID 为 `96bb5566-fe14-4268-913a-51007c59d7c7`，普通图片片段位于成片 3.30–6.40 秒。                          |
| GPT 订阅    | 首次图片流中断后，仍使用 `gpt_subscription` 重试。实际连接为 `codex_cli`。生成 1254×1254 的透明胶片卷 PNG，素材 ID 为 `e6845449-5c96-48fd-bbc1-a66d1a88f39b`，普通图片片段位于成片 9.13–12.00 秒。            |
| 素材与动效  | 重新打开工程后，桌面素材库中两张卡片均显示 AI 标记。另有 82 帧动效用 `motionScenes.assets` 和 `cm.asset(key)` 同时引用两张图片，末次动效审片无告警。在导出的 7.87 秒帧中，两张图的可见像素均与对应 PNG 匹配。 |
| 桌面导出    | 成片《AI 视频的两种做法》为 1920×1080、30 fps、H.264 / AAC，共 420 帧、14.00 秒，含 2 秒静音品牌片尾。FFmpeg 完整解码通过，四段原声与源素材的逐段比对也通过。                                                 |

精剪运行 ID 为 `80ea1d4c-9892-48eb-8e16-e7139751676e`。最终 MP4 的 SHA-256 为 `484aeb440cdf9044def474c3f618bff5875105849c127f4788919923555e0691`。本次交付包随附工程副本、两张原始 PNG、桌面素材库及导出截图、精剪与订阅回执、解码抽帧和声画比对结果。

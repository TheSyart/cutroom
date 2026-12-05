---
name: precision-editing
description: Execute broadcast-clean talking-head and narrative video editing in Cutroom — detect and cut filler words, misspoken self-corrections, repeated sentences, stutters, and long dead-air silences using word-level ASR timestamps, atomic source-coordinate batch cuts, mandatory post-cut speech audits, and audio-synced subtitles. Use for any rough cut, fine cut, filler/repeat removal, subtitle-based editing, or rework of messy spoken cuts.
---

# Cutroom 专精剪辑（Precision Editing）

针对口播、测评、访谈与叙事视频的**确定性精剪工作流**。核心原则有两条：**（1）叙事连贯高于机械碎切：先按时间线与因果骨架保留完整语义段，严禁倒序乱跳与＜0.8s 借字强拼；（2）让确定性算法负责找词级缺陷与算精确时间点，先剪净原声并复检清零，最后再落字幕——绝不允许用干净字幕掩盖未剪掉的脏原声。**

> 动工前先核对 [叙事结构铁律](references/narrative-structure.md)：默认保持源素材时间顺序，用 `assembleRoughCut` 或 `cutSourceRanges` 一次批量落刀；所有非连续剪口必须检查前后句指代与因果衔接，绝不拆出 `< 0.55s` 孤立残片。

定点修正产品名时，取真实词时和承载片段的 `sourceIn`、`timelineStart`、`speed`。用 `timelineStart + (词的源时间 - sourceIn) / speed - 字幕开始时间` 转成字幕内秒数。`updateSubtitle` 一次传入校正后的 `text` 与 `highlight`，其中 `words` 的 `from`、`to` 指向校正后字幕的字串范围，`start`、`end` 来自对齐结果。缺词时先按实际音频对齐。按同一工程版本回读整句、抽词前词中词后的渲染帧，并验证一次撤销能恢复原句。

---

精剪需要选画面风格或参考片时，加载内置 `motion-director`，按其 14 类目录读选中风格的设计规范和实际作品。把本片选取的具体手法、真实素材、落点和可单改对象写入既有 `motionPlan`。

精剪方案涉及动效时，先盘点原片、截图与现有插画。把可复用的素材 ID、需补的插画/透明道具/材质、用途和拒绝时的本地画法，逐幕写进 `video_propose_treatment.motionPlan`。真实界面与数据使用原帧及可编辑标注。即使用户只说做动效，也要主动判断素材缺口。工具列表有 `video_generate_image` 时，在获批后调用它并沿用订阅授权。检查结果，用 `video_motion_read` 取当前 runId/generation，把返回的 assetId 绑定到 `video_motion_begin.assets`，对象通过 `cm.asset(key)` 绘制。若已有合适素材、工具不可用或用户拒绝，直接采用原素材/矢量画法继续；同一缺口无需再次询问。

## 一、必须清零的 5 类口播缺陷 + 1 类致命违规

1. **语气词与口头禅（`filler`）**：独立无义语气词（`嗯、啊、呃、额、诶、哎、哦`）、连发卡顿口头禅（`那那、就是就是、那个那个、但是但是、还有还有`）以及脱离语义的句首废话衔接词。
2. **说错与改口（`misspoken`）**：
   - 显式纠错词（`不对、说错了、讲错了、重来、不是、等等`）连同其前面说错的半句一并删净；
   - **隐式快改口**（例如「kimi q → kimi k3 → kimi k3.1 pro」「月持不 → 月持不住 → 月持不够」「99 元每月 → 99 元的 plus down → 99 元档位的 plus 套餐」「撞到 pro 限额 → 撞到 pro 限制」），只留最终说对的完整一遍。
3. **重复讲一句话（`sentence_repeat`）**：连续两遍或三遍说同一句/同义改写（无论中间隔着逗号、句号、问号还是几秒换气停顿），只保留表达最顺畅、语气最完整的那一遍（通常是最后一遍）。
4. **长停顿与死静音（`long_pause`）**：片内 `≥ 0.55s` 的空白停顿（特别是 1–5 秒的思考发呆静音），收紧为 `0.18–0.22s` 自然气口；刻意强调的戏剧性留白除外。
5. **句内卡壳与半截断句（`stutter` / `false_start`）**：无逗号连读重复起头（如「那你可以在那你可以在那你可以在一个套餐实际体验过后」「大概是相当于 12 个半额度 ×3」）和说到一半放弃重起的残句。
6. **严禁「洗字幕不剪声」（`subtitle_audio_mismatch`）**：绝不能把字幕改写得干干净净，却让时间线原声继续播放重复和口误。

---

## 二、标准五步精剪闭环（每步缺一不可）

> **进度同步纪律**：多步精剪开工第一步必须调用 `todo_write` 写入精炼的 `approach`（总体剪辑思路，1–2 句概括主线与删留原则）与有序步骤清单（在字幕对齐步骤标注 `stage: "captions"`），每推进或完成一步实时更新状态。

### 第 1 步 · 全量词级诊断（严禁只看粗句盲剪）

- 日常对话剪辑：调用 `video_transcribe({ assetId, detectIssues: true, includeTokens: false })` 获取全片或分段的结构化 **`speechIssues` 候选删减单**（每条带精确源时刻 `[sourceStart, sourceEnd]`、建议剪口 `cutRange`、缺陷类型、置信度与前后文）。需要核查细微卡点时，按时间窗传 `start` / `end` 与 `includeTokens: true` 读取精确到 10ms 的词级时间戳。
- 自主精剪（`edit-run`）：先 `video_analyze_workspace({})` 建档，再按时间段读取 `speechIssues` 与画面证据。

### 第 2 步 · 语义审定（只做判断，不算漂移坐标）

向用户核对两处听不清的字幕时，用 `ask_user_question` 分别询问每处是否保留原文。每题和选项给出稳定的 `id`，处理策略使用 `selection_mode: "decision"`。仅在勾选独立事项时使用 `"independent_checklist"`，每个选项用 `target_ids` 列出所影响的字幕或素材 ID。两个选项作用于同一字幕时，把处理方式放进该字幕的单选题。

- 参照 `references/speech-cleanup-sop.md` 逐条审定 `speechIssues`：
  - 所有 `confidence: 'high'` 的重复、卡壳、改口、长静音、独立无义语气词，原则上**全部纳入删减**；
  - `confidence: 'medium'` 的句首衔接词（`那 / 那么 / 就是 / 然后 / 其实`），结合上下文保留承载实义指代或逻辑转折的词（如「那个方案」「就是 575 万」），删掉纯口头禅废词；
  - 顺手扫描相邻正常句，补充算法未覆盖的跨段语义重复（如把同一结论换种说法讲了两遍）。

结构改动先按 [提交结构剪辑前的对读](references/narrative-structure.md#提交结构剪辑前的对读) 审核候选片。从实录中标出引入、核心步骤和结语，用宿主生成的源稿、字幕与候选原声逐段对读。先修缺失、悬空指代和断句，再把预演的 `proposalId` 填入 `narrativeReviewId` 提交一次结构确认。字幕缺失时查看原声；转写不可靠的区间直接试听。普通同序口播清理继续直接执行。

### 第 3 步 · 源时间原子批剪（一次落刀，零坐标漂移）

- **优先使用 `cutSourceRanges` 原子命令**（通过 `video_edit_apply` 或精剪 `video_stage_edit`）：
  ```json
  {
    "type": "cutSourceRanges",
    "assetId": "<asset-uuid>",
    "ranges": [
      { "start": 127.58, "end": 129.12 },
      { "start": 133.26, "end": 134.1 },
      { "start": 552.88, "end": 556.74 }
    ],
    "guardSeconds": 0.025,
    "fadeSeconds": 0.02
  }
  ```
- **不要再手写 50 次 `splitClip` + `rippleDeleteRange`！** `cutSourceRanges` 以不可变的源素材秒数一次性完成全部切分、波纹前移、微气口保护、防爆音淡入淡出，并作为单次可撤销步骤提交。

### 第 4 步 · 强制剪后复核循环（清零前不准交付）

- 批剪落盘后，**必须立刻调用 `video_speech_audit`** 扫描当前时间线实际保留下来的音轨片段！
- 查看返回的残留清单：
  - 若仍有 `high` 级残留（重复、口误、卡壳、长停顿）或相邻剪口拼出的新卡顿，**立刻发起第二轮 `cutSourceRanges` 补刀并再次 `video_speech_audit`**；
  - 直到 `high` 级缺陷清零、且用户点名排查的时间段（如「1:00–1:16」）所有词级 token 全部通顺无重复。

### 第 5 步 · 基于干净音轨生成字幕并做终检

- **只有在音轨通过 `video_speech_audit` 后**，再基于保留片段的真实语音生成/更新字幕（`replaceSubtitles`），只做轻微错别字与中英文术语规范化（如 `kimi code`、`token`），绝不靠删字掩盖脏音频。
- 字幕写完后**再跑一次 `video_speech_audit`**，确认 `subtitle_audio_mismatch` 数量为 **0**，并把核对过的关键剪口以可点击时间码（如 `[01:02.40](#ve-cut-62.40)`）向用户简明汇报。

---

## 三、按需查阅的参考手册

- 5 类口播缺陷精细删留标准、实义白名单与气口规则：[speech-cleanup-sop.md](references/speech-cleanup-sop.md)
- 复核闭环、用户点名区段返工流程与成片节奏规范：[review-and-pacing.md](references/review-and-pacing.md)

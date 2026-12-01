# 剪后复核闭环、区段返工与节奏规范（Review & Pacing）

> 目录：1. 强制复核闭环（为什么之前会漏剪） · 2. 用户点名某段时间返工 SOP · 3. 音字一致性铁律 · 4. 节奏与字幕分行规范

---

## 1. 强制剪后复核闭环

一次剪辑绝不能在 `cutSourceRanges` 或 `video_edit_apply` 返回成功后就宣告结束！必须走完复核闭环：

1. **首轮批剪**：基于 `video_transcribe({ detectIssues: true })` 产出的源时间候选单，执行 1 次 `cutSourceRanges` 批剪；
2. **首次硬复检**：立刻调用 `video_speech_audit({})`，检查当前时间线所有保留片段：
   - 核查 `summary.highIssues`（残留重复/改口/卡壳/长停顿/独立语气词）；
   - 核查 `summary.longPauses`（是否仍有 `>= 0.55s` 未收紧静音）；
   - 核查跨剪口拼接后是否新产生了相邻重复（如前一段尾词和后一段首词撞车）。
3. **二次补刀**：只要 `highIssues > 0`，把复检返回的精确 `cutRanges` 再做一次 `cutSourceRanges`，并再跑 `video_speech_audit({})` 直到 `highIssues === 0`。
4. **字幕生成与终检**：生成/更新字幕后，再跑一次 `video_speech_audit({})`，确认 `summary.subtitleMismatches === 0`。

---

## 2. 用户点名具体时间段返工（如「1:00–1:16 没剪干净」）

当用户指出某段成片剪得不好时，**严禁只凭粗句猜测切点**！按以下 4 步精准定位：

1. 调用 `video_speech_audit({ timelineStart: targetStart - 5, timelineEnd: targetEnd + 5 })`，直接查看该成片时间段内每一条片段的**实际保留原声词级文本**、残留缺陷与精确 `cutRanges`；
2. 如需更细粒度的逐词确认，调用 `video_transcribe({ assetId, start: clipSourceIn, end: clipSourceOut, includeTokens: true, detectIssues: true })` 查看每个词 10ms 级别的 `start/end`；
3. 用 `cutSourceRanges` 一次性切除该区段所有问题原声（包括重复、改口、语气词与多余停顿），并同步更新该区段字幕；
4. 再跑一次 `video_speech_audit({ timelineStart, timelineEnd })` 核验清零后，列出具体切除的时间码与内容回复用户。

---

## 3. 音字一致性铁律（禁止「假剪辑」）

- 字幕是对**已保留原声**的忠实呈现，不是遮丑布。
- 当 `video_speech_audit` 报 `subtitle_audio_mismatch` 时，**必须修剪音视频片段**，严禁靠改短字幕来消除告警。
- 允许的字幕微调仅限于：修正 ASR 同音错别字（如 `月值 → 月池`、`百邦 → 百万`、`够档位 → GO 档位`）、规范大小写与数字格式（`575 万 token`、`K3.1 Pro`）、补齐清晰标点。

---

## 4. 节奏与字幕视觉规范

- **信息密度节奏**：知识口播/测评类目标每分钟有效字数 220–260 字，句间停顿 0.18–0.25s；情绪讲述类可适当保留 0.35–0.50s 戏剧停顿。
- **字幕可读性**：每屏 1 行（最多 2 行），中文每行建议 14–18 字，句末不留孤字，绝不遮挡画面重点信息或人脸下巴以上区域。

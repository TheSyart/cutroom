# 混音与人声闪避手册

先读 `video_project_read` 或 `video_analyze_workspace` 的 `audioUsage`、片段源区间和实际声音轨，再按 `#A1`–`#A4` 调参。所有数值是起点，必须回读实际测量。

## 索引

- `#A1` 目标响度与电平
- `#A2` ducking 参数
- `#A3` 源时间 gainKeyframes
- `#A4` 旁白绑定失效重绑与撤销清单

### A1 · 目标响度与电平

- 工程整片默认目标为 **−18.1 LUFS / −1 dBTP**；`setMasterLoudness` 接受 `{targetLufs,truePeakDbtp}`，范围 `targetLufs` −36 至 −5、`truePeakDbtp` −9 至 0，`null` 恢复原始混音。
- 人声独听（口播或旁白）约 −18 至 −14 LUFS；音乐床在最密集重叠处比人声低 8–15 LU；环境声比人声低 15–20 LU；音效峰值不得越过真峰值上限。
- 平台投稿（如抖音、YouTube）要求更响时，按用户明确给出的目标调整；不要凭记忆猜平台响度。调整后用 `video_analyze_workspace({measureMasterAudio:true})` 读回 `encoded.integratedLufs` 与 `encoded.truePeakDbtp`，并回听导出 AAC 轨。
- 统一以真峰值 ≤ −1 dBTP 为默认安全线；出现削波先降总线或片段 `volume`，不要只压限幅器。

### A2 · ducking 参数

- `updateClip.ducking` 结构：`{roles:["narration"|"dialogue", …], gain, attack, release}`。`gain` 是音乐被压下后的电平（0–1），`attack`/`release` 是进入、退出闪避的秒数（0–30）。
- 触发条件：音乐片段自身未静音且 `volume>0`，工程中存在 `audioUsage.role` 为 `narration` 或 `dialogue`、确实有声音且未静音的片段。先把说话片段标好：`updateClip {audioUsage:{role:"narration",speaker:"…"}}`。
- 推荐起点：连续口播下的音乐床 `gain` 0.25–0.4、`attack` 0.15–0.3 秒、`release` 0.4–0.8 秒；轻微环境床 `gain` 0.5–0.7；语速快时收短到 `attack` 0.1–0.2、`release` 0.4–0.5，慢速旁白可放宽到 0.3/0.8。
- 多个说话片段相邻时闪避区间会自动合并；`release` 过长会让音乐迟迟不回升，过短会产生抽气感。先按 0.2/0.6 试，再按回读的 `duckingTriggerRanges` 微调。
- 验收：在说话前、说话中、说话后各取一个时间点听混音，确认音乐平滑下降和回升、无泵动；要取消闪避时把 `ducking` 设为 `null`。

### A3 · 源时间 gainKeyframes

- `updateClip.gainKeyframes` 是 `[{sourceTime, gain}]` 数组：1–128 个点，`sourceTime` 用**素材绝对源秒**（不是片段内相对秒），必须严格递增；`gain` 0–1。
- 建议所有关键点落在 `[sourceIn, sourceOut]` 内；播放头在 `sourceIn` 之前时沿用第一个点的增益。示例（音乐从 0 淡入并在句尾压低）：

```json
{
  "type": "updateClip",
  "clipId": "music-1",
  "gainKeyframes": [
    { "sourceTime": 12.0, "gain": 0 },
    { "sourceTime": 13.2, "gain": 0.8 },
    { "sourceTime": 38.5, "gain": 0.8 },
    { "sourceTime": 39.5, "gain": 0.35 }
  ]
}
```

- 片段变速时关键点按 `(sourceTime - sourceIn) / speed` 映射到时间线，不要改写成时间线秒。读回 `gainKeyframes` 与实际听感；要清除时传 `null`。

### A4 · 旁白绑定失效重绑与撤销清单

`setNarrationBinding` 要求：`segmentId`、`scriptText`、`assetId`、`clipId`、`subtitleId`、`voiceParams{provider,voice?,rate?}`；可选 `pictureClipIds`、`motionSceneIds`。校验规则：

- 声音必须来自 `video_synthesize_speech` 的合成回执（生成音频资产，且 provider 与 `voiceParams.provider` 一致），`clipId` 必须正在使用该 `assetId`。
- `subtitleId` 必须存在；同一 `clipId` 或 `subtitleId` 不能绑定到两个分句。
- `pictureClipIds` 只接受图片或无声画面（无声视频或已静音片段）；`motionSceneIds` 必须存在。
- `retimeNarrationSegment` 会移动该分句及所有起点不早于它的已绑定旁白：相关片段 `timelineStart`、字幕 `start/end` 与动效一起平移；未列入 `pictureClipIds`/`motionSceneIds` 的对象不会跟着动。锚定在片段上的动效随片段走；锚点片段不在本次移动集合内会报 `invalid_edit`。

失效与重绑：

1. 剪辑、替换或改速度后，`assetId`、`sourceIn`、`sourceOut`、`speed` 发生变化的片段，其旁白绑定会被工程自动移除；被删的动效/画面引用也会被过滤。不要假设绑定还在，先回读 `narrationBindings`。
2. 重绑前确认新的 `clipId`、`subtitleId`、`motionSceneIds` 都已存在，再调用 `setNarrationBinding`；旧的同 `segmentId` 会被替换。
3. `retimeNarrationSegment` 失败时先读报错：多数是联动画面不是无声画面，或动效锚定了不会移动的片段。修正链接后重试，避免重复叠加 `offset`。

撤销 / 重做检查：

1. 调用 `video_edit_history {action:"undo"}` 一次，读回 `revision`。
2. 用 `video_project_read` 核对受影响片段 `timelineStart`、字幕 `start/end`、动效起始帧是否精确回到改前值，确认没有双重位移。
3. 检查 `narrationBindings` 不引用已删除的 id，`pictureClipIds` 仍为无声画面，`motionSceneIds` 仍存在。
4. 再 `redo` 一次并回读相同字段，确认前后一致；最后回听受影响区间并复测响度。

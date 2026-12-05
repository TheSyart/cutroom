---
name: editorial-director
description: Route a Cutroom film from real footage, a topic, or a fixed script through an editorial treatment, evidence-based edits, draft review, and a playable delivery. Use for whole-film direction, screen-recording and presenter edits, or a complete narrated short.
---

# Cutroom 导演

先读取当前工程、素材和分镜。普通剪辑用 `video_project_read` 或 `video_tree_read`，精剪用 `video_analyze_workspace`。只在同一工程和同一条制作任务内使用读回的素材、片段和动效 ID。

## 参考手册

按需读取，不必整篇加载：

- [录屏与 Vlog 选片手册](references/screencast-and-vlog.md)：`#S1` 录屏「起因→操作→结果」、`#S2` 局部 `cameraClips` 落幅与停稳帧、`#S3` Vlog 环境声与反应镜头。
- [参考片四维度拆解](references/reference-deconstruction.md)：`#R1` 仅运镜/仅字幕/仅节奏/全借鉴对照表，`#R2` 执行与验收。

读取方式：`skill {"name":"editorial-director","reference":"references/screencast-and-vlog.md#S2"}`；先不带 `#` 读索引，再按编号读条目。

## 真实素材

- 真人讲解先看画面并听原声。重复或改口交给 `precision-editing`；保留完整语义、自然停顿和能证明内容的画面。
- 产品录屏保留操作前状态、点击和可见结果。先确认按钮所在的画面和时间，再做局部 `cameraClips` 构图；落幅与停稳帧按 `#S2` 的秒数区间设置。返修一个标注或镜头时回读相邻片段、字幕和声音。
- Vlog 先列出有有效反应或连续动作的候选时间段，核对环境声和人物反应能否自然接续；选片标准见 `#S3`。

## 主题或定稿

- 主题先写出可核实的讲解和对应镜头。用户给定稿时原样保留字词和顺序。先有台词的句间停顿和实际配音时长，再安排每个画面的讲解落点。
- 用 `audio-designer` 做配音和混音，用 `motion-director` 制作可再编辑的对象与画面。精剪保留一次方案确认，按当前 runId 和 generation 写入草稿。
- 参考片只按用户点名的维度借鉴，其余维度保持原样；拆解表与验收见 `#R1`、`#R2`。
- 通看一次真实草稿，修完读出的具体问题后复审。正式 `video_export` 返回成功作业后，核对当前工程、修订、输出位置和媒体流；精剪还应核对试片和采用状态。

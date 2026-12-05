# 叙事连贯与结构编排铁律（Narrative Continuity）

剪辑的根本目标是**讲清楚一个完整的故事**，而不是机械消除每一个停顿后把残片乱拼在一起。

## 1. 先立骨架，再修口癖

- **编排结构（Beat Sheet）**：按 `起（钩子/引入）→ 承（展开与实例）→ 转（矛盾/对照）→ 合（收束与结论）` 规划整片段落。
- **单批成片**：如果素材需要重新筛选段落顺序或大幅缩减，优先在 `assembleRoughCut` 一次提交完整 `beats[]`，再用 `cutSourceRanges` 一次批量修剪内部口误与长停顿。

## 2. 禁止无依据的倒序跳接与借字拼句

- **严禁默认倒序跳接**：除非方案中明确声明了开篇倒叙/冷开场（`coldOpenHook: true`）或非线性结构（`allowNonLinear: true`），所有同源素材片段的 `sourceIn` 必须严格单调递增，禁止从 877s 倒回 580s 再跳回 891s。
- **严禁弗兰肯斯坦借字拼句**：绝不从远处裁出一个 `< 0.8s` 的「但是」「所以」「然后」强行粘在另一句话前面。如需转折词，必须选用原句自身带完整主谓宾的重录片段。
- **问答与条件句完整成对**：提问（例如「你们用 Vibe Coding 吗？」）后必须紧跟其回答；前提句（例如「这种空想……」）前必须保留其指代对象，绝不留悬空代词。

## 3. 剪后必查剪口上下文（`splicePairs`）

调用 `video_speech_audit` 或 `video_review_draft` 后，逐条核对返回的 `narrativeIssues` 与 `splicePairs`（每个非连续剪口的左右句对）：

- 确认左句尾与右句头逻辑顺承，没有突兀的代词悬空（`这种 / 他 / 这件事`）；
- 确认 `narrative_backward_jump`、`narrative_duplicate_source`、`narrative_micro_fragment`（`<0.55s` 孤立残片）、`subtitle_duplicate_clause` 全部清零。

## 提交结构剪辑前的对读

先从工程读取实际素材、时间线字幕、原声转写和已确认的 editing-brief。按原始源时码标出引入、核心步骤与结语，另行标出用户要求保留的论据、问答和引语。用 `protectedSections` 传入 `assetId/start/end/label`，精剪方案还可使用 `speechAnchors` 和 `beats`。字幕里的术语校正应和实际原声分别记录，听不清时试听对应源区间。

按预演的成片顺序从头读一遍。检查引入是否交代了问题，步骤是否缺失，代词或“所以／但是”能否接上前文，结语是否回应主旨。候选没有可靠转写的位置在原片中试听，按实际内容判断。遇到缺项、重复区间或孤立的借字片段，先修正选段，再预演。能保住原意的同序删停顿、口误、重复重录，直接执行。

普通剪辑使用 `video_edit_preview`，自主精剪使用 `video_preview_edit`。涉及调序、冷开场、跨素材叙事接点或整段删除引入、结语、受保护内容时，用预演结果中的 `narrativeReview.proposalId` 作为 `narrativeReviewId`，携带同一批命令写入。写入工具会在变更前展示一次结构卡，卡内可对读源稿、候选字幕、候选原声、删去的文字与时间码。保留用户的改动意见，修改后重新预演。

精剪已为完整结构编排提供 `beats` 时，首次 `video_propose_treatment` 先返回候选稿，修复并通读后，将当前 `narrativeReviewId` 连同同一版方案再次提交。该卡同时确认精剪思路和具体结构，获批后相同源区间与顺序可直接 stage。工程版本、草稿代次或结构发生变化，要依据新预演确认。精剪会把已有字幕随实际保留的源区间重映射到新时码，保留校正用词与单条样式。跨剪口字幕核对 captionWarnings；无法据原声分词时可用 replaceSubtitles 提交人工校对的字幕。普通主轨 assembleRoughCut 会清空原字幕，同批需要字幕时一并传入核对过的 replaceSubtitles。

长稿遇到输出截断时，用普通 `video_project_read` 或精剪 `video_analyze_workspace` 的 `narrativePage` 按当前 proposalId 回读。section 可取 source、candidate、removed、protectedSections、sourceCaptions、candidateCaptions。从 offset 0 依次取 nextOffset，直到 null。按当前序列通读和修复，再交给用户。

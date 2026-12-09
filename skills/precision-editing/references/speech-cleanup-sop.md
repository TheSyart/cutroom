# Speech Cleanup SOP (5 Spoken Defect Classes)

Detailed keep/cut decision standards, substantive whitelists, and breath-guard rules for spoken-word editing. Load `#P1`–`#P5` on demand.

## Index

- `#P1` Fillers & Substantive Whitelist
- `#P2` Explicit & Implicit Self-Corrections
- `#P3` Repeated Take Selection
- `#P4` Dead-Air Silences & Breath Formula
- `#P5` Anti-Pop Guards & Micro-Fragments

### P1 · Fillers & Substantive Whitelist

- **Always cut (`high` confidence)**:
  - Standalone meaningless filler particles: `"嗯"`, `"呃"`, `"额"`, `"啊"`, `"诶"`, `"哎"`, `"哦"`, `"嘛"`, `"嘶"`.
  - Stuttered double-hedges: `"那那"`, `"就是就是"`, `"那个那个"`, `"然后然后"`, `"但是但是"`, `"还有还有"`, `"这个这个"`.
  - Trailing hesitation drawls: `"……然后呢（停顿）……"`, `"……就是说（停顿）……"`.
- **Context-check before cutting (`medium` confidence — never blind-cut)**:
  - **KEEP substantive usages**:
    - Demonstrative + noun: `"那个方案"`, `"这个套餐"`, `"那三档"`;
    - Copula / emphasis: `"5 小时就是 4817 万"`, `"这就是原因"`;
    - Clear logical pivots: `"先用起来，然后不够再升档"`, `"其实单位成本很接近"`.
  - **CUT pure verbal tics**:
    - Sentence-initial empty starters (`"那我们来看…"`, `"那旧的 99 元…"`, `"那大家…"`) preceded by a pause and carrying no referent — cut cleanly with `guardSeconds: 0.02` so the following consonant stays crisp.

### P2 · Explicit & Implicit Self-Corrections

- **Explicit corrections**: Whenever the speaker says `"不对"`, `"说错了"`, `"讲错了"`, `"重来"`, `"不是"`, `"等等"`, or `"重新说"`, cut **both** the correction cue AND the entire mistaken preceding phrase up to the first word of the clean retake.
- **Implicit rapid restarts (most frequently missed in Chinese speech!)**: Speakers often re-say a number, brand name, or phrase without saying `"不对"`:
  - `"那本期关于 kimi q 本期关于 kimi k3 本期关于 kimi k3.1 pro"` -> keep only `"本期关于 kimi k3.1 pro"`.
  - `"或者说月持不 或者说月持不够的重度 或者说月持不住 或者说月持不够的重度个人用户"` -> keep only `"或者说月持不够的重度个人用户"`.
  - `"经常撞到 pro 限额的 那经常撞到 pro 限制再考虑扩仓"` -> keep only `"经常撞到 pro 限制再考虑扩仓"`.
  - `"我们的观察值大概增加了 我们的观值 我们的观察值约增加了 33%"` -> keep only `"我们的观察值约增加了 33%"`.

### P3 · Repeated Take Selection

- ASR often splits two repeated takes with `"。"` or `"？"` (e.g., `"那老用户呢，可以保留原有资格。"` -> `"但是老用户呢，可以保留原有资格。"` or `"那月值呢？"` -> `"那月值呢？"`).
- **Selection rule**:
  1. Keep the single take with complete information, clear articulation, and zero hesitation (almost always the **final** take).
  2. If the final take slurs or drops a word while the earlier take is crisp and complete, keep the earlier take and cut the later one.
  3. Never leave both takes on the timeline.

### P4 · Dead-Air Silences & Breath Formula

- **Tighten internal dead air (`>= 0.55s`)**: Thinking blanks, script glances, and teleprompter stalls (e.g., `0.9s`, `1.5s`, `4.08s`) must be trimmed.
- **Preserve human breathing**: Never slam cuts to `0ms` (robotic breathless feel). Keep `0.02–0.04s` micro-fades on intra-sentence splices, tighten inter-sentence pauses to **`0.18–0.24s`**, and allow **`0.30–0.40s`** across chapter/topic shifts.

### P5 · Anti-Pop Guards & Micro-Fragments

- Use `cutSourceRanges` with default `guardSeconds: 0.025` (insets each cut 25ms into the removed zone to protect adjacent initial consonants and tails) and `fadeSeconds: 0.02` (20ms audio micro-fades preventing waveform clicks).
- If a candidate cut leaves a `< 0.12s` sliver next to an adjacent cut, absorb that sliver into the cut range instead of stranding an audible noise burst.

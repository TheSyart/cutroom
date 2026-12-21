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
  - Standalone particles with no meaning in context. See data/speech.zh-CN.json#particles.
  - Stuttered double hedges. See the stutteredHedges group.
  - Drawn-out hesitation before an abandoned thought. Compare the drawls group.
- **Context-check before cutting (`medium` confidence — never blind-cut)**:
  - **KEEP substantive usages**:
    - A demonstrative that selects a particular noun or tier.
    - A copula or emphasis that ties a number to its interpretation.
    - A meaningful pivot linking conditions or showing disagreement.
  - **CUT pure verbal tics**:
    - For a context-free opening after a pause, trim the empty starter with guardSeconds set to 0.02 and listen for the next consonant.

### P2 · Explicit & Implicit Self-Corrections

- **Explicit corrections.** When a speaker abandons a wrong phrase, remove that phrase and the correction cue up to the clean restart. Check for a real correction before acting on correctionCues. A negation or a request to wait can be meaningful.
- **Implicit rapid restarts.** Listen for repeated numbers, brand names and phrases with no correction cue. Compare the four raw/keep pairs in data/speech.zh-CN.json#restarts.
  - A brand or model is restarted twice before the full designation arrives.
  - Several partial predicates precede the final complete phrase about a heavy user.
  - Two nearly synonymous limits compete. Preserve the version leading to the recommendation.
  - A statistic is restarted until the complete subject, direction and percentage are audible.

### P3 · Repeated Take Selection

- ASR can separate successive takes with a period or question mark. Check identical questions and repeated answers with different initial conjunctions. Use the punctuationPairs group for Mandarin examples.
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

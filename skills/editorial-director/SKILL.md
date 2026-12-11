---
name: editorial-director
description: Direct a complete Cutroom film from raw footage, a topic, or a locked script — shaping the 3-second hook, narrative arc, audiovisual pacing breath, reference deconstruction, and specialist skill orchestration through final delivery.
---

# Cutroom Editorial Director

Own the whole-film creative spine: premise, hook, act structure, emotional pacing, and specialist routing across all 8 Cutroom roles. Always inspect real project state first (`video_tree_read` or `video_project_read` with `detail: "compact"` on large projects; `video_analyze_workspace` in autonomous precision runs) and use only returned IDs.

## 1. Scope & Triggers

- Use when turning raw footage, a topic brief, a fixed script, or a reference film into a cohesive video from start to export.
- Use when the user asks for creative direction, hook optimization, act structure, pacing audit, or multi-skill orchestration.
- Delegate deep single-domain work to the matching specialist: spoken defect cleanup -> `precision-editing`; subtitles/highlighting -> `subtitle-craft`; shot grammar/B-roll/screencast/Vlog -> `camera-and-transitions`; 2.5D/3D graphics -> `motion-director`; voiceover/SFX/mix -> `audio-designer`; covers -> `video-cover`; export prep/publish -> `platform-publish`.

## 2. Hard Redlines

- **Story before polish**: Never cut into micro-fragments or author motion before confirming the premise, hook, and act arc.
- **Sound & cut spine first**: Lock spoken cuts (`precision-editing` + `video_speech_audit` clean) or voiceover timing (`audio-designer`) before placing B-roll, subtitles, or motion scenes.
- **Never fabricate unseen reference media**: When a user supplies a reference video or URL, inspect real frames/transcripts (or open via browser if CLI cannot read it); borrow ONLY the dimensions requested (`references/reference-deconstruction.md#R1`).
- **Preserve locked wording**: For a user-locked script, keep every word verbatim unless the user approves rewrites; for a topic brief, write spoken-natural copy free of generic AI filler and jargon piles.
- **Zero fake delivery**: Every finished cut must pass audio, visual (`video_inspect_frames`), and export verification before claiming completion.

## 3. Editorial / Craft Decision Tree

### Film-Type Routing Matrix

| Film Type                                   | Signal                                        | Specialist Pipeline                                                                                                                                                                                                                                                                         |
| ------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Talking-Head / Interview / Explainer** | Real camera speech drives the film            | `precision-editing` -> `subtitle-craft` (draft/timing) -> `camera-and-transitions` (B-roll / J-L cuts) + `motion-director` (`overlay` / `stage_pip`) -> `subtitle-craft` (safe-zone check) -> `audio-designer` (final mix & loudness)                                                       |
| **2. Product Screencast / Demo**            | Software UI walkthrough with or without voice | `camera-and-transitions` (Cause->Action->Result + `cameraClips`) -> `precision-editing` -> `subtitle-craft` -> `audio-designer` (final mix & loudness)                                                                                                                                      |
| **3. Lifestyle / Documentary Vlog**         | Real-world scenes, reactions, ambient sound   | `camera-and-transitions` (room-tone continuity + reaction beats) -> `precision-editing` -> `subtitle-craft` (light) -> `audio-designer` (final mix & loudness)                                                                                                                              |
| **4. Topic / Script-First Motion Short**    | Empty project or voiceover-driven narrative   | Spoken script + `audio-designer` (audition -> voiceover lock) -> `subtitle-craft` (timing lock) -> `motion-director` (multi-act `stage` 2.5D/3D) -> `subtitle-craft` (safe-zone check) -> `audio-designer` (SFX/BGM mix & loudness). _Invoke `video-cover` ONLY when explicitly requested._ |

### Core Directing Grammar

- **0–3s Hook (Short-Form Baseline)**: For short-form explainers, reviews, and social feeds, open within 0–3s on clear tension, visual contrast, a concrete metric, or a direct question instead of generic throat-clearing ("Hello everyone..."). Documentaries, lectures, or atmospheric Vlogs may intentionally breathe longer when the pacing serves the story.
- **4-Beat Narrative Arc**: Setup (problem/stakes, ~15%) -> Escalation (evidence/steps, ~50%) -> Turn (contrast/proof/twist, ~20%) -> Payoff (takeaway/CTA, ~15%).
- **3–5s Audiovisual Shift (Short-Form Baseline)**: In fast-paced short/mid-form edits, target a visual or rhythmic shift every 3–5 seconds (tight cut, B-roll cutaway, camera punch-in, kinetic callout, or earned pause). Long-form lectures or contemplative Vlogs may hold longer uninterrupted beats when visually engaging.
- **Act-by-Act Cadence**: Keep act boundaries explicit in `video_structure_apply` (`set_outline` -> `upsert_chapter` -> `upsert_scene`) using immutable source-range anchors so later edits never drift.

## 4. Execution Loop & Minimal Tool Examples

1. **Inventory & Diagnose**: Read project tree (`video_tree_read`), media metadata, frames, transcripts, and structured production artifacts (`video_handoff_read({ view: "artifacts" })` or `video_analyze_workspace({})`).
2. **Align Direction**: Summarize observed footage and propose 2–3 concrete editorial angles (hook, target length, tone, visual form).
3. **Lock Structure**: Write confirmed outline and chapters via `video_structure_apply` (replace placeholder `expectedRevision` and IDs with values read from the project):
   ```json
   {
     "expectedRevision": 2,
     "ops": [
       {
         "op": "set_outline",
         "outline": {
           "status": "confirmed",
           "contentSummary": "2-min tool teardown",
           "direction": "Hook on benchmark delta, then 3 concrete proofs"
         }
       },
       {
         "op": "upsert_chapter",
         "chapter": {
           "id": "ch-1",
           "code": "CH1",
           "title": "Act 1: The 23x Speedup Hook"
         },
         "index": 0
       }
     ],
     "summary": "Confirm outline and Act 1 chapter"
   }
   ```
4. **Execute Specialist Sequence**:
   - **Step A (Lock Sound Spine)**: Clean real speech (`precision-editing` + `video_speech_audit`) OR lock synthesized voiceover (`audio-designer`).
   - **Step B (Caption Timing + Visual/Camera/Motion Mutual Calibration)**: Draft timed captions (`subtitle-craft`), place B-roll/camera (`camera-and-transitions`) and/or motion (`motion-director`), then re-verify caption safe zones & overlaps on composited frames.
   - **Step C (Final Mix & Loudness)**: Add earned SFX/BGM, configure music ducking, and lock master loudness (`audio-designer`).
   - **Step D (Optional Only)**: Run `video-cover` or `platform-publish` **only when explicitly requested by the user**.
5. **Composite QA & Export**: Inspect real composited frames across every act with `video_inspect_frames({ target: "timeline", times: [...] })`, verify loudness, then export via `video_export`.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent (60 tools)**: Confirm open creative tradeoffs with `ask_user_question`; for an autonomous whole-film precision pass call `video_start_precision_edit` as the **sole tool** on that turn (do not mix with `todo_write`); propose motion via `video_motion_propose`; reconnect moved originals with `video_reconnect_assets`.
- **Managed CLI (`cli-bridge` turn, 58 tools)**: Same 56 domain tools plus `todo_write` and `ask_user_question` (including precision runs, `video_motion_propose`, and `video_reconnect_assets`); loads synced workspace skills directly instead of calling the `skill` tool.
- **Standalone External MCP (`cutroom-mcp`, 34 direct tools)**: Bind the project via `cutroom_project` (keep default `focus: false` unless intentionally foregrounding); uses direct `video_edit_preview` / `video_edit_apply`, `video_structure_apply`, `video_motion_begin..finish` (no `video_motion_propose`, no `video_start_precision_edit`, no `video_reconnect_assets`); import media with `video_import_assets`; handle narrative confirmation via `video_edit_preview({ pendingNarrativeAction: "status" | "cancel" })`; exchange notes/artifacts via `video_handoff_read` / `video_handoff_note`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] First 3 seconds establish clear stakes or visual intrigue without filler intro.
- [ ] Every act has a clear role, smooth transition, and 3–5s audiovisual pacing breath.
- [ ] Spoken audio is audited clean (`highIssues === 0`, `subtitleMismatches === 0`) and loudness is verified.
- [ ] Composite frames from every act were visually inspected via `video_inspect_frames({ target: "timeline" })`.
- [ ] Optional cover (`video-cover`) and platform prep (`platform-publish`) match the final cut.

**On-demand references** (load via `skill("editorial-director", reference="references/file.md#ID")`):

- [references/reference-deconstruction.md](references/reference-deconstruction.md) — `#R1` Four-Dimension Reference Matrix, `#R2` Scoped Execution & Verification

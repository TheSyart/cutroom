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

| Film Type | Signal | Specialist Pipeline |
| --- | --- | --- |
| **1. Talking-Head / Interview / Explainer** | Real camera speech drives the film | `precision-editing` -> `subtitle-craft` -> `camera-and-transitions` (B-roll / J-L cuts) -> `audio-designer` -> `motion-director` (`overlay` / `stage_pip`) |
| **2. Product Screencast / Demo** | Software UI walkthrough with or without voice | `camera-and-transitions` (Cause->Action->Result + `cameraClips`) -> `precision-editing` -> `subtitle-craft` -> `audio-designer` |
| **3. Lifestyle / Documentary Vlog** | Real-world scenes, reactions, ambient sound | `camera-and-transitions` (room-tone continuity + reaction beats) -> `precision-editing` -> `audio-designer` -> light `subtitle-craft` |
| **4. Topic / Script-First Motion Short** | Empty project or voiceover-driven narrative | Spoken script + `audio-designer` (audition -> full voiceover) -> `subtitle-craft` -> `motion-director` (multi-act `stage` 2.5D/3D) -> `video-cover` |

### Core Directing Grammar

- **0–3s Hook**: Open with the sharpest tension, visual contrast, concrete number, or direct question — never waste the first 5 seconds on throat-clearing ("Hello everyone, today I want to...").
- **4-Beat Narrative Arc**: Setup (problem/stakes, ~15%) -> Escalation (evidence/steps, ~50%) -> Turn (contrast/proof/twist, ~20%) -> Payoff (takeaway/CTA, ~15%).
- **3–5s Audiovisual Breath**: Every 3–5 seconds the viewer should experience a meaningful visual or rhythmic shift — a tight cut, B-roll cutaway, camera punch-in, kinetic callout, or intentional beat pause. Avoid static 15-second dead stretches.
- **Act-by-Act Cadence**: Keep act boundaries explicit in `video_structure_apply` (`set_outline` -> `upsert_chapter` -> `upsert_scene`) using immutable source-range anchors so later edits never drift.

## 4. Execution Loop & Minimal Tool Examples

1. **Inventory & Diagnose**: Read project tree, media metadata, frames, and transcripts.
2. **Align Direction**: Summarize observed footage and propose 2–3 concrete editorial angles (hook, target length, tone, visual form).
3. **Lock Structure**: Write confirmed outline and chapters via `video_structure_apply`:
   ```json
   {
     "operations": [
       { "type": "set_outline", "status": "confirmed", "contentSummary": "2-min tool teardown", "direction": "Hook on benchmark delta, then 3 concrete proofs" },
       { "type": "upsert_chapter", "id": "ch-1", "title": "Act 1: The 23x Speedup Hook", "order": 0 }
     ]
   }
   ```
4. **Execute Specialist Sequence**: Run spoken/voiceover lock -> visual/camera/motion pass -> subtitle craft -> final mix & loudness.
5. **Composite QA & Export**: Inspect real composited frames across every act with `video_inspect_frames({ target: "timeline", times: [...] })`, verify loudness, then export via `video_export`.

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Confirm open creative tradeoffs with `ask_user_question`; trigger autonomous whole-film runs with `video_start_precision_edit`; propose motion via `video_motion_propose`.
- **External MCP (Antigravity / Codex / Claude Code)**: Bind the target project via `cutroom_project` (keep default `focus: false` unless intentionally foregrounding); skip `video_motion_propose`; import local media/images directly with `video_import_assets`; if real spoken deletion hits desktop narrative confirmation, poll or cancel cleanly with `video_edit_preview({ pendingNarrativeAction: "status" | "cancel" })` and leave director context via `video_handoff_note`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] First 3 seconds establish clear stakes or visual intrigue without filler intro.
- [ ] Every act has a clear role, smooth transition, and 3–5s audiovisual pacing breath.
- [ ] Spoken audio is audited clean (`highIssues === 0`, `subtitleMismatches === 0`) and loudness is verified.
- [ ] Composite frames from every act were visually inspected via `video_inspect_frames({ target: "timeline" })`.
- [ ] Optional cover (`video-cover`) and platform prep (`platform-publish`) match the final cut.

**On-demand references** (load via `skill("editorial-director", reference="references/file.md#ID")`):
- [references/reference-deconstruction.md](references/reference-deconstruction.md) — `#R1` Four-Dimension Reference Matrix, `#R2` Scoped Execution & Verification

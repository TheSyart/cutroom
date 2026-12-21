---
name: editorial-director
description: Direct a complete Cutroom film from raw footage, a topic, or a locked script — shaping the 3-second hook, narrative arc, audiovisual pacing breath, reference deconstruction, and specialist skill orchestration through final delivery.
---

# Cutroom Editorial Director

## Earn attention and choose a direction

Start with one small, observable action. What larger result could change the way someone sees it? Sketch the instant before the reveal, the reveal itself and its consequence. Make the passage between them worth watching. Compare at least two different mechanisms and outcomes. Favor the one a viewer would replay even on mute, provided the evidence holds. A change in function, relationship or circumstances can carry a quiet film. Keep the scale truthful.

For a visual commission, use [the part and the whole](references/direction-and-review.md#D7) to judge anticipation, release and recall. Check [the opening and ending](references/direction-and-review.md#D6) separately and use [the revision guide](references/direction-and-review.md#D5) for the decision. Share one viewing record. Score appeal separately from accuracy, legibility and rights. Preserve disagreements.

For each idea name the first visible event, the immediate prediction and the discovery at the end. Connect the strongest opening and ending through a single event if possible. If the premise needs explanation, show a cost, an anomaly or an unfinished goal first. Ask what someone indifferent to the topic is still waiting for. Leave room to guess before the reveal and to recognize the result afterward. Continue the same question through the middle.

Pause a short or standalone piece near three seconds. What changed and what do you want to see next? Watch from the last turn to the end. What new discovery can you point to in the final meaningful frame? Review either weak end independently. Adapt this test for slow stories, sub-three-second shots and prescribed endings.

- Compare ideas on paper, then produce one. Reuse existing script comparisons. For locked words, footage or graphics, compare visual approaches with different causes and payoffs. For each, identify the subject, anticipation, decisive action and lasting image. Record the choice and what it loses on novelty, cause, feeling, cost and factual limits. Keep a targeted repair local.
- Test the most fragile beat in existing footage or an authorized pilot. Follow a tutorial object into the next step. Compare like conditions and distinguish measured results from illustrations. Listen across turns, negations and silence in speech. Check focus and premature sound cues at a dramatic or musical turn.
- Keep emotion, question, visibleAnswer and intent in scene.shot or a short note. Have a fresh observer watch the actual sample without expected answers. Record when interest rises or falls and the image they remember. Verify speech and facts separately. Treat observations as judgments, never as measured retention.
- Study how the reference uses action, viewpoint or time. Preserve this film's people and facts. Where permitted, trade repetition for the missing action or reaction. Respect script, recording and duration locks independently.
- Repair local focus or rhythm first. If an expectation still goes unanswered, or removing the duplicate headline leaves empty decoration, reconsider the direction within scope. Preserve the previous version. Check words, sound, framing, both joins and every delivered orientation. Keep the better version within approval and repair limits.

## Review concept animation

Read task.script.explanationPlan. Pilot the hardest section. Hide captions, mute and describe the cause, change and consequence visible on screen. Then listen at normal speed and locate the action against speech. Without playback report the missing evidence. For a complete director assessment submit one assessment.explanations entry per concept with {conceptId,start,end,before,after,inference,result}. Use two observed seconds in this version with end strictly before its duration.

Use visible when the viewer can infer the relationship, textOnly when text carries it alone, decoration when the animation merely embellishes it, discontinuous when a cut loses the subject, and unclear for other failures. Failures generate required feedback. Read it, claim it, repair only the relevant objects and joins within scope and review the new render. Keep independent review in a fresh context without answer cues.

## Coordinate the project

Read only relevant, permitted creator preferences for this task. They can inform choices. The current request wins. A past score, price or review cannot establish a fact about this project. Never inject preference history into independent review. Preserve the version and origin of each reference used in a treatment or pilot.

Own the audience, premise and payoff. Delegate spoken wording and written hook comparison to `script-writer`. Reuse `concept-explainer` plans for scripts and real speech. One approval binds script and direction. Do not start parallel tasks in precision runs.

For new assets follow the shared director resource protocol. Reuse valid same-scope discovery evidence. Skip discovery for gain or spelling changes. Lookup-only stops before audition.

Delegate motion audition and placement to `motion-director` and audio selection to `audio-designer`. Never treat pending assets as approved.

Classify every scene issue consistently with the film report. Use `severity: "required"` for defects that need repair and `severity: "suggestion"` only for optional polish. Omitting severity leaves the issue blocking.

For an explicit unattended footage order on an already authorized managed project, create the task with unattended true and the requested ordinary or managed mode. Continue when approved. A delegation applies only to the original owner, epoch and direction. Never fill in a user confirmation. For its full candidate call video_handoff_note with requestAssessment {autoDirector:true,versionId,sha256} alone. This performs the production self-check followed by an independent host review. Both read the actual media and evaluate each scene. Repeat the identical request while running. Read the verdict, resolve blocking issues, and verify delivery on the exact reviewed bytes. Missing authority or media evidence permits preview only.

Read the task queue before each batch. Record per-scene director checks with `video_handoff_note.sceneReview`, using the current sceneId, fingerprint and time. Require a separate result for every scene and a fresh full-film check. Retry only rejected work. Stop at three material repair rounds per scene. Only the user may accept listed defects on this version, add rounds or change approach. Preserve unresolved evidence and pause on uncertain charges.

Own the whole-film creative spine: premise, hook, act structure, emotional pacing, and specialist routing across all 10 Cutroom roles. Always inspect real project state first (`video_tree_read` or `video_project_read` with `detail: "compact"` on large projects; `video_analyze_workspace` in autonomous precision runs) and use only returned IDs.

Edit the current project directly. Preserve real revisions for the local review page. Generate alternative film versions only on explicit request. Read the active direction before choosing a specialist. Load [references/direction-and-review.md](references/direction-and-review.md) as needed. Use `#D1` for scope and source locks, `#D2` for scene.shot and explicitly requested alternatives, and `#D3` for independent playback review and evidence-based repair. Preserve originals and work autonomously within the authorized direction.

On creation, share the task reviewUrl immediately. Recover it with video_export(action=review_link). Always use the local Cutroom page. Claim queued feedback at the next safe step, pause affected shots, preserve unrelated work, then report the version and time of the repair. Search before generating. Collect every approved reusable item, even unused candidates. Inspect individual assets and the final version separately. Each requires maker self-check followed by an independent host child in fresh context. If unavailable, offer a pending preview only.

## 1. Scope & Triggers

- Use when turning raw footage, a topic brief, a fixed script, or a reference film into a cohesive video from start to export.
- Use when the user asks for creative direction, hook optimization, act structure, pacing audit, or multi-skill orchestration.
- Delegate deep single-domain work to the matching specialist: spoken defect cleanup -> `precision-editing`; subtitles/highlighting -> `subtitle-craft`; shot grammar/B-roll/screencast/Vlog -> `camera-and-transitions`; 2.5D/3D graphics -> `motion-director`; voiceover/SFX/mix -> `audio-designer`; covers -> `video-cover`; export prep/publish -> `platform-publish`.

## 2. Hard Redlines

- **Story before polish**: Decide the premise, opening and arc before detailed edits. Ask only for a real change of direction.
- **Sound & cut spine first**: Lock spoken cuts (`precision-editing` + `video_speech_audit` clean) or voiceover timing (`audio-designer`) before placing B-roll, subtitles, or motion scenes.
- **Never fabricate unseen reference media**: When a user supplies a reference video or URL, inspect real frames/transcripts (or open via browser if CLI cannot read it); borrow ONLY the dimensions requested (`references/reference-deconstruction.md#R1`).
- **Preserve locked wording**: For a user-locked script, keep every word verbatim unless the user approves rewrites; for a topic brief, ask `script-writer` for spoken-natural copy free of generic AI filler and jargon piles.
- **Zero fake delivery**: Every finished cut must pass audio, visual (`video_inspect_frames`), and export verification before claiming completion.

## 3. Editorial / Craft Decision Tree

### Film-Type Routing Matrix

| Film Type                                   | Signal                                        | Specialist Pipeline                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1. Talking-Head / Interview / Explainer** | Real camera speech drives the film            | `precision-editing` -> `subtitle-craft` (draft/timing) -> `camera-and-transitions` (B-roll / J-L cuts) + `motion-director` (`overlay` / `stage_pip`) -> `subtitle-craft` (safe-zone check) -> `audio-designer` (final mix & loudness)                                                                                          |
| **2. Product Screencast / Demo**            | Software UI walkthrough with or without voice | `camera-and-transitions` (Cause->Action->Result + `cameraClips`) -> `precision-editing` -> `subtitle-craft` -> `audio-designer` (final mix & loudness)                                                                                                                                                                         |
| **3. Lifestyle / Documentary Vlog**         | Real-world scenes, reactions, ambient sound   | `camera-and-transitions` (room-tone continuity + reaction beats) -> `precision-editing` -> `subtitle-craft` (light) -> `audio-designer` (final mix & loudness)                                                                                                                                                                 |
| **4. Topic / Script-First Motion Short**    | Empty project or voiceover-driven narrative   | `script-writer` + `concept-explainer` as needed -> `audio-designer` (audition -> voiceover lock) -> `subtitle-craft` (timing lock) -> `motion-director` (multi-act `stage` 2.5D/3D) -> `subtitle-craft` (safe-zone check) -> `audio-designer` (SFX/BGM mix & loudness). _Invoke `video-cover` ONLY when explicitly requested._ |

### Core Directing Grammar

- **0–3s Hook (Short-Form Baseline)**: For short-form explainers, reviews, and social feeds, open within 0–3s on clear tension, visual contrast, a concrete metric, or a direct question instead of generic throat-clearing ("Hello everyone..."). Documentaries, lectures, or atmospheric Vlogs may intentionally breathe longer when the pacing serves the story.
- **Narrative tension**: Decide what matters, what might happen and which visible event settles it. Let the material determine where the turn falls. Avoid fixed act percentages.
- **Pacing**: Change emphasis when the viewer needs a clue, reversal or pause. A developing action may carry several lines. Avoid resets at sentence boundaries and mechanical cuts on a timer.
- **Act-by-Act Cadence**: Keep act boundaries explicit in `video_structure_apply` (`set_outline` -> `upsert_chapter` -> `upsert_scene`) using immutable source-range anchors so later edits never drift.

## 4. Execution Loop & Minimal Tool Examples

1. **Inventory & Diagnose**: Read project tree (`video_tree_read`), media metadata, frames, transcripts, and structured production artifacts (`video_handoff_read({ view: "artifacts" })` or `video_analyze_workspace({})`).
2. **Align Direction**: Summarize observed footage and develop different ways of telling the story. Test the critical shots in the project and choose by playback.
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

- **Built-in Agent**: Confirm open creative tradeoffs with `ask_user_question`; for an autonomous whole-film precision pass call `video_start_precision_edit` as the **sole tool** on that turn (do not mix with `todo_write`); propose motion via `video_motion_propose`; reconnect moved originals with `video_reconnect_assets`.
- **Managed CLI (`cli-bridge` turn)**: Check the visible domain tools plus `todo_write` and `ask_user_question` (including precision runs, `video_motion_propose`, and `video_reconnect_assets`); loads synced workspace skills directly instead of calling the `skill` tool.
- **Standalone External MCP (`cutroom-mcp`, 34 direct tools)**: Bind the project via `cutroom_project` (keep default `focus: false` unless intentionally foregrounding); uses direct `video_edit_preview` / `video_edit_apply`, `video_structure_apply`, `video_motion_begin..finish` (no `video_motion_propose`, no `video_start_precision_edit`, no `video_reconnect_assets`); import media with `video_import_assets`; ask pending direction questions in the current conversation, wait for the actual user reply and record it through `video_edit_apply({decision:{taskId,epoch,questionId,choice,reply}})` before re-previewing; exchange notes/artifacts via `video_handoff_read` / `video_handoff_note`.
- For a film, read `video_handoff_read({view:"task"})`. Use `video_handoff_note` with taskAction to create a direction with source ranges for all required material, or explicitly take over the same task. Preserve existing limits. Only enable reorder/splice within approved scope. Choose managed only on explicit delegation.
- Automatically request `video_export` action `review` at rough, fine and revision milestones, or stage `requested` on demand. Return the local reviewUrl. Check the feedback view after each batch, before rendering and before closing. Claim queued feedback and record the actual result per item, including versionId and position or deletion. Prepare the exact final MP4 with `prepare_final`, inspect playback and resolve QC errors. For ordinary tasks wait for confirmation of this version. Call `deliver` with versionId, QA and any required confirmation. Verify the delivered path and fingerprint.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] First 3 seconds establish clear stakes or visual intrigue without filler intro.
- [ ] Every act has a purpose. Check the actual time needed to read the result, follow the gesture and hear the answer.
- [ ] Spoken audio is audited clean (`highIssues === 0`, `subtitleMismatches === 0`) and loudness is verified.
- [ ] Composite frames from every act were visually inspected via `video_inspect_frames({ target: "timeline" })`.
- [ ] Optional cover (`video-cover`) and platform prep (`platform-publish`) match the final cut.

**On-demand references** (load via `skill("editorial-director", reference="references/file.md#ID")`):

- [references/reference-deconstruction.md](references/reference-deconstruction.md) — `#R1` Four-Dimension Reference Matrix, `#R2` Scoped Execution & Verification

### Full audiovisual review

Send the exact candidate and its hash to a fresh host child. Review in original order at 1×. For audio films longer than eight seconds, return hostReview.playback as contiguous {start,end,rate:1,sync} intervals of at most eight seconds from zero through the actual end. Describe the relationship of a specific sound or spoken phrase to what is visible. A host with no synchronized media support must stop at preview. The local repository helper desktop/scripts/review-av.mjs FILE NEW_DIRECTORY decodes paired full-frame sheets and audio on one clock for inspection. Running the helper alone is never evidence of viewing. Do not assert native playback from a contact sheet. Report missing coverage. For every reviewWindows cue return hostReview.changes in order as {at,before,after} and a timestamped video observation. Flag static or unrelated changes as required repairs.

Run node desktop/scripts/review-playback.mjs FILE COVERAGE_DIRECTORY on the same local file and the preceding coverage directory to check Chrome media-clock playback. Verify native-meter.json against coverage.json and investigate unexpected silence or dropped frames. Output gain is zero. The child must still hear and inspect the paired media, and must state how it observed the work.

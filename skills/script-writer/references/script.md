# Screenplay handoff

### W1 · Speech and director views

Submit policy.screenplay in video_handoff_note with taskAction.kind set to create. Read the task through video_handoff_read. The director view is policy.screenplay. Plain script.spoken concatenates speech in order, preserving each segment's own spaces and line endings. Material on disk is not evidence of approval.

- Begin revision at 1. Each segment has id, speech including its trailing separator, caption for breaks and emphasis, motion, camera, bgm, sfx, a boolean focus, concepts as IDs and shots. Each shot has cue, action, camera and sound. Use letters, digits, hyphens or underscores for IDs. Provide shots for the first, focus and deep explanation segments.
- Each concept has id, term, question, depth (deep, short, label or none), reason, demonstration and limit. Reuse the ID for equivalent mentions. A deep concept also needs an experiment and a payoff segment referencing the concept with at least one shot. The script.explanationPlan returned by the task guides review. Actual viewing supplies the evidence.
- New work uses input=topic with creative and opening. Give 3–8 candidates, each with line, frame, change, sound and comparison. Provide zero-based selected, reason and the payoff segment ID. The selected line starts the first speech verbatim. For input=lockedScript supply the full originalWording and omit opening. Keep real speech for input=footage.
- For revisions send taskAction.kind=propose with taskId, epoch, complete policy and change. Increment revision. Compare the pending text with its prior version and check script.checkSegments and music crossing boundaries. Present only the latest pending version. Record speech only, never production notes.

In this example seg3 includes flight and a shot that visibly distinguishes the two conditions. Localized values are in data/examples.zh-CN.json#flight.

```json
{
  "id": "flight",
  "term": "Feedback delay",
  "depth": "deep",
  "question": "Why did the click miss?",
  "reason": "A latency number hides the spatial error.",
  "demonstration": "Replay the same path twice.",
  "limit": "Illustrative trajectory.",
  "experiment": {
    "anchor": "Same flight path",
    "variable": "Update the target location continuously",
    "before": "Pointer stays at the old position",
    "after": "Pointer follows the current position",
    "misreading": "The target slowed down",
    "payoff": "seg3"
  }
}
```

# Performance, diagnosis and picture sync

### N1 · Make one directed take

Read the accepted copy, voice profile, adjacent recordings and current permissions. Listen for a usable take before synthesizing. A request to trim original speech, reflow captions or protect narration keeps the voice locked. Reuse what still works. Establish the listener, what they saw a second ago, where the speaker changes their mind and the reaction needed for the next line.

- For a measurement, check the object, tier, number and unit. A genuine question can lift gently. Let the viewer look at the pointer before answering. Deliver the number briefly and with conviction. A pause is a choice, never a fixed duration copied from another video.
- For a reaction, direct what changed. Someone believes they have missed the last bus, hears a horn, then realizes the driver waited. Let the resignation break after the horn and release into a relieved smile. Keep ordinary connective phrases conversational.
- For a demonstration, let the action become legible before the result. Give the eye time to find it. Vary the intonation with the meaning.

Use video_resource_search in discover mode with intent.kinds set to ["voice"] for an approved reusable profile. Put spoken copy alone in text. Put the performance in instruct. Retain the approved speed, pitch and their units. Ask for enableTimestamps and leave out insertAtTime for a listening sample. Group complete breaths, keep stage notes out of the audio and try one version first. The firstRead entry of data/narration.zh-CN.json illustrates the split in Mandarin.

Record the actual provider, model, effectiveVoice, effectiveParams, ignoredParams, warnings, timestampStatus and audioFormat with the text. Flag missing voice identity, dropped controls and transcoding. Check missing word timing by listening or verified alignment. Uniform estimates cannot establish audible onsets.

### N2 · Locate the fault by listening

1. Listen to the dry recording through an audio-capable review path. Check pronunciation, melody, stress, numbers and emotional turns. Listen again with the previous and next lines for breath, speaker continuity and level. Match perceived level when comparing takes and listen at normal speed.
2. Read video_project_read with narrationAssetId. For pagination pass nextWordOffset as wordOffset. The original recording begins at zero. Older recordings may lack generation metadata. A listeningStatus of not_verified describes the evidence in the receipt.
3. Repair performance only when a pronunciation, emphasis or attitude fails. If a gap drags, protect the performance. If a word is clear in isolation, first move or lower any authorized music or effect masking it.
4. Name the files and intervals actually heard, what happened at each join and why the take was chosen. Without audio input, label the sample unauditioned and keep it available. Transcripts, silence detectors, peak levels, loudness reports, stills and video_speech_audit cannot establish a natural performance. Avoid speculative retries.

### N3 · Shorten silence while keeping the recording

Listen first. Mark dispensable quiet time away from breaths, consonant releases and useful thinking time. Give every removal in seconds from the same original file, ordered and disjoint. Do not subtract earlier cuts from later coordinates. A local edit requires a whole project-owned synthesis, real word timings and a mono or stereo 16-bit PCM WAV. The illustrative pauseExample in data/narration.zh-CN.json uses a 100 ms cut. Choose the interval by ear.

Use video_synthesize_speech with the exact text and shortenPauses containing assetId and removals with startSec and endSec. Keep the current runId and generation for a precision draft. Omit all voice controls, direction and placement. This operation derives a local file without a synthesis request or timeline insertion. Read back edit.sourceAssetId, source digest, actual removed ranges, sample rate, frame counts for the cut and join fades, and the new word times.

Preserve the original on missing timing, audible material, a near-word cut or a mismatched receipt. Use an authorized local splice if feasible. Never ripple the whole film with cutSourceRanges to fix one internal gap. Skip the operation when narration is locked or no pause problem was heard.

### N4 · Replace the smallest coherent thought

Make a retake only within the granted scope. For a tone change retain exact words, speaker identity and neighboring audio. Change only the faulty direction, make one take, then listen against the original and both joins. A question, a stressed term, a reading and the release may require different offsets.

- Read the current revision, bound segment and neighbors. If needed, verify actual generation receipts, captions and spoken unit before setNarrationBinding. For a local derivation, replaceNarrationTake accepts segmentId and assetId. Check subtitle and word-highlight offsets against each real removal. Existing trims, speed changes and gain curves require separate alignment.
- A new same-voice, same-word performance also needs cueTimes with subtitleId, startSec and endSec relative to the new take and fresh highlight data wherever highlighting existed. Preserve caption text. Resolve unverified voice identity, a different semantic unit or overlap before committing. Split a merged recording on verified speech boundaries in a copy and protect samples at both ends.
- Preview direct edits with video_edit_preview and commit through video_edit_apply against the current revision. In precision editing, preview and stage at the current generation. Preserve the review path. Read back the actual clip, narrationBindings, captions, assets and neighbors. Use retimeNarrationSegment only when the following speech is meant to move.
- For a changed claim, verify permission to change words. Retime the chart, camera, highlights and sound cues to the actual syllables. When replacing a production take with new length, preview the complete adopt plan. Respect fixed anchors, avoid duplicate embedded and separate narration, and preserve unrelated audio.
- Review the dry voice, adjacent speech and final mix in real time. Check mono, sync, both joins, end transitions and undo. State which listening or picture checks remain unverified.

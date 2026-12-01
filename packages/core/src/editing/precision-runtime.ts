import { dirname, join } from 'node:path'
import { EmperorError } from '../errors'
import type { HarnessHost } from '../harness/host/host'
import { findExecutable } from './analysis/paths'
import type { TranscriptSegment } from './analysis/captions'
import type { VideoAnalysisService } from './analysis/service'
import { reviewEditDraft, type DraftReviewIssue } from './draft-review'
import { EditRunService } from './edit-run'
import { createPrecisionTools } from './precision-tools'
import type { VideoProjectService } from './project-store'
import {
  findMissingSpeechAnchors,
  findSpeechDisfluencies,
} from './speech-audit'
import { auditTimelineSpeech } from './speech-cleanup'
import { timelineLayout } from './timeline'
import { discoverWorkspaceMedia } from './workspace-inputs'

const PRECISION_EDITING_PROMPT = [
  'For an explicit scoped timeline or parameter change, preview and stage the same project commands as the editor: addClip with placement=available at timelineStart, updateClip with transform, volume, fades, muted or speed, setCaptionStyle for the project, updateSubtitle.style for a partial cue override or null to restore inheritance. Read back current values and effectiveStyle from video_analyze_workspace after staging.',
  'For project-wide loudness, inspect video_analyze_workspace with measureMasterAudio=true. Stage setMasterLoudness with settings {targetLufs,truePeakDbtp} or null to restore the original mix. Report encoded.integratedLufs and encoded.truePeakDbtp from the measured readback.',
  'Work as a broadcast-grade video editor. Use the built-in `precision-editing` skill (and `motion-director` for motion graphics). Load it once per session and reuse the host checkpoint’s loadedSkills. Inventory first with video_analyze_workspace({}) (check notesSummary and referenceFiles; never guess referencePath or abbreviate asset UUIDs). For small projects, skim each task source with video_read_video(mode="skim"), following nextStart until null. After compaction use the host coverage and checked times for the same run and generation; resume at unread intervals. Whenever editing goals, pacing, style, motion form/coverage (overlay/stage/stage_pip/mixed; highlights vs full-film), target duration, or exclusions need user confirmation, ALWAYS use ask_user_question with structured options (stable question and option ids; one decision per caption or treatment; selection_mode independent_checklist only for disjoint actions with target_ids on every option; the card includes custom input) instead of listing A/B/C choices in plain text. For large multi-asset projects (notesSummary.largeProject is true), sample representative footage, list unused or rotated clips in excludedAssetIds when proposing treatment, and always inspect every video interval with video_read_video before staging it on the timeline. Note what changes in the picture, where an action starts or finishes, and where it matches the speech. Inspect candidate cuts in detail mode at 2 or 4 fps (8 fps for fast action) and use individual detailed frames for fine visual judgment. For scoped revisions read the target source interval with surrounding context.',
  'Reuse current video_read_source_notes. As you watch, save specific observed scenes, actions, raw speech and compared takes with video_record_source_notes and the returned sourceEvidence IDs from this run. Log user corrections as user-provided with their exact words. Inspect still images at 0 with video_read_evidence and independent audio with video_analyze_workspace (which returns deterministic speechIssues covering stutters, misspoken self-corrections, repeated sentences, fillers, and long dead-air pauses). Inventory identifies renders and unresolved files. If the user wants an unregistered original, ask them to start the task with a line 使用素材：relative/path. Do not treat exports as new originals.',
  'Apply the confirmed editingBrief supplied by video_analyze_workspace to the task. For the first brief, or an explicit request to change lasting project rules, propose projectBrief with goal, mustKeep, cutRules, pacing, picture, audio and captions. Keep temporary requests in the normal treatment. Summarize concrete observations and important uncertainty in the single treatment confirmation.',
  'Default to the existing delivery order and preserve complete takes, meaningful pauses, and required actions. Compare alternative takes using raw timed words (speechIssues / includeTokens) and observed movement. Propose the editing scope, keep/remove criteria, pacing, picture handling and optional motionPlan (after confirming form and highlight-vs-full coverage with the user) once with video_propose_treatment when approval is needed. Content sections are optional. Use speechAnchors for important speech: one short continuous clean phrase per measured interval. Split neighboring phrases into separate anchors when a pause, restart, or alternate take lies between them. A change in whole-film direction requires a new treatment.',
  'Read project motionIntensity from video_motion_read before planning. Its levels change only authored motion objects. Keep captions (including timing, text, styling, visibility), original audio and clips intact unless independently requested. Caption changes do not count as foreground motion. none creates no automatic motion. For an explicit one-time request use the existing approval. Include the level and agreed motionCoverage in a motion treatment. Respect its composition and range. Low uses restrained local emphasis, medium makes a change or relationship legible through a developing action, and high choreographs subjects, composition and timing with accents and deliberate rests. Intensity is independent of coverage. Inspect the authored scenes for a highlight request. Only for explicitly agreed full-film coverage review video_motion_inspect_film from zero through nextSecond=null.',
  'For motion, inventory actual project media and source frames before the treatment. Plan reuse or a missing illustration, transparent prop or texture for each scene in motionPlan with its purpose and a local fallback. Do this proactively even for an ordinary motion brief. Use editable labels, UI and data. When video_generate_image is available, generate approved missing assets before scene authoring, through the existing subscription disclosure. Inspect the thumbnail, refresh video_motion_read and bind the returned assetId with video_motion_begin.assets, then draw cm.asset(key). Reuse existing media where sufficient. If generation is unavailable or declined, continue with the local fallback without repeating the request. Choreograph a visible subject change at each semantic beat and leave an intentional reading hold.',
  'Only after treatment approval (and after exiting plan mode if active), trial candidate operations using video_preview_edit, then submit versioned video_stage_edit batches for rough and fine cuts. Prefer cutSourceRanges (immutable source seconds with automatic breath guard and micro-fades) to cleanly remove stutters, misspoken retakes, repeated sentences, fillers, and dead-air silences (>=0.55s) in one atomic step instead of dozens of shifting ripple deletes. Carry the returned generation and real IDs forward. Use rippleDeleteRange when multiple tracks must move together. NEVER wash/clean subtitle text to hide uncut dirty audio: ALWAYS cut the audio cleanly first, verify zero high-confidence residuals, and ONLY THEN generate/align subtitles on a separate layer.',
  'Run video_review_draft (and use video_speech_audit whenever auditing retained clips). When it flags any sound error, repeat, stutter, long pause, or subtitle_audio_mismatch, repair the actual timeline audio with cutSourceRanges and update captions before rendering again. Check all reported picture targets with video_read_evidence and watch the final rendered timeline in detail mode with video_read_video. Then call video_finish_draft with checked times and useful bookmarks. Continue repairs on the approved scope without more approvals. Leave user MP4 export to the editor.',
].join('\n')

export function installPrecisionEditing({
  host,
  projects,
  analysis,
  stateRoot,
  renderMotionFrame,
  renderPipAssets,
}: {
  host: HarnessHost
  projects: VideoProjectService
  analysis: VideoAnalysisService
  stateRoot: string
  renderMotionFrame?: import('./motion-export').RenderMotionFrame
  renderPipAssets?: import('./motion-export').RenderPipAssets
}): EditRunService {
  const runs = new EditRunService({
    projects,
    stateRoot,
    requireVisualCoverage: true,
    recipient: (sessionId) => host.precisionRecipient(sessionId),
    ready: async ({ project, missingAssetIds }) => {
      const status = await analysis.status()
      if (
        !status.ffmpegPath ||
        !findExecutable('ffprobe', join(dirname(status.ffmpegPath), 'ffprobe'))
      )
        throw new EmperorError(
          '自主精剪需要本机 FFmpeg 和 ffprobe。',
          'edit_run_ffmpeg_required',
        )
      if (
        status.transcriptionProvider === 'fun-asr' &&
        !status.funAsrConfigured
      )
        throw new EmperorError(
          '请先在「设置 › 媒体与转写」配置阿里云 Fun-ASR API Key。',
          'edit_run_fun_asr_required',
        )
      if (
        status.transcriptionProvider === 'qwen-local' &&
        !status.localRuntime.asrReady
      )
        throw new EmperorError(
          '请先在「设置 › 媒体与转写」一键安装本地开源 Qwen3 语音套件。',
          'edit_run_local_speech_required',
        )
      if (
        status.transcriptionProvider === 'whisper' &&
        (!status.whisperPath || !status.modelPath)
      )
        throw new EmperorError(
          '请先在「设置 › 媒体与转写」切换至阿里云云端或本地开源 Qwen3 转写服务。',
          'edit_run_whisper_required',
        )
      const missing = new Set(missingAssetIds)
      if (project.clips.some((clip) => missing.has(clip.assetId)))
        throw new EmperorError(
          '请先重新定位时间线上的离线素材。',
          'edit_run_asset_missing',
        )
      return {
        ffmpegPath: status.ffmpegPath,
        transcriptionProvider: status.transcriptionProvider,
      }
    },
    review: (snapshot, options) =>
      reviewEditDraft(snapshot, {
        ...options,
        renderMotionFrame,
        renderPipAssets,
        resolveMotionAssets: (scene, signal) =>
          projects.resolveMotionAssets(
            snapshot.sessionId,
            snapshot.project,
            scene,
            signal,
          ),
      }),
    reviewSpeech: async ({
      snapshot,
      relativePath,
      runId,
      generation,
      provider,
      duration,
      anchors,
      signal,
    }) => {
      const missing = (segments?: readonly TranscriptSegment[]) =>
        findMissingSpeechAnchors(snapshot.project, anchors, duration, segments)
      const issues: DraftReviewIssue[] = []
      const spokenAssets = new Set(
        snapshot.project.assets
          .filter((asset) => asset.kind !== 'image')
          .map((asset) => asset.id),
      )
      const hasSound = snapshot.project.clips.some(
        (clip) =>
          !clip.muted && clip.volume > 0 && spokenAssets.has(clip.assetId),
      )
      if (!hasSound)
        return {
          provider,
          status: 'no_speech',
          sentenceCount: 0,
          wordCount: 0,
          issues: missing(),
        }
      try {
        const raw = await analysis.transcribe(
          snapshot.projectPath,
          {
            id: `draft-${runId}-${generation}`,
            kind: 'video',
            path: relativePath,
            displayName: '成片原声复检',
            duration,
            width: null,
            height: null,
          },
          { signal, preferTokens: true, expectedProvider: provider },
        )
        issues.push(...missing(raw.segments))
        if (!raw.segments.length && anchors.length)
          issues.push({
            code: 'speech_unavailable',
            severity: 'error',
            start: 0,
            end: duration,
            message: '成片未识别出有效原声，请确认讲解音轨未被静音。',
          })
        issues.push(...findSpeechDisfluencies(raw, duration))
        // Also verify audio-vs-subtitle consistency using cached source transcripts so
        // clean subtitles never mask uncut repeated/misspoken source audio.
        try {
          const cachedTranscripts = await projects.transcripts(snapshot, [
            ...spokenAssets,
          ])
          if (cachedTranscripts.size > 0) {
            const divergence = auditTimelineSpeech(
              snapshot.project,
              cachedTranscripts,
            )
            for (const mismatch of divergence.issues) {
              if (mismatch.kind !== 'subtitle_audio_mismatch') continue
              issues.push({
                code: 'subtitle_audio_mismatch',
                severity: 'error',
                start: mismatch.timelineStart ?? mismatch.sourceStart,
                end: mismatch.timelineEnd ?? mismatch.sourceEnd,
                message: mismatch.message,
              })
            }
          }
        } catch {
          // Best-effort source transcript consistency check; rendered audio audit above remains authoritative.
        }
        return {
          provider,
          status: raw.segments.length ? 'checked' : 'no_speech',
          sentenceCount: raw.segments.length,
          wordCount: raw.tokens?.length ?? 0,
          issues,
        }
      } catch (cause) {
        signal?.throwIfAborted()
        if (!issues.length) issues.push(...missing())
        issues.push({
          code:
            cause instanceof EmperorError &&
            cause.code === 'fun_asr_account_unavailable'
              ? cause.code
              : 'speech_unavailable',
          severity: 'error',
          start: 0,
          end: duration,
          message:
            cause instanceof Error
              ? cause.message
              : '成片原声转写未完成。请重试复检。',
        })
        return {
          provider,
          status: 'unavailable',
          sentenceCount: 0,
          wordCount: 0,
          issues,
        }
      }
    },
    inventory: discoverWorkspaceMedia,
    turn: async (sessionId, prompt, signal, displayContent) =>
      (
        await host.runBackgroundTurn(host.scopeFor(sessionId), prompt, {
          source: 'video-precision-edit',
          interactionPolicy: 'wait',
          signal,
          uiHidden: !displayContent,
          displayContent,
          unconsumed: 'withdraw',
          continueTask: !displayContent,
        })
      ).result,
    emit: (snapshot) =>
      host.emitHost({
        event: 'video_project_changed',
        session_id: snapshot.sessionId,
        revision: snapshot.project.revision,
        totalDuration: timelineLayout(snapshot.project).totalDuration,
      }),
    emitDraft: (sessionId, runId, generation) =>
      host.emitHost({
        event: 'video_edit_draft_changed',
        session_id: sessionId,
        run_id: runId,
        generation,
      }),
  })
  host.installPrecisionTools(
    {
      runs,
      analysis,
      start: (sessionId, brief, mode) =>
        projects.startEditRun({ sessionId, brief, mode }, true),
    },
    createPrecisionTools,
    PRECISION_EDITING_PROMPT,
  )
  return runs
}

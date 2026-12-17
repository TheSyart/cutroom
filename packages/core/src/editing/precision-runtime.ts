import { readSpeechCues } from './review/speech-cues'
import { positions } from './review/positions'
import { needsSpeechAudit } from './precision/speech-policy'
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
  'Work as a broadcast-grade autonomous editor in Cutroom. Load `precision-editing` (plus `subtitle-craft`, `camera-and-transitions`, `audio-designer`, or `motion-director` as needed) once per session and reuse `loadedSkills`. Start by calling `video_analyze_workspace({})` to inspect assets, `notesSummary`, `editingBrief`, and `referenceFiles` (never guess `referencePath` or abbreviate asset UUIDs). If the user wants an unregistered local file, ask them to start the task with `使用素材：relative/path`; never treat previous exports as originals.',
  'Source inspection & notes: Reuse `video_read_source_notes`. For normal projects, skim each source clip with `video_read_video(mode="skim")` until `nextStart` is null; for large projects (`notesSummary.largeProject === true`), sample representative footage, list unused/rotated clips in `excludedAssetIds`, and inspect every candidate interval before staging. Save observed scenes, actions, raw speech, and take comparisons via `video_record_source_notes` using returned `sourceEvidence` IDs; inspect candidate cuts at 2–4 fps (8 fps for fast action) and stills at time 0 with `video_read_evidence`.',
  'Treatment & decisions: Reuse approved screenplay notes from the active task. Use concept-explainer on retained speech and script-writer for visual hooks only. Never open a second task or ask again for an approved direction. Apply the confirmed `editingBrief`; propose `projectBrief` only for lasting project rules and keep one-off choices in the treatment. Whenever editorial direction, pacing, style, target duration, exclusions, or motion form/coverage needs confirmation, ALWAYS use `ask_user_question` with stable IDs. Default to source chronological order, preserve complete takes and meaningful pauses, use `speechAnchors` (one short clean phrase per measured interval), and propose once via `video_propose_treatment` when approval is required.',
  'Staging, loudness & subtitles: After treatment approval, preview with `video_preview_edit` and stage versioned batches with `video_stage_edit` (carrying `generation` and real IDs). Use atomic `cutSourceRanges` (source seconds with automatic breath guard and micro-fades) for fillers, stutters, self-corrections, repeats, and dead-air silences (>=0.55s); use `rippleDeleteRange` only when multiple tracks must shift together. NEVER clean subtitle wording to hide uncut dirty audio. For scoped timeline or loudness updates, use the same project commands (`addClip`, `updateClip`, `setCaptionStyle`, `updateSubtitle.style`, `setMasterLoudness({ targetLufs, truePeakDbtp })`) and read back `effectiveStyle` or `measureMasterAudio: true` (`encoded.integratedLufs`, `encoded.truePeakDbtp`).',
  'Draft audit & delivery: Run `video_review_draft` (and `video_speech_audit` on retained clips). Repair every flagged sound defect, repeat, long pause, or `subtitle_audio_mismatch` on the actual audio track first, then update captions and re-render. Verify reported picture targets with `video_read_evidence`, watch the final rendered timeline in detail mode with `video_read_video`, then submit a director self-check via video_handoff_note and require a fresh host subagent review on the exact reviewVersionId and SHA-256. Both must listen when audio exists. Without both checks leave a pending preview. Complete via `video_finish_draft` with checked times and bookmarks.',
].join('\n')

export function installPrecisionEditing({
  host,
  projects,
  analysis,
  exportJobs,
  stateRoot,
  renderMotionFrame,
  renderPipAssets,
  externalTurn,
}: {
  host: HarnessHost
  projects: VideoProjectService
  analysis: VideoAnalysisService
  exportJobs?: import('./export-jobs').ExportJobService
  stateRoot: string
  externalTurn?(
    sessionId: string,
    content: string,
    signal: AbortSignal,
    displayContent?: string,
  ): Promise<import('../harness/host/scope').TurnResult | undefined>
  renderMotionFrame?: import('./motion-export').RenderMotionFrame
  renderPipAssets?: import('./motion-export').RenderPipAssets
}): EditRunService {
  const runs = new EditRunService({
    projects,
    stateRoot,
    requireVisualCoverage: true,
    recordReviewedExport:
      exportJobs &&
      (async (snapshot, runId, file, sha256, deliveredAt, historical) => {
        const { ffmpegPath } = await analysis.status()
        if (!ffmpegPath && historical) return
        if (!ffmpegPath)
          throw new EmperorError('请先配置 FFmpeg。', 'ffmpeg_missing')
        await exportJobs.recordReviewed(
          snapshot,
          runId,
          file,
          sha256,
          ffmpegPath,
          deliveredAt,
        )
      }),
    recipient: (sessionId) => host.precisionRecipient(sessionId),
    ready: async ({ project, missingAssetIds }, brief) => {
      const status = await analysis.status()
      if (
        !status.ffmpegPath ||
        !findExecutable('ffprobe', join(dirname(status.ffmpegPath), 'ffprobe'))
      )
        throw new EmperorError(
          '自主精剪需要本机 FFmpeg 和 ffprobe。',
          'edit_run_ffmpeg_required',
        )
      const needsSpeech = needsSpeechAudit(project, brief)
      if (
        needsSpeech &&
        status.transcriptionProvider === 'fun-asr' &&
        !status.funAsrConfigured
      )
        throw new EmperorError(
          '请先在「设置 › 媒体与转写」配置阿里云 Fun-ASR API Key。',
          'edit_run_fun_asr_required',
        )
      if (
        needsSpeech &&
        status.transcriptionProvider === 'qwen-local' &&
        !status.localRuntime.asrReady
      )
        throw new EmperorError(
          '请先在「设置 › 媒体与转写」一键安装本地开源 Qwen3 语音套件。',
          'edit_run_local_speech_required',
        )
      if (
        needsSpeech &&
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
    attachReview: async (
      snapshot,
      path,
      duration,
      errors,
      scope,
      began,
      holds,
      runtimeModels,
    ) => {
      const { ffmpegPath } = await analysis.status()
      const media =
        ffmpegPath &&
        (await (
          await import('./analysis/media-process')
        ).probeMedia(ffmpegPath, path))
      return (await import('./review/render')).attachDraft(
        snapshot,
        path,
        duration,
        errors,
        scope,
        began,
        media ? !!media.audio : undefined,
        holds,
        await readSpeechCues(projects, snapshot),
        runtimeModels,
      )
    },
    guardDelivery: async (snapshot, publish, sha256, scope) => {
      const { update, active, own, fail, digest } =
        await import('./review/tasks')
      return update(snapshot, async (db) => {
        if (!active(db))
          fail(
            '请先生成待审预览并完成自检和宿主复审。',
            'creative_review_required',
          )
        const t = own(snapshot, db)
        if (
          !t.previewOnly &&
          (t.mode !== 'managed' || !t.approved || t.pending)
        )
          fail('当前任务需先完成方向和交付确认。', 'confirmation_required')
        if (
          t.feedback.some(
            (f) => f.status === 'working' || f.status === 'queued',
          )
        )
          fail('还有未处理的返修意见。', 'feedback_pending')
        const v = [...t.versions]
          .reverse()
          .find(
            (item) =>
              item.sha256 === sha256 &&
              item.key === digest(['draft-v3', scope, sha256]) &&
              !item.reviewRange,
          )
        if (
          !v ||
          v.qc.length ||
          (v.directionVersion !== undefined &&
            v.directionVersion !== t.directionVersion) ||
          t.feedback.some(
            (f) => !f.claimId || v.claims?.[f.feedbackId] !== f.claimId,
          )
        )
          fail('请重新生成并检查当前精剪版。', 'delivery_unverified')
        const { checkCompletion } = await import('./review/completion')
        const { requireSelection } = await import('./review/creative')
        requireSelection(t, snapshot)
        await checkCompletion(snapshot, t, v!)
        return publish()
      })
    },
    review: async (snapshot, options) =>
      reviewEditDraft(snapshot, {
        motionCues: positions(
          snapshot.project,
          timelineLayout(snapshot.project).totalDuration,
          new Map(),
          undefined,
          undefined,
          await readSpeechCues(projects, snapshot),
        ).motionReview,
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
          .filter(
            (asset) =>
              asset.kind === 'audio' ||
              (asset.kind === 'video' && asset.hasAudio !== false),
          )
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
      (await externalTurn?.(sessionId, prompt, signal, displayContent)) ??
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

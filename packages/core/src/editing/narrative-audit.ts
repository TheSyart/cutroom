import { clipTimelineDuration } from './timeline-layout'
import type { VideoClip, VideoProject } from './types'

export type NarrativeIssueCode =
  | 'narrative_backward_jump'
  | 'narrative_duplicate_source'
  | 'narrative_micro_fragment'
  | 'subtitle_duplicate_clause'
  | 'narrative_abrupt_splice'

export interface NarrativeAuditIssue {
  code: NarrativeIssueCode
  severity: 'error' | 'warning'
  timelineStart: number
  timelineEnd: number
  clipIds: string[]
  message: string
}

export interface NarrativeSplicePair {
  timelineTime: number
  leftClipId: string
  rightClipId: string
  sourceDeltaSeconds: number | null
  leftText: string
  rightText: string
}

export interface NarrativeAuditReport {
  issues: NarrativeAuditIssue[]
  splicePairs: NarrativeSplicePair[]
}

const normalizeClause = (text: string) =>
  text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()

const DANGLING_OPENING =
  /^(?:但是|不过|所以|因此|而且|同时|这种|这个|这样|那穷的|另外)/u

function clipSubtitleText(project: VideoProject, clip: VideoClip): string {
  const start = clip.timelineStart
  const end = start + clipTimelineDuration(clip)
  return project.subtitles
    .filter((cue) => cue.end > start + 0.05 && cue.start < end - 0.05)
    .sort((a, b) => a.start - b.start)
    .map((cue) => cue.text.trim())
    .join(' / ')
}

function cutKey(left: VideoClip, right: VideoClip) {
  return JSON.stringify([
    left.assetId,
    left.sourceOut,
    right.assetId,
    right.sourceIn,
  ])
}

/** An approved exception belongs to the actual source seam, independent of transient clip IDs. */
export function backwardSeams(project: VideoProject): string[] {
  const main = project.tracks.find((t) => t.index === 0)?.id
  const clips = project.clips
    .filter((c) => c.trackId === main)
    .sort((a, b) => a.timelineStart - b.timelineStart)
  return clips
    .slice(1)
    .flatMap((c, i) =>
      c.assetId === clips[i]!.assetId && c.sourceIn < clips[i]!.sourceOut - 0.05
        ? [cutKey(clips[i]!, c)]
        : [],
    )
}

export function auditTimelineNarrative(
  project: VideoProject,
  options?: {
    allowNonLinear?: boolean
    coldOpenHook?: boolean
    approvedSeams?: readonly string[]
  },
): NarrativeAuditReport {
  const issues: NarrativeAuditIssue[] = []
  const splicePairs: NarrativeSplicePair[] = []
  const mainTrack = project.tracks.find((track) => track.index === 0)
  const mainClips = project.clips
    .filter((clip) => (mainTrack ? clip.trackId === mainTrack.id : true))
    .slice()
    .sort((a, b) => a.timelineStart - b.timelineStart)

  const allowNonLinear = options?.allowNonLinear === true
  const coldOpenHook = options?.coldOpenHook === true

  for (let i = 1; i < mainClips.length; i++) {
    const prev = mainClips[i - 1]!
    const curr = mainClips[i]!
    const prevEnd = prev.timelineStart + clipTimelineDuration(prev)
    const currEnd = curr.timelineStart + clipTimelineDuration(curr)
    const sourceDelta =
      prev.assetId === curr.assetId ? curr.sourceIn - prev.sourceOut : null

    if (
      sourceDelta !== null &&
      sourceDelta < -0.05 &&
      !allowNonLinear &&
      !options?.approvedSeams?.includes(cutKey(prev, curr)) &&
      !(i === 1 && coldOpenHook)
    ) {
      issues.push({
        code: 'narrative_backward_jump',
        severity: 'error',
        timelineStart: prev.timelineStart,
        timelineEnd: currEnd,
        clipIds: [prev.id, curr.id],
        message: `片段倒序跳接：源时间从 ${prev.sourceOut.toFixed(2)}s 倒回 ${curr.sourceIn.toFixed(2)}s（${sourceDelta.toFixed(1)}s）。`,
      })
    }

    if (sourceDelta === null || Math.abs(sourceDelta) > 5) {
      const leftText = clipSubtitleText(project, prev)
      const rightText = clipSubtitleText(project, curr)
      splicePairs.push({
        timelineTime: Math.round(curr.timelineStart * 1000) / 1000,
        leftClipId: prev.id,
        rightClipId: curr.id,
        sourceDeltaSeconds:
          sourceDelta === null ? null : Math.round(sourceDelta * 1000) / 1000,
        leftText,
        rightText,
      })
      if (
        sourceDelta !== null &&
        (sourceDelta < -0.05 || sourceDelta > 25) &&
        DANGLING_OPENING.test(rightText.trim())
      ) {
        issues.push({
          code: 'narrative_abrupt_splice',
          severity: 'warning',
          timelineStart: prevEnd,
          timelineEnd: currEnd,
          clipIds: [prev.id, curr.id],
          message: `长跨度剪口（${sourceDelta >= 0 ? '+' : ''}${sourceDelta.toFixed(1)}s）后以指代/转折词起头：“${rightText.slice(0, 32)}”，请核对前文指代是否连贯。`,
        })
      }
    }
  }

  // Detect duplicate source intervals used multiple times on the main track.
  const byAsset = new Map<string, VideoClip[]>()
  for (const clip of mainClips) {
    const list = byAsset.get(clip.assetId) ?? []
    list.push(clip)
    byAsset.set(clip.assetId, list)
  }
  for (const [, list] of byAsset) {
    if (list.length < 2) continue
    const sortedBySource = list
      .slice()
      .sort(
        (a, b) => a.sourceIn - b.sourceIn || a.timelineStart - b.timelineStart,
      )
    for (let i = 0; i < sortedBySource.length; i++) {
      const a = sortedBySource[i]!
      for (let j = i + 1; j < sortedBySource.length; j++) {
        const b = sortedBySource[j]!
        if (b.sourceIn >= a.sourceOut - 0.25) break
        const overlap = Math.min(a.sourceOut, b.sourceOut) - b.sourceIn
        if (overlap >= 0.25) {
          issues.push({
            code: 'narrative_duplicate_source',
            severity: 'error',
            timelineStart: Math.min(a.timelineStart, b.timelineStart),
            timelineEnd: Math.max(
              a.timelineStart + clipTimelineDuration(a),
              b.timelineStart + clipTimelineDuration(b),
            ),
            clipIds: [a.id, b.id],
            message: `同一源素材区间 [${b.sourceIn.toFixed(2)}s–${Math.min(a.sourceOut, b.sourceOut).toFixed(2)}s] 被重复拼接使用。`,
          })
        }
      }
    }
  }

  // Detect isolated micro-fragments (e.g. Franken-spliced 0.36s conjunctions).
  for (let i = 0; i < mainClips.length; i++) {
    const curr = mainClips[i]!
    const prev = i > 0 ? mainClips[i - 1] : undefined
    const next = i + 1 < mainClips.length ? mainClips[i + 1] : undefined
    const dur = clipTimelineDuration(curr)
    const prevContig =
      prev !== undefined &&
      prev.assetId === curr.assetId &&
      Math.abs(curr.sourceIn - prev.sourceOut) <= 0.35
    const nextContig =
      next !== undefined &&
      next.assetId === curr.assetId &&
      Math.abs(next.sourceIn - curr.sourceOut) <= 0.35
    if (!prevContig && !nextContig) {
      if (dur < 0.55) {
        issues.push({
          code: 'narrative_micro_fragment',
          severity: 'error',
          timelineStart: curr.timelineStart,
          timelineEnd: curr.timelineStart + dur,
          clipIds: [curr.id],
          message: `孤立极短残片（${dur.toFixed(2)}s），疑似借字强拼，请改用完整原声或合并邻近句子。`,
        })
      } else if (dur < 0.95) {
        issues.push({
          code: 'narrative_micro_fragment',
          severity: 'warning',
          timelineStart: curr.timelineStart,
          timelineEnd: curr.timelineStart + dur,
          clipIds: [curr.id],
          message: `孤立碎切片段（${dur.toFixed(2)}s），易造成说话卡顿跳跃。`,
        })
      }
    }
  }

  // Detect adjacent identical subtitles caused by split/re-spliced takes.
  const subs = project.subtitles.slice().sort((a, b) => a.start - b.start)
  for (let i = 1; i < subs.length; i++) {
    const prev = subs[i - 1]!
    const curr = subs[i]!
    if (curr.start - prev.end > 0.6) continue
    const normA = normalizeClause(prev.text)
    const normB = normalizeClause(curr.text)
    if (normA.length >= 3 && normA === normB) {
      issues.push({
        code: 'subtitle_duplicate_clause',
        severity: 'error',
        timelineStart: prev.start,
        timelineEnd: curr.end,
        clipIds: [],
        message: `相邻字幕完全重复：“${prev.text}”。`,
      })
    }
  }

  return { issues, splicePairs }
}

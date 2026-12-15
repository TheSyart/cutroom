import type { VideoProject, VideoProjectResult } from '../types'
import type { VideoProjectService } from '../project-store'
import type { TranscriptSegment } from '../analysis/captions'

// Use the saved transcript only. Review must never start another paid ASR job.
export async function readSpeechCues(
  service: VideoProjectService,
  snapshot: VideoProjectResult,
) {
  const project = snapshot.project
  if (!project.motionScenes?.length || !service.transcripts) return []
  const ids = [
    ...new Set(
      project.clips
        .filter((c) => !c.muted && c.volume > 0)
        .map((c) => c.assetId),
    ),
  ]
  if (!ids.length) return []
  const cached = await service.transcripts(snapshot, ids)
  return timelineSpeech(project, cached)
}
export function timelineSpeech(
  project: VideoProject,
  cache: ReadonlyMap<string, { segments: readonly TranscriptSegment[] }>,
) {
  const spans: TranscriptSegment[] = []
  for (const clip of project.clips) {
    if (clip.muted || clip.volume <= 0) continue
    for (const s of cache.get(clip.assetId)?.segments ?? []) {
      const a = Math.max(clip.sourceIn, s.start),
        b = Math.min(clip.sourceOut, s.end)
      if (a >= b || !s.text.trim()) continue
      const start = clip.timelineStart + (a - clip.sourceIn) / clip.speed
      const end = clip.timelineStart + (b - clip.sourceIn) / clip.speed
      if (
        project.subtitles.some(
          (sub) => sub.start <= start + 0.08 && sub.end >= end - 0.08,
        )
      )
        continue
      spans.push({ start, end, text: s.text })
    }
  }
  return spans.sort((a, b) => a.start - b.start)
}

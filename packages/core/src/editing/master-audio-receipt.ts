import { calibrateProjectAudio } from './master-audio'
import type { VideoProjectResult } from './types'

export async function masterAudioReceipt(
  snapshot: VideoProjectResult,
  signal?: AbortSignal,
  ffmpeg?: string | null,
) {
  const masterLoudness = snapshot.project.masterLoudness ?? null
  try {
    return {
      masterLoudness,
      masterAudio: await calibrateProjectAudio(snapshot, ffmpeg, signal),
    }
  } catch (error) {
    if (signal?.aborted) throw error
    return {
      masterLoudness,
      masterAudio: null,
      measurementError: '无法测量工程混音，请检查音频素材和媒体工具后重试',
    }
  }
}

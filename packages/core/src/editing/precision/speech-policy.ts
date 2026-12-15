import type { VideoProject } from '../types'

// A music bed or sound-design track is not a request to transcribe it.
// Unknown audio metadata stays conservative. Explicit anchors always win.
export function needsSpeechAudit(
  project: Pick<VideoProject, 'assets'>,
  brief = '',
) {
  if (
    !project.assets.some(
      (a) => a.kind === 'audio' || (a.kind === 'video' && a.hasAudio !== false),
    )
  )
    return false
  return !skipTranscription(brief)
}
export function skipTranscription(brief: string) {
  const noDialog =
    /(?:无(?:口播|人声|对白|旁白)|没有(?:口播|人声|对白|旁白)|\bno (?:speech|dialogue|voiceover)\b)/iu
  const optOut =
    /(?:^|[。；，、,（）()\s])(?:不用|不要|不需要|无需|禁止|不|跳过)(?:做|进行|语音|自动|音频)*转写(?:[。；，、,（）()\s]|$)|\b(?:do not|don't|never) transcribe\b/iu
  return noDialog.test(brief) && optOut.test(brief)
}

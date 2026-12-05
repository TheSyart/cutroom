import { EmperorError } from '../../errors'
import { findExecutable } from './paths'
import { probeMedia, runMedia } from './media-process'

export async function synthesizeMacSpeech(input: {
  text: string
  outputPath: string
  language?: 'auto' | 'zh' | 'en'
  voice?: string
  instruct?: string
  signal?: AbortSignal
}) {
  if (process.platform !== 'darwin')
    throw new EmperorError('系统语音需要 macOS。', 'tts_unavailable')
  if (input.instruct)
    throw new EmperorError('系统语音不支持语气指令。', 'tts_invalid_input')
  const ffmpeg = findExecutable('ffmpeg')
  if (!ffmpeg)
    throw new EmperorError('读取系统旁白时长需要 FFmpeg。', 'ffmpeg_missing')
  const voice =
    input.voice ?? (input.language === 'en' ? 'Samantha' : 'Tingting')
  const available = await runMedia('/usr/bin/say', ['-v', '?'], {
    signal: input.signal,
    timeoutMs: 10000,
  })
  if (
    !available
      .toString()
      .split('\n')
      .some((line) => line.split(/\s+[a-z]{2}_[A-Z]{2}\s/)[0]?.trim() === voice)
  )
    throw new EmperorError(
      '找不到所选的 macOS 系统声音。',
      'tts_voice_unavailable',
    )
  await runMedia(
    '/usr/bin/say',
    [
      '-v',
      voice,
      '--file-format=WAVE',
      '--data-format=LEI16@24000',
      '-o',
      input.outputPath,
      '--',
      input.text,
    ],
    { signal: input.signal, timeoutMs: 180000 },
  )
  const media = await probeMedia(ffmpeg, input.outputPath, input.signal)
  if (!media.audio || !media.duration)
    throw new EmperorError('系统旁白未生成有效声音文件。', 'tts_failed')
  return {
    path: input.outputPath,
    duration: media.duration,
    provider: 'macos-say' as const,
    model: 'macOS Speech Synthesis',
    voice,
  }
}

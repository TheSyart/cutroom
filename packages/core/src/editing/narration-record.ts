import type { UnifiedTtsResult } from '../media-gen/voice-suite-service'
import type { VideoAsset } from './types'
import { narrationTakeSchema, type NarrationTake } from './narration-take'

type Evidence = Partial<
  Pick<
    UnifiedTtsResult,
    | 'effectiveVoice'
    | 'voiceResourceId'
    | 'voiceName'
    | 'effectiveParams'
    | 'ignoredParams'
    | 'timestampStatus'
    | 'wordTimestamps'
  >
> & { voice?: string }

export function recordNarrationTake(
  text: string,
  result: Evidence,
): NarrationTake {
  const params = result.effectiveParams
  const voice =
    result.effectiveVoice === undefined
      ? (result.voiceName ?? result.voice)
      : result.effectiveVoice
  const effectiveVoice = narrationTakeSchema.shape.effectiveVoice
    .unwrap()
    .safeParse(voice)
  const resource = narrationTakeSchema.shape.voiceResourceId
    .unwrap()
    .safeParse(result.voiceResourceId)
  const words = checkedWords(result.wordTimestamps)
  const timestampStatus = words
    ? 'word_timestamps'
    : result.timestampStatus === 'word_timestamps'
      ? 'unavailable'
      : (result.timestampStatus ?? 'unavailable')
  return narrationTakeSchema.parse({
    text,
    effectiveVoice: effectiveVoice.success ? effectiveVoice.data : null,
    ...(resource.success &&
      effectiveVoice.success && { voiceResourceId: resource.data }),
    ...(params?.speechRateMultiplier && {
      speechRateMultiplier: params.speechRateMultiplier,
    }),
    ...(params?.pitchMultiplier && { pitchMultiplier: params.pitchMultiplier }),
    ...(params?.instruct && { instruct: params.instruct }),
    ...(result.ignoredParams?.length && {
      ignoredParams: result.ignoredParams.map((p) => p.param),
    }),
    timestampStatus,
    ...(words && { wordTimestamps: words }),
  })
}

// Never use a truncated or out-of-order timestamp list as evidence of a quiet gap.
function checkedWords(input: Evidence['wordTimestamps']) {
  if (!input?.length || input.length > 4000) return
  const word = narrationTakeSchema.shape.wordTimestamps.unwrap().element
  const words = input.map(({ text, startSec, endSec }) => ({
    text,
    startSec,
    endSec,
  }))
  if (
    words.some(
      (v, i) =>
        !word.safeParse(v).success ||
        v.endSec <= v.startSec ||
        (i > 0 && words[i - 1]!.startSec > v.startSec),
    )
  )
    return
  return words
}

export function readNarrationTake(asset: VideoAsset, offset = 0) {
  const saved = asset.narrationTake
  const { wordTimestamps, ...fields } = saved ?? {}
  const words = wordTimestamps?.slice(offset, offset + 500)
  const origin = asset.origin?.kind === 'generated' ? asset.origin : undefined
  return {
    assetId: asset.id,
    displayName: asset.displayName,
    duration: asset.duration,
    provider: origin?.provider,
    model: origin?.model,
    // Old projects have no stored receipt. An ASR transcript is not a provider timestamp.
    ...fields,
    timestampStatus: saved?.timestampStatus ?? 'unavailable',
    listeningStatus: 'not_verified' as const,
    ...(words && {
      wordTimestamps: words,
      wordTimestampsCount: wordTimestamps!.length,
      wordOffset: offset,
      ...(offset + words.length < wordTimestamps!.length && {
        nextWordOffset: offset + words.length,
      }),
    }),
  }
}

import { runMedia, streamInput, strictDecode } from '../analysis/media-process'
import type { Assessment } from '../review/assessment'

type Observation = NonNullable<Assessment['evidence']>['observations'][number]
type Stream = { kind: Observation['kind']; data: Buffer }

// Signals only disprove claims. They never establish that a reviewer understood the film.
function windowLevels(wav: Buffer, start = 0, stopAt = Infinity) {
  for (let i = 12; i + 8 <= wav.length;) {
    const length = wav.readUInt32LE(i + 4),
      at = i + 8
    if (wav.toString('ascii', i, i + 4) === 'data') {
      // A single audible event can disappear in the RMS of a long quiet film.
      // Use short windows only to refute a categorical whole-film silence claim.
      const levels: number[] = []
      const end = Math.min(
        wav.length,
        at + length,
        at + 2 * Math.round(stopAt * 16000),
      )
      if (end - at < 2) return undefined
      for (
        let first = at + 2 * Math.round(start * 16000);
        first + 1 < end;
        first += 3200
      ) {
        const stop = Math.min(end, first + 3200)
        let sum = 0
        for (let n = first; n + 1 < stop; n += 2)
          sum += (wav.readInt16LE(n) / 32768) ** 2
        levels.push(Math.sqrt(sum / Math.floor((stop - first) / 2)))
      }
      return levels
    }
    i = at + length + (length % 2)
  }
}
// A shared time ruler for what the reviewer actually receives. No labels,
// inferred beats or event identities are supplied by the director.
export function audioTimeline(wav: Buffer, start: number) {
  const levels = windowLevels(wav)
  if (!levels?.length) return
  return {
    start,
    stepSeconds: 0.1,
    rmsDbFS: levels.map((n) => Math.round(20 * Math.log10(Math.max(n, 1e-5)))),
  }
}
function quantities(s: string) {
  return [
    ...s
      .normalize('NFKC')
      .matchAll(
        /(\d+(?:\.\d+)?)\s*(厘米|毫米|米|千米|毫升|千克|克|升|秒|分钟|度|°|%|(?:mm|cm|km|m|kg|g|ml|l|s|centimet(?:er|re)s?|met(?:er|re)s?|degrees?)\b)/giu,
      ),
  ].map(
    (m) =>
      [
        Number(m[1]),
        m[2]!
          .toLowerCase()
          .replace(/^(?:厘米|centimet(?:er|re)s?)$/, 'cm')
          .replace(/^秒$/, 's')
          .replace(/^毫米$/, 'mm')
          .replace(/^千米$/, 'km')
          .replace(/^毫升$/, 'ml')
          .replace(/^升$/, 'l')
          .replace(/^千克$/, 'kg')
          .replace(/^克$/, 'g')
          .replace(/^(米|met(?:er|re)s?)$/, 'm')
          .replace(/^(度|degrees?)$/, '°'),
      ] as const,
  )
}
// The transport checks media and per-window acknowledgements separately.
// An objection to the edit (e.g. an apparently missing sound effect) is
// different from reporting no access to the submitted track.
export const soundAcknowledgement =
  ' When audio is required return boolean audioReceived. It is true only if you received and listened to this window, including quiet intervals. Return {"unreadable":true} if given only levels, text or placeholders.'
export function uncertainAudio(text: string) {
  return text.split(/[。！？；，,\n]/u).some((clause) => {
    const access =
      /(?:未收到|没有收到|未直接|没有提供|未提供|缺少|不足以|未能|无法|不能|难以|不清楚|不确定|不代表).{0,24}(?:听到|听见|听清|聆听|听音|播放|读取|接收|复听|试听)|(?:听不到|听不见)(?:整段|这段|所提供的)?(?:原声|音轨|音频)/u
    const unavailable =
      /(?:未收到|没有收到|没有提供|未提供|缺少)(?:原始|同步|有效的?|可用的?|本段|完整的?){0,3}(?:原声|音频|音轨|声音)|(?:音频|原声|音轨|声音)(?:文件|数据|输入|附件)?(?:未提供|不可用|无法播放|无法读取|未收到)|(?<!还是|抑或)(?:音轨|音频)(?:文件)?缺失/u
    const uncertain =
      /(?:无法|难以|不确定|不能|不清楚)(?:确认|判断|判定|确定|核实)?(?:是否|有无|有没有|是不是|究竟有无)(?:有|为|收到|听到|包含|提供|存在|带有)?(?:声音|静音|音频|音轨|原声|音乐|无声)|(?:声音|音频|音轨|听感)(?:是否可用)?(?:待核实|未确认|未知|不确定)|(?:无法|难以|不能)(?:确认|判断)(?:静音|声音|音频|音轨|原声)\s*$/u
    return (
      access.test(clause) ||
      unavailable.test(clause) ||
      uncertain.test(clause) ||
      /(?:cannot|could not|unable to|unclear|not provided).{0,35}(?:hear|sound|audio|silent)/iu.test(
        clause,
      )
    )
  })
}
export function conflicts(
  media: Stream[],
  summary: string,
  observations: Observation[],
  facts: string[],
  motion?: boolean,
  start = 0,
) {
  const gaps: string[] = []
  const audio = media.find((m) => m.kind === 'audio')
  const words = [summary, ...observations.map((o) => o.detail)].join('\n')
  const definite = words
    .split(/[。！？\n]+/u)
    .filter(
      (s) =>
        !uncertainAudio(s) &&
        !/(?:前级|他人|转述|引用|另一位|上次评审).*(?:称|认为|声称|说|提到)/u.test(
          s,
        ),
    )
    .join('\n')
  // A single timed observation may describe the picture before the sound.
  // Never carry a range across a sentence, another timestamp or a whole-film claim.
  const claim =
    /(?:全程静音|全片无声|没有(?:任何|可听的)?声音|无任何声音|音轨静音|^静音[。.!]?$|no (?:audible )?(?:sound|audio)\b|audio is silent|audio is absent)/gimu
  const levels = audio && windowLevels(audio.data)
  if (
    audio &&
    levels?.some((x) => x > 0.003) &&
    [...definite.matchAll(claim)].some((m) => {
      if (m[0] === '全片无声') return true
      const prefix = definite.slice(Math.max(0, m.index - 90), m.index)
      const range = prefix.match(
        /(?:^|[^\d.:-])(\d+(?:\.\d+)?)\s*(?:s|秒)?\s*[-–—~至到]\s*(\d+(?:\.\d+)?)\s*(?:s|秒)(?:(?!全片|整片|全视频|整条音轨)[^0-9。！？；;\n]){0,72}$/iu,
      )
      if (!range) return true
      const from = Number(range[1]) - start,
        to = Number(range[2]) - start
      if (from < 0 || from >= to || to > levels.length / 10 + 0.001) return true
      const actual = windowLevels(audio.data, from, to)
      return !actual?.length || actual.some((x) => x > 0.003)
    })
  )
    gaps.push('静音判断与实际音频信号冲突，请复听对应时段。')
  if (motion && deniesMotion(words))
    gaps.push('静止判断与实测画面变化冲突，请原速回看。')
  const expected = quantities(facts.join('\n'))
  for (const [n, u] of quantities(words)) {
    const matches = expected.filter(([x]) => x === n)
    if (matches.length && !matches.some(([, unit]) => unit === u)) {
      gaps.push('读数单位与已保护事实不一致，请独立复核。')
      break
    }
  }
  return gaps
}
const stillClaim =
  /(?:全程静止|画面(?:完全|始终)?静止|没有(?:任何|明显|可见)?(?:运动|动作|变化)|no (?:discernible |visible )?movements?\b|remain static)/iu
// Pixel changes can contradict a still frame, but cannot disprove a
// stationary subject in a moving shot (or a locked camera with action).
function* frameStillness(text: string) {
  for (const m of text.matchAll(new RegExp(stillClaim.source, 'giu'))) {
    const before = text.slice(Math.max(0, m.index - 40), m.index)
    if (
      !m[0].startsWith('画面') &&
      /(?:物体|对象|主体|人物|角色|背景|前景|相机|机位|摄影机|镜头|道具|手指|物件)(?:本身|自身)?(?:保持|均|都)?\s*$/u.test(
        before,
      )
    )
      continue
    yield m
  }
}
export function deniesMotion(text: string) {
  return !frameStillness(text).next().done
}
// A measured change elsewhere in the cut does not disprove a local hold.
// Only narrow verification for an explicit, valid interval introducing
// the claim. A global claim or invalid scope still checks the whole range.
export function stillRanges(text: string, start: number, end: number) {
  const all = [{ start, end }]
  const spans: { start: number; end: number }[] = []
  for (const m of frameStillness(text)) {
    const range = text
      .slice(Math.max(0, m.index - 320), m.index)
      .match(
        /(?:^|[^\d.:-])(\d+(?:\.\d+)?)\s*(?:s|秒)?\s*[-–—~至到]\s*(\d+(?:\.\d+)?)\s*(?:s|秒)\s*(?:[,，:：]\s*[^。！？\n\d]{0,240}|画面|为)?$/iu,
      )
    if (
      !range ||
      /全程|始终|全片|整段|整部|一直|随后|之后|接下来|其余|其后|后来/.test(
        range[0] +
          (range[0].endsWith('画面') && m[0] === '全程静止' ? '' : m[0]),
      )
    )
      return all
    const a = Number(range[1]),
      b = Number(range[2])
    if (a < start || b > end || a >= b) return all
    spans.push({ start: a, end: b })
  }
  const merged: typeof spans = []
  for (const s of spans.sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (last && last.end > s.start) last.end = Math.max(last.end, s.end)
    else merged.push(s)
  }
  return merged
}
export async function contradictsStillness(
  ffmpeg: string,
  path: string,
  text: string,
  start: number,
  end: number,
  signal: AbortSignal,
) {
  const ranges = stillRanges(text, start, end)
  // Fail closed on excessive independent checks instead of spawning unbounded decoders.
  if (ranges.length > 40) throw Error('Too many motion checks')
  for (const r of ranges)
    if (await hasPictureChange(ffmpeg, path, r.start, r.end, signal))
      return true
  return false
}
export async function hasPictureChange(
  ffmpeg: string,
  path: string,
  start: number,
  end: number,
  signal: AbortSignal,
) {
  const stride = 64 * 36
  const initial = Buffer.alloc(stride)
  let seen = 0,
    changed = 0,
    motion = false
  await runMedia(
    ffmpeg,
    [
      ...strictDecode,
      '-v',
      'error',
      '-ss',
      String(start),
      ...streamInput(path),
      '-t',
      String(end - start),
      '-map',
      '0:V:0',
      '-an',
      '-vf',
      'scale=64:36,format=gray',
      '-fps_mode',
      'passthrough',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    {
      signal,
      timeoutMs: 90000,
      maxOutputBytes: 0,
      onChunk(chunk, stream) {
        if (stream !== 'stdout' || motion) return
        for (const v of chunk) {
          const k = seen % stride
          if (seen < stride) initial[k] = v
          else if (Math.abs(initial[k]! - v) > 24) changed++
          seen++
          if (k === stride - 1) {
            if (changed > stride * 0.035) {
              motion = true
              return
            }
            changed = 0
          }
        }
      },
    },
  )
  if (!motion && (!seen || seen % stride))
    throw Error('Incomplete motion trace')
  return motion
}

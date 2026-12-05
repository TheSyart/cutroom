import type { CaptionStyle, SubtitleCue } from './types'
import { firstOutputFrame } from './timebase'
import { captionLineRuns, clipCaptionHighlight } from './caption-highlight'
export { captionLineRuns } from './caption-highlight'

export const CAPTION_WIDTH = 1920
export const CAPTION_HEIGHT = 1080
export const CAPTION_FPS = 30
export const CAPTION_SAFE_X = 154
export const CAPTION_SAFE_Y = 76
export const CAPTION_FONT = 'Hiragino Sans GB'

export interface CaptionCanvasSize {
  width: number
  height: number
}

export interface CaptionHiddenInterval {
  start: number
  end: number
}

export const defaultCaptionStyle: Required<CaptionStyle> = {
  fontFamily: CAPTION_FONT,
  bold: false,
  align: 'center',
  fontSize: 54,
  color: '#ffffff',
  position: 'bottom',
  backgroundColor: '#000000',
  backgroundOpacity: 0,
  outlineColor: '#000000',
  outlineWidth: 3,
}

export function resolveCaptionStyle(
  style?: CaptionStyle,
  override?: Partial<CaptionStyle>,
): Required<CaptionStyle> {
  return { ...defaultCaptionStyle, ...style, ...override }
}

function resolveCaptionMargins(canvas: CaptionCanvasSize) {
  const safeX = Math.round((CAPTION_SAFE_X * canvas.width) / CAPTION_WIDTH)
  const safeY = Math.round((CAPTION_SAFE_Y * canvas.height) / CAPTION_HEIGHT)
  return { safeX, safeY }
}

function glyphEm(character: string): number {
  if (/\s/u.test(character)) return 0.32
  if (/[ilI.,'!|:;]/u.test(character)) return 0.35
  if (/[MW@%]/u.test(character)) return 0.91
  return character.length === 1 && character.charCodeAt(0) <= 0x7f ? 0.66 : 1.02
}

/** Explicit wrapping shared by the preview and libass. Render review measures the actual glyphs. */
export function captionLayout(
  text: string,
  style: Required<CaptionStyle>,
  canvas: CaptionCanvasSize = { width: CAPTION_WIDTH, height: CAPTION_HEIGHT },
) {
  const { safeX, safeY } = resolveCaptionMargins(canvas)
  const paddingX = Math.ceil(style.fontSize * 0.24) + style.outlineWidth
  const paddingY = Math.ceil(style.fontSize * 0.16) + style.outlineWidth
  const limit = Math.max(
    style.fontSize * 4,
    canvas.width - 2 * (safeX + paddingX),
  )
  const lines: string[] = []
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    let line = ''
    let used = 0
    for (const glyph of paragraph) {
      const width = glyphEm(glyph) * style.fontSize
      if (line.trim() && used + width > limit) {
        const word = /(?:^|\s)([A-Za-z0-9-]+)$/.exec(line)
        if (word?.[1] && word.index > 0 && /[A-Za-z0-9-]/.test(glyph)) {
          lines.push(line.slice(0, word.index).trim())
          line = word[1]
          used = [...line].reduce(
            (sum, value) => sum + glyphEm(value) * style.fontSize,
            0,
          )
        } else {
          lines.push(line.trim())
          line = ''
          used = 0
        }
      }
      if (line || !/\s/u.test(glyph)) {
        line += glyph
        used += width
      }
    }
    lines.push(line.trim())
  }
  const textWidth = Math.max(
    ...lines.map((line) =>
      [...line].reduce(
        (sum, glyph) => sum + glyphEm(glyph) * style.fontSize,
        0,
      ),
    ),
  )
  const width = Math.min(
    Math.max(style.fontSize * 4, canvas.width - 2 * safeX),
    Math.ceil(textWidth + paddingX * 2),
  )
  const height = Math.ceil(lines.length * style.fontSize * 1.16 + paddingY * 2)
  return {
    lines,
    width,
    height,
    paddingY,
    paddingX,
    safeX,
    safeY,
    x:
      style.align === 'left'
        ? safeX
        : style.align === 'right'
          ? canvas.width - safeX - width
          : Math.floor((canvas.width - width) / 2),
    y: style.position === 'top' ? safeY : canvas.height - safeY - height,
  }
}

export function captionFrame(seconds: number, fps = CAPTION_FPS): number {
  return firstOutputFrame(seconds, fps)
}

function assTime(seconds: number, fps: number): string {
  const centis = Math.floor((captionFrame(seconds, fps) * 100) / fps)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(centis / 360000)}:${pad(Math.floor(centis / 6000) % 60)}:${pad(Math.floor(centis / 100) % 60)}.${pad(centis % 100)}`
}

function assColour(color: string, opacity = 1): string {
  const alpha = Math.round((1 - opacity) * 255)
    .toString(16)
    .padStart(2, '0')
  return (
    '&H' + alpha + color.slice(5, 7) + color.slice(3, 5) + color.slice(1, 3)
  )
}

function literal(line: string) {
  return line
    .replace(/\\/g, '\\\u200b')
    .replace(/{/g, '\\{')
    .replace(/}/g, '\\}')
}

/** Subtract hidden intervals (e.g. motion scenes with hideProjectCaptions) from subtitle cues. */
export function visibleCaptionCues(
  cues: readonly SubtitleCue[],
  hidden: readonly CaptionHiddenInterval[] = [],
): SubtitleCue[] {
  if (!hidden.length) return [...cues]
  const sorted = [...hidden]
    .filter((interval) => interval.end > interval.start)
    .sort((a, b) => a.start - b.start)
  const out: SubtitleCue[] = []
  for (const cue of cues) {
    let slices: Array<{ start: number; end: number }> = [
      { start: cue.start, end: cue.end },
    ]
    for (const block of sorted) {
      slices = slices.flatMap((slice) => {
        if (block.end <= slice.start || block.start >= slice.end) return [slice]
        const next: Array<{ start: number; end: number }> = []
        if (block.start > slice.start + 0.05)
          next.push({ start: slice.start, end: block.start })
        if (block.end < slice.end - 0.05)
          next.push({ start: block.end, end: slice.end })
        return next
      })
    }
    for (const [index, slice] of slices.entries()) {
      const { highlight, ...rest } = cue
      const clipped =
        highlight && clipCaptionHighlight(cue, slice.start, slice.end)
      out.push({
        ...rest,
        id: slices.length === 1 ? cue.id : `${cue.id}-${index}`,
        start: slice.start,
        end: slice.end,
        ...(clipped ? { highlight: clipped } : {}),
      })
    }
  }
  return out
}

/** The mask shares precisely the caption placement, but emits only white glyph ink. */
export function captionAss(
  cues: readonly SubtitleCue[],
  input?: CaptionStyle,
  mask = false,
  canvas: CaptionCanvasSize = { width: CAPTION_WIDTH, height: CAPTION_HEIGHT },
  hidden: readonly CaptionHiddenInterval[] = [],
  fps = CAPTION_FPS,
): string {
  const { safeX, safeY } = resolveCaptionMargins(canvas)
  const cuesToDraw = visibleCaptionCues(cues, hidden)
  const styles = new Map<
    string,
    { name: string; style: Required<CaptionStyle> }
  >()
  function assStyle(override?: Partial<CaptionStyle>) {
    const style = resolveCaptionStyle(input, override)
    const key = JSON.stringify(style)
    let entry = styles.get(key)
    if (!entry) {
      entry = { name: styles.size ? String(styles.size) : '', style }
      styles.set(key, entry)
    }
    return entry
  }
  assStyle()
  const entries = cuesToDraw.map((cue) => ({ cue, ...assStyle(cue.style) }))
  const styleRows = Array.from(styles.values()).flatMap(({ name, style }) => {
    const ink = assColour(mask ? '#ffffff' : style.color)
    const box = assColour(style.backgroundColor, style.backgroundOpacity)
    const horizontal = { left: 1, center: 2, right: 3 }[style.align]
    const align = horizontal + (style.position === 'top' ? 6 : 0)
    const row = (
      label: string,
      color: string,
      border: string,
      thickness: number,
      alignment: number,
    ) =>
      `Style: ${label}${name},${style.fontFamily},${style.fontSize},${color},${color},${border},&H00000000,${style.bold ? -1 : 0},0,0,0,100,100,0,0,1,${thickness},0,${alignment},${safeX},${safeX},${safeY},1`
    return [
      row(
        'Caption',
        ink,
        assColour(style.outlineColor),
        mask ? 0 : style.outlineWidth,
        align,
      ),
      row('Back', box, box, 0, 7),
    ]
  })
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${canvas.width}`,
    `PlayResY: ${canvas.height}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    ...styleRows,
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ]
  for (const { cue, style, name } of entries) {
    const { start, end, text } = cue
    const timing = `${assTime(start, fps)},${assTime(end, fps)}`
    const layout = captionLayout(text, style, canvas)
    if (!mask && style.backgroundOpacity > 0) {
      const { x, y, width, height } = layout
      header.push(
        `Dialogue: 0,${timing},Back${name},,0,0,0,,{\\an7\\pos(${x},${y})\\p1}m 0 0 l ${width} 0 ${width} ${height} 0 ${height}{\\p0}`,
      )
    }
    const padding = style.backgroundOpacity > 0 ? layout.paddingY : 0
    const alignPad = style.backgroundOpacity > 0 ? layout.paddingX : 0
    const x =
      style.align === 'left'
        ? safeX + alignPad
        : style.align === 'right'
          ? canvas.width - safeX - alignPad
          : canvas.width / 2
    const y =
      style.position === 'top'
        ? safeY + padding
        : canvas.height - safeY - padding
    const highlight = mask ? undefined : cue.highlight
    const edges = [start, end]
    for (const word of highlight?.words ?? [])
      edges.push(start + word.start, start + word.end)
    edges.sort((a, b) => a - b)
    const words = highlight?.words ?? []
    const colour = (hex: string) => `{\\1c&H${assColour(hex).slice(4)}&}`
    for (let i = 0; i + 1 < edges.length; i++) {
      const from = edges[i]!
      const to = edges[i + 1]!
      const rowStart = assTime(from, fps)
      const rowEnd = assTime(to, fps)
      if (rowStart === rowEnd) continue
      const midpoint = (from + to) / 2 - start
      const active = words.find(
        (word) => word.start <= midpoint && midpoint < word.end,
      )
      const content =
        active && highlight
          ? captionLineRuns(text, layout.lines, active)
              .map((line) =>
                line
                  .map((part) =>
                    part.highlighted
                      ? colour(highlight.color) +
                        literal(part.text) +
                        colour(style.color)
                      : literal(part.text),
                  )
                  .join(''),
              )
              .join('\\N')
          : layout.lines.map(literal).join('\\N')
      header.push(
        `Dialogue: 1,${rowStart},${rowEnd},Caption${name},,0,0,0,,{\\pos(${x},${y})}${content}`,
      )
    }
  }
  return header.join('\n')
}

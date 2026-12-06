import { CAPTION_FONT, resolveCaptionStyle } from './caption-layout'
import type { CaptionPresetId, CaptionStyle } from './types'

export type { CaptionPresetId }

export interface CaptionStylePreset {
  id: CaptionPresetId
  name: string
  description: string
  style: Required<CaptionStyle>
}

export const CAPTION_STYLE_PRESETS: readonly CaptionStylePreset[] = [
  {
    id: 'minimal_white',
    name: '简约白字',
    description: '通透无底框，细黑描边，适合口播与知识分享',
    style: {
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
    },
  },
  {
    id: 'dark_card',
    name: '暖黑底卡',
    description: '柔黑半透明底条，复杂画面下依然清晰易读',
    style: {
      fontFamily: CAPTION_FONT,
      bold: false,
      align: 'center',
      fontSize: 52,
      color: '#f7f7f7',
      position: 'bottom',
      backgroundColor: '#121216',
      backgroundOpacity: 0.78,
      outlineColor: '#000000',
      outlineWidth: 0,
    },
  },
  {
    id: 'word_highlight',
    name: '重点词高亮',
    description: '加粗醒目排版，配合词级高亮突出核心观点',
    style: {
      fontFamily: CAPTION_FONT,
      bold: true,
      align: 'center',
      fontSize: 58,
      color: '#ffffff',
      position: 'bottom',
      backgroundColor: '#000000',
      backgroundOpacity: 0,
      outlineColor: '#000000',
      outlineWidth: 4,
    },
  },
  {
    id: 'cinema_bilingual',
    name: '影院双语',
    description: '克制小字号与轻柔底衬，适合双语与纪录片氛围',
    style: {
      fontFamily: CAPTION_FONT,
      bold: false,
      align: 'center',
      fontSize: 46,
      color: '#f4f4f6',
      position: 'bottom',
      backgroundColor: '#0a0a0c',
      backgroundOpacity: 0.45,
      outlineColor: '#000000',
      outlineWidth: 2,
    },
  },
] as const

const PRESET_MAP = new Map<CaptionPresetId, CaptionStylePreset>(
  CAPTION_STYLE_PRESETS.map((preset) => [preset.id, preset]),
)

export function getCaptionStylePreset(
  presetId: CaptionPresetId,
): CaptionStylePreset {
  return PRESET_MAP.get(presetId) ?? CAPTION_STYLE_PRESETS[0]!
}

export function resolveCaptionPresetStyle(
  presetId: CaptionPresetId,
  override?: Partial<CaptionStyle>,
): Required<CaptionStyle> {
  return resolveCaptionStyle(getCaptionStylePreset(presetId).style, override)
}

export function matchCaptionPresetId(
  style?: CaptionStyle,
): CaptionPresetId | null {
  const resolved = resolveCaptionStyle(style)
  for (const preset of CAPTION_STYLE_PRESETS) {
    const target = preset.style
    if (
      resolved.bold === target.bold &&
      resolved.align === target.align &&
      resolved.fontSize === target.fontSize &&
      resolved.color.toLowerCase() === target.color.toLowerCase() &&
      resolved.position === target.position &&
      resolved.backgroundColor.toLowerCase() ===
        target.backgroundColor.toLowerCase() &&
      Math.abs(resolved.backgroundOpacity - target.backgroundOpacity) < 0.01 &&
      resolved.outlineColor.toLowerCase() ===
        target.outlineColor.toLowerCase() &&
      Math.abs(resolved.outlineWidth - target.outlineWidth) < 0.01
    ) {
      return preset.id
    }
  }
  return null
}

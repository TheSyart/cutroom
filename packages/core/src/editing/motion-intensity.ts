import { z } from 'zod'

export const motionIntensitySchema = z.enum(['none', 'low', 'medium', 'high'])
export type MotionIntensity = z.infer<typeof motionIntensitySchema>

export const motionIntensityLabels: Record<MotionIntensity, string> = {
  none: '无',
  low: '低',
  medium: '中',
  high: '高',
}

export function resolveMotionIntensity(
  patch?: { motionIntensity?: MotionIntensity; motionEnabled?: boolean } | null,
  current: MotionIntensity = 'none',
): MotionIntensity {
  if (patch?.motionIntensity !== undefined)
    return motionIntensitySchema.parse(patch.motionIntensity)
  if (patch?.motionEnabled === false) return 'none'
  if (patch?.motionEnabled && current === 'none') return 'medium'
  return current
}

export function motionSettingFields(motionIntensity: MotionIntensity) {
  return { motionIntensity, motionEnabled: motionIntensity !== 'none' }
}

export function authorizedMotionIntensity(level: MotionIntensity) {
  return level === 'none' ? 'medium' : level
}

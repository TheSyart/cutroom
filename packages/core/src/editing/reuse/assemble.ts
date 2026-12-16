import { recipeTiming } from './recipe-timing'
import { motionSceneSchema } from '../motion-schema'
export function assemble(
  id: string,
  name: string,
  events: string[],
  source: string,
  { zoom = 1, speed = 1 }: { zoom?: number; speed?: number } = {},
  timeline?: {
    durationFrames: number
    markers: { frame: number; label: string }[]
  },
) {
  if (![zoom, speed].every((n) => Number.isFinite(n) && n >= 0.8 && n <= 1.2))
    throw Error('Invalid recipe parameter')
  return motionSceneSchema.parse({
    id,
    name,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: timeline?.durationFrames ?? recipeTiming(id).durationFrames,
    version: 1,
    mode: 'fullscreen',
    story: events.join(' → '),
    objects: [
      {
        id: 'art' + id,
        name,
        html: '<canvas width="1920" height="1080"></canvas>',
        draw:
          'const params=' + JSON.stringify({ zoom, speed }) + ';\n' + source,
        bounds: { x: 0, y: 0, width: 1920, height: 1080 },
        markers:
          timeline?.markers ??
          events.map((label, i) => ({
            label,
            frame: recipeTiming(id).beats[i] ?? i * 60,
          })),
      },
    ],
  })
}

import { z } from 'zod'
import type { RenderMotionFrame } from '../motion-export'
import type { MotionScene } from '../motion'

export const runtimeModelSchema = z.array(
  z.strictObject({
    motionId: z.string(),
    roots: z.array(z.string().min(1).max(128)).max(2048),
    unresolved: z.boolean(),
  }),
)
export type RuntimeModels = z.infer<typeof runtimeModelSchema>
const hasWebGL = (s: MotionScene) =>
  s.objects.some((o) => /\b(?:cm\s*\.\s*webgl|THREE)\b/.test(o.draw))
// This observer is installed by the renderer, never accepted in a tool argument.
// Accumulate across output frames so late entrances cannot escape the manifest.
export function captureModels(render?: RenderMotionFrame) {
  const seen = new Map<string, { names: Set<string>; unresolved: boolean }>()
  const observe: RenderMotionFrame = async (s, frame, signal, options) => {
    if (!hasWebGL(s)) return render!(s, frame, signal, options)
    const entry = seen.get(s.id) ?? {
      names: new Set<string>(),
      unresolved: false,
    }
    seen.set(s.id, entry)
    let reported = false
    const bytes = await render!(s, frame, signal, {
      ...options,
      onModelRoots: (roots) => {
        reported = true
        if (!Array.isArray(roots)) {
          entry.unresolved = true
          return
        }
        for (const name of roots) {
          if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.length > 128 ||
            entry.names.size >= 2048
          ) {
            entry.unresolved = true
            continue
          }
          entry.names.add(name)
        }
      },
    })
    if (!reported) entry.unresolved = true
    return bytes
  }
  return {
    render: render ? observe : undefined,
    read: (): RuntimeModels =>
      Array.from(seen, ([motionId, x]) => ({
        motionId,
        roots: [...x.names].sort(),
        unresolved: x.unresolved || !x.names.size,
      })),
  }
}
export function missingModels(
  scenes: readonly MotionScene[],
  ids: readonly string[],
  registered: readonly { sceneId: string; reference: string }[],
  captured?: RuntimeModels,
) {
  const gaps: string[] = []
  for (const s of scenes) {
    if (!ids.includes(s.id) || !hasWebGL(s)) continue
    const actual = captured?.find((c) => c.motionId === s.id)
    if (!actual?.roots.length || actual.unresolved)
      gaps.push(s.id + ' 的 WebGL 主体未解析，请给场景根组设置稳定名称')
    for (const name of actual?.roots ?? [])
      if (!registered.some((o) => o.sceneId === s.id && o.reference === name))
        gaps.push(s.id + ' 漏登记运行时主体 ' + name)
  }
  return gaps
}

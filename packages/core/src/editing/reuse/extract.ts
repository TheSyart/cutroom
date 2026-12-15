import type { MotionScene } from '../motion-schema'
import { validatePackage } from './package'
import { recipes, resolveRecipe } from './recipe'
export function extract(s: MotionScene) {
  const first = s.objects[0]
  if (first && s.objects.length === 1) {
    const id = first.id.slice(3)
    if (first.id.startsWith('art') && recipes.has(id)) {
      const original = resolveRecipe(id).objects[0]!
      if (original.draw === first.draw && original.html === first.html)
        return { status: 'adopted' as const, id }
      if (
        first.draw.slice(first.draw.indexOf('\n')) ===
        original.draw.slice(original.draw.indexOf('\n'))
      )
        return { status: 'preset' as const, id }
    }
  }
  // A declared image may occupy the subject slot. Never copy the source asset or its ID.
  const imageSlot =
    s.assets?.length === 1 &&
    s.assets[0]?.key === 'subject' &&
    s.assets[0].sourceTime === undefined
  if (
    !s.objects.length ||
    s.scene3d ||
    s.sourceInFrame ||
    s.style ||
    s.defs ||
    (s.assets?.length && !imageSlot) ||
    s.cues?.length ||
    s.objects.some(
      (o) =>
        o.draw.trim() ||
        o.parts?.length !== 1 ||
        o.enter ||
        o.exit ||
        o.cues?.length ||
        o.parts.some((p) => p.dependsOn || p.soundClipId || p.phaseFrames) ||
        (imageSlot
          ? !/^<img class="subject" data-asset="subject"(?: style="width:100%;height:100%;object-fit:contain")?\/?>$/.test(
              o.html,
            )
          : !/^<div class="subject"(?: style="font-size: ?[1-9][0-9]{1,2}px;?")?>[^<>]{0,80}<\/div>$/.test(
              o.html,
            )) ||
        o.parts[0]?.selector !== '.subject',
    )
  )
    return { status: 'project_only' as const }
  try {
    const parts = s.objects.map((o) => {
      const {
        rotationDegrees,
        durationFrames,
        originX,
        originY,
        startFrame,
        easing,
        translation,
        scale,
        opacity,
      } = o.parts![0]!
      return {
        rotationDegrees,
        durationFrames,
        originX,
        originY,
        startFrame,
        easing,
        translation,
        scale,
        opacity,
      }
    })
    return {
      status: 'candidate' as const,
      ...validatePackage({
        schema: 1,
        engine: 'cutroom-native',
        runtime: 'parts-2',
        durationFrames: s.durationFrames,
        parts,
      }),
    }
  } catch {
    return { status: 'project_only' as const }
  }
}

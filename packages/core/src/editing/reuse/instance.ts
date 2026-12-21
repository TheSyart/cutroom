import { ToolError } from '../../harness/tools/definition'
import { resolveCanvasSize } from '../canvas-size'
import { motionSceneSchema, type MotionScene } from '../motion-schema'
import { MOTION_FPS } from '../motion-constants'
import { resolveRecipe, recipes, hash, recipeFrames } from './recipe'
import { packages } from './jobs'
import { validatePackage } from './package'
import { instantiate } from './portability'
import type { Scope } from './discover'
import type { Bindings, Intent, Ref } from './contracts'
import { motionAssetKeys } from '../motion-asset-uses'
export function frame(ms: number) {
  return Math.round((ms * MOTION_FPS) / 1000)
}
export function prepare(
  ctx: Scope,
  ref: Ref,
  b: Bindings,
  intent: Intent,
): MotionScene {
  const { project } = ctx.snap
  const size = resolveCanvasSize(project.canvas)
  const requested = b.durationMs ?? intent.durationMs
  // Long ports keep the existing bounded trial. Short scenes default to
  // native timing, including the two non-six-second MotionFace recipes.
  const native = ref.scope === 'builtin' ? recipeFrames(ref.id) : 180
  const frames =
    requested != null
      ? frame(requested)
      : native <= 36 * MOTION_FPS
        ? native
        : 180
  if (frames < 3 || frames > 36 * MOTION_FPS)
    throw new ToolError('请指定 0.1 至 36 秒的试演范围。', 'invalid_range')
  if (
    size.width * 9 !== size.height * 16 ||
    intent.mode !== 'stage' ||
    (intent.width &&
      intent.height &&
      intent.width * size.height !== intent.height * size.width)
  )
    throw new ToolError('该配方需要适配画幅或图层。', 'unsupported_ratio')
  let scene: MotionScene
  if (ref.scope === 'builtin') {
    const item = recipes.get(ref.id)
    if (item?.version !== ref.version)
      throw new ToolError('配方已变化。', 'stale_revision')
    if (item.referenceOnly)
      throw new ToolError(
        '该示例仅供参考改写，请读取制作方法和源码。',
        'unsupported_slot',
      )
    if (b.assetId || b.subject)
      throw new ToolError('该内置款未声明替换槽位。', 'unsupported_slot')
    scene = resolveRecipe(ref.id, { speed: b.speed, zoom: b.zoom })
    for (const o of scene.objects) {
      const knots = intent.events.map((e) => frame(e.localMs))
      if (knots.length) {
        if (
          knots.length !== o.markers.length ||
          b.speed !== 1 ||
          knots.some((n, i) => n >= frames || (i > 0 && n <= knots[i - 1]!))
        )
          throw new ToolError(
            '请逐个匹配配方动作起点，按帧递增并使用原速。',
            'invalid_range',
          )
        const original = [
          ...o.markers.map((m) => m.frame),
          scene.durationFrames,
        ]
        knots.push(frames)
        // Only serialize numeric knots. Both canvas and WebGL update(t) use this clock.
        let expression = String(scene.durationFrames / MOTION_FPS)
        for (let i = o.markers.length - 1; i >= 0; i--) {
          const start = knots[i]!,
            end = knots[i + 1]!,
            from = original[i]!,
            to = original[i + 1]!
          const step =
            '(' +
            from +
            '+Math.max(0,t*' +
            MOTION_FPS +
            '-' +
            start +
            ')*' +
            (to - from) +
            '/' +
            (end - start) +
            ')/' +
            MOTION_FPS
          expression =
            '(t*' + MOTION_FPS + '<' + end + '?' + step + ':' + expression + ')'
          o.markers[i]!.frame = start
        }
        o.draw = o.draw.replaceAll('t*params.speed', expression)
      } else if (scene.durationFrames !== frames) {
        const factor = scene.durationFrames / frames
        o.draw = o.draw.replaceAll(
          't*params.speed',
          '(t*params.speed*' + factor + ')',
        )
        for (const m of o.markers)
          m.frame = Math.min(frames - 1, Math.round(m.frame / factor))
      }
    }
  } else if (ref.scope === 'personal' && ref.kind === 'native') {
    const p = packages(ctx.library.reuseRoot).find(
      (a) => validatePackage(a).version === ref.version,
    )
    if (!p || ref.id !== ref.version)
      throw new ToolError('组件已撤回或审核失效。', 'rights_blocked')
    if (
      b.assetId &&
      !project.assets.some((a) => a.id === b.assetId && a.kind === 'image')
    )
      throw new ToolError('替换图片未在当前工程。', 'missing_dependency')
    scene = instantiate(p, b.subject ?? '示例', frames, b.assetId)
  } else {
    const s = project.motionScenes?.find((x) => x.id === ref.id)
    if (
      !s ||
      hash(JSON.stringify(s)) !== ref.version ||
      s.durationFrames !== frames ||
      s.sourceInFrame ||
      s.playback ||
      s.scene3d ||
      s.mode === 'overlay' ||
      s.mode === 'stage_pip' ||
      s.objects.length > 24
    )
      throw new ToolError('场景需手工适配。', 'missing_dependency')
    scene = structuredClone(s)
  }
  const declared = new Set(scene.assets?.map((a) => a.key))
  for (const o of scene.objects) {
    const used = motionAssetKeys(o)
    if (used.unresolved || Array.from(used.keys).some((k) => !declared.has(k)))
      throw new ToolError('素材依赖不完整。', 'missing_dependency')
  }
  if (intent.events.some((e) => frame(e.localMs) >= frames))
    throw new ToolError('动作超出试演区间。', 'invalid_range')
  const adapted = {
    ...scene,
    id:
      'reuse-' + hash(JSON.stringify([ref, b, project.revision])).slice(0, 20),
    sampling: 'project',
    mode: 'stage',
    startFrame: frame(b.startMs),
    durationFrames: frames,
    version: 1,
    anchor: undefined,
  }
  if (intent.events.length)
    adapted.cues = intent.events.map((e) => ({
      key: e.key,
      label: e.action,
      localTime: e.localMs / 1000,
    }))
  return motionSceneSchema.parse(adapted)
}

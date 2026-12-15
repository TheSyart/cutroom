import { motionSceneSchema } from '../motion-schema'
import { MOTION_FPS } from '../motion-constants'
import type { Package } from './package'
import { validatePackage } from './package'
export function instantiate(
  pack: Package,
  subject: string,
  frames: number,
  assetId?: string,
) {
  const { p } = validatePackage(pack)
  const ratio = frames / p.durationFrames
  const text = subject
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
  const h = 720 / p.parts.length
  return motionSceneSchema.parse({
    id: 'portable',
    name: '可替换主体动效',
    mode: 'stage',
    version: 1,
    sourceInFrame: 0,
    startFrame: 0,
    durationFrames: frames,
    story: '按事件顺序呈现可替换主体',
    assets: assetId ? [{ assetId, key: 'subject' }] : undefined,
    objects: p.parts.map((part, i) => {
      const startFrame = Math.min(
        frames - 1,
        Math.round((part.startFrame ?? 0) * ratio),
      )
      return {
        id: 'slot' + i,
        name: '主体 ' + (i + 1),
        html: assetId
          ? '<img class="subject" data-asset="subject" style="width:100%;height:100%;object-fit:contain"/>'
          : '<div class="subject" style="font:600 60px sans-serif;color:#fff;background:#173950;text-align:center">' +
            text +
            '</div>',
        draw: '',
        bounds: { x: 300, y: 180 + i * h, width: 1200, height: h },
        markers: [{ frame: startFrame, label: '进入' }],
        parts: [
          {
            ...part,
            startFrame,
            durationFrames: Math.max(
              1,
              Math.min(
                frames - startFrame,
                Math.round(part.durationFrames * ratio),
              ),
            ),
            id: 'subject',
            name: '主体',
            selector: '.subject',
          },
        ],
      }
    }),
  })
}
// Neutral artwork is generated locally. No source image, project text or
// author-controlled CSS is interpolated into either verification render.
function sample(p: Package, south: boolean) {
  const scene = instantiate(
    p,
    south ? 'South / 02' : '北方 · 01',
    (south ? 4 : 3) * MOTION_FPS,
  )
  scene.background = south ? '#101c2d' : '#e9eef2'
  for (const obj of scene.objects) {
    const { height } = obj.bounds
    const h = Math.min(440, height - 8)
    obj.bounds.y += (height - h) / 2
    obj.bounds.height = h
    const label = south ? 'South / 02' : '北方 · 01'
    const ink = south ? '#3b2022' : '#ecfeff'
    const sky = south ? '#ffd59a' : '#163853'
    const sun = south ? '#f15942' : '#83ebda'
    const landscape = south
      ? '<path fill="#e68258" d="M0 400Q220 290 490 338T930 261T1200 243V440H0Z"/><path fill="#bd4e45" d="M0 390Q320 325 570 390T1200 314V440H0Z"/>'
      : '<path fill="#407491" d="M0 365L287 260L527 323L845 127L1084 275L1200 188V440H0Z"/><path fill="#275772" d="M0 365L404 325L568 385L945 228L1200 298V440H0Z"/>'
    obj.html = `<div class="subject" style="width:100%;height:100%;background:${sky};border-radius:36px;position:relative;overflow:hidden;color:${ink}"><svg width="100%" height="100%" viewBox="0 0 1200 440" preserveAspectRatio="none"><circle cx="950" cy="141" r="87" fill="${sun}"/>${landscape}</svg><div style="position:absolute;left:7%;top:20%;font:700 ${Math.round(Math.min(108, h * 0.31))}px sans-serif;letter-spacing:1px">${label}</div></div>`
  }
  return motionSceneSchema.parse(scene)
}
export function verifyVariants(p: Package) {
  return [sample(p, false), sample(p, true)]
}

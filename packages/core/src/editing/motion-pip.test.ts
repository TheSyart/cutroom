import { describe, expect, it } from 'vitest'
import { visibleCaptionCues } from './caption-layout'
import { CANVAS_ASPECT_PRESETS, resolveCanvasSize } from './canvas-size'
import {
  defaultMotionPip,
  normalizeMotionMode,
  resolveMotionPipFrame,
  resolveMotionPipFraming,
  resolveMotionPipRect,
  resolveMotionZones,
  resolvePipSourceCropBox,
  type MotionScene,
} from './motion'

function stagePipScene(patch: Partial<MotionScene> = {}): MotionScene {
  return {
    id: 'scene-pip',
    name: '月池对比',
    startFrame: 30,
    durationFrames: 90,
    sourceInFrame: 0,
    version: 1,
    mode: 'stage_pip',
    pip: defaultMotionPip('right-portrait'),
    objects: [
      {
        id: 'board',
        name: '对比板',
        html: '<div></div>',
        draw: '',
        bounds: { x: 64, y: 80, width: 1200, height: 760 },
        layer: 'stage',
        markers: [],
      },
    ],
    story: '左侧对比板，右侧口播人像卡',
    ...patch,
  }
}

describe('canvas sizing and motion PiP geometry', () => {
  it('resolves all supported aspect ratios and preserves 16:9 default for legacy projects', () => {
    expect(resolveCanvasSize(undefined)).toEqual({
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      backdrop: 'solid',
    })
    for (const [ratio, dims] of Object.entries(CANVAS_ASPECT_PRESETS)) {
      const resolved = resolveCanvasSize({
        aspectRatio: ratio as keyof typeof CANVAS_ASPECT_PRESETS,
        backdrop: 'blur',
      })
      expect(resolved).toEqual({
        ...dims,
        aspectRatio: ratio,
        backdrop: 'blur',
      })
    }
    expect(normalizeMotionMode('fullscreen')).toBe('stage')
    expect(normalizeMotionMode('stage_pip')).toBe('stage_pip')
  })

  it('places right-portrait PiP on the right side of 1920x1080 and reserves non-overlapping contentZone', () => {
    const scene = stagePipScene()
    const rect = resolveMotionPipRect(scene.pip!, { width: 1920, height: 1080 })
    expect(rect.width).toBe(486)
    expect(rect.height).toBe(864)
    expect(rect.x).toBeGreaterThan(1350)
    expect(rect.y).toBe(108)
    expect(rect.isCircle).toBe(false)

    const zones = resolveMotionZones(scene, { width: 1920, height: 1080 })
    expect(zones.pipZone).toEqual({
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    })
    expect(zones.contentZone.x + zones.contentZone.width).toBeLessThan(rect.x)
    expect(zones.subtitleZone).not.toBeNull()

    const hiddenZones = resolveMotionZones(
      stagePipScene({ hideProjectCaptions: true }),
      { width: 1920, height: 1080 },
    )
    expect(hiddenZones.subtitleZone).toBeNull()
  })

  it('supports corner-card, circle, and portrait-canvas layouts', () => {
    const circle = resolveMotionPipRect(defaultMotionPip('circle'), {
      width: 1920,
      height: 1080,
    })
    expect(circle.isCircle).toBe(true)
    expect(circle.width).toBe(circle.height)
    expect(circle.radius).toBe(Math.round(circle.width / 2))

    const corner = resolveMotionPipRect(defaultMotionPip('corner-card'), {
      width: 1920,
      height: 1080,
    })
    expect(corner.width).toBeLessThan(circle.width * 1.5)
    expect(corner.y + corner.height).toBeLessThanOrEqual(1080 - 150)

    const vertical = resolveMotionPipRect(defaultMotionPip('right-portrait'), {
      width: 1080,
      height: 1920,
    })
    expect(vertical.x + vertical.width).toBeLessThanOrEqual(1080)
    expect(vertical.y + vertical.height).toBeLessThanOrEqual(1920)
  })

  it('interpolates morph enter/exit transitions and applies multi-segment framingSegments', () => {
    const scene = stagePipScene({
      pip: {
        ...defaultMotionPip('right-portrait'),
        focus: { x: 0.5, y: 0.35, zoom: 1 },
        sourceCrop: { top: 0.1, bottom: 0.25, left: 0, right: 0 },
        framingSegments: [
          {
            startFrame: 45,
            focus: { x: 0.62, y: 0.3, zoom: 1.2 },
            sourceCrop: { top: 0.12, bottom: 0.22, left: 0, right: 0 },
          },
        ],
      },
    })
    const enterStart = resolveMotionPipFrame(scene, 0, {
      width: 1920,
      height: 1080,
    })!
    const settled = resolveMotionPipFrame(scene, 30, {
      width: 1920,
      height: 1080,
    })!
    const switched = resolveMotionPipFrame(scene, 60, {
      width: 1920,
      height: 1080,
    })!

    expect(enterStart.morph).toBe(0)
    expect(enterStart.rect.x).toBeLessThan(settled.rect.x)
    expect(settled.morph).toBe(1)
    expect(settled.rect.x).toBe(settled.targetRect.x)
    expect(settled.focus.x).toBe(0.5)
    expect(switched.focus.x).toBe(0.62)
    expect(switched.sourceCrop.bottom).toBe(0.22)

    const beforeSwitch = resolveMotionPipFraming(scene.pip!, 20)
    expect(beforeSwitch.focus.x).toBe(0.5)
  })

  it('crops out burned-in bottom captions and keeps face centered without stretching', () => {
    const crop = resolvePipSourceCropBox(
      1080,
      1920,
      486,
      864,
      { top: 0.18, bottom: 0.26, left: 0, right: 0 },
      { x: 0.5, y: 0.4, zoom: 1 },
    )
    // Bottom 26% (below y = 1420) must be completely excluded.
    expect(crop.y).toBeGreaterThanOrEqual(Math.round(1920 * 0.18))
    expect(crop.y + crop.height).toBeLessThanOrEqual(
      Math.round(1920 * (1 - 0.26)) + 2,
    )
    expect(Math.abs(crop.width / crop.height - 486 / 864)).toBeLessThan(0.02)
  })

  it('slices project captions cleanly around hideProjectCaptions scenes', () => {
    const result = visibleCaptionCues(
      [
        { id: 'c1', start: 0, end: 5, text: '钩子期覆盖整句' },
        { id: 'c2', start: 5, end: 10, text: '后半段保留字幕' },
      ],
      [{ start: 0, end: 6 }],
    )
    expect(result).toEqual([
      { id: 'c2', start: 6, end: 10, text: '后半段保留字幕' },
    ])
  })
})

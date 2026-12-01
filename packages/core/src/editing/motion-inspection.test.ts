import { describe, expect, it } from 'vitest'
import { motionDesignBriefSchema, type MotionScene } from './motion-schema'
import {
  findMotionPaletteJumps,
  findSparseMotionScenes,
  planMotionInspection,
} from './motion-inspection'
import { motionFrameAt } from './motion-time'

const scene: MotionScene = {
  id: 'chart',
  name: '帧图',
  story: '',
  mode: 'stage',
  startFrame: 100,
  sourceInFrame: 40,
  durationFrames: 70,
  playback: { rate: 2 },
  version: 1,
  objects: [
    {
      id: 'bars',
      name: '帧',
      layer: 'stage',
      html: '<svg></svg>',
      draw: '',
      bounds: { x: 0, y: 0, width: 100, height: 40 },
      markers: [],
    },
  ],
}
const basic = { look: '纸本', palette: ['#fffabc'] }
describe('motion beat inspection', () => {
  it('keeps old briefs readable and disallows empty/reversed reading intervals', () => {
    expect(motionDesignBriefSchema.parse(basic)).toEqual(basic)
    for (const endFrame of [10, 7])
      expect(
        motionDesignBriefSchema.safeParse({
          ...basic,
          holds: [{ startFrame: 10, endFrame, reason: '阅读' }],
        }).success,
      ).toBe(false)
  })
  it('samples on the reachable trimmed and retimed clock, bracketing actions without crossing a reading hold', () => {
    const s: MotionScene = {
      ...scene,
      designBrief: {
        ...basic,
        subject: 'bars',
        beats: [
          { frame: 12, cue: '裁掉', action: '忽略' },
          { frame: 55, cue: '到达', action: '描线' },
          { frame: 66, cue: '阅读', action: '静止' },
          { frame: 84, cue: '数字', action: '递增', subject: 'number' },
        ],
        holds: [{ startFrame: 60, endFrame: 80, reason: '读结果' }],
      },
    }
    const plan = planMotionInspection(s)
    expect(plan.probes.map((p) => [p.cue, p.subject, p.hold])).toEqual([
      ['到达', 'bars', undefined],
      ['数字', 'number', undefined],
      ['读结果', 'bars', true],
    ])
    expect(plan.probes[0]!.frames).toEqual([50, 56])
    expect(plan.probes[1]!.frames.every((f) => f >= 80)).toBe(true)
    expect(plan.probes[2]!.frames).toEqual([60, 68, 78])
    const reachable = plan.verificationFrames.map((f) =>
      motionFrameAt(s, f / 30),
    )
    for (const probe of plan.probes)
      for (const f of probe.frames) expect(reachable).toContain(f)
  })
  it('keeps long stories bounded and samples the first and last beats', () => {
    const beats = Array.from({ length: 35 }, (_, i) => ({
      frame: 40 + 4 * i,
      cue: '动作' + i,
      action: '绘制',
    }))
    const p = planMotionInspection({
      ...scene,
      designBrief: { ...basic, beats },
    })
    expect(p.probes).toHaveLength(6)
    expect(p.probes[0]!.cue).toBe('动作0')
    expect(p.probes.at(-1)!.cue).toBe('动作34')
    expect(p.displayFrames.length).toBeLessThanOrEqual(6)
    expect(p.verificationFrames.length).toBeLessThanOrEqual(27)
  })
  it('uses visible legacy object markers, falling back to scene samples when there are none', () => {
    const obj = scene.objects[0]!
    const marked = {
      ...scene,
      objects: [
        {
          ...obj,
          id: 'bg',
          layer: 'backdrop' as const,
          markers: [{ frame: 52, label: '纹理' }],
        },
        { ...obj, markers: [{ frame: 55, label: '路径' }] },
      ],
    }
    expect(planMotionInspection(marked).probes).toMatchObject([
      { cue: '路径', subject: 'bars' },
    ])
    expect(planMotionInspection(scene).probes).toMatchObject([
      { cue: '主体动作', frames: [40, 54, 88, 130, 166, 178] },
    ])
  })

  it('detects jarring dark <-> light background jumps between adjacent stage scenes while ignoring overlays', () => {
    const dark: MotionScene = {
      ...scene,
      id: 'dark1',
      name: '深色幕',
      startFrame: 0,
      durationFrames: 300,
      background: '#121110',
    }
    const overlay: MotionScene = {
      ...scene,
      id: 'ov1',
      name: '浮层幕',
      mode: 'overlay',
      startFrame: 300,
      durationFrames: 120,
      background: undefined,
    }
    const light: MotionScene = {
      ...scene,
      id: 'light1',
      name: '浅白幕',
      startFrame: 420,
      durationFrames: 300,
      background: '#F5F4F0',
    }
    const dark2: MotionScene = {
      ...scene,
      id: 'dark2',
      name: '深色幕2',
      startFrame: 720,
      durationFrames: 300,
      background: '#1A1917',
    }
    expect(findMotionPaletteJumps([dark, overlay, dark2])).toEqual([])
    const jumps = findMotionPaletteJumps([dark, light, dark2])
    expect(jumps).toHaveLength(2)
    expect(jumps[0]).toMatchObject({
      beforeSceneId: 'dark1',
      afterSceneId: 'light1',
    })
    expect(jumps[1]).toMatchObject({
      beforeSceneId: 'light1',
      afterSceneId: 'dark2',
    })
  })

  it('flags long scenes with sparse beat gaps unless explicitly covered by reading holds', () => {
    const sparse: MotionScene = {
      ...scene,
      id: 'long_sparse',
      name: '长静幕',
      startFrame: 0,
      sourceInFrame: 0,
      durationFrames: 1200, // 40s
      designBrief: {
        ...basic,
        beats: [{ frame: 30, cue: '开场', action: '淡入' }],
      },
    }
    const dense: MotionScene = {
      ...sparse,
      id: 'long_dense',
      name: '密拍幕',
      designBrief: {
        ...basic,
        beats: [
          { frame: 60, cue: '拍1', action: '弹入' },
          { frame: 360, cue: '拍2', action: '推镜' },
          { frame: 690, cue: '拍3', action: '对比' },
          { frame: 1020, cue: '拍4', action: '落章' },
        ],
      },
    }
    const held: MotionScene = {
      ...sparse,
      id: 'long_held',
      name: '停留幕',
      designBrief: {
        ...basic,
        beats: [{ frame: 30, cue: '开场', action: '淡入' }],
        holds: [{ startFrame: 30, endFrame: 1200, reason: '阅读长表' }],
      },
    }
    const issues = findSparseMotionScenes([sparse, dense, held])
    expect(issues).toHaveLength(1)
    expect(issues[0]!.sceneId).toBe('long_sparse')
    expect(issues[0]!.maxSilentGapSeconds).toBeGreaterThan(35)
  })
})

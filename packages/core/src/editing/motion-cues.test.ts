import { describe, expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import type { VideoProject } from './types'

function createCueProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p1',
    name: 'cues',
    revision: 1,
    createdAt: '2026-11-26T00:00:00.000Z',
    updatedAt: '2026-11-26T00:00:00.000Z',
    assets: [
      {
        id: 'a1',
        kind: 'video',
        path: 'assets/talk.mov',
        displayName: 'talk.mov',
        duration: 120,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
    clips: [
      {
        id: 'c1',
        trackId: 'main',
        assetId: 'a1',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 30,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [
      { id: 'sub1', start: 12, end: 15, text: '你们用 Vibe Coding 吗？' },
    ],
    motionScenes: [
      {
        id: 'sc1',
        name: 'Dify 场景',
        startFrame: 300, // 10.0s
        durationFrames: 300, // 10.0s
        sourceInFrame: 0,
        version: 1,
        mode: 'stage_pip',
        anchor: { clipId: 'c1', sourceTime: 10 },
        pip: { preset: 'right-portrait' },
        story: 'cue test',
        cues: [
          {
            key: 'vibe_question',
            localTime: 2,
            assetId: 'a1',
            sourceTime: 12,
          },
          {
            key: 'vibe_sub',
            localTime: 2,
            subtitleId: 'sub1',
          },
        ],
        objects: [
          {
            id: 'card',
            name: '卡片',
            html: '<div>Vibe</div>',
            draw: '',
            bounds: { x: 80, y: 100, width: 400, height: 200 },
            enter: { kind: 'fade-up', at: 'vibe_question', duration: 0.4 },
            cues: [
              {
                key: 'local_hit',
                localTime: 3.5,
                assetId: 'a1',
                sourceTime: 13.5,
              },
            ],
            markers: [{ frame: 60, label: 'vibe' }],
          },
        ],
      },
    ],
    canvas: { fit: 'contain', background: '#000000' },
  }
}

describe('retimeMotionSceneCues', () => {
  it('shifts scene startFrame AND recalculates intra-scene cue localTime after rippleDeleteRange before cue', () => {
    const initial = createCueProject()
    // Cut 4s from timeline [2s..6s], before scene start (10s)
    const afterBeforeCut = applyVideoProjectCommand(initial, {
      type: 'rippleDeleteRange',
      start: 2,
      end: 6,
    })
    const scene1 = afterBeforeCut.project.motionScenes![0]!
    expect(scene1.startFrame).toBe(180) // 6.0s
    expect(scene1.cues![0]!.localTime).toBeCloseTo(2, 2)

    // Cut 1s inside scene BEFORE the cue [7s..8s] (which corresponds to source [11s..12s]?)
    // Wait: after first cut, clip is [0..2] (src 0..2) and [2..26] (src 6..30).
    // Scene is at tl 6s (src 10s). Cue sourceTime 13.5s is at tl 6 + 3.5 = 9.5s.
    // Cut 1s at tl [6.5s..7.5s] (src 10.5s..11.5s), inside the scene before 13.5s!
    const afterInsideCut = applyVideoProjectCommand(afterBeforeCut.project, {
      type: 'rippleDeleteRange',
      start: 6.5,
      end: 7.5,
    })
    const scene2 = afterInsideCut.project.motionScenes![0]!
    // Cue at sourceTime=12s shifted 1s earlier relative to scene start (from localTime 2 -> 1)
    expect(scene2.cues![0]!.localTime).toBeCloseTo(1, 2)
    expect(scene2.objects[0]!.cues![0]!.localTime).toBeCloseTo(2.5, 2)
  })
})

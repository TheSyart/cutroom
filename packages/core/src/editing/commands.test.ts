import { describe, expect, it } from 'vitest'
import { canReplayCommand } from './command-replay'
import { applyDraftCommands } from './draft-observation'
import { assertValidVideoProject } from './commands'
import { outputFrameRange } from './timebase'
import {
  applyVideoProjectCommand,
  clipTimelineDuration,
  subtitleCueAt,
  timelineClipAt,
  timelineClipsAt,
  timelineLayout,
  type SubtitleCue,
  type VideoAsset,
  type VideoClip,
  type VideoProject,
  type VideoTrack,
} from './index'

const video: VideoAsset = {
  id: 'asset-video',
  kind: 'video',
  path: 'assets/source.mp4',
  displayName: 'source.mp4',
  duration: 12,
  width: 1920,
  height: 1080,
}
const image: VideoAsset = {
  id: 'asset-image',
  kind: 'image',
  path: 'assets/still.png',
  displayName: 'still.png',
  duration: null,
  width: 1200,
  height: 800,
}
const main: VideoTrack = {
  id: 'main',
  kind: 'video',
  name: '主画面',
  index: 0,
}
const overlay: VideoTrack = {
  id: 'track-1',
  kind: 'video',
  name: '叠加 1',
  index: 1,
}
const clip: VideoClip = {
  id: 'clip-a',
  trackId: 'main',
  assetId: video.id,
  timelineStart: 0,
  sourceIn: 1,
  sourceOut: 9,
  speed: 2,
  volume: 0.8,
  muted: false,
  transform: { scale: 1, x: 0, y: 0 },
}

function project(
  clips: VideoClip[] = [clip],
  tracks: VideoTrack[] = [main],
  subtitles: SubtitleCue[] = [],
): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'project-1',
    name: 'Demo',
    revision: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    assets: [video, image],
    tracks,
    clips,
    subtitles,
    canvas: { fit: 'contain', background: '#000000' },
  }
}

function ids(prefix = 'generated') {
  let n = 0
  return () => `${prefix}-${++n}`
}

describe('video project commands', () => {
  it('remaps words within a subtitle when making a main-track source cut', () => {
    const mainClip = { ...clip, speed: 1, sourceIn: 0, sourceOut: 8 }
    const source = project(
      [mainClip],
      [main],
      [
        {
          id: 'speech',
          start: 0,
          end: 5,
          text: '第一 第二 第三',
          highlight: {
            color: '#e8b667',
            words: [
              { from: 0, to: 2, start: 0.2, end: 0.5 },
              { from: 3, to: 5, start: 2.25, end: 2.5 },
              { from: 6, to: 8, start: 4.25, end: 4.5 },
            ],
          },
        },
      ],
    )
    const out = applyVideoProjectCommand(source, {
      type: 'replaceClipRanges',
      clipId: mainClip.id,
      ranges: [{ sourceIn: 1, sourceOut: 8 }],
    }).project
    expect(out.subtitles[0]!.end).toBe(4)
    expect(out.subtitles[0]!.highlight?.words).toEqual([
      { from: 3, to: 5, start: 1.25, end: 1.5 },
      { from: 6, to: 8, start: 3.25, end: 3.5 },
    ])
  })

  it('delays the selected synthetic narration and the explicit linked cues and cuts without moving the original voice', () => {
    const voiceTrack: VideoTrack = {
      id: 'narration',
      kind: 'audio',
      index: 2,
      name: '旁白',
    }
    const voiceClip = {
      ...clip,
      id: 'voice-line',
      assetId: 'speech',
      trackId: voiceTrack.id,
      timelineStart: 1,
      sourceIn: 0,
      sourceOut: 1,
      speed: 1,
    }
    const visual = {
      ...clip,
      id: 'cutaway',
      assetId: image.id,
      trackId: overlay.id,
      timelineStart: 1,
      sourceIn: 0,
      sourceOut: 1,
      speed: 1,
    }
    const base = project(
      [clip, voiceClip, visual],
      [main, overlay, voiceTrack],
      [
        { id: 'voice-caption', start: 1, end: 2, text: '下一句' },
        { id: 'original-caption', start: 0, end: 0.99, text: '保持原声' },
      ].reverse(),
    )
    base.assets.push({
      id: 'speech',
      kind: 'audio',
      path: 'speech.wav',
      displayName: '旁白',
      duration: 1,
      width: null,
      height: null,
      origin: {
        kind: 'generated',
        operation: 'synthesizeSpeech',
        provider: 'macos-say',
      },
    })
    const binding = {
      segmentId: 'next',
      scriptText: '下一句',
      assetId: 'speech',
      clipId: 'voice-line',
      subtitleId: 'voice-caption',
      voiceParams: { provider: 'macos-say', voice: 'Tingting' },
      pictureClipIds: ['cutaway'],
    }
    const bound = applyVideoProjectCommand(base, {
      type: 'setNarrationBinding',
      binding,
    }).project
    const command = {
      type: 'retimeNarrationSegment',
      segmentId: 'next',
      offset: 1,
    } as const
    const moved = applyVideoProjectCommand(bound, command).project
    expect(moved.clips.map((item) => item.timelineStart)).toEqual([0, 2, 2])
    expect(moved.subtitles.map((item) => [item.start, item.end])).toEqual([
      [0, 0.99],
      [2, 3],
    ])
    expect(moved.narrationBindings).toEqual([binding])
    expect(applyDraftCommands(bound, [command]).project.clips).toEqual(
      moved.clips,
    )
    const split = applyVideoProjectCommand(bound, {
      type: 'splitClip',
      clipId: voiceClip.id,
      timelineOffset: 0.5,
    }).project
    expect(split.narrationBindings).toEqual([])
    expect(() => applyVideoProjectCommand(split, command)).toThrow(/合成旁白/)
    expect(() =>
      applyVideoProjectCommand(base, {
        type: 'setNarrationBinding',
        binding: { ...binding, clipId: clip.id, assetId: clip.assetId },
      }),
    ).toThrow(/合成旁白/)

    // FL-05: multi-cue subtitleIds shift together on retime and survive partial cue deletion cleanly
    const multiBase = structuredClone(base)
    multiBase.subtitles = [
      { id: 'c-1', start: 1, end: 1.5, text: '第一句。' },
      { id: 'c-2', start: 1.5, end: 2.0, text: '第二句。' },
    ]
    const multiBound = applyVideoProjectCommand(multiBase, {
      type: 'setNarrationBinding',
      binding: {
        segmentId: 'seg-multi',
        scriptText: '第一句。第二句。',
        assetId: 'speech',
        clipId: 'voice-line',
        subtitleId: 'c-1',
        subtitleIds: ['c-1', 'c-2'],
        voiceParams: {
          provider: 'macos-say',
          voice: 'Tingting',
          rate: 1.12,
        },
      },
    }).project
    const shiftedMulti = applyVideoProjectCommand(multiBound, {
      type: 'retimeNarrationSegment',
      segmentId: 'seg-multi',
      offset: 0.5,
    }).project
    expect(shiftedMulti.subtitles.map((c) => [c.start, c.end])).toEqual([
      [1.5, 2.0],
      [2.0, 2.5],
    ])
    // Deleting primary subtitle promotes surviving cue cleanly without dangling reference
    const prunedPrimary = applyVideoProjectCommand(shiftedMulti, {
      type: 'deleteSubtitle',
      subtitleId: 'c-1',
    }).project
    expect(prunedPrimary.narrationBindings).toHaveLength(1)
    expect(prunedPrimary.narrationBindings![0]!.subtitleId).toBe('c-2')
    expect(prunedPrimary.narrationBindings![0]!.subtitleIds).toEqual(['c-2'])
    // Deleting the last surviving subtitle removes the binding cleanly
    const prunedAll = applyVideoProjectCommand(prunedPrimary, {
      type: 'deleteSubtitle',
      subtitleId: 'c-2',
    }).project
    expect(prunedAll.narrationBindings).toEqual([])
  })

  it('patches sound metadata on one clip and preserves unspecified values in both edit paths', () => {
    const before = project([
      { ...clip, audioUsage: { role: 'dialogue', speaker: '甲' } },
    ])
    const command = {
      type: 'updateClip',
      clipId: clip.id,
      audioUsage: { speaker: '乙' },
    } as const
    const patched = applyVideoProjectCommand(before, command).project
    expect(patched.clips[0]!.audioUsage).toEqual({
      role: 'dialogue',
      speaker: '乙',
    })
    expect(applyDraftCommands(before, [command]).project.clips).toEqual(
      patched.clips,
    )
    const noRole = applyVideoProjectCommand(patched, {
      ...command,
      audioUsage: { role: null },
    }).project
    expect(noRole.clips[0]!.audioUsage).toEqual({ speaker: '乙' })
    expect(
      applyVideoProjectCommand(noRole, { ...command, audioUsage: null }).project
        .clips[0]!.audioUsage,
    ).toBeUndefined()
    expect(before.clips[0]!.audioUsage?.speaker).toBe('甲')
  })

  it('rejects an audio role on silent media and an action outside the visible motion', () => {
    const silent = project()
    silent.assets = [{ ...video, hasAudio: false }]
    const command = {
      type: 'updateClip',
      clipId: clip.id,
      audioUsage: { role: 'soundEffect' },
    } as const
    expect(() => applyVideoProjectCommand(silent, command)).toThrow('没有声音')
    expect(() =>
      applyVideoProjectCommand(project(), {
        ...command,
        audioUsage: {
          role: 'soundEffect',
          action: { motionSceneId: 'absent', objectId: 'door', markerFrame: 1 },
        },
      }),
    ).toThrow('可见范围')
  })

  it('adds a full-length video and a three-second image to the main track', () => {
    const create = ids()
    const withVideo = applyVideoProjectCommand(
      project([]),
      { type: 'addClip', assetId: video.id },
      create,
    )
    expect(withVideo.project.clips[0]).toMatchObject({
      id: 'generated-1',
      trackId: 'main',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 12,
      speed: 1,
    })
    const withImage = applyVideoProjectCommand(
      withVideo.project,
      { type: 'addClip', assetId: image.id },
      create,
    )
    expect(withImage.project.clips[1]).toMatchObject({
      id: 'generated-2',
      trackId: 'main',
      timelineStart: 12,
      sourceIn: 0,
      sourceOut: 3,
      speed: 1,
      volume: 1,
    })
    expect(withImage.selectedClipId).toBe('generated-2')
  })

  it.each([
    // Both edges are within the snap tolerance, but only one preserves the join.
    { left: 1.533333, right: 235 / 60, start: 92 / 60, duration: 2.383333 },
    { left: 1.123333, right: 3.0166669, start: 1.1233331, duration: 1.8933335 },
    // Snapping either way would expose a frame at the other end.
    { left: 0.999, right: 3.001, start: 1, duration: 2.0005 },
    // The far end is outside the snap window but already continuous in frames.
    { left: 0.999, right: 3.006, start: 1, duration: 2.0005 },
    { left: 0.994, right: 3.001, start: 1, duration: 2.0005 },
  ])(
    'keeps both picture joins between $left and $right in either storage order on add and move',
    ({ left, right, start, duration }) => {
      const a = { ...clip, speed: 1, sourceIn: 0, sourceOut: left }
      const b = { ...a, id: 'right', timelineStart: right, sourceOut: 1 }
      const middle = {
        ...a,
        id: 'middle',
        timelineStart: 6,
        sourceOut: duration,
      }
      const starts = new Set<number>()
      for (const neighbors of [
        [a, b],
        [b, a],
      ]) {
        const add = applyVideoProjectCommand(
          project(neighbors),
          {
            type: 'addClip',
            assetId: video.id,
            timelineStart: start,
            sourceOut: duration,
          },
          ids(),
          60,
        )
        const move = applyVideoProjectCommand(
          project([...neighbors, middle]),
          {
            type: 'moveClip',
            clipId: middle.id,
            trackId: main.id,
            timelineStart: start,
          },
          ids(),
          60,
        )
        for (const result of [add, move]) {
          const placed = result.project.clips.find(
            (c) => c.id === result.selectedClipId,
          )!
          const t = placed.timelineStart
          starts.add(t)
          expect(
            outputFrameRange(t, t + clipTimelineDuration(placed), 60),
          ).toEqual(outputFrameRange(left, right, 60))
        }
      }
      expect(starts.size).toBe(1)
    },
  )

  it('keeps intentional gaps and chooses the closest equally continuous picture join', () => {
    const left = { ...clip, speed: 1, sourceIn: 0, sourceOut: 1.101 }
    const right = { ...left, id: 'right', timelineStart: 3.104 }
    const add = (timelineStart: number, sourceOut: number) =>
      applyVideoProjectCommand(project([left, right]), {
        type: 'addClip',
        assetId: video.id,
        timelineStart,
        sourceOut,
      }).project.clips.at(-1)!.timelineStart
    expect(add(1.103, 2)).toBeCloseTo(1.104, 9)
    expect(add(1.101, 2)).toBe(1.101)
    expect(add(1.15, 1.9)).toBe(1.15)
  })

  it('keeps the original audio snap even when the other end is closer', () => {
    const audio = { ...overlay, kind: 'audio' as const }
    const left = {
      ...clip,
      trackId: audio.id,
      speed: 1,
      sourceIn: 0,
      sourceOut: 1.101,
    }
    const right = { ...left, id: 'right', timelineStart: 3.104 }
    const draft = project([left, right], [main, audio])
    draft.assets = [{ ...video, kind: 'audio' }]
    const result = applyVideoProjectCommand(draft, {
      type: 'addClip',
      assetId: video.id,
      trackId: audio.id,
      timelineStart: 1.103,
      sourceOut: 2,
    })
    expect(result.project.clips.at(-1)!.timelineStart).toBe(left.sourceOut)
  })

  it('finds compatible free room for the full inserted interval, never underneath the requested visual track', () => {
    const command = {
      type: 'addClip',
      placement: 'available',
      assetId: image.id,
      timelineStart: 2,
      trackId: main.id,
    } as const
    const base = project([clip], [main, overlay])
    const reused = applyVideoProjectCommand(base, command, ids()).project
    expect(reused.tracks).toHaveLength(2)
    expect(reused.clips.at(-1)).toMatchObject({
      trackId: overlay.id,
      timelineStart: 2,
    })
    const upperOccupied = project(
      [{ ...clip, trackId: overlay.id, timelineStart: 4 }],
      [main, overlay],
    )
    const stacked = applyVideoProjectCommand(
      upperOccupied,
      { ...command, trackId: overlay.id },
      ids(),
    ).project
    expect(stacked.tracks).toHaveLength(3)
    expect(stacked.clips.at(-1)).toMatchObject({
      trackId: stacked.tracks[2]!.id,
      timelineStart: 2,
    })
    expect(upperOccupied.tracks).toHaveLength(2)
    const atBoundary = applyVideoProjectCommand(
      base,
      { ...command, timelineStart: 4 },
      ids(),
    ).project
    expect(atBoundary.clips.at(-1)?.trackId).toBe(main.id)
    const full = project(
      [clip],
      [
        main,
        ...Array.from({ length: 7 }, (_, i) => ({
          kind: 'audio' as const,
          name: '声音',
          id: 'audio-' + i,
          index: i + 1,
        })),
      ],
    )
    expect(() => applyVideoProjectCommand(full, command)).toThrow('8 条媒体轨')
    expect(full.clips).toHaveLength(1)
  })

  it('places audio dropped over a picture into an audio track, creating a second one on overlap', () => {
    const base = project()
    base.assets.push({ ...video, kind: 'audio', id: 'music' })
    const command = {
      type: 'addClip',
      placement: 'available',
      assetId: 'music',
      timelineStart: 1,
      trackId: main.id,
    } as const
    const create = ids()
    const first = applyVideoProjectCommand(base, command, create).project
    const second = applyVideoProjectCommand(first, command, create).project
    expect(second.tracks.map((t) => t.kind)).toEqual([
      'video',
      'audio',
      'audio',
    ])
    expect(second.clips.map((c) => c.timelineStart)).toEqual([0, 1, 1])
    expect(new Set(second.clips.map((c) => c.trackId)).size).toBe(3)
  })

  it('adds a clip at an explicit track and time and rejects overlaps', () => {
    const created = applyVideoProjectCommand(
      project([clip], [main, overlay]),
      {
        type: 'addClip',
        assetId: image.id,
        trackId: 'track-1',
        timelineStart: 2,
      },
      ids(),
    )
    const added = created.project.clips[1]!
    expect(added).toMatchObject({ trackId: 'track-1', timelineStart: 2 })
    expect(() =>
      applyVideoProjectCommand(created.project, {
        type: 'addClip',
        assetId: image.id,
        trackId: 'track-1',
        timelineStart: 3,
      }),
    ).toThrow(/不能重叠/)
  })

  it('requires video metadata before adding a clip', () => {
    const draft = project([])
    draft.assets[0] = { ...video, duration: null }
    expect(() =>
      applyVideoProjectCommand(draft, { type: 'addClip', assetId: video.id }),
    ).toThrow(/时长/)
  })

  it('trims the right edge in place and the left edge with a fixed end', () => {
    const right = applyVideoProjectCommand(project(), {
      type: 'trimClip',
      clipId: clip.id,
      sourceOut: 8,
      edge: 'right',
    })
    expect(right.project.clips[0]).toMatchObject({
      sourceIn: 1,
      sourceOut: 8,
      timelineStart: 0,
    })
    const left = applyVideoProjectCommand(project(), {
      type: 'trimClip',
      clipId: clip.id,
      sourceIn: 2,
      sourceOut: 9,
      edge: 'left',
    })
    expect(left.project.clips[0]).toMatchObject({
      sourceIn: 2,
      timelineStart: 0.5,
    })
    expect(
      left.project.clips[0]!.timelineStart +
        clipTimelineDuration(left.project.clips[0]!),
    ).toBe(4)
    expect(() =>
      applyVideoProjectCommand(project(), {
        type: 'trimClip',
        clipId: clip.id,
        sourceIn: 8.95,
        sourceOut: 9,
      }),
    ).toThrow(/0.1/)
    expect(() =>
      applyVideoProjectCommand(project(), {
        type: 'trimClip',
        clipId: clip.id,
        sourceOut: 13,
      }),
    ).toThrow(/素材/)
  })

  it('does not trim a clip over its same-track neighbour', () => {
    const neighbour: VideoClip = {
      ...clip,
      id: 'clip-b',
      timelineStart: 4,
      sourceIn: 0,
      sourceOut: 2,
      speed: 1,
    }
    expect(() =>
      applyVideoProjectCommand(project([clip, neighbour]), {
        type: 'trimClip',
        clipId: clip.id,
        sourceOut: 10,
        edge: 'right',
      }),
    ).toThrow(/不能重叠/)
  })

  it('moves a clip across tracks without changing source ranges', () => {
    const moved = applyVideoProjectCommand(project([clip], [main, overlay]), {
      type: 'moveClip',
      clipId: clip.id,
      trackId: 'track-1',
      timelineStart: 2,
    })
    expect(moved.project.clips[0]).toMatchObject({
      trackId: 'track-1',
      timelineStart: 2,
      sourceIn: 1,
      sourceOut: 9,
    })
    expect(() =>
      applyVideoProjectCommand(project([clip], [main, overlay]), {
        type: 'moveClip',
        clipId: clip.id,
        trackId: 'track-1',
        timelineStart: -1,
      }),
    ).toThrow()
  })

  it('splits at timeline time and gives the right half a new start', () => {
    const result = applyVideoProjectCommand(
      project(),
      { type: 'splitClip', clipId: clip.id, timelineOffset: 2 },
      ids('split'),
    )
    expect(result.project.clips).toHaveLength(2)
    expect(result.project.clips[0]).toMatchObject({ sourceIn: 1, sourceOut: 5 })
    expect(result.project.clips[1]).toMatchObject({
      timelineStart: 2,
      sourceIn: 5,
      sourceOut: 9,
      speed: 2,
      volume: 0.8,
    })
    expect(result.selectedClipId).toBe('split-1')
  })

  it('rejects a split outside the clip or too close to an edge', () => {
    for (const timelineOffset of [0, 4, 0.01]) {
      expect(() =>
        applyVideoProjectCommand(project(), {
          type: 'splitClip',
          clipId: clip.id,
          timelineOffset,
        }),
      ).toThrow()
    }
  })

  it('deletes just the selected clip and leaves later clips and subtitles at their authored times', () => {
    const second: VideoClip = {
      ...clip,
      id: 'clip-b',
      timelineStart: 4,
      sourceIn: 0,
      sourceOut: 2,
      speed: 1,
    }
    const third: VideoClip = {
      ...second,
      id: 'clip-c',
      timelineStart: 6,
    }
    const other: VideoClip = {
      ...second,
      id: 'clip-other',
      trackId: 'track-1',
      timelineStart: 4,
    }
    const result = applyVideoProjectCommand(
      project(
        [clip, second, third, other],
        [main, overlay],
        [{ id: 'caption', start: 6, end: 7, text: '第三段' }],
      ),
      { type: 'deleteClip', clipId: second.id },
    )
    expect(result.project.clips.map((item) => item.id)).toEqual([
      'clip-a',
      'clip-c',
      'clip-other',
    ])
    expect(
      result.project.clips.find((item) => item.id === 'clip-c')?.timelineStart,
    ).toBe(6)
    expect(timelineClipAt(result.project, 5, undefined)?.clip.id).toBe(other.id)
    expect(result.project.subtitles[0]?.start).toBe(6)
    expect(
      result.project.clips.find((item) => item.id === 'clip-other')
        ?.timelineStart,
    ).toBe(4)
    expect(result.selectedClipId).toBe('clip-c')
    expect(timelineLayout(result.project).totalDuration).toBe(8)
  })

  it('ripples a timeline range across video, image and independent audio tracks', () => {
    const audio = {
      ...video,
      id: 'audio',
      kind: 'audio' as const,
      width: null,
      height: null,
    }
    const audioTrack: VideoTrack = {
      id: 'sound',
      name: '声音',
      index: 2,
      kind: 'audio',
    }
    const faded = { ...clip, fadeIn: 0.2, fadeOut: 0.3 }
    const still: VideoClip = {
      ...faded,
      id: 'still',
      trackId: overlay.id,
      assetId: image.id,
      timelineStart: 2,
      sourceIn: 0,
      sourceOut: 2.5,
      speed: 1,
    }
    const original = project(
      [
        faded,
        { ...faded, id: 'tail', timelineStart: 4 },
        { ...still, id: 'lead', timelineStart: 0, sourceOut: 1 },
        { ...still, id: 'inside', timelineStart: 1.25, sourceOut: 0.5 },
        still,
        {
          ...faded,
          id: 'narration',
          trackId: audioTrack.id,
          assetId: audio.id,
          timelineStart: 0.5,
          sourceIn: 2,
          sourceOut: 3,
          speed: 0.5,
        },
      ],
      [main, overlay, audioTrack],
    )
    original.assets.push(audio)
    const before = structuredClone(original)

    const result = applyVideoProjectCommand(
      original,
      { type: 'rippleDeleteRange', start: 1, end: 3 },
      ids('split'),
    )

    expect(result.project.clips).toEqual([
      { ...clip, fadeIn: 0.2, sourceOut: 3 },
      { ...clip, id: 'split-1', fadeOut: 0.3, timelineStart: 1, sourceIn: 7 },
      { ...faded, id: 'tail', timelineStart: 2 },
      { ...still, id: 'lead', timelineStart: 0, sourceOut: 1 },
      {
        ...clip,
        id: still.id,
        trackId: overlay.id,
        assetId: image.id,
        timelineStart: 1,
        sourceIn: 0,
        sourceOut: 1.5,
        speed: 1,
        fadeOut: 0.3,
      },
      {
        ...clip,
        id: 'narration',
        trackId: audioTrack.id,
        assetId: audio.id,
        timelineStart: 0.5,
        sourceIn: 2,
        sourceOut: 2.25,
        speed: 0.5,
        fadeIn: 0.2,
      },
    ])
    expect(timelineLayout(result.project).totalDuration).toBe(6)
    expect(original).toEqual(before)
  })

  it('preserves cues at the cut bounds and identifies intersecting cues for regeneration', () => {
    const original = project(
      [{ ...clip, sourceOut: 11 }],
      [main],
      [
        { id: 'before', start: 0.25, end: 0.5, text: '保留前' },
        { id: 'left', start: 0.5, end: 1.5, text: '部分删除' },
        { id: 'inside', start: 1.5, end: 2, text: '全部删除' },
        { id: 'right', start: 2.5, end: 3.5, text: '部分删除' },
        { id: 'after', start: 3.5, end: 4, text: '保留后' },
      ],
    )

    const result = applyVideoProjectCommand(original, {
      type: 'rippleDeleteRange',
      start: 1,
      end: 3,
    })

    expect(result.project.subtitles).toEqual([
      { id: 'before', start: 0.25, end: 0.5, text: '保留前' },
      { id: 'after', start: 1.5, end: 2, text: '保留后' },
    ])
    expect(result.removedSubtitleIds).toEqual(['left', 'inside', 'right'])
    expect(result.retimeSubtitles).toEqual([
      { start: 0.5, end: 1 },
      { start: 1, end: 1.5 },
    ])

    const touching = project(
      [clip],
      [main],
      [
        { id: 'ends-at-cut', start: 0.5, end: 1, text: '保留' },
        { id: 'starts-at-cut-end', start: 3, end: 3.5, text: '也保留' },
      ],
    )
    const boundary = applyVideoProjectCommand(touching, {
      type: 'rippleDeleteRange',
      start: 1,
      end: 3,
    })
    expect(boundary.project.subtitles).toEqual([
      { id: 'ends-at-cut', start: 0.5, end: 1, text: '保留' },
      { id: 'starts-at-cut-end', start: 1, end: 1.5, text: '也保留' },
    ])
    expect(boundary.removedSubtitleIds).toEqual([])
  })

  it('retimes the surviving portions of annotations through the seam', () => {
    const original = project()
    const box = {
      kind: 'box' as const,
      x: 0.1,
      y: 0.2,
      width: 0.3,
      height: 0.4,
      color: '#ffcc00',
    }
    original.annotations = [
      { ...box, id: 'spans', start: 0.25, end: 3.75 },
      { ...box, id: 'left', start: 0.5, end: 1.5 },
      { ...box, id: 'inside', start: 1, end: 3 },
      { ...box, id: 'right', start: 2.5, end: 3.5 },
      { ...box, id: 'after', start: 3.5, end: 4 },
    ]
    const result = applyVideoProjectCommand(original, {
      type: 'rippleDeleteRange',
      start: 1,
      end: 3,
    })
    expect(result.project.annotations).toEqual([
      { ...box, id: 'spans', start: 0.25, end: 1.75 },
      { ...box, id: 'left', start: 0.5, end: 1 },
      { ...box, id: 'right', start: 1, end: 1.5 },
      { ...box, id: 'after', start: 1.5, end: 2 },
    ])
  })

  it.each([
    [-1, 2],
    [2, 2],
    [2, 1],
    [2, 5],
    [Number.NaN, 2],
    [2, Number.POSITIVE_INFINITY],
  ])(
    'rejects a malformed ripple range %s–%s without mutating the project',
    (start, end) => {
      const original = project()
      const before = structuredClone(original)
      expect(() =>
        applyVideoProjectCommand(original, {
          type: 'rippleDeleteRange',
          start,
          end,
        }),
      ).toThrow(expect.objectContaining({ code: 'invalid_edit' }))
      expect(original).toEqual(before)
    },
  )

  it('drops only the slow-track sliver and keeps the requested ripple and original source identity', () => {
    const original = project(
      [clip, { ...clip, id: 'slow', trackId: overlay.id, speed: 0.25 }],
      [main, overlay],
    )
    const before = structuredClone(original)
    const cut = applyVideoProjectCommand(
      original,
      {
        type: 'rippleDeleteRange',
        start: 0.25,
        end: 3,
      },
      ids('right'),
    )
    expect(cut.removedTimelineRanges).toEqual([{ start: 0.25, end: 3 }])
    expect(
      cut.project.clips.map((c) => [
        c.id,
        c.timelineStart,
        c.sourceIn,
        c.sourceOut,
      ]),
    ).toEqual([
      [clip.id, 0, 1, 1.5],
      ['right-1', 0.25, 7, 9],
      ['slow', 0.25, 1.75, 9],
    ])
    expect(original).toEqual(before)
  })

  it('keeps a 0.1-second source fragment at 4x only when its output time covers a frame', () => {
    const fast = { ...clip, speed: 4 }
    const original = project([fast])
    const split = {
      type: 'splitClip',
      clipId: clip.id,
      timelineOffset: 0.025,
    } as const
    for (const fps of [24, 25, 30]) {
      expect(() =>
        applyVideoProjectCommand(original, split, ids(), fps),
      ).toThrow(`${fps} fps`)
      const boundary = applyVideoProjectCommand(
        original,
        { ...split, timelineOffset: 1 / fps },
        ids(),
        fps,
      )
      expect(clipTimelineDuration(boundary.project.clips[0]!)).toBeCloseTo(
        1 / fps,
        12,
      )
    }
    for (const fps of [50, 60]) {
      const kept = applyDraftCommands(original, [split], undefined, fps)
      expect(clipTimelineDuration(kept.project.clips[0]!)).toBeCloseTo(
        0.025,
        12,
      )
    }
    const audio = { ...video, id: 'voice', kind: 'audio' as const }
    const audioTrack = { ...overlay, kind: 'audio' as const }
    const sound = project(
      [{ ...fast, assetId: audio.id, trackId: audioTrack.id }],
      [main, audioTrack],
    )
    sound.assets.push(audio)
    expect(
      applyVideoProjectCommand(sound, split, ids(), 24).project.clips,
    ).toHaveLength(2)
  })

  it('retains the right source and caption mapping when a source cut removes a sub-frame overlay remnant', () => {
    const source = { ...clip, sourceIn: 0, sourceOut: 4, speed: 1 }
    const fast = {
      ...clip,
      id: 'top',
      assetId: 'second-video',
      trackId: overlay.id,
      timelineStart: 0.975,
      speed: 4,
    }
    const original = project(
      [source, fast],
      [main, overlay],
      [
        { id: 'intersects', start: 0.8, end: 1.5, text: '剪口' },
        { id: 'after', start: 2.2, end: 2.7, text: '后段' },
      ],
    )
    original.assets.push({ ...video, id: fast.assetId })
    const command = {
      type: 'cutSourceRanges',
      assetId: source.assetId,
      ranges: [{ start: 1, end: 2 }],
      guardSeconds: 0,
    } as const
    const cut = applyVideoProjectCommand(
      original,
      { ...command, ranges: [...command.ranges] },
      ids('right'),
      24,
    )
    expect(cut.project.clips.filter((c) => c.trackId === overlay.id)).toEqual([
      {
        ...fast,
        timelineStart: 1,
        sourceIn: fast.sourceIn + (2 - fast.timelineStart) * 4,
      },
    ])
    expect(cut.removedSubtitleIds).toEqual(['intersects'])
    expect(cut.retimeSubtitles).toEqual([{ start: 0.8, end: 1 }])
    expect(cut.project.subtitles[0]!.start).toBeCloseTo(1.2)
    const highFps = applyVideoProjectCommand(
      original,
      { ...command, ranges: [...command.ranges] },
      ids('right'),
      60,
    )
    expect(
      highFps.project.clips.filter((c) => c.trackId === overlay.id),
    ).toHaveLength(2)
  })

  it('closes a timeline gap even when the cut contains no clips', () => {
    const original = project([
      clip,
      { ...clip, id: 'after-gap', timelineStart: 6 },
    ])

    const result = applyVideoProjectCommand(original, {
      type: 'rippleDeleteRange',
      start: 4,
      end: 6,
    })

    expect(result.project.clips).toEqual([
      clip,
      { ...clip, id: 'after-gap', timelineStart: 4 },
    ])
  })

  it('cutSourceRanges atomically removes multiple source intervals, absorbs slivers, applies micro-fades and retimes subtitles', () => {
    const clip = {
      id: 'c1',
      trackId: main.id,
      assetId: video.id,
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 10,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
    const original = project(
      [clip],
      [main],
      [
        { id: 's1', start: 0, end: 1.5, text: '开头' },
        { id: 's2', start: 2, end: 3.5, text: '卡壳' },
        { id: 's3', start: 8, end: 9.5, text: '结尾' },
      ],
    )
    // Includes a near-edge cut (0.04..1.0 leaving a <0.1s sliver) + middle cut (2.0..3.5) + late cut (6.0..7.5)
    const cut = applyVideoProjectCommand(
      original,
      {
        type: 'cutSourceRanges',
        assetId: video.id,
        ranges: [
          { start: 0.04, end: 1.0 },
          { start: 2.0, end: 3.5 },
          { start: 6.0, end: 7.5 },
        ],
        guardSeconds: 0.02,
        fadeSeconds: 0.02,
      },
      ids('part'),
    )
    expect(cut.project.clips.length).toBe(3)
    // Near-edge sliver was absorbed cleanly so first kept clip starts right after 1.0 - guard
    expect(cut.project.clips[0]!.timelineStart).toBe(0)
    expect(cut.project.clips[0]!.sourceIn).toBeCloseTo(0.98, 2)
    // Internal splice edges received micro-fades to prevent audio pops
    expect(cut.project.clips[0]!.fadeOut).toBeCloseTo(0.02, 3)
    expect(cut.project.clips[1]!.fadeIn).toBeCloseTo(0.02, 3)
    expect(cut.project.clips[1]!.fadeOut).toBeCloseTo(0.02, 3)
    expect(cut.project.clips[2]!.fadeIn).toBeCloseTo(0.02, 3)
    // Total duration reduced by ~3.9s cleanly without throwing invalid_edit
    const total = cut.project.clips.reduce(
      (sum, c) => sum + (c.sourceOut - c.sourceIn) / c.speed,
      0,
    )
    expect(total).toBeCloseTo(6.1, 1)
    // Surviving tail subtitle shifted left consistently
    const tailSub = cut.project.subtitles.find((s) => s.text === '结尾')
    expect(tailSub).toBeDefined()
    expect(tailSub!.start).toBeLessThan(5)
  })

  it('maps a reused source on every track before unioning overlapping ripples', () => {
    const background = { ...clip, sourceIn: 0, sourceOut: 12, speed: 1 }
    const foreground = {
      ...clip,
      id: 'foreground',
      trackId: overlay.id,
      timelineStart: 1,
      sourceIn: 6,
      sourceOut: 12,
      speed: 2,
    }
    const pictureInPicture = { ...overlay, id: 'pip', index: 2 }
    const duplicate = {
      ...foreground,
      id: 'duplicate',
      trackId: pictureInPicture.id,
      timelineStart: 1.25,
    }
    const original = project(
      [background, foreground, duplicate],
      [main, overlay, pictureInPicture],
      [
        { id: 'early', start: 2.6, end: 2.8, text: '第一次' },
        { id: 'late', start: 8.25, end: 8.5, text: '第二次' },
      ],
    )
    const result = applyVideoProjectCommand(original, {
      type: 'cutSourceRanges',
      assetId: video.id,
      ranges: [{ start: 8, end: 9 }],
      guardSeconds: 0,
    })
    // One occurrence at 8..9, overlapping 2x occurrences at 2..2.5 and 2.25..2.75.
    expect(
      result.project.clips
        .filter((c) => c.trackId === main.id)
        .map((c) => [c.sourceIn, c.sourceOut]),
    ).toEqual([
      [0, 2],
      [2.75, 8],
      [9, 12],
    ])
    expect(result.project.subtitles).toEqual([])
    expect(timelineLayout(result.project).totalDuration).toBe(10.25)
  })

  it('maps previously reported caption repairs through all source cuts in one staged batch', () => {
    const original = project(
      [{ ...clip, sourceIn: 0, sourceOut: 12, speed: 1 }],
      [main],
      [{ id: 'repair', start: 7, end: 10, text: '待修剪' }],
    )
    const batch = applyDraftCommands(original, [
      { type: 'rippleDeleteRange', start: 8, end: 9 },
      {
        type: 'cutSourceRanges',
        assetId: video.id,
        ranges: [
          { start: 1, end: 2 },
          { start: 4, end: 5 },
        ],
        guardSeconds: 0,
      },
    ])
    expect(batch.retimeSubtitles).toEqual([{ start: 5, end: 7 }])
  })

  it('retains the full source mapping for a short valid cut at 4x speed', () => {
    const fast = { ...clip, sourceIn: 0, sourceOut: 12, speed: 4 }
    const result = applyVideoProjectCommand(project([fast]), {
      type: 'cutSourceRanges',
      assetId: video.id,
      ranges: [{ start: 4, end: 4.03125 }],
      guardSeconds: 0,
    })
    expect(result.project.clips.map((c) => [c.sourceIn, c.sourceOut])).toEqual([
      [0, 4],
      [4.03125, 12],
    ])
  })

  it('preserves a legal fast fragment between nearby cuts on different tracks', () => {
    const fast = { ...clip, sourceIn: 0, sourceOut: 12, speed: 2 }
    const other = {
      ...fast,
      id: 'other',
      trackId: overlay.id,
      timelineStart: 0.5625,
    }
    const result = applyVideoProjectCommand(
      project([fast, other], [main, overlay]),
      {
        type: 'cutSourceRanges',
        assetId: video.id,
        ranges: [{ start: 4, end: 5 }],
        guardSeconds: 0,
      },
    )
    expect(
      result.project.clips
        .filter((c) => c.trackId === main.id)
        .map((c) => [c.sourceIn, c.sourceOut]),
    ).toEqual([
      [0, 4],
      [5, 5.125],
      [6.125, 12],
    ])
  })

  it('adds an overlay track and refuses to remove a non-empty or main track', () => {
    const added = applyVideoProjectCommand(
      project(),
      { type: 'addTrack' },
      ids('track'),
    )
    expect(added.project.tracks.map((track) => track.index)).toEqual([0, 1])
    expect(added.project.tracks[1]?.name).toBe('叠加 1')
    const withClip = applyVideoProjectCommand(added.project, {
      type: 'addClip',
      assetId: image.id,
      trackId: 'track-1',
      timelineStart: 0,
    })
    expect(() =>
      applyVideoProjectCommand(withClip.project, {
        type: 'removeTrack',
        trackId: 'track-1',
      }),
    ).toThrow(/片段/)
    expect(() =>
      applyVideoProjectCommand(project(), {
        type: 'removeTrack',
        trackId: 'main',
      }),
    ).toThrow(/主画面/)
    const empty = { ...added.project, clips: [] }
    const removed = applyVideoProjectCommand(empty, {
      type: 'removeTrack',
      trackId: 'track-1',
    })
    expect(removed.project.tracks).toHaveLength(1)
  })

  it('adds, updates, replaces and deletes subtitles in time order', () => {
    const create = ids('sub')
    const added = applyVideoProjectCommand(
      project([], [main], []),
      { type: 'addSubtitle', start: 3, end: 5, text: '第二句' },
      create,
    )
    expect(added.project.subtitles).toHaveLength(1)
    expect(added.selectedSubtitleId).toBe('sub-1')
    const earlier = applyVideoProjectCommand(
      added.project,
      { type: 'addSubtitle', start: 1, end: 2, text: '第一句' },
      create,
    )
    expect(earlier.project.subtitles.map((cue) => cue.text)).toEqual([
      '第一句',
      '第二句',
    ])
    expect(() =>
      applyVideoProjectCommand(earlier.project, {
        type: 'addSubtitle',
        start: 1.5,
        end: 2.5,
        text: '重叠',
      }),
    ).toThrow(/重叠/)
    const updated = applyVideoProjectCommand(earlier.project, {
      type: 'updateSubtitle',
      subtitleId: 'sub-1',
      text: '改过的第二句',
      start: 4,
      end: 6,
    })
    expect(updated.project.subtitles[1]).toMatchObject({
      text: '改过的第二句',
      start: 4,
      end: 6,
    })
    const replaced = applyVideoProjectCommand(
      updated.project,
      {
        type: 'replaceSubtitles',
        cues: [
          { start: 0, end: 1, text: 'A' },
          { start: 2, end: 3, text: 'B' },
        ],
      },
      create,
    )
    expect(replaced.project.subtitles.map((cue) => cue.text)).toEqual([
      'A',
      'B',
    ])
    const deleted = applyVideoProjectCommand(replaced.project, {
      type: 'deleteSubtitle',
      subtitleId: replaced.project.subtitles[0]!.id,
    })
    expect(deleted.project.subtitles).toHaveLength(1)
  })

  it('updates speed, audio, and transform with bounded values', () => {
    const result = applyVideoProjectCommand(project(), {
      type: 'updateClip',
      clipId: clip.id,
      speed: 1,
      volume: 0.25,
      muted: true,
      transform: { scale: 1.4, x: 12, y: -8 },
    })
    expect(result.project.clips[0]).toMatchObject({
      speed: 1,
      volume: 0.25,
      muted: true,
      transform: { scale: 1.4, x: 12, y: -8 },
    })
    expect(clipTimelineDuration(result.project.clips[0]!)).toBe(8)
    const moved = applyVideoProjectCommand(result.project, {
      type: 'updateClip',
      clipId: clip.id,
      transform: { y: 3 },
    })
    expect(moved.project.clips[0]!.transform).toEqual({
      scale: 1.4,
      x: 12,
      y: 3,
    })
    expect(result.project.clips[0]!.transform.y).toBe(-8)
  })

  it('does not give an image speed controls', () => {
    const imageClip: VideoClip = {
      ...clip,
      id: 'image-clip',
      trackId: 'main',
      assetId: image.id,
      sourceIn: 0,
      sourceOut: 3,
      speed: 1,
    }
    expect(() =>
      applyVideoProjectCommand(project([imageClip]), {
        type: 'updateClip',
        clipId: imageClip.id,
        speed: 2,
      }),
    ).toThrow(/图片/)
  })

  it('updates the canvas fit and background', () => {
    const result = applyVideoProjectCommand(project(), {
      type: 'updateCanvas',
      fit: 'cover',
      background: '#112233',
    })
    expect(result.project.canvas).toEqual({
      fit: 'cover',
      background: '#112233',
    })
  })

  it('lays out tracks bottom-up, returns active clips and subtitle cues', () => {
    const second: VideoClip = {
      ...clip,
      id: 'clip-b',
      timelineStart: 4,
      sourceIn: 0,
      sourceOut: 2,
      speed: 1,
    }
    const top: VideoClip = {
      ...clip,
      id: 'clip-top',
      trackId: 'track-1',
      timelineStart: 1,
      sourceIn: 0,
      sourceOut: 2,
      speed: 1,
    }
    const cues: SubtitleCue[] = [
      { id: 'cue-1', start: 1, end: 2, text: '你好' },
    ]
    const layout = timelineLayout(
      project([clip, second, top], [main, overlay], cues),
    )
    expect(layout.tracks.map((item) => item.track.id)).toEqual([
      'main',
      'track-1',
    ])
    expect(layout.clips.map((item) => item.clipId)).toEqual([
      'clip-a',
      'clip-b',
      'clip-top',
    ])
    expect(layout.totalDuration).toBe(6)
    expect(
      timelineClipsAt(
        project([clip, second, top], [main, overlay], cues),
        1.5,
      ).map((hit) => hit.clip.id),
    ).toEqual(['clip-a', 'clip-top'])
    expect(
      timelineClipAt(project([clip, second, top], [main, overlay], cues), 1.5)
        ?.clip.id,
    ).toBe('clip-top')
    expect(subtitleCueAt({ subtitles: cues }, 1.4)?.text).toBe('你好')
  })
})

describe('command candidate integrity', () => {
  it('splits stills into independent image holds', () => {
    const added = applyVideoProjectCommand(
      project([]),
      { type: 'addClip', assetId: image.id },
      ids(),
    )
    const split = applyVideoProjectCommand(
      added.project,
      {
        type: 'splitClip',
        clipId: added.selectedClipId!,
        timelineOffset: 1,
      },
      ids('right'),
    )
    expect(
      split.project.clips.map((c) => [
        c.sourceIn,
        c.sourceOut,
        c.timelineStart,
      ]),
    ).toEqual([
      [0, 1, 0],
      [0, 2, 1],
    ])
  })

  it('rejects a retime across the next clip', () => {
    expect(() =>
      applyVideoProjectCommand(
        project([clip, { ...clip, id: 'b', timelineStart: 4 }]),
        {
          type: 'updateClip',
          clipId: clip.id,
          speed: 1,
        },
      ),
    ).toThrow(/重叠/)
  })

  it('enforces the same minimum source range when splitting slowed or sped-up clips', () => {
    expect(() =>
      applyVideoProjectCommand(project([{ ...clip, speed: 0.25 }]), {
        type: 'splitClip',
        clipId: clip.id,
        timelineOffset: 0.2,
      }),
    ).toThrow(/0.1/)
    expect(
      applyVideoProjectCommand(project(), {
        type: 'splitClip',
        clipId: clip.id,
        timelineOffset: 0.05,
      }).project.clips,
    ).toHaveLength(2)
  })
})

it('places an absolute excerpt before another clip and remaps main-track cues through removed footage', () => {
  const original = project(
    [{ ...clip, timelineStart: 3 }],
    [main],
    [{ id: 'cue', text: '完整说明', start: 0.25, end: 1.75 }],
  )
  const factory = ids()
  const added = applyVideoProjectCommand(
    original,
    {
      type: 'addClip',
      assetId: video.id,
      timelineStart: 0,
      sourceIn: 7,
      sourceOut: 9,
    },
    factory,
  )
  const result = applyVideoProjectCommand(
    added.project,
    {
      type: 'replaceClipRanges',
      clipId: added.selectedClipId!,
      ranges: [
        { sourceIn: 7.5, sourceOut: 8 },
        { sourceIn: 8.5, sourceOut: 9 },
      ],
    },
    factory,
  )
  expect(result.project.clips.map((c) => [c.id, c.timelineStart])).toEqual([
    ['clip-a', 2],
    ['generated-2', 0],
    ['generated-3', 0.5],
  ])
  expect(result.project.subtitles[0]).toMatchObject({ start: 0, end: 0.75 })
  expect(original.clips).toHaveLength(1)
})

it('creates an independent sound track for a narration asset and validates emphasis bounds', () => {
  const p = project()
  p.assets.push({
    ...video,
    id: 'narration',
    kind: 'audio',
    width: null,
    height: null,
  })
  const added = applyVideoProjectCommand(
    p,
    { type: 'addClip', assetId: 'narration', sourceIn: 4, sourceOut: 5 },
    ids(),
  )
  expect(added.project.tracks[1]?.kind).toBe('audio')
  expect(added.project.clips[1]?.timelineStart).toBe(0)
  const styled = applyVideoProjectCommand(added.project, {
    type: 'updateClip',
    clipId: added.selectedClipId!,
    volume: 0.5,
    fadeIn: 0.2,
    fadeOut: 0.1,
  })
  expect(styled.project.clips[1]).toMatchObject({
    volume: 0.5,
    fadeIn: 0.2,
    fadeOut: 0.1,
  })
  expect(() =>
    applyVideoProjectCommand(p, {
      type: 'addAnnotation',
      annotation: {
        kind: 'box',
        x: 0.85,
        y: 0,
        width: 0.2,
        height: 0.2,
        start: 0,
        end: 1,
        color: '#ffcc00',
      },
    }),
  ).toThrow()
})

it('validates motion scene asset references against project assets', () => {
  // Dangling motion scene asset reference must fail validation
  const badMotion = project()
  badMotion.motionScenes = [
    {
      id: 'ms-bad-asset',
      name: 'Bad Asset Scene',
      startFrame: 0,
      durationFrames: 30,
      sourceInFrame: 0,
      version: 1,
      mode: 'stage',
      story: 'test scene',
      assets: [{ key: 'logo', assetId: 'non-existent-asset' }],
      objects: [
        {
          id: 'obj-1',
          name: 'Obj',
          html: '<div></div>',
          draw: '',
          bounds: { x: 0, y: 0, width: 100, height: 100 },
          markers: [],
        },
      ],
    },
  ]
  expect(() => assertValidVideoProject(badMotion)).toThrow(
    /动效引用了不存在的素材/,
  )
})

it('rebases across independent fields in one clip and detects ripple effects on a newly added cue', () => {
  const base = project()
  const concurrent = structuredClone(base)
  concurrent.clips[0]!.volume = 0.4
  expect(
    canReplayCommand(base, concurrent, {
      type: 'updateClip',
      clipId: clip.id,
      muted: true,
    }),
  ).toBe(true)
  expect(
    canReplayCommand(base, concurrent, {
      type: 'updateClip',
      clipId: clip.id,
      volume: 0.2,
    }),
  ).toBe(false)
  const withSubtitle = structuredClone(base)
  withSubtitle.subtitles = [
    { id: 'concurrent', start: 2, end: 3, text: '新增' },
  ]
  expect(
    canReplayCommand(base, withSubtitle, {
      type: 'rippleDeleteRange',
      start: 0.5,
      end: 1,
    }),
  ).toBe(false)
  expect(
    canReplayCommand(base, withSubtitle, {
      type: 'addSubtitle',
      start: 4,
      end: 5,
      text: '独立',
    }),
  ).toBe(true)
})

it('replaces only the approved whole take and remaps its bound cues in ordinary and precision edits', () => {
  const speechTrack: VideoTrack = {
    id: 'narration',
    kind: 'audio',
    index: 1,
    name: '旁白',
  }
  const voiceClip = {
    ...clip,
    id: 'line',
    trackId: speechTrack.id,
    assetId: 'old',
    timelineStart: 1,
    sourceIn: 0,
    sourceOut: 2,
    speed: 1,
  }
  const later = { ...voiceClip, id: 'later-clip', timelineStart: 3.1 }
  const base = project(
    [clip, voiceClip, later],
    [main, speechTrack],
    [
      { id: 'other', text: '上一句', start: 0, end: 0.95 },
      {
        id: 'first',
        text: '听',
        start: 1,
        end: 1.9,
        highlight: {
          color: '#ffaacc',
          words: [{ from: 0, to: 1, start: 0.6, end: 0.8 }],
        },
      },
      { id: 'last', text: '到了', start: 2, end: 3 },
    ],
  )
  const original: VideoAsset = {
    id: 'old',
    kind: 'audio',
    path: 'assets/old.wav',
    displayName: '原声',
    duration: 2,
    width: null,
    height: null,
    origin: {
      kind: 'generated',
      operation: 'synthesizeSpeech',
      provider: 'test',
      sha256: 'a'.repeat(64),
    },
    narrationTake: {
      text: '听，到了。',
      effectiveVoice: 'voice',
      timestampStatus: 'word_timestamps',
      wordTimestamps: [
        { text: '听', startSec: 0.04, endSec: 0.14 },
        { text: '到了', startSec: 1, endSec: 1.8 },
      ],
    },
  }
  const next: VideoAsset = {
    ...original,
    id: 'new',
    path: 'assets/new.wav',
    duration: 1.8,
    origin: {
      kind: 'generated',
      operation: 'synthesizeSpeech',
      provider: 'test',
      sha256: 'b'.repeat(64),
    },
    narrationTake: {
      ...original.narrationTake!,
      wordTimestamps: [
        { text: '听', startSec: 0.04, endSec: 0.14 },
        { text: '到了', startSec: 0.8, endSec: 1.6 },
      ],
      edit: {
        sourceAssetId: 'old',
        sourceSha256: 'a'.repeat(64),
        sampleRate: 48000,
        fadeFrames: 192,
        removedFrames: 9600,
        removals: [{ startSec: 0.2, endSec: 0.4 }],
      },
    },
  }
  base.assets.push(original, next)
  const bound = applyVideoProjectCommand(base, {
    type: 'setNarrationBinding',
    binding: {
      segmentId: 'one',
      scriptText: '听，到了。',
      assetId: 'old',
      clipId: 'line',
      subtitleId: 'first',
      subtitleIds: ['first', 'last'],
      voiceParams: { provider: 'test', voice: 'voice' },
    },
  }).project
  const swap = {
    type: 'replaceNarrationTake',
    segmentId: 'one',
    assetId: 'new',
  } as const
  const out = applyVideoProjectCommand(bound, swap).project
  expect(out.clips[1]).toEqual({ ...voiceClip, assetId: 'new', sourceOut: 1.8 })
  expect(out.clips[0]).toEqual(clip)
  expect(out.clips[2]).toEqual(later)
  expect(out.subtitles[0]).toEqual(base.subtitles[0])
  expect(out.subtitles[1]!.highlight?.words[0]!.start).toBeCloseTo(0.4)
  expect(out.subtitles[2]!.start).toBeCloseTo(1.8)
  expect(out.narrationBindings?.[0]!.assetId).toBe('new')
  expect(applyDraftCommands(bound, [swap]).project.subtitles).toEqual(
    out.subtitles,
  )
  const retake = bound.assets.find((a) => a.id === 'new')!
  delete retake.narrationTake!.edit
  expect(() => applyVideoProjectCommand(bound, swap)).toThrow('逐条提供')
  const explicit = {
    ...swap,
    cueTimes: [
      {
        subtitleId: 'first',
        startSec: 0,
        endSec: 0.8,
        highlight: {
          color: '#ffaacc',
          words: [{ from: 0, to: 1, start: 0.1, end: 0.4 }],
        },
      },
      { subtitleId: 'last', startSec: 1, endSec: 1.78 },
    ],
  }
  expect(
    applyVideoProjectCommand(bound, explicit).project.subtitles[2]!.end,
  ).toBeCloseTo(2.78)
  retake.duration = 2.4
  expect(() => applyVideoProjectCommand(bound, explicit)).toThrow('相邻旁白')
  retake.duration = 1.8
  retake.narrationTake!.effectiveVoice = 'changed'
  expect(() => applyVideoProjectCommand(bound, explicit)).toThrow('音色')
  retake.narrationTake!.text = '改变台词'
  expect(() => applyVideoProjectCommand(bound, explicit)).toThrow('原词')
})

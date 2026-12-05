import { describe, expect, it } from 'vitest'
import { resolveFilmStructureTreeWithFacts } from './structure-facts'
import { findResolvedChapter, findResolvedScene } from './structure-tree'
import {
  videoProjectSchema,
  type MotionScene,
  type VideoAsset,
  type VideoClip,
  type VideoProject,
} from './types'

const audio: VideoAsset = {
  id: 'a',
  displayName: '老师-旁白.wav',
  kind: 'audio',
  path: 'assets/a.wav',
  duration: 90,
  width: null,
  height: null,
}
const clip: VideoClip = {
  id: 'c',
  trackId: 'audio',
  assetId: 'a',
  timelineStart: 4,
  sourceIn: 10,
  sourceOut: 30,
  speed: 2,
  volume: 0.7,
  muted: false,
  fadeIn: 0.4,
  fadeOut: 0.5,
  transform: { scale: 1, x: 0, y: 0 },
}
const image: VideoAsset = {
  ...audio,
  id: 'pic',
  kind: 'image',
  duration: null,
  origin: { kind: 'imported' },
}
function motion(
  id: string,
  startFrame: number,
  durationFrames: number,
): MotionScene {
  return {
    id,
    name: id,
    startFrame,
    durationFrames,
    sourceInFrame: 0,
    version: 1,
    mode: 'stage',
    story: '',
    objects: [
      {
        id: 'field',
        name: 'field',
        html: '',
        draw: '',
        bounds: { x: 0, y: 0, width: 10, height: 10 },
        markers: [],
      },
    ],
  }
}
function project(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p',
    revision: 1,
    name: 'QA',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    tracks: [
      { id: 'main', index: 0, kind: 'video', name: '主画面' },
      { id: 'audio', index: 1, kind: 'audio', name: '音乐' },
    ],
    assets: [audio],
    clips: [clip],
    subtitles: [],
    canvas: { fit: 'contain', background: '#000000' },
    structure: {
      chapters: [
        {
          id: 'ch',
          title: '章',
          code: '1',
          scenes: [
            [0, 6],
            [6, 12],
            [12, 16],
          ].map(([start, end], i) => ({
            id: 'sc' + i,
            title: '幕',
            code: String(i),
            anchor: { kind: 'timeline_range', start: start!, end: end! },
          })),
        },
      ],
    },
  }
}

describe('structure facts', () => {
  it('requires a file-matched producer receipt to label a video as generated', () => {
    const p = project()
    const hash = 'a'.repeat(64)
    const generated = {
      ...audio,
      kind: 'video' as const,
      origin: {
        kind: 'generated' as const,
        operation: 'generateVideo',
        provider: 'local_ffmpeg',
      },
    }
    const verified = {
      ...generated,
      origin: { ...generated.origin, receiptId: 'receipt', sha256: hash },
    }
    p.assets = [
      generated,
      {
        ...verified,
        id: 'different-bytes',
        linkedSource: { path: '/original', sha256: 'b'.repeat(64) },
      },
      {
        ...verified,
        id: 'verified',
        linkedSource: { path: '/output', sha256: hash },
      },
    ]
    expect(
      resolveFilmStructureTreeWithFacts(p).facts.files.map(
        (f) => f.origin.kind,
      ),
    ).toEqual(['unknown', 'imported', 'generated'])
  })

  it('anchors an anticipatory effect to its visible action across retiming and independent cuts', () => {
    const p = project()
    const first = motion('first', 0, 180)
    const next = motion('next', 180, 120)
    const action: MotionScene = {
      ...motion('hand', 180, 120),
      mode: 'overlay',
      sourceInFrame: 10,
      playback: { rate: 2 },
    }
    action.objects[0]!.markers = [{ frame: 40, label: '触门' }]
    p.motionScenes = [first, next, action]
    p.clips = [
      {
        ...clip,
        timelineStart: 5.9,
        audioUsage: {
          role: 'soundEffect',
          action: { motionSceneId: 'hand', objectId: 'field', markerFrame: 40 },
        },
      },
    ]
    const facts = () => resolveFilmStructureTreeWithFacts(p).facts
    expect(facts().actionSounds[0]).toMatchObject({
      sceneId: 'sc1',
      marker: { name: '触门', frame: 195 },
      status: 'bound',
      leadSeconds: 0.6,
    })
    first.durationFrames += 9
    next.startFrame += 9
    expect(facts().pictureBoundaries[0]?.frame).toBe(189)
    expect(facts().actionSounds[0]?.leadSeconds).toBe(0.6)
    action.playback = { rate: 1 }
    expect(facts().actionSounds[0]).toMatchObject({
      marker: { frame: 210 },
      leadSeconds: 1.1,
    })
    action.sourceInFrame = 41
    expect(facts().actionSounds[0]).toMatchObject({
      sceneId: 'sc0',
      status: 'missing',
      marker: null,
      leadSeconds: null,
    })
    p.clips[0]!.audioUsage = { role: 'soundEffect' }
    expect(facts().actionSounds[0]).toMatchObject({
      sceneId: 'sc0',
      status: 'unbound',
      leadSeconds: null,
    })
  })

  it('keeps the file, use and scene entry separate and converts each preview into source seconds', () => {
    const p = project()
    const initial = resolveFilmStructureTreeWithFacts(
      videoProjectSchema.parse(p),
    ).facts
    expect(initial.counts).toEqual({
      files: 1,
      uses: 1,
      sceneEntries: 3,
      pictureBoundaries: 0,
    })
    expect(initial.files[0]).toMatchObject({
      origin: { kind: 'unknown', evidence: 'none' },
      useCount: 1,
    })
    expect(initial.uses[0]).toMatchObject({
      start: 4,
      end: 14,
      parent: { kind: 'chapter', id: 'ch' },
      audio: {
        role: 'unmarked',
        volume: 0.7,
        muted: false,
        fadeIn: 0.4,
        fadeOut: 0.5,
      },
    })
    expect(initial.uses[0]).not.toHaveProperty('audio.speaker')
    expect(
      initial.sceneEntries.map((e) => [
        e.start,
        e.end,
        e.sourceIn,
        e.sourceOut,
      ]),
    ).toEqual([
      [4, 6, 10, 14],
      [6, 12, 14, 26],
      [12, 14, 26, 30],
    ])
    p.clips.push({
      ...clip,
      id: 'other',
      timelineStart: 15,
      sourceOut: 12,
      audioUsage: { role: 'dialogue', speaker: '小陈' },
    })
    const updated = resolveFilmStructureTreeWithFacts(
      videoProjectSchema.parse(p),
    ).facts
    expect(updated.files[0]?.useCount).toBe(2)
    expect(updated.uses[1]).toMatchObject({
      audio: { role: 'dialogue', speaker: '小陈' },
      parent: { kind: 'scene', id: 'sc2' },
    })
    expect(updated.sceneEntries.slice(0, 3)).toEqual(initial.sceneEntries)
  })

  it('only counts object-level lookups, deduplicates aliases, and clips the lifetime to the authored animation', () => {
    const p = project()
    p.assets.push(image, { ...image, id: 'unused' })
    const first = motion('m/1', 0, 180)
    first.assets = [
      { key: 'sky', assetId: 'pic' },
      { key: 'frame', assetId: 'pic', sourceTime: 2 },
      { key: 'unused', assetId: 'unused' },
    ]
    first.objects[0] = {
      ...first.objects[0]!,
      html: '<!-- <img data-asset="unused"> --><img data-asset="frame">',
      draw: "/* cm.asset('unused') */ const ignored = \"cm.asset('unused')\"; cm.asset('sky'); cm.asset('sky'); cm.asset(key);",
      enter: { kind: 'fade-up', at: 1 },
      exit: { kind: 'fade', at: 3, duration: 0.5 },
    }
    const second = { ...first, id: 'm:2', startFrame: 180 }
    const lost = {
      ...first,
      id: 'lost',
      anchor: { clipId: 'c', sourceTime: 0, status: 'lost' as const },
    }
    p.motionScenes = [first, second, lost]
    const facts = resolveFilmStructureTreeWithFacts(p).facts
    expect(facts.files.find((f) => f.assetId === 'unused')?.useCount).toBe(0)
    expect(facts.files.find((f) => f.assetId === 'pic')?.useCount).toBe(2)
    const uses = facts.uses.filter((u) => u.kind === 'motionObject')
    expect(new Set(uses.map((u) => u.id)).size).toBe(2)
    expect(uses[0]).toMatchObject({
      motionSceneId: 'm/1',
      objectId: 'field',
      start: 1,
      end: 3.5,
      bindings: first.assets.slice(0, 2).map(({ key, sourceTime }) => ({
        key,
        ...(sourceTime !== undefined && { sourceTime }),
      })),
    })
    expect(uses[1]).toMatchObject({ start: 7, end: 9.5 })
    expect(facts.unresolvedMotionBindings.map((x) => x.reason)).toEqual([
      'dynamicKey',
      'dynamicKey',
    ])
  })

  it('resolves visible primary picture changes at rendered frame indices, including overlapping and lost stages', () => {
    const p = project()
    p.assets.push(image)
    const picture = {
      ...clip,
      assetId: image.id,
      trackId: 'main',
      sourceIn: 0,
      speed: 1,
    }
    p.clips.push(
      { ...picture, id: 'one', timelineStart: 0, sourceOut: 4.01 },
      { ...picture, id: 'two', timelineStart: 4.01, sourceOut: 6 },
      { ...picture, id: 'afterGap', timelineStart: 12, sourceOut: 2 },
    )
    const stage = motion('stage', 60, 98)
    const top = motion('stage-on-top', 90, 15)
    p.motionScenes = [
      stage,
      top,
      { ...motion('overlay', 159, 1), mode: 'overlay' },
      {
        ...motion('lost', 180, 20),
        anchor: { status: 'lost', clipId: 'c', sourceTime: 0 },
      },
    ]
    const facts = resolveFilmStructureTreeWithFacts(p).facts
    expect(
      facts.pictureBoundaries.map((c) => [c.frame, c.before.id, c.after.id]),
    ).toEqual([
      [60, 'one', 'stage'],
      [90, 'stage', 'stage-on-top'],
      [105, 'stage-on-top', 'stage'],
      [158, 'stage', 'two'],
    ])
    p.motionScenes = []
    expect(
      resolveFilmStructureTreeWithFacts(p).facts.pictureBoundaries.map(
        (c) => c.frame,
      ),
    ).toEqual([121])
  })

  it('labels unmeasured video sound separately and preserves stable implicit scene targets when a prior shot is inserted', () => {
    const p = project()
    delete p.structure
    p.assets = [
      { ...image, kind: 'video', id: 'silent', hasAudio: false },
      {
        ...image,
        kind: 'video',
        id: 'unknown',
        linkedSource: { path: '/original', sha256: 'a'.repeat(64) },
        origin: undefined,
      },
      { ...image, kind: 'video', id: 'has', hasAudio: true },
    ]
    p.clips = p.assets.map((a, i) => ({
      ...clip,
      assetId: a.id,
      id: a.id,
      trackId: 'main',
      timelineStart: i * 10 + 10,
      sourceIn: 0,
      sourceOut: 2,
      speed: 1,
    }))
    const initialTree = resolveFilmStructureTreeWithFacts(p)
    expect(findResolvedScene(initialTree, 'inferred-scene-1')?.id).toBe(
      'footage:silent',
    )
    expect(findResolvedChapter(initialTree, 'inferred-chapter-1')?.id).toBe(
      initialTree.chapters[0]?.id,
    )
    const initial = initialTree.facts
    expect(initial.uses[0]).not.toHaveProperty('audio')
    expect(initial.uses[1]).toMatchObject({ audio: { stream: 'unknown' } })
    expect(initial.uses[2]).toMatchObject({ audio: { stream: 'present' } })
    expect(initial.files[1]).toMatchObject({
      origin: { kind: 'imported', evidence: 'linkedSource' },
    })
    p.clips.unshift({ ...p.clips[0]!, id: 'insert', timelineStart: 0 })
    const later = resolveFilmStructureTreeWithFacts(p).facts
    const oldIds = new Set(initial.sceneEntries.map((e) => e.id))
    expect(later.sceneEntries.filter((e) => oldIds.has(e.id))).toEqual(
      initial.sceneEntries,
    )
  })
})

import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFile,
  mkdir,
  mkdtemp,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import { reviewEditDraft } from './draft-review'
import {
  calibrateProjectAudio,
  hasOverlappingMix,
  originalMixInputs,
  type LoudnessMeasurement,
} from './master-audio'
import { timelineLayout } from './timeline'
import { renderVideoProject } from './export'
import {
  DEFAULT_MASTER_LOUDNESS,
  videoProjectCommandSchema,
  videoProjectSchema,
  type VideoProjectResult,
} from './types'

const available = ['ffmpeg', 'ffprobe'].every(
  (tool) => spawnSync(tool, ['-version']).status === 0,
)
function snapshot(projectPath: string): VideoProjectResult {
  return {
    sessionId: 'test',
    projectPath,
    canUndo: false,
    canRedo: false,
    project: {
      schemaVersion: 2,
      projectId: 'fixture',
      revision: 0,
      name: 'Fixture',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
      canvas: {
        background: '#000000',
        fit: 'contain',
        width: 360,
        height: 360,
      },
      tracks: [
        { id: 'main', name: '主轨', kind: 'video', index: 0 },
        { id: 'audio', name: '声音', kind: 'audio', index: 1 },
      ],
      assets: [
        {
          id: 'tone',
          kind: 'audio',
          path: 'tone.wav',
          displayName: 'tone',
          duration: 5,
          width: null,
          height: null,
        },
      ],
      clips: [
        {
          id: 'retained',
          assetId: 'tone',
          trackId: 'audio',
          timelineStart: 1,
          sourceIn: 1,
          sourceOut: 5,
          speed: 1,
          volume: 0.45,
          fadeIn: 0.4,
          fadeOut: 0.7,
          muted: false,
          transform: { x: 0, y: 0, scale: 1 },
        },
      ],
      subtitles: [],
    },
  }
}

it.skipIf(!available)(
  'persists source-keyed gain and ducks an audible music clip only while narration overlaps',
  () => {
    const state = snapshot('/tmp')
    state.project.tracks.push({
      id: 'voice',
      name: '旁白',
      kind: 'audio',
      index: 2,
    })
    state.project.clips.push({
      ...state.project.clips[0]!,
      id: 'narration',
      trackId: 'voice',
      audioUsage: { role: 'narration' },
      timelineStart: 2.25,
      sourceIn: 1,
      sourceOut: 2,
    })
    const gainKeyframes = [
      { sourceTime: 1, gain: 0.5 },
      { sourceTime: 3, gain: 1 },
    ]
    const ducking = {
      roles: ['narration' as const],
      gain: 0.25,
      attack: 0.2,
      release: 0.4,
    }
    state.project = applyVideoProjectCommand(state.project, {
      type: 'updateClip',
      clipId: 'retained',
      audioUsage: { role: 'music' },
      gainKeyframes,
      ducking,
    }).project
    const reread = videoProjectSchema.parse(
      JSON.parse(JSON.stringify(state.project)),
    )
    expect(reread.clips[0]).toMatchObject({ gainKeyframes, ducking })
    const files = new Map([
      ['tone', { path: '/tmp/tone.wav', audio: true, signature: 'fixture' }],
    ])
    const rendered = originalMixInputs(
      state,
      files,
      timelineLayout(state.project),
    )
    expect(rendered.filters[0]).toContain('volume=eval=frame')
    expect(rendered.filters[0]).toContain('1.25')
    expect(rendered.filters[0]).toContain('2.25')
    expect(rendered.filters[0]).toContain('0.25')
    expect(rendered.filters[1]).not.toContain('volume=eval=frame')
    const samples = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=220:duration=4:sample_rate=48000',
      '-filter_complex',
      rendered.filters[0]!,
      '-map',
      '[audio0]',
      '-ac',
      '1',
      '-f',
      'f32le',
      'pipe:1',
    ])
    function rms(firstTime: number, lastTime: number) {
      const first = Math.round(firstTime * 48000)
      const last = Math.round(lastTime * 48000)
      let square = 0
      for (let i = first; i < last; i++)
        square += samples.readFloatLE(i * 4) ** 2
      return Math.sqrt(square / (last - first))
    }
    const before = rms(1.75, 1.85)
    const attack = rms(2.13, 2.16)
    const ducked = rms(2.7, 2.8)
    const releasing = rms(3.43, 3.46)
    const recovered = rms(3.75, 3.85)
    expect(before / recovered).toBeGreaterThan(0.65)
    expect(before / recovered).toBeLessThan(0.8)
    expect(ducked / recovered).toBeGreaterThan(0.21)
    expect(ducked / recovered).toBeLessThan(0.27)
    expect(attack).toBeGreaterThan(ducked)
    expect(attack).toBeLessThan(before)
    expect(releasing).toBeGreaterThan(ducked)
    expect(releasing).toBeLessThan(recovered)
    state.project.clips[1]!.muted = true
    const silentVoice = originalMixInputs(
      state,
      files,
      timelineLayout(state.project),
    )
    expect(silentVoice.filters[0]).not.toContain('1.25')
    expect(silentVoice.filters[0]).toContain('volume=eval=frame')
  },
)

it('preserves absent settings, validates edits and restores original mix', () => {
  const original = videoProjectSchema.parse(snapshot('/tmp').project)
  expect(original.masterLoudness).toBeUndefined()
  expect(
    videoProjectCommandSchema.safeParse({
      type: 'setMasterLoudness',
      settings: { targetLufs: -100, truePeakDbtp: 2 },
    }).success,
  ).toBe(false)
  const edited = applyVideoProjectCommand(original, {
    type: 'setMasterLoudness',
    settings: DEFAULT_MASTER_LOUDNESS,
  }).project
  expect(edited.masterLoudness).toEqual(DEFAULT_MASTER_LOUDNESS)
  expect(
    applyVideoProjectCommand(edited, {
      type: 'setMasterLoudness',
      settings: null,
    }).project,
  ).toEqual(original)
})

function independentMeasurement(file: string): LoudnessMeasurement {
  const proc = spawnSync(
    'ffmpeg',
    [
      '-nostats',
      '-i',
      file,
      '-map',
      '0:a:0',
      '-af',
      'loudnorm=print_format=json',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' },
  )
  expect(proc.status).toBe(0)
  const metric = JSON.parse(proc.stderr.match(/\{\s*"input_i"[^{}]+\}/)![0])
  return {
    integratedLufs: Number(metric.input_i),
    truePeakDbtp: Number(metric.input_tp),
    lraLu: Number(metric.input_lra),
  }
}

it.skipIf(!available)(
  'measures encoded exports and precision review from the same trimmed, faded mix',
  async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-master-')),
    )
    try {
      const state = snapshot(root)
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:sample_rate=48000:duration=5',
        join(root, 'tone.wav'),
      ])
      state.project.masterLoudness = DEFAULT_MASTER_LOUDNESS
      const output = join(root, 'master.mp4')
      const reviewPath = join(root, 'review.mp4')
      const preview = await calibrateProjectAudio(state)
      const result = await renderVideoProject(state, {
        ffmpegPath: 'ffmpeg',
        destination: output,
      })
      const review = await reviewEditDraft(state, {
        ffmpegPath: 'ffmpeg',
        destination: reviewPath,
      })
      expect(result.masterAudio).toEqual(preview)
      expect(review.masterAudio).toEqual(preview)
      expect(preview.gainDb).toBeGreaterThan(0)
      const measured = independentMeasurement(output)
      expect(independentMeasurement(reviewPath)).toEqual(measured)
      expect(measured).toEqual(preview.encoded)
      expect(
        Math.abs(measured.integratedLufs! - DEFAULT_MASTER_LOUDNESS.targetLufs),
      ).toBeLessThan(0.5)
      expect(measured.truePeakDbtp!).toBeLessThanOrEqual(-1)
      const samples = execFileSync('ffmpeg', [
        '-v',
        'error',
        '-i',
        output,
        '-map',
        '0:a:0',
        '-ac',
        '1',
        '-ar',
        '8000',
        '-f',
        'f32le',
        '-',
      ])
      const peak = (from: number, to: number) => {
        let max = 0
        for (let i = Math.floor(from * 8000); i < Math.floor(to * 8000); i++)
          max = Math.max(max, Math.abs(samples.readFloatLE(i * 4)))
        return max
      }
      expect(peak(0, 0.9)).toBe(0)
      expect(peak(1.01, 1.08)).toBeLessThan(peak(2, 3) * 0.3)
      expect(peak(4.9, 4.98)).toBeLessThan(peak(2, 3) * 0.3)
      state.project.clips[0]!.muted = true
      const silent = await calibrateProjectAudio(state)
      expect(silent.input.integratedLufs).toBeNull()
      expect(silent.encoded?.truePeakDbtp).toBeNull()
      expect(silent.gainLinear).toBe(1)
      if (process.env.CUTROOM_MASTER_AUDIO_EVIDENCE) {
        const dir = process.env.CUTROOM_MASTER_AUDIO_EVIDENCE
        await mkdir(dir, { recursive: true })
        await copyFile(output, join(dir, 'fixture-export.mp4'))
        await copyFile(reviewPath, join(dir, 'fixture-review.mp4'))
        await writeFile(
          join(dir, 'measurements.json'),
          JSON.stringify(
            { preview, export: measured, review: review.masterAudio, silent },
            null,
            2,
          ),
        )
      }
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  60000,
)

it.skipIf(!available)(
  'limits isolated transients while matching the integrated target on the actual encoded high-crest mix',
  async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-crest-')))
    try {
      const state = snapshot(root)
      state.project.masterLoudness = DEFAULT_MASTER_LOUDNESS
      const clip = state.project.clips[0]!
      Object.assign(clip, {
        sourceIn: 0,
        sourceOut: 5,
        timelineStart: 0,
        fadeIn: 0,
        fadeOut: 0,
        volume: 1,
      })
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        "aevalsrc='(0.025+0.9*between(t,2,2.01))*sin(2*PI*440*t)':s=48000:d=5",
        join(root, 'tone.wav'),
      ])
      const file = join(root, 'crest.mp4')
      const { masterAudio } = await renderVideoProject(state, {
        ffmpegPath: 'ffmpeg',
        destination: file,
      })
      expect(masterAudio!.limiterCeilingDbtp).toBeTypeOf('number')
      expect(masterAudio!.targetStatus).toBe('matched')
      const measured = independentMeasurement(file)
      expect(measured).toEqual(masterAudio!.encoded)
      expect(Math.abs(measured.integratedLufs! + 18.1)).toBeLessThanOrEqual(0.5)
      expect(measured.truePeakDbtp!).toBeLessThanOrEqual(-1)
      const evidence = process.env.CUTROOM_MASTER_AUDIO_EVIDENCE
      if (evidence) {
        await mkdir(evidence, { recursive: true })
        await copyFile(file, join(evidence, 'crest-export.mp4'))
        await writeFile(
          join(evidence, 'crest-measurements.json'),
          JSON.stringify(masterAudio, null, 2),
        )
      }
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  60000,
)

it('only selects audible overlap at the sample positions used for mixing', () => {
  const state = snapshot('/tmp')
  const first = state.project.clips[0]!
  const second = { ...first, id: 'second', timelineStart: 5 - 0.25 / 48000 }
  state.project.clips.push(second)
  const files = new Map([
    ['tone', { audio: true, path: 'tone.wav', signature: '' }],
  ])
  const overlaps = () =>
    hasOverlappingMix(state, files, timelineLayout(state.project))
  expect(overlaps()).toBe(false)
  second.timelineStart -= 1 / 48000
  expect(overlaps()).toBe(true)
  second.muted = true
  expect(overlaps()).toBe(false)
  second.muted = false
  second.volume = 0
  expect(overlaps()).toBe(false)
  second.volume = 1
  files.get('tone')!.audio = false
  expect(overlaps()).toBe(false)
})

it.skipIf(!available)(
  'protects uncalibrated overlapping exports from encoded true peaks without raising quiet audio or shifting attacks',
  async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-overlap-')),
    )
    try {
      const state = snapshot(root)
      const clip = state.project.clips[0]!
      Object.assign(clip, {
        sourceIn: 0,
        sourceOut: 3,
        timelineStart: 0,
        fadeIn: 0,
        fadeOut: 0,
        volume: 1,
      })
      state.project.tracks.push({
        id: 'fx',
        name: '音效',
        kind: 'audio',
        index: 2,
      })
      state.project.clips.push({ ...clip, id: 'fx', trackId: 'fx' })
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        "aevalsrc='(0.04+0.9*between(t,1,1.01))*sin(2*PI*1000*t)':s=48000:d=3:c=stereo",
        join(root, 'tone.wav'),
      ])
      const raw = await calibrateProjectAudio(state)
      expect(raw.input.truePeakDbtp!).toBeGreaterThan(0)
      const audioPath = join(root, 'overlap.wav')
      const video = await renderVideoProject(state, {
        ffmpegPath: 'ffmpeg',
        brandOutro: false,
        destination: join(root, 'overlap.mp4'),
        audioExport: { enabled: true, format: 'wav', destination: audioPath },
      })
      for (const file of [video.path, audioPath]) {
        expect(independentMeasurement(file).truePeakDbtp!).toBeLessThanOrEqual(
          -1,
        )
      }
      const pcm = execFileSync('ffmpeg', [
        '-v',
        'error',
        '-i',
        audioPath,
        '-af',
        'pan=mono|c0=c0',
        '-f',
        'f32le',
        '-',
      ])
      expect(pcm.byteLength / 4).toBe(3 * 48000)
      const sample = (i: number) => pcm.readFloatLE(i * 4)
      // The untouched 1 kHz bed peaks twelve samples into each 48-sample cycle.
      expect(sample(24000 + 12)).toBeCloseTo(0.08, 3)
      expect(sample(96000 + 12)).toBeCloseTo(0.08, 3)
      const firstAttack = Array.from({ length: 960 }, (_, i) => i + 47520).find(
        (i) => Math.abs(sample(i)) > 0.4,
      )
      expect(firstAttack).toBeGreaterThanOrEqual(48000)
      expect(firstAttack).toBeLessThan(48012)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  60000,
)

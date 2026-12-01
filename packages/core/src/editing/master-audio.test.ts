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
import { calibrateProjectAudio, type LoudnessMeasurement } from './master-audio'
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

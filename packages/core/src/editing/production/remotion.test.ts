import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import { probeRemotion, readRemotion, renderRemotion } from './remotion'

const model = {
  schemaVersion: 1,
  remotionVersion: '4.0.534',
  composition: 'Test',
  width: 128,
  height: 96,
  fps: 24,
  durationFrames: 24,
  background: '#000000',
  layers: [
    {
      id: 'parent',
      from: 2,
      durationFrames: 22,
      width: 128,
      height: 96,
      x: 0,
      y: 0,
    },
    {
      id: 'a',
      parent: 'parent',
      from: 2,
      durationFrames: 18,
      width: 40,
      height: 40,
      x: 8,
      y: 8,
      background: '#ff0000',
      text: 'A',
      fontSize: 12,
    },
    {
      id: 'b',
      parent: 'parent',
      from: 6,
      durationFrames: 10,
      width: 40,
      height: 40,
      x: 72,
      y: 8,
      background: '#00ff00',
      text: 'B',
      fontSize: 12,
    },
  ],
}
it('resolves nested local starts, refuses cycles and never runs project JavaScript', async () => {
  const directory = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-remotion-')),
  )
  try {
    const input = { directory, entry: 'source.json' }
    await writeFile(join(directory, 'source.json'), JSON.stringify(model))
    const { sequences } = await readRemotion(input)
    expect(sequences[2]).toMatchObject({
      localStart: 6,
      startFrame: 8,
      endFrame: 18,
    })
    const copy = structuredClone(model)
    copy.layers[0]!.parent = 'b'
    await writeFile(join(directory, 'source.json'), JSON.stringify(copy))
    await expect(readRemotion(input)).rejects.toThrow()
    await writeFile(join(directory, 'untrusted.js'), 'throw Error("never")')
    await expect(
      readRemotion({ ...input, entry: 'untrusted.js' }),
    ).rejects.toThrow(/JSON/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
it.skipIf(!process.env.CUTROOM_REMOTION_ROOT)(
  'renders a controlled composition with local audio, preserves the sibling and retimes one instance in a copy',
  async () => {
    const probe = await probeRemotion()
    if (!probe.available) throw Error(probe.reason)
    const directory = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-remotion-')),
    )
    try {
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:sample_rate=48000:duration=0.75',
        join(directory, 'a.wav'),
      ])
      const base = { ...structuredClone(model), remotionVersion: probe.version }
      Object.assign(base.layers[1]!, { audio: 'a.wav' })
      const original = JSON.stringify(base)
      await writeFile(join(directory, 'source.json'), original)
      const input = {
        directory,
        entry: 'source.json',
        start: 0,
        end: 1,
        width: 128,
        height: 96,
        fps: 24,
        output: 'full.mp4',
      }
      const full = await renderRemotion(input)
      expect(full).toMatchObject({ frames: 24, hasAudio: true })
      const updated = structuredClone(base)
      Object.assign(updated.layers[2]!, { text: 'C', from: 10 })
      await writeFile(join(directory, 'copy.json'), JSON.stringify(updated))
      const part = await renderRemotion({
        ...input,
        entry: 'copy.json',
        start: 0.25,
        end: 0.75,
        output: 'part.mp4',
      })
      expect(part).toMatchObject({ frames: 12, hasAudio: true })
      expect(await readFile(join(directory, 'source.json'), 'utf8')).toBe(
        original,
      )
      for (const take of [full, part]) {
        const streams = JSON.parse(
          execFileSync(
            'ffprobe',
            [
              '-v',
              'error',
              '-of',
              'json',
              '-show_entries',
              'stream=duration',
              take.output,
            ],
            { encoding: 'utf8' },
          ),
        ).streams
        expect(streams).toHaveLength(2)
        for (const stream of streams)
          expect(Number(stream.duration)).toBeCloseTo(
            take.frames / input.fps,
            3,
          )
      }
      const sample = (file: string, x: number, channel: number) => {
        const raw = execFileSync('ffmpeg', [
          '-v',
          'error',
          '-i',
          file,
          '-vf',
          'crop=2:2:' + x + ':36',
          '-pix_fmt',
          'rgb24',
          '-f',
          'rawvideo',
          '-',
        ])
        return Array.from(
          { length: raw.length / 12 },
          (_, i) => raw[i * 12 + channel]! > 160,
        )
      }
      expect(sample(full.output, 30, 0).slice(6, 18)).toEqual(
        sample(part.output, 30, 0),
      )
      expect(sample(full.output, 90, 1).findIndex(Boolean)).toBe(8)
      expect(sample(part.output, 90, 1).findIndex(Boolean)).toBe(6)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  },
  120000,
)

import { execFile } from 'node:child_process'
import { link, lstat, mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { z } from 'zod'
import { findExecutable } from '../analysis/paths'
import { fail } from '../review/tasks'
import { outputFrameRange, parseFrameRate } from '../timebase'

export interface EngineSource {
  directory: string
  entry: string
  signal?: AbortSignal
}
export interface EngineInput extends EngineSource {
  start: number
  end: number
  fps: number
  width: number
  height: number
  output: string
  composition?: string
}

export function hostTool(name: string) {
  const file = findExecutable(name)
  if (!file || !isAbsolute(file))
    return fail('本机没有可用的 ' + name, 'production_engine_missing')
  return file
}
export async function hostRun(
  file: string,
  args: string[],
  cwd: string,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  const { stdout } = await promisify(execFile)(file, args, {
    cwd,
    signal,
    timeout: 900000,
    maxBuffer: 16 * 1024 * 1024,
    env: {
      PATH: process.env.PATH,
      LANG: 'en_US.UTF-8',
      HOME: cwd,
      TMPDIR: tmpdir(),
      PYTHONNOUSERSITE: '1',
    },
  }).catch((cause: unknown) => {
    signal?.throwIfAborted()
    const details = cause as { stdout?: string; stderr?: string }
    return fail(
      [details.stderr, details.stdout]
        .filter(Boolean)
        .map((s) => s?.slice(-2500))
        .join('\n') || '制作引擎未能完成渲染。',
      'production_render_failed',
    )
  })
  return stdout
}

export async function checkedInput(root: string, entry: string) {
  const path = resolve(root, entry)
  if (
    isAbsolute(entry) ||
    entry.split('/').some((p) => !p || p.startsWith('.')) ||
    /[\\:\p{Cc}]/u.test(entry) ||
    (await realpath(path)) !== path ||
    !(await lstat(path)).isFile()
  )
    fail('制作入口或素材必须位于工作副本内。')
  return path
}

export async function descriptor<T>(path: string, schema: z.ZodType<T>) {
  if (!path.endsWith('.json') || (await lstat(path)).size > 4 * 1024 * 1024)
    fail('需要受支持的制作描述 JSON。')
  return schema.parse(JSON.parse(await readFile(path, 'utf8')))
}

const renderOptions = z.object({
  start: z.number().nonnegative(),
  end: z.number().positive().max(86400),
  fps: z.number().int().positive().max(240),
  width: z.number().int().min(16).max(8192).multipleOf(2),
  height: z.number().int().min(16).max(8192).multipleOf(2),
  output: z.string().regex(/\.mp4$/i),
})
export async function renderInStage<T>(
  input: EngineInput,
  render: (work: string, first: number, end: number) => Promise<T>,
) {
  input.signal?.throwIfAborted()
  const { start, end, fps, width, height } = renderOptions.parse(input)
  const { startFrame, endFrame } = outputFrameRange(start, end, fps)
  if (endFrame <= startFrame) fail('渲染范围内没有输出帧。')
  const root = await realpath(input.directory)
  const output = resolve(root, input.output)
  if (
    relative(root, output).startsWith('..' + sep) ||
    (await realpath(dirname(output))) !== dirname(output)
  )
    fail('请写入工作副本内的新 MP4。')
  const work = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-render-')))
  try {
    const details = await render(work, startFrame, endFrame)
    input.signal?.throwIfAborted()
    const file = join(work, 'result.mp4')
    const raw = await hostRun(
      hostTool('ffprobe'),
      [
        '-v',
        'error',
        '-count_frames',
        '-show_entries',
        'stream=codec_type,width,height,avg_frame_rate,nb_read_frames',
        '-of',
        'json',
        file,
      ],
      work,
      input.signal,
    )
    const streams = z
      .array(
        z.object({
          codec_type: z.string(),
          width: z.number().optional(),
          height: z.number().optional(),
          avg_frame_rate: z.string().optional(),
          nb_read_frames: z.string().optional(),
        }),
      )
      .parse(JSON.parse(raw).streams)
    const video = streams.find((v) => v.codec_type === 'video')
    if (
      !video ||
      video.width !== width ||
      video.height !== height ||
      parseFrameRate(video.avg_frame_rate) !== fps ||
      Number(video.nb_read_frames) !== endFrame - startFrame
    )
      fail('渲染结果的尺寸、帧数或时间基准不符。', 'production_clock_mismatch')
    input.signal?.throwIfAborted()
    // A hard link publishes complete bytes only and never replaces an existing take.
    const temp = await mkdtemp(join(dirname(output), '.cutroom-output-'))
    try {
      const { copyFile } = await import('node:fs/promises')
      const staged = join(temp, basename(output))
      await copyFile(file, staged)
      input.signal?.throwIfAborted()
      await link(staged, output)
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
    return {
      output,
      frames: endFrame - startFrame,
      startFrame,
      endFrame,
      fps,
      width,
      height,
      hasAudio: streams.some((s) => s.codec_type === 'audio'),
      details,
    }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

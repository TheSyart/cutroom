import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import {
  copyFile,
  mkdir,
  readFile,
  realpath,
  stat,
  writeFile,
} from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { z } from 'zod'
import { outputFrameRange } from '../timebase'
import { fail } from '../review/tasks'
import { portableDigest } from '../project-layout'
import {
  checkedInput,
  descriptor,
  hostTool,
  renderInStage,
  type EngineInput,
  type EngineSource,
} from './render-host'

// A flow is executable code. Authority is local to the host, never inherited
// from a project, its memory, or a tool argument. The host pins the descriptor,
// which in turn pins every executable, scene and dependency in the scratch tree.
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const path = z
  .string()
  .min(1)
  .max(768)
  .refine(
    (s) =>
      !/[\\:\p{Cc}]/u.test(s) &&
      s.split('/').every((p) => p && !p.startsWith('.')),
  )
const tool = z.enum(['blender', 'node', 'ffmpeg', 'ffprobe'])
const step = z.strictObject({
  label: z.string().min(1).max(160),
  tool,
  args: z.array(z.string().max(4096)).min(1).max(256),
  timeoutSec: z.number().int().min(1).max(21600).default(900),
})
const dimensions = z.number().int().min(16).max(8192).multipleOf(2)
const number = z.number().finite().min(-1e12).max(1e12)
const variable = z.strictObject({ min: number, max: number })
const schema = z.strictObject({
  format: z.literal('cutroom.flow/v1'),
  name: z.string().trim().min(1).max(160),
  files: z
    .array(z.strictObject({ path, sha256: hash }))
    .min(1)
    .max(8192),
  parameters: z
    .record(z.string().regex(/^[a-z][a-zA-Z0-9_]{0,63}$/), variable)
    .optional(),
  outputs: z
    .array(
      z.strictObject({
        width: dimensions,
        height: dimensions,
        fps: z.number().int().min(1).max(240),
        frames: z.number().int().min(1).max(20736000).optional(),
        steps: z.array(step).min(1).max(32),
      }),
    )
    .min(1)
    .max(16),
})
const approved = z.strictObject({
  version: z.literal(1),
  digests: z.array(hash).max(4096),
})
type Step = z.infer<typeof step>
export const isFlow = (engine: string, entry: string) =>
  engine === 'custom' && entry.endsWith('.cutroom-flow.json')

async function loadFlow(input: EngineSource) {
  const root = await realpath(input.directory)
  const file = await checkedInput(root, input.entry)
  if (
    !input.entry.endsWith('.cutroom-flow.json') ||
    (await stat(file)).size > 4194304
  )
    fail('请选择已登记的制作流程文件。')
  const bytes = await readFile(file)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const registry =
    process.env.CUTROOM_TRUSTED_FLOWS ||
    join(homedir(), '.cutroom', 'trusted-flows.json')
  const trust =
    isAbsolute(registry) &&
    (await descriptor(registry, approved).catch(() => null))
  if (!trust || !trust.digests.includes(digest))
    fail(
      '此制作流程未在本机登记。保留已有画面，使用受信的本机工具制作后回交。',
      'production_engine_missing',
    )
  const flow = schema.parse(JSON.parse(bytes.toString('utf8')))
  const names = new Set(['result.mp4', 'parameters.json', 'cutroom-job.json'])
  for (const f of flow.files) {
    const name = f.path.normalize().toLowerCase()
    if (names.has(name)) fail('流程内有同名文件或保留路径。')
    names.add(name)
  }
  const fields = flow.parameters
  const params: Record<string, number> = Object.create(null)
  if (fields) {
    const values = await descriptor(
      await checkedInput(root, 'parameters.json'),
      z.record(z.string(), number),
    )
    if (Object.keys(fields).length !== Object.keys(values).length)
      fail('流程参数数量不符。')
    for (const [key, { min, max }] of Object.entries(fields)) {
      const v = values[key]
      if (typeof v !== 'number' || v < min || v > max)
        fail('无效制作参数：' + key)
      params[key] = v
    }
  }
  return { root, digest, flow, params }
}

type Clock = Pick<EngineInput, 'width' | 'height' | 'start' | 'end' | 'fps'>
function targetOutput(flow: z.infer<typeof schema>, input: Clock) {
  const { startFrame, endFrame } = outputFrameRange(
    input.start,
    input.end,
    input.fps,
  )
  const output = flow.outputs.find(
    (o) =>
      o.width === input.width &&
      o.height === input.height &&
      o.fps === input.fps &&
      (!o.frames || o.frames === endFrame - startFrame),
  )
  if (!output || endFrame <= startFrame)
    return fail('流程不支持所选尺寸、帧率或时长。', 'production_clock_mismatch')
  return output
}

export async function inspectFlow(input: EngineSource, clock?: Clock) {
  const { root, digest, flow, params } = await loadFlow(input)
  for (const f of flow.files) {
    input.signal?.throwIfAborted()
    if ((await portableDigest(await checkedInput(root, f.path))) !== f.sha256)
      fail('制作源已变化：' + f.path, 'production_file_changed')
  }
  const outputs = (clock ? [targetOutput(flow, clock)] : flow.outputs).map(
    ({ steps, ...format }) => ({
      ...format,
      steps: steps.map(({ label, tool }) => ({
        label,
        tool,
        available: !!hostTool(tool),
      })),
    }),
  )
  return {
    name: flow.name,
    digest,
    outputs,
    params,
    bounds: flow.parameters,
    files: flow.files.length,
  }
}

// Stream fixed host-approved steps without a shell. Keep a bounded tail even
// for multi-hour renders, and stop the process group on timeout or cancellation.
async function runStep(
  s: Step,
  cwd: string,
  signal?: AbortSignal,
  log?: (line: string) => void,
) {
  signal?.throwIfAborted()
  const binary = hostTool(s.tool)
  const group = process.platform !== 'win32'
  const started = Date.now()
  const child = spawn(binary, s.args, {
    cwd,
    detached: group,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      PATH: process.env.PATH,
      HOME: cwd,
      TMPDIR: tmpdir(),
      LANG: 'en_US.UTF-8',
      PYTHONNOUSERSITE: '1',
      PLAYWRIGHT_BROWSERS_PATH:
        process.env.PLAYWRIGHT_BROWSERS_PATH ||
        (process.platform === 'darwin'
          ? join(homedir(), 'Library', 'Caches', 'ms-playwright')
          : undefined),
    },
  })
  let tail = '',
    timedOut = false
  const onData = (data: Buffer) => {
    const msg = data.toString()
    tail = (tail + msg).slice(-2400)
    log?.(msg)
  }
  child.stdout.on('data', onData)
  child.stderr.on('data', onData)
  const stop = () => {
    if (!child.pid) return
    try {
      if (group) process.kill(-child.pid, 'SIGKILL')
      else child.kill('SIGKILL')
    } catch {
      /* already closed */
    }
  }
  const timer = setTimeout(() => {
    timedOut = true
    stop()
  }, s.timeoutSec * 1000)
  signal?.addEventListener('abort', stop, { once: true })
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      child.once('error', reject)
      child.once('close', resolve)
    })
    signal?.throwIfAborted()
    if (code !== 0 || timedOut)
      fail(
        '制作步骤未完成：' + s.label + ' ' + (timedOut ? 'timeout' : tail),
        'production_render_failed',
      )
    return { label: s.label, tool: s.tool, elapsedMs: Date.now() - started }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}

export async function renderFlow(
  input: EngineInput,
  log?: (line: string) => void,
  step?: (index: number, count: number, label: string) => void,
) {
  const { root, digest, flow, params } = await loadFlow(input)
  return renderInStage(input, async (work, first, end) => {
    const output = targetOutput(flow, input)
    for (const step of output.steps) hostTool(step.tool)
    for (const f of flow.files) {
      input.signal?.throwIfAborted()
      const src = await checkedInput(root, f.path),
        target = join(work, f.path)
      await mkdir(dirname(target), { recursive: true })
      await copyFile(
        src,
        target,
        constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
      )
      if ((await portableDigest(target)) !== f.sha256)
        fail('制作副本与登记的版本不符：' + f.path, 'production_file_changed')
    }
    await writeFile(join(work, 'parameters.json'), JSON.stringify(params), {
      flag: 'wx',
    })
    await writeFile(
      join(work, 'cutroom-job.json'),
      JSON.stringify({
        first,
        end,
        width: input.width,
        height: input.height,
        fps: input.fps,
      }),
      { flag: 'wx' },
    )
    const steps = []
    for (const s of output.steps) {
      step?.(steps.length + 1, output.steps.length, s.label)
      log?.('Start ' + s.label + '\n')
      steps.push(await runStep(s, work, input.signal, log))
    }
    await checkedInput(await realpath(work), 'result.mp4')
    return { digest, name: flow.name, steps }
  })
}

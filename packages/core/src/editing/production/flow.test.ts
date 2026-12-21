import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { inspectFlow, renderFlow } from './flow'
import { VideoAnalysisService } from '../analysis/service'
import { VideoProjectService } from '../project-store'
import { runProduction, readProduction } from './service'
import type { VideoProjectSession } from '../types'

const roots: string[] = []
const sha = (src: string) => createHash('sha256').update(src).digest('hex')
afterEach(async () => {
  vi.unstubAllEnvs()
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})
async function fixture() {
  const base = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-flow-test-')),
  )
  roots.push(base)
  const root = join(base, 'project'),
    directory = join(root, 'production')
  await mkdir(directory, { recursive: true })
  const registry = join(base, 'trusted.json'),
    entry = 'sample.cutroom-flow.json'
  vi.stubEnv('CUTROOM_TRUSTED_FLOWS', registry)
  const script = `const {score}=require('./parameters.json')
 const job=require('./cutroom-job.json')
 if(job.end-job.first!==5 || process.env.EXAMPLE_SECRET)process.exit(1)
 require('fs').writeFileSync('color.txt',score===56?'red':'blue')`
  vi.stubEnv('EXAMPLE_SECRET', 'not-for-flows')
  const steps = [
    { tool: 'node', label: 'Data', args: ['prepare.cjs'] },
    {
      tool: 'ffmpeg',
      label: 'Picture',
      args: [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=navy:size=64x48:rate=10',
        '-frames:v',
        '5',
        '-c:v',
        'libx264',
        'result.mp4',
      ],
    },
  ]
  const data = {
    format: 'cutroom.flow/v1',
    name: 'Test',
    parameters: { score: { min: 0, max: 100 } },
    files: [{ path: 'prepare.cjs', sha256: sha(script) }],
    outputs: [{ width: 64, height: 48, fps: 10, frames: 5, steps }],
  }
  const save = async (file: string, content: string) =>
    writeFile(join(directory, file), content)
  const pin = async () => {
    const raw = JSON.stringify(data)
    await save(entry, raw)
    await writeFile(
      registry,
      JSON.stringify({ version: 1, digests: [sha(raw)] }),
    )
  }
  await save('prepare.cjs', script)
  await save('parameters.json', '{"score":55}')
  await pin()
  return {
    dir: directory,
    root,
    entry,
    save,
    pin,
    data,
    steps,
    registry,
    input: {
      directory,
      entry,
      start: 0,
      end: 0.5,
      fps: 10,
      width: 64,
      height: 48,
      output: 'take.mp4',
    },
  }
}

it('refuses unregistered code, unpinned dependencies and invalid parameters before running a tool', async () => {
  const { entry, save, input, pin, data } = await fixture()
  await save(entry, JSON.stringify(data, null, 2))
  await expect(inspectFlow(input)).rejects.toMatchObject({
    code: 'production_engine_missing',
  })
  await pin()
  await save('parameters.json', '{"score":101}')
  await expect(renderFlow(input)).rejects.toThrow('参数')
  await save('parameters.json', '{"score":56,"other":1}')
  await expect(renderFlow(input)).rejects.toThrow('数量')
  await save('parameters.json', '{"score":56}')
  await save('prepare.cjs', 'throw Error("never")')
  await expect(renderFlow(input)).rejects.toMatchObject({
    code: 'production_file_changed',
  })
  await expect(inspectFlow(input)).rejects.toMatchObject({
    code: 'production_file_changed',
  })
})
it('validates the target clock and fails a step without publishing or overwriting a take', async () => {
  const { input, save, dir, pin, steps } = await fixture()
  await expect(
    inspectFlow(input, { ...input, end: 0.6 }),
  ).rejects.toMatchObject({ code: 'production_clock_mismatch' })
  steps[0]!.args = ['-e', 'process.exit(2)']
  await pin()
  await save('take.mp4', 'original')
  await expect(renderFlow(input)).rejects.toMatchObject({
    code: 'production_render_failed',
  })
  expect(await readFile(join(dir, 'take.mp4'), 'utf8')).toBe('original')
  const ac = new AbortController()
  ac.abort()
  await expect(
    renderFlow({ ...input, signal: ac.signal }),
  ).rejects.toMatchObject({ name: 'AbortError' })
})

it.runIf(spawnSync('ffmpeg', ['-version']).status === 0)(
  'executes a pinned flow through the regular production transaction and reads the receipt back',
  async () => {
    const { entry, dir, root } = await fixture()
    let session: VideoProjectSession | null = null
    const service = new VideoProjectService({
      getSession: () => session,
      analysis: new VideoAnalysisService({ stateRoot: root }),
      createBuildSession: (project_path, title) =>
        (session = { id: 'flow', mode: 'build', project_path, title }),
    })
    const { sessionId } = await service.open({
      projectPath: root,
      initialize: true,
    })
    const current = () => service.inspect(sessionId)
    const apply = async (a: object) => {
      const ctx = await current()
      return runProduction(service, ctx, {
        expectedRevision: ctx.project.revision,
        ...a,
      })
    }
    const sourceId = 'flow'
    await apply({
      kind: 'register',
      sourceId,
      engine: 'custom',
      entry,
      files: await readdir(dir),
      fps: 10,
      bindings: [
        {
          id: 'score',
          path: 'parameters.json',
          kind: 'parameter',
          needle: '55',
        },
      ],
      note: 'first',
    })
    const first = (await current()).project.production!.sources[0]!.head
    await apply({
      kind: 'variant',
      sourceId,
      from: first,
      changes: [{ id: 'score', before: '55', after: '56' }],
      note: 'updated',
    })
    const source = (await current()).project.production!.sources[0]!,
      version = source.versions.at(-1)!.id
    const { base } = await readProduction(await current())
    expect(await apply({ kind: 'inspect', sourceId, version })).toMatchObject({
      detail: { params: { score: 56 } },
    })
    const render = {
      kind: 'render',
      sourceId,
      version,
      base,
      id: 's1',
      concept: 'One comparison',
      start: 0,
      end: 0.5,
      width: 64,
      height: 48,
    }
    expect(await apply({ ...render, preview: true })).toMatchObject({
      params: { score: 56 },
    })
    expect((await current()).project.production!.pilots).toHaveLength(0)
    await apply(render)
    const ctx = await current()
    expect(ctx.project.production!.pilots[0]).toMatchObject({
      version,
      flow: { name: 'Test', steps: [{ tool: 'node' }, { tool: 'ffmpeg' }] },
    })
    expect(ctx.project.clips).toHaveLength(0)
    const asyncRender = { ...render, id: 'background', background: true }
    const start = await apply(asyncRender)
    if (!('jobId' in start)) throw Error('Expected a background job')
    expect(await apply(asyncRender)).toMatchObject({ jobId: start.jobId })
    expect(
      service.renderJobs.list({ ...ctx, sessionId: 'different' }),
    ).toHaveLength(0)
    await expect(
      apply({ ...asyncRender, concept: 'Different' }),
    ).rejects.toMatchObject({ code: 'production_job_conflict' })
    await vi.waitFor(
      () =>
        expect(service.renderJobs.list(ctx)).toMatchObject([
          {
            jobId: start.jobId,
            status: 'ready',
            step: { index: 2, count: 2, label: 'Picture' },
          },
        ]),
      { timeout: 10000 },
    )
    expect((await current()).project).toEqual(ctx.project)
    const collect = { ...render, id: 'background', jobId: start.jobId }
    await expect(apply({ ...collect, width: 128 })).rejects.toMatchObject({
      code: 'revision_conflict',
    })
    expect(await apply({ ...collect, preview: true })).toMatchObject({
      status: 'preview',
      detail: { id: 'background' },
    })
    expect((await current()).project).toEqual(ctx.project)
    expect(await apply(collect)).toMatchObject({ status: 'committed' })
    expect(service.renderJobs.list(ctx)).toEqual([])
    expect((await current()).project.production!.pilots).toHaveLength(2)
    const updated = await current()
    const next = await apply({ ...asyncRender, id: 'cancel' })
    if (!('jobId' in next)) throw Error('Expected a job for cancellation')
    await apply({ kind: 'cancelRender', jobId: next.jobId })
    expect(service.renderJobs.list(updated)[0]?.status).toBe('cancelled')
    await expect(
      apply({ ...render, id: 'cancel', jobId: next.jobId }),
    ).rejects.toMatchObject({ code: 'production_not_ready' })
    expect((await current()).project).toEqual(updated.project)
    const later = await apply({ ...asyncRender, id: 'stale' })
    if (!('jobId' in later)) throw Error('Expected job before another commit')
    await apply({
      kind: 'variant',
      sourceId,
      from: version,
      changes: [{ id: 'score', before: '56', after: '57' }],
      note: 'concurrent update',
    })
    await vi.waitFor(
      () =>
        expect(
          service.renderJobs.list(ctx).find((j) => j.jobId === later.jobId)
            ?.status,
        ).toBe('ready'),
      { timeout: 10000 },
    )
    await expect(
      apply({ ...render, id: 'stale', jobId: later.jobId }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    expect((await current()).project.production!.pilots).toHaveLength(2)
    await service.renderJobs.close()
    expect((await readdir(dir)).sort()).toEqual(
      ['parameters.json', 'prepare.cjs', entry].sort(),
    )
    expect(await readFile(join(dir, 'parameters.json'), 'utf8')).toBe(
      '{"score":55}',
    )
  },
  30000,
)

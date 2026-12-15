// Explicit local acceptance only. Each run uses fresh stateRoot and the native host child.
import { join, resolve } from 'node:path'
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  renameSync,
} from 'node:fs'
import {
  VideoProjectService,
  type VideoProjectSession,
} from '../../packages/core/src/editing/index'
import { GeneratedResourceLibrary } from '../../packages/core/src/media/resource-library'
import { ResourceCandidates } from '../../packages/core/src/media/resource-candidates'
import { createResourceTools } from '../../packages/core/src/editing/resource-tools'
import {
  enqueueAccepted,
  ownerId,
  status,
  work,
  packages,
} from '../../packages/core/src/editing/reuse/jobs'
import { hash } from '../../packages/core/src/editing/reuse/recipe'
import { active, loadTasks } from '../../packages/core/src/editing/review/tasks'
import { extract } from '../../packages/core/src/editing/reuse/extract'
import { instantiate } from '../../packages/core/src/editing/reuse/portability'
import type { ToolRunContext } from '../../packages/core/src/harness/tools/definition'
import assert from 'node:assert/strict'
const dir = resolve('dist/reuse-qa/objects-v2')
const index = Number(process.env.CR_SAMPLE)
assert(Number.isInteger(index) && index >= 0 && index < 20)
const { job, raw } = JSON.parse(
  readFileSync(join(dir, index + '.json'), 'utf8'),
)
const source = readFileSync(join(dir, index + '.mp4'))
assert.equal(job.sha, hash(source))
const item = extract(raw)
assert(item.status === 'candidate' && item.version === job.version)
const own = JSON.parse(process.env.CR_SELF!)
const root = mkdtempSync(join(dir, 'audit-' + index + '-'))
console.log(root)
const bytes = source
const stateRoot = process.env.CR_STATE ?? root
assert(stateRoot.startsWith(dir + '/audit-') && !stateRoot.includes('..'))
process.env.CUTROOM_DATA_DIR = stateRoot
process.env.CUTROOM_REUSE_PUBLISH = '1'
const library = new GeneratedResourceLibrary(join(stateRoot, 'library'))
const candidates = new ResourceCandidates(root, library)
const sessions = new Map<string, VideoProjectSession>()
const service = new VideoProjectService({
  resourceLibrary: library,
  getSession: (id) => sessions.get(id) ?? null,
  createBuildSession: (project_path, title) => {
    const session = {
      id: 's' + sessions.size,
      mode: 'build' as const,
      project_path,
      title,
    }
    sessions.set(session.id, session)
    return session
  },
  grantPreview: ({ file }) => file,
})
async function open(name: string) {
  const projectPath = join(root, name)
  mkdirSync(projectPath)
  return service.open({ projectPath, initialize: true })
}
const a = await open('source')
const { project, sessionId } = a
const id = enqueueAccepted(library.reuseRoot, project, raw)!
const owner = ownerId(project)
await work(library.reuseRoot, owner, id, async () =>
  candidates.generate(
    {
      kind: 'video',
      name: '可替换主体双样本',
      purpose: '独立审查两个输入的动效与可迁移性',
      source: {
        projectId: project.projectId,
        projectName: 'Cutroom',
        assetId: item.version,
        prompt: item.version,
      },
    },
    job.sha,
    async () => ({
      bytes,
      extension: '.mp4',
      provider: 'cutroom-native',
      receiptId: item.version,
    }),
    AbortSignal.timeout(10000),
  ),
)
const [row] = status(library.reuseRoot, owner, id)
assert(row?.state === 'waiting')
const tool = createResourceTools({
  service,
  resourceLibrary: library,
  resourceCandidates: candidates,
  authorizeReview: async (ctx) =>
    ctx.projectPath === a.projectPath
      ? { codex: true, model: process.env.CR_MODEL!, current: async () => true }
      : undefined,
  emit: () => {},
}).find((t) => t.name === 'video_resource_collect')!
const call = async (args: unknown) =>
  JSON.parse(
    String(
      await tool.execute(tool.parse(args), {
        agent: { session: { id: sessionId } },
        signal: AbortSignal.timeout(240000),
        name: tool.name,
        callId: 'sample-' + index,
      } as ToolRunContext),
    ),
  )
const self = await call({
  candidateId: row.candidate,
  review: {
    verdict: 'passed',
    reusable: true,
    sha256: job.sha,
    evidence: JSON.stringify({ ...own, version: item.version }),
  },
})
assert.equal(self.status, 'awaiting_independent')
const result = await call({ requestAssetReview: self.checkId })
const task = active(await loadTasks(a))!
const verdict = task.assetChecks?.find((c) => c.id === self.checkId)?.other
const state = status(library.reuseRoot, owner, id)[0]?.state
const audit = {
  index,
  result,
  verdict,
  state,
  receipt: task.receipts?.find((r) => r.subjectId === self.checkId),
  version: item.version,
  sha: job.sha,
}
writeFileSync(join(root, 'audit.json'), JSON.stringify(audit, null, 2))
console.log(JSON.stringify({ state, verdict }))
assert.equal(library.search().length, 0)
renameSync(a.projectPath, join(root, 'disconnected'))
const b = await open('target')
assert.notEqual(b.project.projectId, project.projectId)
const pack = packages(library.reuseRoot).find(
  (p) => hash(JSON.stringify(p)) === item.version,
)
if (state === 'published') {
  assert(pack)
  const rebound = instantiate(pack, '新输入', 195, 'new-photo')
  assert(!JSON.stringify(rebound).includes('PRIVATE'))
  writeFileSync(join(root, 'rebound.json'), JSON.stringify(rebound))
} else assert(!pack)

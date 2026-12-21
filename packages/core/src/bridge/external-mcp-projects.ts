import { createHash } from 'node:crypto'
import { stat } from 'node:fs/promises'
import type { VideoProjectService } from '../editing/project-store'
import type { VideoAnalysisService } from '../editing/analysis/service'

import type {
  ExternalMcpProjects,
  ProjectBinding,
} from './cutroom-mcp-contract'

export type {
  ExternalMcpProjects,
  McpConsent,
  ProjectBinding,
} from './cutroom-mcp-contract'

export function sameBinding(a: ProjectBinding, b: ProjectBinding) {
  return (
    a.sessionId === b.sessionId &&
    a.projectId === b.projectId &&
    a.path === b.path &&
    a.identity === b.identity
  )
}

export function externalMcpProjects(
  projects: () => VideoProjectService,
  knownPaths: () => string[],
  analysis: () => VideoAnalysisService,
  precisionModel?: () => string | undefined,
  creatorContext?: ExternalMcpProjects['creatorContext'],
): ExternalMcpProjects {
  async function identity(path: string) {
    const info = await stat(path, { bigint: true })
    return String(info.dev) + ':' + String(info.ino)
  }
  async function inspect(sessionId: string): Promise<ProjectBinding> {
    const { project, projectPath } = await projects().inspect(sessionId)
    return {
      sessionId,
      projectId: project.projectId,
      path: projectPath,
      name: project.name,
      identity: await identity(projectPath),
    }
  }
  return {
    inspect,
    creatorContext,
    async precision(binding, request) {
      const service = projects()
      const { sessionId } = binding
      if (!sameBinding(binding, await inspect(sessionId)))
        throw new Error('精剪工程绑定已改变。')
      const current = await service.editRunStatus({ sessionId })
      if (!request || current) {
        if (!current) return null
        const { runId, state, message, exportPath } = current
        return {
          runId,
          state,
          message,
          ...(state === 'delivered' ? { exportPath } : {}),
        }
      }
      if (
        precisionModel?.() !== request.model ||
        (await service.editingPermission({ sessionId })).mode !== 'managed'
      )
        throw new Error('请先在此工程启用托管，并使用与宿主相同的 CLI 模型。')
      if (!sameBinding(binding, await inspect(sessionId)))
        throw new Error('工程已切换。')
      const { runId, state } = await service.startEditRun({
        sessionId,
        brief: request.brief,
        mode: 'new',
      })
      return { runId, state }
    },
    async list() {
      const paths = [
        ...new Set([
          ...knownPaths(),
          ...(await projects().discoverDefaultWorkspaceProjects()),
        ]),
      ]
      const summaries = await projects().listSummaries(paths, 'binding')
      const found = []
      for (const p of summaries) {
        if (p.missing) continue
        const id = await identity(p.projectPath).catch(() => null)
        if (!id) continue
        found.push({
          key: createHash('sha256')
            .update(JSON.stringify([p.projectPath, id]))
            .digest('hex'),
          name: p.name ?? p.projectPath,
          path: p.projectPath,
          sessionId: p.sessionId,
          identity: id,
        })
      }
      return found
    },
    async open(path) {
      return inspect(
        (await projects().open({ projectPath: path, initialize: false }))
          .sessionId,
      )
    },
    async create(name) {
      return inspect((await projects().create({ name })).sessionId)
    },
    createRoot: () => projects().resolveDefaultProjectsRoot(),
    async transcripts(binding) {
      const { project, projectPath } = await projects().inspect(
        binding.sessionId,
      )
      if (
        project.projectId !== binding.projectId ||
        projectPath !== binding.path
      )
        throw new Error('工程绑定已失效。')
      const transcripts = []
      for (const asset of project.assets) {
        if (asset.kind !== 'audio' && asset.kind !== 'video') continue
        const cache = await analysis().readTranscript(projectPath, asset)
        if (cache)
          transcripts.push({
            assetId: asset.id,
            language: cache.language,
            segments: cache.segments,
          })
      }
      return {
        projectId: project.projectId,
        revision: project.revision,
        transcripts,
      }
    },
  }
}

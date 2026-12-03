import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { ToolRunContext } from '../harness/tools/definition'
import type { VideoProjectToolDeps } from './project-tool-types'
import {
  resolveFilmStructureTree,
  type FilmStructureCoverSummary,
} from './structure-tree'
import { timelineLayout } from './timeline-layout'
import { projectStructureOpSchema } from './types'

const treeReadInput = z
  .object({
    includeBranchItems: z.boolean().optional(),
    includeDiff: z.boolean().optional(),
  })
  .strict()

const structureApplyInput = z
  .object({
    expectedRevision: z.number().int().nonnegative().optional(),
    ops: z.array(projectStructureOpSchema).min(1).max(128),
    summary: z.string().trim().min(1).max(200).optional(),
  })
  .strict()

function sessionOf(context: ToolRunContext): string {
  if (!context.agent)
    throw new ToolError('剪辑工具只能在 Agent 回合内使用。', 'agent_required')
  return context.agent.session.id
}

async function listCoverSummaries(
  deps: VideoProjectToolDeps,
  sessionId: string,
  projectId: string,
): Promise<FilmStructureCoverSummary[]> {
  if (!deps.covers) return []
  try {
    const gallery = await deps.covers.get({ sessionId, projectId })
    const summaries: FilmStructureCoverSummary[] = []
    for (const set of gallery.sets) {
      for (const variant of set.variants) {
        if (!variant.assetId) continue
        summaries.push({
          setId: set.id,
          variantId: variant.id,
          aspectRatio: variant.ratio,
          assetId: variant.assetId,
          title: set.brief.title,
          primary: summaries.length === 0,
        })
      }
    }
    return summaries
  } catch {
    return []
  }
}

export function createStructureTools(deps: VideoProjectToolDeps) {
  const treeRead = defineTool({
    name: 'video_tree_read',
    description:
      'Read the live Film Structure Tree (root thesis, chapters, anchor-resolved scenes with current timeline start/end and trimmedSeconds, branches for motion/captions/camera/edit, and covers). Always prefer this to understand film structure without manually computing timestamps.',
    category: 'editing',
    input: treeReadInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const { project } = await deps.service.inspect(sessionId)
      const covers = await listCoverSummaries(deps, sessionId, project.projectId)
      const tree = resolveFilmStructureTree(project, covers)
      const diff =
        args.includeDiff && typeof deps.service.treeDiff === 'function'
          ? await deps.service.treeDiff({ sessionId })
          : undefined
      if (args.includeBranchItems) {
        return JSON.stringify({
          ...(diff !== undefined ? { ...tree, diff } : tree),
          chapters: tree.chapters.map((ch) => ({
            ...ch,
            scenes: ch.scenes.map((sc) => ({
              ...sc,
              motionNodes: sc.motionNodes.map(({ scene: _raw, ...rest }) => rest),
            })),
          })),
        })
      }
      return JSON.stringify({
        ...tree,
        ...(diff !== undefined ? { diff } : {}),
        chapters: tree.chapters.map((ch) => ({
          ...ch,
          scenes: ch.scenes.map((sc) => ({
            ...sc,
            motionNodes: sc.motionNodes.map(({ scene: _raw, ...rest }) => rest),
            branches: sc.branches.map((br) => ({
              id: br.id,
              kind: br.kind,
              label: br.label,
              count: br.count,
              summary: br.summary,
            })),
          })),
        })),
      })
    },
  })

  const structureApply = defineTool({
    name: 'video_structure_apply',
    description:
      'Create, update, or remove chapters, scenes, thesis, and rationale on the Film Structure Tree in one atomic undoable command. Anchor every scene by source_range (assetId + sourceIn/sourceOut) whenever possible so timeline cuts never cause drift; use clips anchor for multi-asset montage scenes.',
    category: 'editing',
    input: structureApplyInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const expectedRevision =
        args.expectedRevision ?? current.project.revision
      const result = await deps.service.mutate({
        sessionId,
        expectedRevision,
        command: { type: 'applyStructure', ops: args.ops },
        mutation: {
          source: 'agent-edit',
          summary: args.summary ?? '更新成片结构树',
        },
      })
      const layout = timelineLayout(result.project)
      deps.emit({
        event: 'video_project_changed',
        session_id: sessionId,
        revision: result.project.revision,
        totalDuration: layout.totalDuration,
      })
      const covers = await listCoverSummaries(deps, sessionId, result.project.projectId)
      const tree = resolveFilmStructureTree(result.project, covers)
      return JSON.stringify({
        applied: true,
        revision: result.project.revision,
        inferred: tree.inferred,
        chapterCount: tree.chapters.length,
        sceneCount: tree.chapters.reduce((n, ch) => n + ch.scenes.length, 0),
        chapters: tree.chapters.map((ch) => ({
          id: ch.id,
          code: ch.code,
          title: ch.title,
          start: ch.start,
          end: ch.end,
          scenes: ch.scenes.map((sc) => ({
            id: sc.id,
            code: sc.code,
            title: sc.title,
            start: sc.start,
            end: sc.end,
            trimmedSeconds: sc.trimmedSeconds,
            status: sc.status,
          })),
        })),
      })
    },
  })

  return [treeRead, structureApply]
}

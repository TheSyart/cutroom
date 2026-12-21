import { z } from 'zod'
import { resolveEditorialTree } from './editorial-tree'
import { editingProcessTree } from './process-tree'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { ToolRunContext } from '../harness/tools/definition'
import type { VideoProjectToolDeps } from './project-tool-types'
import {
  resolveFilmStructureTree,
  type FilmStructureCoverSummary,
} from './structure-tree'
import { resolveFilmStructureTreeWithFacts } from './structure-facts'
import { timelineLayout } from './timeline-layout'
import { projectStructureOpSchema } from './types'

const treeReadInput = z
  .object({
    includeBranchItems: z.boolean().optional(),
    includeEditorialTree: z
      .boolean()
      .optional()
      .describe(
        'Return the editor canvas hierarchy with stable node targets, preview ranges, and source ranges.',
      ),
    includeMediaProcess: z
      .boolean()
      .optional()
      .describe(
        'Return the latest media task attempts and their actual callId for retryOf.',
      ),
    editorialCueNumber: z
      .number()
      .int()
      .positive()
      .optional()
      .describe(
        'One-based subtitle number. Return only its editorial groups, children, parent scene and act, shot reuse and source ranges.',
      ),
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
      'Read scene.shot plans and timecoded reviewHints for editorial checks, then verify by actual playback. Read the saved film or current precision draft Structure Tree with thesis, chapters, anchor-resolved scenes, branches and covers. Each returned scene has a sceneNumber (one-based across chapters). To find the third scene, match the response sceneNumber 3 and its id to facts.sceneEntries[].sceneId. facts counts files, independent uses and scene entries separately. Pass includeBranchItems:true for stable clip/object use IDs, preview intervals, audio roles and source trims, and visible picture boundaries. Each boundary has its before/after pictures, cut frame, transition kind and half-open [startFrame,endFrame). unresolvedPictureTransitions contains stored records whose two adjacent shots no longer match. Each sceneEntry intersects a use with a scene. Pass includeEditorialTree:true to read the same input, act, scene, subtitle, shot, motion and scoped audio nodes displayed on the editor canvas. Missing roles are unmarked. unresolvedMotionBindings lists calls whose keys cannot be resolved from the object source.',
    category: 'editing',
    input: treeReadInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const draft = context.agent && (await deps.focusDraft?.(context.agent))
      const { project } = draft ?? (await deps.service.inspect(sessionId))
      const covers = await listCoverSummaries(
        deps,
        sessionId,
        project.projectId,
      )
      const tree = {
        ...resolveFilmStructureTreeWithFacts(project, covers),
        ...(draft && { runId: draft.runId, generation: draft.generation }),
      }
      if (args.editorialCueNumber) {
        const view = resolveEditorialTree(project, tree)
        const groups = Object.values(view.nodes).filter(
          (n) => n.type === 'cue' && n.cueNumber === args.editorialCueNumber,
        )
        const ids = groups.map((n) => n.id)
        const shotIds = new Set<string>()
        for (const id of ids) {
          const n = view.nodes[id]!
          ids.push(...n.children)
          if (n.shotId) shotIds.add(n.shotId)
        }
        const ancestors = new Set<string>()
        for (const group of groups) {
          let id = group.parent
          while (id) {
            ancestors.add(id)
            id = view.nodes[id]?.parent
          }
        }
        const kept = new Set([...ids, ...ancestors])
        return JSON.stringify({
          projectId: project.projectId,
          revision: project.revision,
          ...(draft && { runId: draft.runId, generation: draft.generation }),
          editorialCueNumber: args.editorialCueNumber,
          totalCues: project.subtitles.length,
          editorialTree: {
            root: view.root,
            inputs: [],
            nodes: Object.fromEntries(
              [...kept].map((id) => {
                const node = view.nodes[id]!
                return [
                  id,
                  {
                    ...node,
                    children: node.children.filter((child) => kept.has(child)),
                  },
                ]
              }),
            ),
            shots: Object.fromEntries(
              [...shotIds].map((id) => [id, view.shots[id]]),
            ),
          },
        })
      }
      const diff =
        args.includeDiff &&
        !draft &&
        typeof deps.service.treeDiff === 'function'
          ? await deps.service.treeDiff({ sessionId })
          : undefined
      let sceneCount = 0
      const chapters = tree.chapters.map((chapter) => ({
        ...chapter,
        scenes: chapter.scenes.map((scene) => ({
          ...scene,
          sceneNumber: ++sceneCount,
          motionNodes: scene.motionNodes.map(
            ({ scene: _raw, ...rest }) => rest,
          ),
          branches: args.includeBranchItems
            ? scene.branches
            : scene.branches.map(({ items: _items, ...summary }) => summary),
        })),
      }))
      const inspected = await deps.service.inspect(sessionId)
      return JSON.stringify({
        ...tree,
        registeredObjects: inspected.projectPath
          ? await (await import('./review/tasks')).objectIndex(inspected)
          : [],
        ...(args.includeEditorialTree && {
          editorialTree: resolveEditorialTree(project, tree),
        }),
        facts: args.includeBranchItems
          ? tree.facts
          : {
              counts: tree.facts.counts,
              files: tree.facts.files,
              unresolvedMotionBindings: tree.facts.unresolvedMotionBindings,
            },
        ...(args.includeMediaProcess &&
          context.agent && {
            mediaProcess: editingProcessTree(
              context.agent.session,
              project.projectId,
              {
                target: draft ? 'draft' : 'live',
                project,
                activeExternalCalls: deps.activeExternalMediaCalls?.(sessionId),
                ...(draft && {
                  runId: draft.runId,
                  generation: draft.generation,
                }),
              },
            )
              .nodes.filter((n) => n.media)
              .slice(-64)
              .map((n) => ({
                state: n.state,
                issue: n.issue,
                history: n.history,
                ...n.media,
              })),
          }),
        chapters,
        sceneCount,
        ...(diff !== undefined && { diff }),
      })
    },
  })

  const structureApply = defineTool({
    name: 'video_structure_apply',
    description:
      'Create, update, or remove chapters, scenes, thesis, and rationale on the Film Structure Tree in one atomic undoable command. For critical scenes add shot with subject, action, evidence (source, illustration or unverified), question, visibleAnswer, alternatives differing in narrative or staging, camera, transition and sound. Use shot.blocking.beats with increasing relative at (0..1), focus subject id, action and normalized pre-camera marks {subjectId,depth:front|middle|back,x,y,width,height}. Link cameraId, transferTo and occlusionReason when intentional. Inspect reviewHints and the actual render. Anchor every scene by source_range (assetId + sourceIn/sourceOut) whenever possible so timeline cuts never cause drift; use clips for multi-asset montage and timeline_range (start/end in timeline seconds) for fixed compositions, including scenes without source footage.',
    category: 'editing',
    input: structureApplyInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const expectedRevision = args.expectedRevision ?? current.project.revision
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
      const covers = await listCoverSummaries(
        deps,
        sessionId,
        result.project.projectId,
      )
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

import { narrativeAnswerer } from './narrative-review'
import type { VideoProject } from './types'
import { readReceiptMedia } from './review/receipts-read'
import { sceneReviewSchema, sceneDecisionSchema } from './review/scenes-schema'
import { sceneReview } from './review/scenes'
import { confirmScene } from './review/scene-consent'
import { registerObjectsSchema, registerObjects } from './review/objects'
import { intentInput } from './review/intent-schema'
import { declareIntent } from './review/intent'
import { receiptReadSchema } from './review/receipts'
import { reviewerRequestSchema } from './production/reviewer-request'
import { transferAction, transfer } from './production/transfer'
import { productionAction } from './production/schema'
import { assessmentInput } from './review/assessment'
import {
  actionSchema,
  decide,
  decisionSchema,
  taskAction,
  view,
} from './review/tasks'
import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { extname, isAbsolute } from 'node:path'
import { z } from 'zod'
import { handoffHistory } from '../bridge/handoff-history'
import { projectToolOutcomes } from '../bridge/tool-outcomes'
import { defineTool, ToolError } from '../harness/tools/definition'
import { appendDirectorNote, readDirectorNotes } from './director-notes'
import { projectOperation } from './mcp-operation'
import {
  discoverProductionArtifacts,
  inferArtifactFormat,
  productionArtifactRoleSchema,
  productionArtifactStatusSchema,
  prepareProductionArtifacts,
} from './production-artifacts'
import {
  readProjectManifest,
  updateProjectLineage,
  type ProjectLineage,
} from './project-manifest'
import type { VideoProjectToolDeps } from './project-tool-types'
import {
  readWorkspaceOutputReceipts,
  registerVerifiedLegacyExportReceipt,
  safeWorkspaceFile,
  verifyLegacyExportReceipt,
  workspaceInputs,
} from './workspace-inputs'

const input = z
  .object({
    media: receiptReadSchema.optional(),
    view: z.enum([
      'media',
      'task',
      'production',
      'reviews',
      'feedback',
      'history',
      'receipts',
      'documents',
      'document',
      'notes',
      'artifacts',
      'references',
    ]),
    taskId: z.uuid().optional(),
    groupId: z.string().min(1).max(128).optional(),
    sourceId: z.string().min(1).max(128).optional(),
    version: z.string().min(1).max(128).optional(),
    role: productionArtifactRoleSchema.optional(),
    operationId: z.string().trim().min(1).max(256).optional(),
    query: z.string().trim().min(1).max(200).optional(),
    fromSeq: z.number().int().nonnegative().optional(),
    seq: z.number().int().nonnegative().optional(),
    path: z.string().min(1).max(4096).optional(),
    offset: z.number().int().nonnegative().optional(),
  })
  .strict()

const artifactRegistrationSchema = z
  .object({
    role: productionArtifactRoleSchema,
    path: z.string().trim().min(1).max(4096),
    status: productionArtifactStatusSchema.optional(),
    label: z.string().trim().min(1).max(160).optional(),
  })
  .strict()

const lineagePatchSchema = z
  .object({
    sourceProjectId: z.string().trim().min(1).max(128).optional(),
    sourceProjectName: z.string().trim().min(1).max(200).optional(),
    baseRevision: z.number().int().nonnegative().optional(),
    variantLabel: z.string().trim().min(1).max(120).optional(),
    variantNote: z.string().trim().min(1).max(400).optional(),
    evidence: z.enum(['explicit', 'cloned', 'unknown']).optional(),
  })
  .strict()

const noteInput = z
  .object({
    intent: intentInput.optional(),
    registerObjects: registerObjectsSchema.optional(),
    sceneReview: sceneReviewSchema.optional(),
    sceneDecision: sceneDecisionSchema.optional(),
    archive: transferAction.optional(),
    production: productionAction.optional(),
    requestAssessment: reviewerRequestSchema.optional(),
    assessment: assessmentInput.optional(),
    taskAction: actionSchema.optional(),
    decision: decisionSchema.optional(),
    summary: z.string().trim().min(1).max(600).optional(),
    nextFocus: z.string().trim().min(1).max(400).optional(),
    goal: z.string().trim().max(400).optional(),
    styleDirective: z.string().trim().max(400).optional(),
    author: z.string().trim().min(1).max(120).optional(),
    artifacts: z.array(artifactRegistrationSchema).max(20).optional(),
    lineage: lineagePatchSchema.optional(),
    registerLegacyExportReceipt: z
      .union([z.boolean(), z.string().trim().min(1).max(256)])
      .optional(),
  })
  .strict()
  .refine((v) =>
    v.intent ||
    v.registerObjects ||
    v.sceneReview ||
    v.sceneDecision ||
    v.requestAssessment ||
    v.archive ||
    v.production ||
    v.assessment ||
    v.taskAction ||
    v.decision
      ? Object.keys(v).length === 1
      : Boolean(v.summary) ||
        (Boolean(v.registerLegacyExportReceipt) && Object.keys(v).length === 1),
  )
const pageSize = 12_000
const acceptsDocument = (ext: string) =>
  ext === '.md' ||
  ext === '.json' ||
  ext === '.txt' ||
  ext === '.srt' ||
  ext === '.vtt'

async function readDocument(
  root: string,
  path: string | undefined,
  offset: number,
) {
  if (
    !path ||
    isAbsolute(path) ||
    !acceptsDocument(extname(path).toLowerCase()) ||
    path
      .split(/[/\\]/)
      .some((part) => !part || part.startsWith('.') || part === 'node_modules')
  )
    throw new ToolError(
      '请使用工程内可读取的 JSON 或 Markdown 相对路径。',
      'invalid_handoff_path',
    )
  const absolute = await safeWorkspaceFile(root, path)
  if (!absolute)
    throw new ToolError(
      '工程文档不存在或已移动。',
      'handoff_document_unavailable',
    )
  const file = await open(
    absolute,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await file.stat()
    if (!stat.isFile())
      throw new ToolError('无法读取工程文档。', 'handoff_document_unavailable')
    const buffer = Buffer.alloc(pageSize + 1)
    const { bytesRead } = await file.read(buffer, 0, buffer.length, offset)
    let end = Math.min(bytesRead, pageSize)
    // A continuation byte just beyond the page means that character belongs on the next page.
    while (end < bytesRead && end > 0 && (buffer[end]! & 0xc0) === 0x80) end--
    return {
      path,
      offset,
      size: stat.size,
      text: buffer.toString('utf8', 0, end),
      nextOffset: offset + end < stat.size ? offset + end : null,
    }
  } finally {
    await file.close()
  }
}

export function createHandoffTool(
  deps: Pick<
    VideoProjectToolDeps,
    'service' | 'focusDraft' | 'resourceLibrary' | 'resourceCandidates'
  >,
) {
  return defineTool({
    name: 'video_handoff_read',
    description:
      'Use references to find candidate project videos by query, inspect their duration and hash before viewing. Use production to read subjects, events, pilot base, versions and background renderJobs. Pass sourceId and optionally version to verify and page files/parameters. Use task for frozen creative standards, resource reservations, comparison history, authorized direction, epoch and outstanding question, reviews for versions and feedback for the repair queue. Read this bound project and chat only. history searches original user messages, assistant replies, Ask decisions, todos and tool receipts; pass query or fromSeq, then seq and character offset for an exact long record. artifacts lists structured production files by logical role (script, shotbook, brief, review, delivery, reference) plus verified workspace output receipts; pass optional role to filter. documents lists project Markdown/JSON/text/caption documents alongside discovered productionArtifacts. document pages the original UTF-8 file by path and byte offset. Use video_tree_read for the current resolved scene structure. Follow nextSeq or nextOffset to continue.',
    input,
    category: 'editing',
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      if (!context.agent)
        throw new ToolError('需要一个已绑定的工程会话。', 'agent_required')
      const session = context.agent.session
      const snapshot = await deps.service.inspect(session.id)
      if (args.view === 'media') {
        if (!args.media)
          throw new ToolError('请指明受派的媒体任务。', 'review_unavailable')
        return readReceiptMedia(
          snapshot,
          args.media,
          context.signal,
          async (archive) =>
            (await import('./resource-tools')).reviewOriginalPath(
              deps,
              snapshot.project.projectId,
              archive,
            ),
        )
      }
      if (args.view === 'references') {
        const { findReferences } = await import('./review/references')
        return JSON.stringify(
          await findReferences(snapshot, args.query, args.offset),
        )
      }
      if (args.view === 'production') {
        const target = await deps.focusDraft?.(context.agent)
        const result = await (
          await import('./production/service')
        ).readProduction(
          target ? { ...snapshot, project: target.project } : snapshot,
          args.sourceId,
          args.version,
          args.offset,
          args.groupId,
        )
        return JSON.stringify({
          ...result,
          renderJobs: deps.service.renderJobs?.list(snapshot) ?? [],
          runId: target?.runId,
          generation: target?.generation,
        })
      }
      if (args.view === 'task' && !args.taskId) {
        const activeDraft = await deps.focusDraft?.(context.agent)
        if (activeDraft)
          return JSON.stringify({
            ...(await view(snapshot, args.view, undefined, args.offset)),
            precision: {
              runId: activeDraft.runId,
              generation: activeDraft.generation,
              treatmentApproved: activeDraft.treatmentApproved,
              guidance:
                '当前精剪由 treatment 控制。已有授权内的剪辑直接走精剪草稿，无需再为本次剪辑 create 同方向任务。新方向仍需按现有流程确认。',
            },
          })
      }
      if (['task', 'reviews', 'feedback'].includes(args.view))
        return JSON.stringify(
          await view(snapshot, args.view, args.taskId, args.offset),
        )
      const identity = {
        projectId: snapshot.project.projectId,
        revision: snapshot.project.revision,
      }
      const offset = args.offset ?? 0
      const query = args.query?.toLocaleLowerCase()
      if (args.view === 'history') {
        const rows = []
        let nextSeq: number | null = null
        for (const row of handoffHistory(
          session.events,
          true,
          args.seq ?? args.fromSeq ?? 0,
        )) {
          if (args.seq !== undefined && row.seq !== args.seq) break
          const match = query ? row.text.toLocaleLowerCase().indexOf(query) : 0
          if (match < 0) continue
          if (rows.length >= 8) {
            nextSeq = row.seq
            break
          }
          const start =
            args.seq !== undefined ? offset : Math.max(0, match - 80)
          const end = start + (args.seq !== undefined ? pageSize : 900)
          rows.push({
            ...row,
            text: row.text.slice(start, end),
            offset: start,
            totalCharacters: row.text.length,
            nextOffset: end < row.text.length ? end : null,
          })
        }
        return JSON.stringify({ ...identity, rows, nextSeq })
      }
      if (args.view === 'receipts') {
        const op = projectOperation.getStore()
        const mediaAuthorized = op
          ? op.source === 'external_mcp'
            ? Boolean(op.externalBinding && op.externalScope)
            : Boolean(op.model.trim())
          : true
        const projected = projectToolOutcomes(session)
        let rows = [...projected.latestByOperationId.values()].filter(
          (row) =>
            (!row.projectId || row.projectId === snapshot.project.projectId) &&
            (!args.operationId ||
              row.operationId === args.operationId ||
              row.subordinateIds?.clientOperationId === args.operationId),
        )
        if (args.fromSeq !== undefined) {
          rows = rows.filter((row) => row.seq >= args.fromSeq!)
        }
        if (query) {
          rows = rows.filter(
            (row) =>
              row.toolName.toLocaleLowerCase().includes(query) ||
              row.operationId.toLocaleLowerCase().includes(query) ||
              row.argumentsSummary.toLocaleLowerCase().includes(query),
          )
        }
        const page = rows.slice(offset, offset + 20).map((row) => {
          const mediaCount = row.mediaAttachmentIds?.length ?? 0
          return {
            seq: row.seq,
            operationId: row.operationId,
            projectId: row.projectId,
            origin: row.origin,
            source: row.source,
            turnId: row.turnId,
            toolName: row.toolName,
            argumentsSummary: row.argumentsSummary,
            status: row.status,
            mutated: row.mutated,
            revisionBefore: row.revisionBefore,
            revisionAfter: row.revisionAfter,
            ...(row.draft ? { draft: row.draft } : {}),
            targets: row.targets,
            ...(row.subordinateIds
              ? { subordinateIds: row.subordinateIds }
              : {}),
            ...(row.reconcileReason
              ? { reconcileReason: row.reconcileReason }
              : {}),
            ...(row.recoveredFromLastMutation
              ? { recoveredFromLastMutation: true }
              : {}),
            recordedAt: row.recordedAt,
            media:
              mediaCount === 0
                ? { count: 0, status: 'none' as const }
                : mediaAuthorized
                  ? {
                      count: mediaCount,
                      status: 'available' as const,
                      attachmentIds: row.mediaAttachmentIds,
                    }
                  : {
                      count: mediaCount,
                      status: 'unavailable' as const,
                      reason: 'media_unauthorized' as const,
                    },
          }
        })
        return JSON.stringify({
          ...identity,
          lastMutation: snapshot.project.lastMutation ?? null,
          mediaAuthorized,
          receipts: page,
          nextOffset: offset + 20 < rows.length ? offset + 20 : null,
        })
      }
      const root = await realpath(snapshot.projectPath)
      if (args.view === 'notes') {
        const directorNotes = await readDirectorNotes(root)
        return JSON.stringify({ ...identity, directorNotes })
      }
      if (args.view === 'artifacts') {
        const [allArtifacts, outputReceipts, legacyCandidate, manifest] =
          await Promise.all([
            discoverProductionArtifacts(root, snapshot.project.projectId),
            readWorkspaceOutputReceipts(root, snapshot.project.projectId),
            verifyLegacyExportReceipt(snapshot),
            readProjectManifest(root),
          ])
        const artifacts = allArtifacts.filter(
          (entry) =>
            (!args.role || entry.role === args.role) &&
            (!query ||
              entry.path.toLocaleLowerCase().includes(query) ||
              (entry.label?.toLocaleLowerCase().includes(query) ?? false)),
        )
        return JSON.stringify({
          ...identity,
          artifacts,
          outputReceipts,
          lineage:
            manifest?.projectId === snapshot.project.projectId
              ? (manifest.lineage ?? null)
              : null,
          ...(legacyCandidate &&
          !outputReceipts.some((r) => r.path === legacyCandidate.path)
            ? { verifiedLegacyReceiptCandidate: legacyCandidate }
            : {}),
        })
      }
      if (args.view === 'document') {
        const [page, artifacts] = await Promise.all([
          readDocument(root, args.path, offset),
          discoverProductionArtifacts(root, snapshot.project.projectId),
        ])
        const matched = artifacts.find((entry) => entry.path === page.path)
        return JSON.stringify({
          ...identity,
          ...page,
          format: matched?.format ?? inferArtifactFormat(page.path) ?? 'text',
          ...(matched
            ? {
                role: matched.role,
                status: matched.status,
                ...(matched.revision !== undefined
                  ? { artifactRevision: matched.revision }
                  : {}),
                source: matched.source,
              }
            : {}),
        })
      }
      const [documents, productionArtifacts] = await Promise.all([
        workspaceInputs(root, 1000, acceptsDocument),
        discoverProductionArtifacts(root, snapshot.project.projectId),
      ])
      const paths = documents.filter(
        (path) => !query || path.toLocaleLowerCase().includes(query),
      )
      return JSON.stringify({
        ...identity,
        paths: paths.slice(offset, offset + 40),
        productionArtifacts: productionArtifacts.filter(
          (entry) => !args.role || entry.role === args.role,
        ),
        indexAtLimit: documents.length === 1000,
        nextOffset: offset + 40 < paths.length ? offset + 40 : null,
      })
    },
  })
}

export function createDirectorNoteTool(
  deps: Pick<
    VideoProjectToolDeps,
    | 'agentExport'
    | 'service'
    | 'emit'
    | 'focusDraft'
    | 'stageProduction'
    | 'narrativeQuestions'
    | 'requestAssessment'
    | 'authorizeReview'
  >,
) {
  return defineTool({
    name: 'video_handoff_note',
    description:
      'For precision take adoption, preview production.kind=adopt and read any narrativeReview. Fix flagged splices before submitting the identical proposal with narrativeReviewId=proposalId. For a long production render, preview it and use background=true. Poll video_handoff_read view=production. When ready repeat the same render with the jobId and omit background to register the verified pilot. cancelRender takes jobId. Explicit unattended execution on an authorized project requires taskAction.unattended=true at creation with input=footage or, in managed mode, a validated screenplay for topic with creative or lockedScript with originalWording. Use archive alone to pack, verify, copy or migrate the project via new sibling directory names. Use migrate only on explicit transfer of ownership, never for backup. For a changed duration preview adopt with replaceClipId and retime. Use mode ripple or fixed. Match a fixed cut with a rerender or absorb the change in a following still via elasticHoldId. Set protectedIds for anchors. Send captions.replaceIds and captions.cues with local seconds, highlights and rebind for dependencies. Supply local onsets for actions and narration for a bound new take. Check the returned shift and seams before committing. Use production alone, with expectedRevision (and runId + generation for a draft) from video_handoff_read(view=production). Bind scene/object/part IDs with group, animate and override; events attach motion, camera and sound to dialogue. Register files relative to production/. Inspect pinned Blender or Remotion sources and locally approved custom *.cutroom-flow.json workflows before rendering. Use variant for bounded parameters, preview render to check the host and clock, then render and review the resulting pilot. For unsupported tools use checkout and return a pilot from a capable local host. Keep earlier takes when dependencies are unavailable. Use cueVariant to apply {time} from a named event to a source binding. Verify each pilot, then adopt just the selected take. On creative tasks use requestAssessment phase blind then informed for each version and revise the actual project. Only for alternatives explicitly requested by the user set policy.creative.alternatives=true and submit taskAction kind direct (taskId,epoch,requestId,decision) to compare candidates. Use requestAssessment alone with versionId and sha256 to request a separate authorized viewer. Before authoring an intentional hold use intent alone (project seconds and cue). Register complete subjects using registerObjects (preview first). Read task for scene fingerprints. Submit sceneReview separately per role with versionId and per-scene items, observations and issues. Only after three failed repairs use sceneDecision and obtain explicit host user confirmation. An invited reviewOnly child must use video_handoff_read(view=media,media={subjectId,sha256,action:claim/read/confirm/status}) for the required windows; a report alone is insufficient. Use assessment alone with the exact version ID and SHA-256, report actual visual and audio coverage. The maker submits role=director after self-check. Only a fresh host subagent on a separate MCP connection under the same host credential may submit role=independent with hostReview {freshContext:true,subagent:true,observations:[{at,kind,detail}]}. Supply video observations for full viewing and audio observations for listening. For each reviewWindows entry in order supply hostReview.changes [{at,before,after}] describing a distinct visible transition at that cue, plus a video observation. For audio films over 8s require hostReview.playback [{start,end,rate:1,sync}] covering the exact duration continuously from 0, each <=8s with a distinct sound-picture observation, only after actual synchronized viewing. Never infer playback from samples. No fallback. Missing evidence permits preview only. Use decision alone for a pending task question during a draft, quoting the latest actual user reply verbatim. Re-read task and preview again. Use taskAction alone to create (requestId UUID, policy.direction, explicit protectedSections), propose a changed policy (explain the change, wait for the user to approve before applying it), takeover only on explicit continuation, claim or record result. Use registerLegacyExportReceipt alone to verify the existing legacy export receipt under production/ without appending a note. Artifacts accept project-relative documents only, never an MP4 path. Otherwise record a concise shared director note (.cutroom/director-notes.json), optionally register/confirm structured production artifacts (.cutroom/production-index.json, e.g. script JSON or SHOTBOOK.md by role), or verify and formally register a supported legacy export receipt so both the in-app Cutroom Agent and external MCP Agents stay aligned.',
    input: noteInput,
    category: 'editing',
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      if (!context.agent)
        throw new ToolError('需要一个已绑定的工程会话。', 'agent_required')
      const session = context.agent.session
      const snapshot = await deps.service.inspect(session.id)
      if (
        args.intent ||
        args.registerObjects ||
        args.sceneReview ||
        args.sceneDecision
      ) {
        const draft = await deps.focusDraft?.(context.agent)
        const target = draft
          ? { ...snapshot, project: draft.project }
          : snapshot
        if (args.intent)
          return JSON.stringify(await declareIntent(target, args.intent))
        if (args.registerObjects)
          return JSON.stringify(
            await registerObjects(target, args.registerObjects),
          )
        if (args.sceneReview)
          return JSON.stringify(await sceneReview(target, args.sceneReview))
        return JSON.stringify(
          await confirmScene(target, args.sceneDecision!, session.events),
        )
      }
      if (args.archive) {
        if (
          args.archive.kind === 'migrate' &&
          (await deps.focusDraft?.(context.agent))
        )
          throw new ToolError('请先结束精剪再迁移工程。', 'draft_active')
        return JSON.stringify(
          await transfer(snapshot, args.archive, context.signal),
        )
      }
      if (args.production) {
        const agent = context.agent
        const target = await deps.focusDraft?.(agent)
        if (
          args.production.runId !== target?.runId ||
          args.production.generation !== target?.generation ||
          (target && !deps.stageProduction)
        )
          throw new ToolError(
            '制作目标已切换，请重新读取工程与草稿代次。',
            'draft_generation_conflict',
          )
        const action = args.production
        const stage = deps.stageProduction
        const submit =
          target && stage
            ? (project: VideoProject, preview: boolean) =>
                stage(
                  agent,
                  target.runId,
                  target.generation,
                  project,
                  context.signal,
                  {
                    preview,
                    id:
                      action.kind === 'adopt'
                        ? action.narrativeReviewId
                        : undefined,
                    confirm: narrativeAnswerer(
                      deps.narrativeQuestions,
                      context,
                    ),
                  },
                )
            : undefined
        const result = await (
          await import('./production/service')
        ).runProduction(
          deps.service,
          target ? { ...snapshot, project: target.project } : snapshot,
          action,
          context.signal,
          submit
            ? {
                preview: (project) => submit(project, true),
                apply: (project) => submit(project, false),
              }
            : undefined,
        )
        if (
          'status' in result &&
          result.status === 'committed' &&
          'revision' in result &&
          result.revision !== undefined
        ) {
          const { timelineLayout } = await import('./timeline')
          const fresh = await deps.service.inspect(session.id)
          deps.emit({
            event: 'video_project_changed',
            session_id: session.id,
            revision: fresh.project.revision,
            totalDuration: timelineLayout(fresh.project).totalDuration,
          })
        }
        return JSON.stringify(result)
      }
      if (args.requestAssessment) {
        if (!deps.requestAssessment)
          return JSON.stringify({
            unavailable: true,
            reason: '宿主未提供独立审片资源',
          })
        const request = args.requestAssessment
        if (request.autoDirector) {
          const { own, loadTasks } = await import('./review/tasks')
          const { selfReviewed } = await import('./review/receipts')
          const task = own(snapshot, await loadTasks(snapshot))
          const edition = task.versions.at(-1)
          if (
            !edition ||
            edition.versionId !== request.versionId ||
            edition.sha256 !== request.sha256 ||
            edition.pilotId ||
            edition.reviewRange ||
            task.creative ||
            task.pending ||
            request.start !== undefined ||
            request.end !== undefined ||
            request.phase === 'informed' ||
            (await deps.service.editingPermission?.({ sessionId: session.id }))
              ?.mode !== 'managed'
          )
            throw new ToolError(
              '自动双审仅支持已授权托管工程的当前完整候选。',
              'review_unavailable',
            )
          if (!selfReviewed(task, edition)) {
            const checked = await deps.requestAssessment(
              snapshot,
              { ...request, maxCostUsd: 0 },
              context.signal,
              () => deps.authorizeReview?.(snapshot, context),
              true,
            )
            if ('unavailable' in checked) return JSON.stringify(checked)
            const { hostReview: _, ...report } = checked.report
            if (
              !('sceneReview' in checked) ||
              !checked.sceneReview ||
              report.visual !== 'full' ||
              (edition.hasAudio !== false && report.audio !== 'listened')
            )
              throw new ToolError(
                '制作端缺少完整音画或逐幕意见。',
                'review_unavailable',
              )
            const draft = await deps.focusDraft?.(context.agent)
            const items = checked.sceneReview.items.filter(
              (item) =>
                !task.sceneState?.reports.some(
                  (r) =>
                    r.role === 'director' &&
                    r.reviewer === task.owner &&
                    r.epoch === task.epoch &&
                    r.versionId === edition.versionId &&
                    r.sha256 === edition.sha256 &&
                    r.sceneId === item.sceneId &&
                    r.fingerprint === item.fingerprint,
                ),
            )
            const perScene = items.length
              ? await sceneReview(
                  draft ? { ...snapshot, project: draft.project } : snapshot,
                  { ...checked.sceneReview, items, role: 'director' },
                )
              : { results: [] }
            const self = await (
              await import('./review/render')
            ).recordAssessment(
              snapshot,
              { ...report, role: 'director' },
              undefined,
              checked.evidence,
            )
            if (
              !self.selfChecked ||
              self.required.length > 0 ||
              perScene.results.some((r) => !r.ok) ||
              report.issues.some((i) => i.severity === 'required')
            )
              return JSON.stringify({ state: 'repair', self, perScene, report })
          }
        }
        const result = await deps.requestAssessment(
          snapshot,
          args.requestAssessment,
          context.signal,
          () => deps.authorizeReview?.(snapshot, context),
        )
        if ('unavailable' in result) return JSON.stringify(result)
        const review = await (
          await import('./review/render')
        ).recordAssessment(
          snapshot,
          result.report,
          result.reviewer,
          result.evidence,
        )
        let perScene
        if ('sceneReview' in result && result.sceneReview) {
          const draft = await deps.focusDraft?.(context.agent)
          try {
            perScene = await sceneReview(
              draft ? { ...snapshot, project: draft.project } : snapshot,
              sceneReviewSchema.parse(result.sceneReview),
              result.reviewer,
            )
          } catch (error) {
            // Full AV evidence has already been committed. Preserve the
            // review and its defects even when no scene can be signed off.
            if (!(
              error instanceof Error &&
              'code' in error &&
              error.code === 'review_unavailable'
            ))
              throw error
            return JSON.stringify({
              ...result,
              review,
              state: 'blocked',
              reason: error.message,
            })
          }
          if (perScene.results.some((r) => !r.ok))
            return JSON.stringify({
              ...result,
              review,
              perScene,
              state: 'blocked',
            })
        }
        return JSON.stringify({ ...result, review, perScene })
      }
      if (
        args.assessment?.role === 'independent' &&
        !args.assessment.hostReview
      )
        throw new ToolError(
          '请由宿主另开全新上下文的子 Agent，使用 reviewOnly 连接提交 hostReview。',
          'reviewer_conflict',
        )
      if (args.assessment) {
        const assessment = args.assessment
        const result = await (
          await import('./review/render')
        ).recordAssessment(snapshot, assessment)
        if (
          assessment.role === 'director' &&
          result.selfChecked &&
          deps.agentExport?.getReviewServer
        ) {
          try {
            const server = await deps.agentExport.getReviewServer()
            const reviewMediaUrl = await server.mediaLink(
              snapshot,
              assessment.versionId,
              assessment.sha256,
            )
            return JSON.stringify({ ...result, reviewMediaUrl })
          } catch {
            return JSON.stringify({ ...result, reviewMediaUnavailable: true })
          }
        }
        return JSON.stringify(result)
      }
      if (args.decision)
        return JSON.stringify(
          await decide(snapshot, args.decision, session.events),
        )
      if (args.taskAction) {
        const target =
          args.taskAction.kind === 'direct'
            ? await deps.focusDraft?.(context.agent)
            : undefined
        const result = await taskAction(
          target ? { ...snapshot, project: target.project } : snapshot,
          args.taskAction,
          args.taskAction.kind === 'create' &&
            args.taskAction.unattended === true &&
            (await deps.service.editingPermission?.({ sessionId: session.id }))
              ?.mode === 'managed',
        )
        const site = deps.agentExport
        if (
          args.taskAction.kind === 'create' &&
          site?.getReviewServer &&
          site.reviewSiteDirectory &&
          'owned' in result &&
          result.owned
        ) {
          // Creation is durable even when the local listener temporarily fails.
          try {
            const reviewUrl = await (
              await site.getReviewServer()
            ).link(
              snapshot,
              site.reviewSiteDirectory,
              args.taskAction.requestId,
            )
            return JSON.stringify({
              ...result,
              reviewUrl,
              ...(result.pending
                ? {
                    next: args.taskAction.policy.screenplay
                      ? '请在当前对话一次展示 reviewUrl、正式正文与制作方向，待确认后继续。'
                      : '请立即在当前对话发出 reviewUrl 和待确认方向，等待用户回复。不要先执行剪辑或发起第二个动效审批。',
                  }
                : {}),
            })
          } catch {
            return JSON.stringify({
              ...result,
              reviewUnavailable: true,
              retryAction: 'review_link',
            })
          }
        }
        return JSON.stringify(result)
      }
      const op = projectOperation.getStore()
      const isExternal = op?.source === 'external_mcp'
      const defaultAuthor = isExternal ? 'External MCP Agent' : 'Cutroom Agent'
      const root = snapshot.projectPath
      const { projectId, revision } = snapshot.project
      // Validate the entire request before writing any of its independent files.
      const commitArtifacts = args.artifacts?.length
        ? await prepareProductionArtifacts(
            root,
            projectId,
            args.artifacts.map((item) => ({ ...item, revision })),
          )
        : undefined
      if (
        args.lineage &&
        (await readProjectManifest(root))?.projectId !== projectId
      )
        throw new ToolError(
          '无法验证当前工程的谱系。',
          'invalid_project_lineage',
        )
      const written: string[] = []
      try {
        let registeredLegacyReceipt:
          | Awaited<ReturnType<typeof registerVerifiedLegacyExportReceipt>>
          | undefined
        if (args.registerLegacyExportReceipt) {
          const receiptPath =
            typeof args.registerLegacyExportReceipt === 'string'
              ? args.registerLegacyExportReceipt
              : 'production/导出回执.json'
          registeredLegacyReceipt = await registerVerifiedLegacyExportReceipt(
            snapshot,
            receiptPath,
          )
          if (!registeredLegacyReceipt) {
            throw new ToolError(
              `无法校验并登记旧导出回执「${receiptPath}」：文件不在白名单、工程 ID 不匹配、格式无效或目标媒体字节校验未通过。`,
              'invalid_legacy_export_receipt',
            )
          }

          written.push('交付回执')
          if (!args.summary)
            return JSON.stringify({
              projectId,
              revision,
              registeredExportOutput: registeredLegacyReceipt,
            })
        }
        const registeredArtifacts = commitArtifacts
          ? (await commitArtifacts()).entries
          : undefined
        if (registeredArtifacts) written.push('制作资料')
        let updatedLineage: ProjectLineage | null | undefined
        if (args.lineage) {
          updatedLineage = await updateProjectLineage(
            snapshot.projectPath,
            snapshot.project.projectId,
            {
              ...args.lineage,
              evidence: args.lineage.evidence ?? 'explicit',
            },
          )

          if (!updatedLineage)
            throw new ToolError('工程谱系写入失败。', 'invalid_project_lineage')
          written.push('工程谱系')
        }
        const { document, entry } = await appendDirectorNote(
          snapshot.projectPath,
          {
            author: args.author ?? defaultAuthor,
            source: isExternal ? 'external_mcp' : 'in_app',
            summary: args.summary!,
            nextFocus: args.nextFocus,
            revision: snapshot.project.revision,
            goal: args.goal,
            styleDirective: args.styleDirective,
          },
        )
        return JSON.stringify({
          projectId: snapshot.project.projectId,
          revision: snapshot.project.revision,
          entry,
          totalNotes: document.notes.length,
          goal: document.goal ?? null,
          styleDirective: document.styleDirective ?? null,
          ...(registeredArtifacts
            ? { productionArtifacts: registeredArtifacts }
            : {}),
          ...(updatedLineage !== undefined ? { lineage: updatedLineage } : {}),
          ...(registeredLegacyReceipt
            ? { registeredExportOutput: registeredLegacyReceipt }
            : {}),
        })
      } catch (cause) {
        if (!written.length) throw cause
        throw new ToolError(
          '备注未写入。已写入' +
            written.join('、') +
            '。' +
            (cause instanceof Error ? cause.message : String(cause)),
          'handoff_partial_write',
          { cause },
        )
      }
    },
  })
}

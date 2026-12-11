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
  upsertProductionArtifacts,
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
    view: z.enum([
      'history',
      'receipts',
      'documents',
      'document',
      'notes',
      'artifacts',
    ]),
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
    summary: z.string().trim().min(1).max(600),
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

export function createHandoffTool(deps: Pick<VideoProjectToolDeps, 'service'>) {
  return defineTool({
    name: 'video_handoff_read',
    description:
      'Read this bound project and chat only. history searches original user messages, assistant replies, Ask decisions, todos and tool receipts; pass query or fromSeq, then seq and character offset for an exact long record. artifacts lists structured production files by logical role (script, shotbook, brief, review, delivery, reference) plus verified workspace output receipts; pass optional role to filter. documents lists project Markdown/JSON/text/caption documents alongside discovered productionArtifacts. document pages the original UTF-8 file by path and byte offset. Use video_tree_read for the current resolved scene structure. Follow nextSeq or nextOffset to continue.',
    input,
    category: 'editing',
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      if (!context.agent)
        throw new ToolError('需要一个已绑定的工程会话。', 'agent_required')
      const session = context.agent.session
      const snapshot = await deps.service.inspect(session.id)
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
  deps: Pick<VideoProjectToolDeps, 'service'>,
) {
  return defineTool({
    name: 'video_handoff_note',
    description:
      'Record a concise shared director note (.cutroom/director-notes.json), optionally register/confirm structured production artifacts (.cutroom/production-index.json, e.g. script JSON or SHOTBOOK.md by role), or verify and formally register a whitelisted legacy export receipt (production/导出回执.json) so both the in-app Cutroom Agent and external MCP Agents stay aligned.',
    input: noteInput,
    category: 'editing',
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      if (!context.agent)
        throw new ToolError('需要一个已绑定的工程会话。', 'agent_required')
      const session = context.agent.session
      const snapshot = await deps.service.inspect(session.id)
      const op = projectOperation.getStore()
      const isExternal = op?.source === 'external_mcp'
      const defaultAuthor = isExternal ? 'External MCP Agent' : 'Cutroom Agent'
      const { document, entry } = await appendDirectorNote(
        snapshot.projectPath,
        {
          author: args.author ?? defaultAuthor,
          source: isExternal ? 'external_mcp' : 'in_app',
          summary: args.summary,
          nextFocus: args.nextFocus,
          revision: snapshot.project.revision,
          goal: args.goal,
          styleDirective: args.styleDirective,
        },
      )
      let registeredArtifacts:
        | Awaited<ReturnType<typeof upsertProductionArtifacts>>['entries']
        | undefined
      if (args.artifacts?.length) {
        const updatedIndex = await upsertProductionArtifacts(
          snapshot.projectPath,
          snapshot.project.projectId,
          args.artifacts.map((item) => ({
            ...item,
            revision: snapshot.project.revision,
          })),
        )
        registeredArtifacts = updatedIndex.entries
      }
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
      }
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
      }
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
    },
  })
}

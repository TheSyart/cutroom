import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { extname, isAbsolute } from 'node:path'
import { z } from 'zod'
import { handoffHistory } from '../bridge/handoff-history'
import { defineTool, ToolError } from '../harness/tools/definition'
import { appendDirectorNote, readDirectorNotes } from './director-notes'
import { projectOperation } from './mcp-operation'
import type { VideoProjectToolDeps } from './project-tool-types'
import { safeWorkspaceFile, workspaceInputs } from './workspace-inputs'

const input = z
  .object({
    view: z.enum(['history', 'documents', 'document', 'notes']),
    query: z.string().trim().min(1).max(200).optional(),
    fromSeq: z.number().int().nonnegative().optional(),
    seq: z.number().int().nonnegative().optional(),
    path: z.string().min(1).max(4096).optional(),
    offset: z.number().int().nonnegative().optional(),
  })
  .strict()

const noteInput = z
  .object({
    summary: z.string().trim().min(1).max(600),
    nextFocus: z.string().trim().min(1).max(400).optional(),
    goal: z.string().trim().max(400).optional(),
    styleDirective: z.string().trim().max(400).optional(),
    author: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
const pageSize = 12_000
const acceptsDocument = (ext: string) => ext === '.md' || ext === '.json'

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
      'Read this bound project and chat only. history searches original user messages, assistant replies, Ask decisions, todos and tool receipts; pass query or fromSeq, then seq and character offset for an exact long record. documents lists project JSON and Markdown, optionally matching query in the path. document pages the original UTF-8 file by path and byte offset. Use video_tree_read for the current resolved scene structure. Follow nextSeq or nextOffset to continue.',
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
      const root = await realpath(snapshot.projectPath)
      if (args.view === 'notes') {
        const directorNotes = await readDirectorNotes(root)
        return JSON.stringify({ ...identity, directorNotes })
      }
      if (args.view === 'document') {
        const page = await readDocument(root, args.path, offset)
        return JSON.stringify({ ...identity, ...page })
      }
      const documents = await workspaceInputs(root, 1000, acceptsDocument)
      const paths = documents.filter(
        (path) => !query || path.toLocaleLowerCase().includes(query),
      )
      return JSON.stringify({
        ...identity,
        paths: paths.slice(offset, offset + 40),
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
      'Record a concise shared director note (.cutroom/director-notes.json) so both the in-app Cutroom Agent and external MCP Agents (Codex, Claude Code, Cursor, etc.) stay aligned on creative direction, completed milestones, and the next editing focus.',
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
      return JSON.stringify({
        projectId: snapshot.project.projectId,
        revision: snapshot.project.revision,
        entry,
        totalNotes: document.notes.length,
        goal: document.goal ?? null,
        styleDirective: document.styleDirective ?? null,
      })
    },
  })
}

import { CUTROOM_VERSION } from './release-version.js'
import { verifiedReviewHost, verifyReviewHost } from './verified-review-host'
import { sceneConsent } from '../editing/review/scene-consent'
import { DIRECTOR_PROTOCOL } from '../editing/review/director-prompt.js'
import { createHash, createHmac, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  isInitializeRequest,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { join } from 'node:path'
import { ExternalMcpOwners } from './external-mcp-owners'
import { ExternalMcpSession } from './external-mcp-session'
import type { CutroomMcpHostDelegate } from './cutroom-mcp-contract'

type Connection = {
  principal: string
  handle(
    req: IncomingMessage,
    res: ServerResponse,
    body?: unknown,
  ): Promise<void>
  close(): Promise<void>
}
function error(
  res: ServerResponse,
  status: number,
  code: number,
  message: string,
) {
  res
    .writeHead(status, { 'content-type': 'application/json' })
    .end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code, message } }))
}
function label(value: string | undefined) {
  return (
    value
      ?.replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .slice(0, 80) || 'unknown'
  )
}
export const EXTERNAL_CUTROOM_MCP_INSTRUCTIONS = [
  'You are connected to Cutroom, an AI-native local video editing studio.',
  '',
  '## Step 0 — Project Binding',
  '1. Call `cutroom_project({ action: "status" })` first. If unbound (`null`), call `cutroom_project({ action: "list" })` then `open` (with `key`) or `create` (with `name`).',
  'Include a concise brief on status, open or create to retrieve task-specific creator context after authorization. Read the live tools/list before execution.',
  '2. Pass `focus: true` only when intentionally bringing the project to the foreground in Cutroom Desktop. Check returned `projectSkills` for project-specific workflows.',
  '',
  '3. Each MCP connection must explicitly bind. Never share an editing connection between conversations. For an occupied project use takeoverId to request host confirmation. Without elicitation require the original owner to release. Use release when relinquishing the project. For independent reports only use open with reviewOnly:true on a separate connection.',
  '## Direction and local review',
  DIRECTOR_PROTOCOL,
  'For a film task, read video_handoff_read(view=task). Create via video_handoff_note(taskAction={kind:create,requestId:UUID,policy:{direction,protectedSections},mode:ordinary|managed}). Use managed only on explicit delegation. Take over with taskId and epoch only to continue the same task.',
  'For changes of creative direction beyond the approved scope, use taskAction kind propose with the full revised policy and change summary. Present pending questions in this conversation as a card or plain text. Stop affected writes and wait. Only after explicit reply use video_edit_apply(decision={taskId,epoch,questionId,choice,reply}), preview again and check the latest revision. Never invent approval or wait for a desktop dialog.',
  'At rough, fine and revision completion automatically call video_export(action=review,stage=rough|fine|revision,background=true). Poll status by jobId until verified. On demand use stage=requested. Share reviewUrl locally. Never build a separate server. Read video_handoff_read(view=feedback) after writes, before rendering and before completion. Claim and resolve with taskAction. Use prepare_final then deliver with QA and versionId. Ordinary delivery requires explicit confirmation of that exact version.',
  '## Skill Router — Load Before Authoring (`cutroom_skill`)',
  'Call `cutroom_skill({ action: "read", name, reference? })` BEFORE authoring complex edits, camera moves, motion scenes, voiceover, covers, or exports:',
  '- `script-writer`: Chinese narration, hook comparison and production plans (references/script.md#W1)',
  '- `concept-explainer`: audience-specific causal demos and visual checks',
  '- `editorial-director`: full-film outline, storyboard, pacing & real-footage inventory',
  '- `precision-editing`: talking-head cleanup (`cutSourceRanges` + `video_speech_audit`)',
  '- `subtitle-craft`: caption segmentation, highlights & `.srt` export',
  '- `camera-and-transitions`: screencast `stage_pip` + native `addCameraClip`, 2D, 3D and transitions by purpose',
  '- `motion-director`: 2.5D/3D motion scenes (`video_motion_*`, `#IH1` style recipes, `#L1` offline logos, `#S4` audit)',
  '- `audio-designer`: cloned-voice TTS (`video_synthesize_speech`), SFX (`video_generate_sound`), loudness',
  '- `video-cover`: 16:9 master first, then same-set `expand` (`background: true` + `status` for multi-ratio sets)',
  '- `platform-publish`: `platform_list` + `video_export` verification',
  'Tip: Pass `reference` with `#ID` (e.g. `references/styles/industrial-hardware.md#IH1`) to load a single section. Read example copy separately from data/*.zh-CN.json#ID.',
  '',
  '## 4 Hard Guardrails',
  '1. **Screencast zoom**: Use native `addCameraClip` + `stage_pip` (`video_edit_apply`) instead of baking zoomed MP4s offline.',
  '2. **Overlay layering**: In `mode: "overlay"`, ALL motion layers (including `backdrop`) render ABOVE the main video track — never place an opaque full-frame `backdrop` over active video clips.',
  '3. **Motion textures & perf**: Sandbox CSP allows `data:` URLs only; mount inline images once in `<style>` CSS classes inside `html`, never inside per-frame `draw()`.',
  '4. **Export & continuity**: Inspect `video_export_settings` (confirm `brandOutro` & `exportSrt`) before `video_export`, verify composited frames via `video_inspect_frames({ target: "timeline" })`, and record cross-client continuity via `video_handoff_note`.',
].join('\n')

export class ExternalMcpHttp {
  private readonly connections = new Map<string, Connection>()
  private readonly owners: ExternalMcpOwners
  private readonly authority?: string
  constructor(
    private readonly delegate: CutroomMcpHostDelegate,
    private readonly runtimeDir?: string,
    private readonly sceneRelayKey?: string,
  ) {
    this.owners = new ExternalMcpOwners(
      runtimeDir && join(runtimeDir, 'mcp-owners'),
    )
    if (runtimeDir)
      this.authority = createHash('sha256').update(runtimeDir).digest('hex')
  }
  async handle(
    req: IncomingMessage,
    res: ServerResponse,
    token: string,
    body?: unknown,
  ) {
    const principal = createHash('sha256').update(token).digest('hex')
    const sessionId = req.headers['mcp-session-id']
    if (sessionId !== undefined) {
      const found =
        typeof sessionId === 'string'
          ? this.connections.get(sessionId)
          : undefined
      if (!found || found.principal !== principal)
        return error(res, 404, -32001, 'Unknown MCP session')
      await found.handle(req, res, body)
      return
    }
    if (req.method !== 'POST' || !isInitializeRequest(body))
      return error(res, 400, -32000, 'Initialize the MCP session first')
    const server = new Server(
      { name: 'cutroom', version: CUTROOM_VERSION },
      {
        capabilities: { tools: {}, resources: {}, prompts: {} },
        instructions: EXTERNAL_CUTROOM_MCP_INSTRUCTIONS,
      },
    )
    const tokenHeader = req.headers['x-cutroom-resume-token']
    const session = new ExternalMcpSession(
      this.delegate,
      this.delegate.externalProjects,
      principal.slice(0, 16),
      () => {
        const info = server.getClientVersion()
        return { name: label(info?.name), version: label(info?.version) }
      },
      this.owners,
      typeof tokenHeader === 'string' ? tokenHeader : undefined,
      this.authority,
    )
    let idle: NodeJS.Timeout | undefined
    let inFlight = 0
    const requests = new Map<
      string | number,
      {
        controller: AbortController
        res: ServerResponse
        done: Promise<void>
        sceneApproval?: string
        approval?: string
      }
    >()
    const requestSignal = (id: string | number, signal: AbortSignal) => {
      const pending = requests.get(id)
      return pending
        ? AbortSignal.any([signal, pending.controller.signal])
        : signal
    }
    async function endRequests() {
      clearTimeout(idle)
      session.closed.abort()
      const pending = [...requests.values()].filter(
        ({ res }) => !res.writableEnded && !res.destroyed,
      )
      if (!pending.length) return
      // The SDK drops pending JSON response channels on DELETE. Let cancelled
      // tool handlers flush their responses before that channel is discarded.
      let deadline: NodeJS.Timeout | undefined
      await Promise.race([
        Promise.all(pending.map((r) => r.done)),
        new Promise<void>((resolve) => {
          deadline = setTimeout(resolve, 1500).unref()
        }),
      ])
      clearTimeout(deadline)
      for (const { res } of pending) if (!res.writableEnded) res.destroy()
    }
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: true,
      onsessioninitialized: (id) => {
        this.connections.set(id, connection)
      },
      onsessionclosed: async (id) => {
        this.connections.delete(id)
        await endRequests()
      },
    })
    const connection: Connection = {
      principal,
      async handle(req, res, body) {
        const id =
          body && typeof body === 'object' && 'id' in body ? body.id : undefined
        const requestId =
          typeof id === 'number' || typeof id === 'string' ? id : undefined
        if (requestId !== undefined) {
          if (requests.has(requestId))
            return error(res, 400, -32600, 'Request id is already active')
          const controller = new AbortController()
          const done = new Promise<void>((resolve) => {
            res.once('finish', resolve)
            res.once('close', () => {
              if (!res.writableEnded) controller.abort()
              resolve()
            })
          })
          const consent = req.headers['x-cutroom-confirmed-takeover']
          const scene = req.headers['x-cutroom-scene-approval']
          requests.set(requestId, {
            sceneApproval: typeof scene === 'string' ? scene : undefined,
            controller,
            res,
            done,
            approval: typeof consent === 'string' ? consent : undefined,
          })
        }
        clearTimeout(idle)
        inFlight++
        try {
          await transport.handleRequest(req, res, body)
        } finally {
          if (requestId !== undefined) requests.delete(requestId)
          inFlight--
          if (
            !inFlight &&
            transport.sessionId &&
            !session.closed.signal.aborted
          )
            idle = setTimeout(
              () => {
                void connection.close()
              },
              60 * 60 * 1000,
            ).unref()
        }
      },
      close: async () => {
        clearTimeout(idle)
        if (transport.sessionId) this.connections.delete(transport.sessionId)
        await endRequests()
        await server.close()
      },
    }
    server.setRequestHandler(ListToolsRequestSchema, () => session.listTools())
    const scenePrompts = new Map<string, { message: string; until: number }>()
    server.setRequestHandler(
      CallToolRequestSchema,
      async ({ params }, { signal, requestId }) => {
        const reviewRequest =
          (params.name === 'cutroom_project' &&
            (params.arguments?.action === 'dispatch_review' ||
              params.arguments?.action === 'precision_start')) ||
          (params.name === 'video_handoff_note' &&
            params.arguments?.requestAssessment)
        const execute = () =>
          session.call(
            params.name,
            params.arguments ?? {},
            requestSignal(requestId, signal),
            params.arguments?.sceneDecision || reviewRequest
              ? undefined
              : params._meta?.['cutroom/operationId'],
            {
              conversation: params._meta?.['cutroom/conversationId'],
              shared:
                params._meta?.['cutroom/shared'] === true ||
                tokenHeader === 'shared',
              approvedTakeover: requests.get(requestId)?.approval,
            },
          )
        const host = reviewRequest
          ? await verifyReviewHost(
              requests.get(requestId)?.res.socket,
              this.runtimeDir,
              tokenHeader,
              signal,
            )
          : undefined
        const invoke = () =>
          host ? verifiedReviewHost.run(host, execute) : execute()
        if (
          !reviewRequest &&
          (params.name !== 'video_handoff_note' ||
            !params.arguments?.sceneDecision)
        )
          return execute()
        const approval = requests.get(requestId)?.sceneApproval
        const [challenge, signature] = approval?.split('.') ?? []
        const prior = challenge ? scenePrompts.get(challenge) : undefined
        if (challenge) scenePrompts.delete(challenge)
        let prompt = ''
        const result = await sceneConsent.run(async (message) => {
          if (
            this.sceneRelayKey &&
            prior &&
            prior.until > Date.now() &&
            prior.message === message
          ) {
            const expected = createHmac('sha256', this.sceneRelayKey)
              .update(JSON.stringify([challenge, message, params.arguments]))
              .digest('hex')
            if (signature === expected) return true
          }
          prompt = message
          return false
        }, invoke)
        if (!prompt || approval) return result
        const id = randomUUID()
        scenePrompts.clear()
        scenePrompts.set(id, { message: prompt, until: Date.now() + 90000 })
        return {
          content: [{ type: 'text' as const, text: prompt }],
          isError: true,
          _meta: { scenePrompt: { id, message: prompt } },
        }
      },
    )
    server.setRequestHandler(ListResourceTemplatesRequestSchema, () => ({
      resourceTemplates: [],
    }))
    server.setRequestHandler(ListResourcesRequestSchema, () =>
      session.listResources(),
    )
    server.setRequestHandler(
      ReadResourceRequestSchema,
      ({ params }, { signal }) => session.readResource(params.uri, signal),
    )
    server.setRequestHandler(ListPromptsRequestSchema, () =>
      session.listPrompts(),
    )
    server.setRequestHandler(GetPromptRequestSchema, ({ params }, { signal }) =>
      session.prompt(params.name, params.arguments ?? {}, signal),
    )
    try {
      await session.bindDefault(this.delegate.resolveSessionId())
      await server.connect(transport)
      await connection.handle(req, res, body)
    } finally {
      if (!transport.sessionId) await connection.close()
    }
  }
  async close() {
    await Promise.allSettled(
      [...this.connections.values()].map((c) => c.close()),
    )
    this.connections.clear()
  }
}

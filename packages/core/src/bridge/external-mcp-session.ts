import { createHash, randomUUID } from 'node:crypto'
import type { ToolSchema } from '../llm/types'
import type {
  CutroomMcpHostDelegate,
  ExternalMcpProjects,
  McpConsent,
  ProjectBinding,
} from './cutroom-mcp-contract'
import { sameBinding } from './external-mcp-projects'
import { mcpContentFromResult } from './cutroom-mcp-host'
import {
  derivePersistentExternalOperationId,
  hashPrincipal,
  hashToolArguments,
} from './tool-outcomes'

const productionTools = new Set([
  'video_project_read',
  'video_tree_read',
  'video_handoff_read',
  'video_handoff_note',
  'video_structure_apply',
  'video_import_assets',
  'video_inspect_frames',
  'video_resource_search',
  'video_resource_collect',
  'video_resource_read',
  'video_resource_use',
  'video_edit_preview',
  'video_edit_apply',
  'video_edit_history',
  'video_export',
  'video_export_settings',
  'video_transcribe',
  'video_speech_audit',
  'video_scene3d_read',
  'video_scene3d_edit',
  'video_motion_set_intensity',
  'video_motion_read',
  'video_motion_begin',
  'video_motion_object',
  'video_motion_inspect',
  'video_motion_finish',
  'video_motion_cancel',
  'video_cover',
  'video_synthesize_speech',
  'video_generate_image',
  'video_generate_sound',
  'platform_list',
  'platform_publish',
])
const readOnlyTools = new Set(['video_project_read', 'video_tree_read'])
const projectTool = {
  name: 'cutroom_project',
  description:
    'List known projects, open a listed key, create a named project in the Cutroom workspace, or inspect the current binding. Switching clears the previous selection.',
  inputSchema: {
    type: 'object' as const,
    additionalProperties: false,
    properties: {
      action: { type: 'string', enum: ['list', 'open', 'create', 'status'] },
      key: { type: 'string' },
      name: { type: 'string' },
      focus: {
        type: 'boolean',
        description:
          'When true, brings this project to the foreground in Cutroom Desktop even if another project is currently open. Defaults to false (non-intrusive).',
      },
    },
    required: ['action'],
  },
}
const resources = [
  ['tree', 'Project film structure tree'],
  ['transcripts', 'Cached source transcripts'],
  ['exports', 'Project export history'],
  ['handoff', 'Project handoff context and director notes'],
] as const
const prompts = [
  {
    name: 'direct-project',
    description:
      'Build an editorial direction plan from the current project media, structure, and revision.',
  },
  {
    name: 'make-topic-film',
    description:
      'Organize storyboards, editing, motion, and export for this project around a topic.',
    arguments: [{ name: 'topic', description: 'Film topic', required: true }],
  },
]
function textResult(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] }
}
function denied(code: string, message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
    _meta: { code },
  }
}
function access(
  name: string,
  args: Record<string, unknown>,
): McpConsent['kind'] | null {
  switch (name) {
    case 'video_tree_read':
    case 'video_handoff_read':
    case 'video_edit_preview':
    case 'video_inspect_frames':
    case 'video_resource_search':
    case 'video_resource_read':
    case 'video_scene3d_read':
    case 'video_motion_read':
    case 'video_motion_inspect':
      return null
    case 'platform_list':
      return null
    case 'platform_publish':
      return 'write'
    case 'video_project_read':
      return args.measureMasterAudio ? 'write' : null
    case 'video_export':
      return args.action === 'list' || args.action === 'status'
        ? null
        : 'export'
    case 'video_cover':
      return args.action === 'get'
        ? null
        : args.action === 'export'
          ? 'export'
          : args.action === 'setMain' || args.action === 'cleanupDrafts'
            ? 'write'
            : 'generation'
    case 'video_export_settings':
      return args.action === 'get' ? null : 'write'
    case 'video_transcribe':
    case 'video_speech_audit':
    case 'video_synthesize_speech':
    case 'video_generate_image':
    case 'video_generate_sound':
      return 'generation'
    default:
      return 'write'
  }
}
function schema(tool: ToolSchema, basic: boolean) {
  const inputSchema = { ...tool.parameters, type: 'object' as const }
  if (basic && tool.name === 'video_project_read') {
    const properties = {
      ...(tool.parameters.properties as Record<string, unknown>),
    }
    delete properties.measureMasterAudio
    return {
      name: tool.name,
      description: tool.description,
      inputSchema: { ...inputSchema, properties },
    }
  }
  return { name: tool.name, description: tool.description, inputSchema }
}
export class ExternalMcpSession {
  readonly id = randomUUID()
  readonly closed = new AbortController()
  private project: ProjectBinding | null = null
  private busy = 0
  private selecting = false
  /** Rotated on every successful project selection; old session trust dies. */
  private selection = randomUUID()
  private readonly receipts = new Map<
    string,
    {
      signature: string
      result: Promise<
        | {
            content: Array<Record<string, unknown>>
            isError?: boolean
            _meta?: Record<string, unknown>
          }
        | ReturnType<typeof textResult>
        | ReturnType<typeof denied>
      >
    }
  >()
  constructor(
    private readonly delegate: CutroomMcpHostDelegate,
    private readonly projects: ExternalMcpProjects | undefined,
    private readonly credential: string,
    private readonly client: () => { name: string; version: string },
  ) {}
  async bindDefault(sessionId: string | null) {
    if (!sessionId) return
    this.project = this.projects
      ? await this.projects.inspect(sessionId).catch(() => null)
      : {
          sessionId,
          projectId: sessionId,
          path: '',
          identity: '',
          name: sessionId,
        }
  }
  listTools() {
    const allowed = this.projects ? productionTools : readOnlyTools
    const catalog =
      this.projects && this.delegate.listVideoToolCatalog
        ? this.delegate.listVideoToolCatalog(allowed)
        : this.project
          ? this.delegate.listToolSchemas(this.project.sessionId, allowed)
          : []
    const available = catalog
      .filter((t) => allowed.has(t.name))
      .map((t) => schema(t, !this.projects))
    return {
      tools:
        this.projects || !this.project
          ? [projectTool, ...available]
          : available,
    }
  }
  private async check(binding: ProjectBinding, signal: AbortSignal) {
    signal.throwIfAborted()
    if (
      this.project !== binding ||
      (this.projects &&
        !sameBinding(binding, await this.projects.inspect(binding.sessionId)))
    )
      throw new Error('工程绑定已失效，请重新选择工程。')
    if (this.project !== binding) throw new Error('工程选择已改变。')
    signal.throwIfAborted()
  }
  /**
   * The loopback listener plus the 0600 runtime credential file are the trust
   * boundary for local external clients; no blocking desktop prompt is needed.
   */
  private async approve(
    _kind: McpConsent['kind'],
    _operation: string,
    _detail: unknown,
    _project: string,
    _sessionId: string | null,
    signal: AbortSignal,
  ) {
    return (
      this.projects !== undefined &&
      !signal.aborted &&
      !this.closed.signal.aborted
    )
  }
  private async lifecycle(args: Record<string, unknown>, signal: AbortSignal) {
    if (!this.projects)
      return denied('unavailable', '未连接 Cutroom 工程服务。')
    if (args.action === 'list')
      return textResult({
        projects: (await this.projects.list()).map(({ name, key }) => ({
          name,
          key,
        })),
      })
    if (args.action === 'status') {
      if (this.project) await this.check(this.project, signal)
      return textResult(
        this.project
          ? {
              name: this.project.name,
              projectId: this.project.projectId,
              sessionId: this.project.sessionId,
            }
          : null,
      )
    }
    if (this.selecting || this.busy)
      return denied('busy', '请等待当前工程操作结束。')
    this.selecting = true
    const previous = this.project
    try {
      let selected: ProjectBinding
      if (args.action === 'create') {
        const name = typeof args.name === 'string' ? args.name.trim() : ''
        if (!name || name.length > 100 || /[\\/\p{Cc}]/u.test(name))
          return denied('invalid_name', '请提供有效工程名。')
        const root = await this.projects.createRoot()
        if (
          !(await this.approve(
            'write',
            'cutroom_project.create',
            { name },
            root,
            this.project?.sessionId ?? null,
            signal,
          ))
        )
          return denied('consent_denied', '新建工程未获授权。')
        if ((await this.projects.createRoot()) !== root)
          throw new Error('默认工程目录已更改。')
        if (previous) await this.check(previous, signal)
        signal.throwIfAborted()
        selected = await this.projects.create(name)
      } else if (args.action === 'open') {
        const target = (await this.projects.list()).find(
          (p) => p.key === args.key,
        )
        if (!target) return denied('project_not_found', '该工程不在可选列表。')
        const existing = target.sessionId
          ? await this.projects.inspect(target.sessionId).catch(() => null)
          : null
        if (
          existing &&
          existing.path === target.path &&
          existing.identity === target.identity
        )
          selected = existing
        else {
          if (
            !(await this.approve(
              'write',
              'cutroom_project.open',
              { name: target.name },
              target.path,
              this.project?.sessionId ?? null,
              signal,
            ))
          )
            return denied('consent_denied', '初始化工程会话未获授权。')
          const current = (await this.projects.list()).find(
            (p) => p.key === target.key,
          )
          if (
            !current ||
            current.identity !== target.identity ||
            current.path !== target.path
          )
            throw new Error('所选工程已改变。')
          if (previous) await this.check(previous, signal)
          signal.throwIfAborted()
          selected = await this.projects.open(target.path)
        }
      } else return denied('invalid_action', '未知工程操作。')
      signal.throwIfAborted()
      this.project = selected
      this.selection = randomUUID()
      // Notify desktop workspace; only steal foreground focus when desktop is idle or caller passed focus: true.
      this.delegate.activateProject?.(selected, {
        focus: args.focus === true,
      })
      return textResult({
        projectId: selected.projectId,
        sessionId: selected.sessionId,
        name: selected.name,
      })
    } finally {
      this.selecting = false
    }
  }
  async call(
    name: string,
    args: Record<string, unknown>,
    requestSignal: AbortSignal,
    key?: unknown,
  ) {
    const signal = AbortSignal.any([requestSignal, this.closed.signal])
    if (name === 'cutroom_project') return this.lifecycle(args, signal)
    const binding = this.project
    if (this.selecting || !binding)
      return denied('project_required', '先通过 cutroom_project 选择工程。')
    const allowed = this.projects ? productionTools : readOnlyTools
    if (
      !allowed.has(name) ||
      (!this.projects &&
        name === 'video_project_read' &&
        args.measureMasterAudio)
    ) {
      if (
        !this.projects &&
        [
          'video_inspect_frames',
          'video_motion_read',
          'video_motion_part_read',
        ].includes(name)
      )
        return denied('model_required', '需要受信任的模型接收方。')
      return denied(
        this.projects ? 'tool_unavailable' : 'external_read_only',
        '此连接无法执行该操作。',
      )
    }
    const signature = JSON.stringify([
      binding.sessionId,
      binding.projectId,
      binding.identity,
      hashToolArguments(name, args),
    ])
    const retry =
      typeof key === 'string' && key.length > 0 && key.length <= 256
        ? key
        : undefined
    const prior = retry && this.receipts.get(retry)
    if (prior) {
      await this.check(binding, signal)
      return prior.signature === signature
        ? prior.result
        : denied('id_conflict', '操作标识已经用于另一请求。')
    }
    if (retry && this.receipts.size >= 1024)
      return denied('session_full', '请重新连接后再发起新的操作。')
    this.busy++
    const run = async () => {
      await this.check(binding, signal)
      if (
        this.projects &&
        !this.delegate
          .listToolSchemas(binding.sessionId, allowed)
          .some((tool) => tool.name === name)
      )
        return denied(
          'tool_unavailable',
          '此工程的当前配置或工作模式无法执行该工具。',
        )
      const kind = access(name, args)
      if (
        kind &&
        !(await this.approve(
          kind,
          name,
          args,
          binding.name + ' · ' + binding.path,
          binding.sessionId,
          signal,
        ))
      )
        return denied('consent_denied', '未获本次工程操作授权。')
      await this.check(binding, signal)
      const hasVerifiablePrincipal = Boolean(
        this.projects && this.credential.trim(),
      )
      const callId =
        retry && hasVerifiablePrincipal
          ? // Formal external MCP with explicit `_meta["cutroom/operationId"]`:
            // strip ephemeral `this.id` so dedup & crash reconciliation survive reconnects.
            derivePersistentExternalOperationId({
              projectId: binding.projectId,
              projectIdentity: binding.identity,
              principal: this.credential,
              clientOperationId: retry,
            })
          : 'mcp-' +
            createHash('sha256')
              .update(
                JSON.stringify([
                  this.credential,
                  this.id,
                  retry ?? randomUUID(),
                ]),
              )
              .digest('hex')
              .slice(0, 32)
      const result = await this.delegate.executeTool(
        binding.sessionId,
        name,
        args,
        signal,
        {
          sessionId: binding.sessionId,
          model: '',
          turn: 0,
          turnId: 'external-mcp-' + this.id,
          source: 'external_mcp',
          callId,
          connectionId: this.id,
          ...(retry ? { clientOperationId: retry } : {}),
          ...(hasVerifiablePrincipal
            ? { principalHash: hashPrincipal(this.credential) }
            : {}),
          clientInfo: this.client(),
          ...(this.projects
            ? {
                externalBinding: binding,
                externalScope: this.credential + '/' + this.id,
              }
            : {}),
        },
      )
      const resultMeta =
        result.meta && typeof result.meta === 'object' && !Array.isArray(result.meta)
          ? (result.meta as Record<string, unknown>)
          : null
      const forwardedMeta: Record<string, unknown> = {}
      if (resultMeta && 'operation' in resultMeta) {
        forwardedMeta.operation = resultMeta.operation
      }
      if (resultMeta && typeof resultMeta.code === 'string') {
        forwardedMeta.code = resultMeta.code
      }
      if (resultMeta && 'mediaDelivery' in resultMeta) {
        forwardedMeta.mediaDelivery = resultMeta.mediaDelivery
      }
      return {
        content: mcpContentFromResult(result, this.delegate.readImageAttachment),
        isError: result.isError,
        ...(Object.keys(forwardedMeta).length > 0
          ? { _meta: forwardedMeta }
          : {}),
      }
    }
    const pending = run().finally(() => {
      this.busy--
    })
    if (retry) this.receipts.set(retry, { signature, result: pending })
    return pending
  }
  listResources() {
    return {
      resources:
        this.project && this.projects
          ? resources.map(([name, title]) => ({
              uri: this.uri(this.project!, name),
              name: title,
              mimeType: 'application/json',
            }))
          : [],
    }
  }
  private uri(project: ProjectBinding, name: string) {
    const scope = createHash('sha256')
      .update(
        JSON.stringify([project.sessionId, project.path, project.identity]),
      )
      .digest('hex')
    return (
      'cutroom://project/' +
      encodeURIComponent(project.projectId) +
      '/' +
      scope +
      '/' +
      name
    )
  }
  async readResource(uri: string, signal: AbortSignal) {
    const binding = this.project
    if (
      !binding ||
      !this.projects ||
      !this.listResources().resources.some((r) => r.uri === uri)
    )
      throw new Error('资源不属于选定工程。')
    await this.check(binding, signal)
    if (uri === this.uri(binding, 'transcripts')) {
      const value = await this.projects.transcripts(binding)
      await this.check(binding, signal)
      return {
        contents: [
          { uri, mimeType: 'application/json', text: JSON.stringify(value) },
        ],
      }
    }
    const firstText = (blocks: ReadonlyArray<Record<string, unknown>>): string | undefined => {
      const text = blocks.find((b) => b.type === 'text' && typeof b.text === 'string')?.text
      return typeof text === 'string' ? text : undefined
    }
    if (uri === this.uri(binding, 'handoff')) {
      const [notesResult, historyResult] = await Promise.all([
        this.call('video_handoff_read', { view: 'notes' }, signal),
        this.call('video_handoff_read', { view: 'history' }, signal),
      ])
      await this.check(binding, signal)
      if ('isError' in notesResult && notesResult.isError)
        throw new Error(firstText(notesResult.content) ?? '读取导演备忘录失败。')
      const notesPayload = JSON.parse(
        firstText(notesResult.content) ?? '{}',
      ) as Record<string, unknown>
      const historyPayload =
        'isError' in historyResult && historyResult.isError
          ? { rows: [] }
          : (JSON.parse(firstText(historyResult.content) ?? '{}') as Record<
              string,
              unknown
            >)
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify({
              projectId: notesPayload.projectId ?? binding.projectId,
              revision: notesPayload.revision ?? null,
              directorNotes: notesPayload.directorNotes ?? null,
              recentHistory: historyPayload.rows ?? [],
            }),
          },
        ],
      }
    }
    const tree = uri === this.uri(binding, 'tree')
    const result = await this.call(
      tree ? 'video_tree_read' : 'video_export',
      tree ? {} : { action: 'list' },
      signal,
    )
    await this.check(binding, signal)
    if ('isError' in result && result.isError)
      throw new Error(firstText(result.content) ?? '读取失败。')
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: firstText(result.content) ?? 'null',
        },
      ],
    }
  }
  listPrompts() {
    return { prompts: this.project && this.projects ? prompts : [] }
  }
  async prompt(
    name: string,
    args: Record<string, string>,
    signal: AbortSignal,
  ) {
    const binding = this.project
    if (!binding || !this.listPrompts().prompts.some((p) => p.name === name))
      throw new Error('请先选择工程或选择有效提示。')
    await this.check(binding, signal)
    if (name === 'make-topic-film' && !args.topic?.trim())
      throw new Error('需要主题。')
    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text:
              (name === 'make-topic-film'
                ? 'Topic: ' +
                  args.topic +
                  '. First design a film plan with a clear hook, act structure, and payoff.'
                : 'First inspect media coverage, editing pacing, subtitles, and motion to build a director plan.') +
              ' Bound project: ' +
              JSON.stringify(binding.name) +
              '. Read ' +
              this.uri(binding, 'tree') +
              ', ' +
              this.uri(binding, 'transcripts') +
              ', and ' +
              this.uri(binding, 'handoff') +
              '; execute edits against the verified project revision, read back actual state, record handoff memos with video_handoff_note when useful, and inspect delivery records with video_export.',
          },
        },
      ],
    }
  }
}

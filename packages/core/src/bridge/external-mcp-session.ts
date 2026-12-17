import { reviewReply } from './review-reply'
import { verifiedReviewHost } from './verified-review-host'
import {
  bindReviewChild,
  childDelivery,
  type ReviewBlock,
} from '../editing/review/receipts'
import { deadline, raceAbort, timeoutOf } from '../util/timeout'
import {
  DIRECTOR_PROTOCOL,
  UNATTENDED_PROTOCOL,
} from '../editing/review/director-prompt.js'
import { createHash, randomUUID } from 'node:crypto'
import { dirname } from 'node:path'
import type { ToolSchema } from '../types/messages'
import { FileSkillsLoader, type ResolvedSkill } from '../skills/file-loader'
import { referencedPaths } from '../skills/validate'
import { readResolvedSkillReference } from '../skills/reference-reader'
import { defaultCutroomSkillsSourceDir } from './workspace-skills-sync'
import type {
  CutroomMcpHostDelegate,
  ExternalMcpProjects,
  McpConsent,
  ProjectBinding,
} from './cutroom-mcp-contract'
import { ExternalMcpOwners } from './external-mcp-owners'
import { sameBinding } from './external-mcp-projects'
import { mcpContentFromResult } from './mcp-content'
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
    'List known projects, open a listed key, create a named project in the Cutroom workspace, or inspect the current binding. Open/create claims exclusive editing. Switching or release relinquishes it. For project_in_use, pass takeoverId to request explicit confirmation through host elicitation, or have the original owner release. After director self-review, use dispatch_review with subjectId and sha256 for a host-launched independent review. Returns a queued job. Poll review_status with the same subjectId and sha256 on this connection until submitted or failed. Check the actual verdict via video_handoff_read. A separate client connection does not suffice. For an enabled managed project with no previous run, precision_start(brief) delegates autonomous editing to the configured matching host worker. Poll precision_status for actual delivery. Do not edit concurrently.',
  inputSchema: {
    type: 'object' as const,
    additionalProperties: false,
    properties: {
      action: {
        type: 'string',
        enum: [
          'list',
          'open',
          'create',
          'status',
          'release',
          'dispatch_review',
          'review_status',
          'precision_start',
          'precision_status',
        ],
      },
      brief: {
        type: 'string',
        description:
          'Original user request for precision_start, only for a locally enabled managed project.',
      },
      key: { type: 'string' },
      subjectId: {
        type: 'string',
        description: 'Assigned versionId or checkId for dispatch_review.',
      },
      sha256: {
        type: 'string',
        description: 'Exact original digest required for dispatch_review.',
      },
      name: { type: 'string' },
      reviewOnly: {
        type: 'boolean',
        description:
          'Only a host-launched child may claim, receive and review its assigned media. Open with reviewOnly:true.',
      },
      takeoverId: { type: 'string' },
      userReply: {
        type: 'string',
        description:
          'Actual user reply to takeover request. Never self-authorize.',
      },
      focus: {
        type: 'boolean',
        description:
          'When true, brings this project to the foreground in Cutroom Desktop even if another project is currently open. Defaults to false (non-intrusive).',
      },
    },
    required: ['action'],
  },
}
const skillTool = {
  name: 'cutroom_skill',
  description:
    'List or read Cutroom production skills (builtin 10-role craft manuals plus bound project .cutroom/skills). Works before selecting a project. Pass reference (e.g. "references/styles/industrial-hardware.md#IH1") to fetch a compact #ID recipe slice.',
  inputSchema: {
    type: 'object' as const,
    additionalProperties: false,
    properties: {
      action: { type: 'string', enum: ['list', 'read'] },
      name: {
        type: 'string',
        description:
          'Skill name (accepts either "motion-director" or "cutroom-motion-director"). Required for action="read".',
      },
      reference: {
        type: 'string',
        description:
          'Optional linked references/ path with optional #ID anchor (e.g. "references/styles/industrial-hardware.md#IH1").',
      },
    },
  },
}
const EXTERNAL_MCP_SKILL_HEADER = [
  '## External MCP Execution Contract',
  DIRECTOR_PROTOCOL,
  '- Step 0: Call `cutroom_project({ action: "status" })` first; if unbound, call `list` then `open` / `create`.',
  '- Read video_handoff_read(view=task, feedback) before editing and after every batch. Explicit continuation uses video_handoff_note(taskAction.kind=takeover). For pending_confirmation STOP the affected edit, ask in this conversation (card or plain text), wait for the actual reply, send video_edit_apply(decision={taskId,epoch,questionId,choice,reply}), then re-preview. Never self-approve or wait for a desktop prompt.',
  '- Standalone MCP exposes 34 tools (without internal `ask_user_question`, `todo_write`, `video_motion_propose`, or `video_start_precision_edit`). Use your host UI for questions/progress and Cutroom direct transaction tools (`video_edit_preview` -> `video_edit_apply`, `video_motion_begin` -> `object` -> `inspect` -> `finish`).',
  '- Load linked `references/*.md#ID` recipes via `cutroom_skill({ action: "read", name, reference })`.',
  '- Record key creative decisions via `video_handoff_note` so switching back to Cutroom Desktop stays seamless.',
  '',
].join('\n')

function externalSkillName(name: string): string {
  return name.startsWith('cutroom-') ? name : `cutroom-${name}`
}

function adaptSkillBodyForExternalMcp(body: string): string {
  const rewritten = body.replace(
    /skill\(\s*["']([^"']+)["']\s*,\s*reference\s*=\s*["']([^"']+)["']\s*\)/g,
    'cutroom_skill({ action: "read", name: "$1", reference: "$2" })',
  )
  return `${EXTERNAL_MCP_SKILL_HEADER}\n${rewritten}`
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
    case 'video_edit_preview':
      return args.pendingNarrativeAction === 'cancel' ? 'write' : null
    case 'video_export':
      return args.action === 'list' || args.action === 'status'
        ? null
        : 'export'
    case 'video_cover':
      return args.action === 'get' || args.action === 'status'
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
  private pairedReview?: {
    signature: string
    result: Promise<{
      content: Record<string, unknown>[]
      isError?: boolean
      _meta?: Record<string, unknown>
    }>
  }
  private reviewJob?: {
    binding: ProjectBinding
    subjectId: string
    sha256: string
    state: 'running' | 'submitted' | 'failed'
    result?: unknown
  }
  readonly closed = new AbortController()
  private project: ProjectBinding | null = null
  private busy = 0
  private selectionFailed = false
  private conversation?: string
  private reviewOnly = false
  private readonly reviewGrant?: ReturnType<typeof bindReviewChild>
  private role?: 'editor' | 'reviewer'
  readonly ownerHash: string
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
    private readonly owners = new ExternalMcpOwners(),
    resumeToken?: string,
    private readonly authority = credential,
    private readonly reviewTicket?: string,
  ) {
    if (reviewTicket) this.reviewGrant = bindReviewChild(reviewTicket)
    this.ownerHash = createHash('sha256')
      .update(
        resumeToken && /^[a-f0-9]{64}$/.test(resumeToken)
          ? resumeToken
          : randomUUID(),
      )
      .digest('hex')
    this.closed.signal.addEventListener('abort', () => this.disconnect(), {
      once: true,
    })
  }
  canYield() {
    return !this.busy && !this.selecting
  }
  revoke() {
    this.reviewJob = undefined
    this.project = null
    this.reviewOnly = false
    this.receipts.clear()
  }
  private disconnect() {
    if (this.busy || !this.project) return
    this.owners.detach(this.project.identity, this, false)
    this.revoke()
  }
  async bindDefault(sessionId: string | null) {
    // Only the legacy read-only bridge follows desktop focus.
    if (!sessionId || this.projects) return
    this.project = {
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
          ? [projectTool, skillTool, ...available]
          : [skillTool, ...available],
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
  private resolveActiveSkills(projectPath: string | null): ResolvedSkill[] {
    if (this.delegate.resolveSkills) {
      return this.delegate
        .resolveSkills(projectPath)
        .filter(
          (skill) =>
            skill.status === 'active' &&
            skill.frontmatter['disable-model-invocation'] !== true,
        )
    }
    const builtinSkillsDir = defaultCutroomSkillsSourceDir()
    if (!builtinSkillsDir && !projectPath) return []
    const runtimeRoot = builtinSkillsDir
      ? dirname(builtinSkillsDir)
      : (projectPath as string)
    const loader = new FileSkillsLoader({
      runtimeRoot,
      stateRoot: runtimeRoot,
      ...(projectPath ? { projectRoot: projectPath } : {}),
    })
    return loader
      .resolvedSkills()
      .filter(
        (skill) =>
          skill.status === 'active' &&
          skill.frontmatter['disable-model-invocation'] !== true,
      )
  }
  private projectSkillsSummary(projectPath: string | null) {
    if (!projectPath) return []
    return this.resolveActiveSkills(projectPath)
      .filter((skill) => skill.source === 'project' || skill.source === 'user')
      .map((skill) => ({
        name: skill.name,
        source: skill.source,
        description: skill.description,
      }))
  }
  private async resolveProjectKey(
    binding: ProjectBinding,
  ): Promise<string | null> {
    if (!this.projects) return null
    try {
      const listed = await this.projects.list()
      const hit = listed.find(
        (item) =>
          (item.sessionId && item.sessionId === binding.sessionId) ||
          (item.path === binding.path && item.identity === binding.identity),
      )
      return hit?.key ?? null
    } catch {
      return null
    }
  }
  private async handleSkillTool(args: Record<string, unknown>) {
    const rawName = typeof args.name === 'string' ? args.name.trim() : ''
    const rawAction = typeof args.action === 'string' ? args.action : ''
    const action = rawAction || (rawName ? 'read' : 'list')
    const skills = this.resolveActiveSkills(
      this.reviewOnly ? null : (this.project?.path ?? null),
    )
    if (action === 'list') {
      return textResult({
        projectBound: Boolean(this.project),
        projectName: this.project?.name ?? null,
        skills: skills.map((skill) => ({
          name: skill.name,
          externalName: externalSkillName(skill.name),
          source: skill.source,
          description: skill.description,
          references: referencedPaths(skill.content),
        })),
      })
    }
    if (action !== 'read')
      return denied('invalid_action', '未知技能操作，请使用 list 或 read。')
    if (!rawName)
      return denied(
        'skill_name_required',
        '请提供要读取的技能名称（可先调用 cutroom_skill({ action: "list" }) 查看）。',
      )
    const stripped = rawName.startsWith('cutroom-')
      ? rawName.slice('cutroom-'.length)
      : rawName
    const target =
      skills.find((s) => s.name === rawName) ??
      skills.find((s) => s.name === stripped) ??
      skills.find((s) => externalSkillName(s.name) === rawName)
    if (!target)
      return denied(
        'skill_not_found',
        `未找到技能「${rawName}」。请调用 cutroom_skill({ action: "list" }) 查看可用技能。`,
      )
    const reference =
      typeof args.reference === 'string' && args.reference.trim()
        ? args.reference.trim()
        : undefined
    if (reference) {
      try {
        const refContent = await readResolvedSkillReference(target, reference, {
          allowNonBuiltin: true,
        })
        return textResult({
          name: target.name,
          externalName: externalSkillName(target.name),
          source: target.source,
          reference,
          content: refContent,
        })
      } catch (cause) {
        return denied(
          'skill_reference_invalid',
          cause instanceof Error ? cause.message : String(cause),
        )
      }
    }
    return textResult({
      name: target.name,
      externalName: externalSkillName(target.name),
      source: target.source,
      references: referencedPaths(target.content),
      content: adaptSkillBodyForExternalMcp(target.content),
    })
  }
  private async lifecycle(args: Record<string, unknown>, signal: AbortSignal) {
    if (!this.projects)
      return denied('unavailable', '未连接 Cutroom 工程服务。')
    if (
      (this.role === 'reviewer' || this.reviewTicket) &&
      args.action === 'list'
    )
      return denied('assessment_only', '独立审片连接不能列举工程。')
    if (
      this.reviewTicket &&
      args.action !== 'release' &&
      args.action !== 'status' &&
      (args.action !== 'open' ||
        args.reviewOnly !== true ||
        !this.reviewGrant?.current())
    )
      return denied('assessment_only', '仅允许打开已分配的审片工程。')
    if (
      args.action === 'precision_start' ||
      args.action === 'precision_status'
    ) {
      const binding = this.project
      if (
        !this.projects.precision ||
        this.role !== 'editor' ||
        this.reviewOnly ||
        !binding ||
        this.busy ||
        this.selecting ||
        this.selectionFailed
      )
        return denied('precision_unavailable', '请在独占制作会话中使用精剪。')
      this.busy++
      try {
        await this.check(binding, signal)
        if (args.action === 'precision_status')
          return textResult(await this.projects.precision(binding))
        const host = verifiedReviewHost.getStore()
        if (
          !host ||
          typeof args.brief !== 'string' ||
          !args.brief.trim() ||
          args.brief.length > 8000
        )
          return denied('precision_unavailable', '精剪需要可信宿主和原始请求。')
        if (!(await (host.authorize ?? host.allowed)(binding)))
          return denied('consent_denied', '未授权本工程宿主审片。')
        await this.check(binding, signal)
        return textResult(
          await this.projects.precision(binding, {
            brief: args.brief,
            model: host.model,
          }),
        )
      } finally {
        this.busy--
      }
    }
    if (
      args.action === 'review_status' ||
      (args.action === 'dispatch_review' && this.reviewJob?.state === 'running')
    ) {
      const job = this.reviewJob
      if (
        !job ||
        this.role !== 'editor' ||
        this.reviewOnly ||
        job.binding !== this.project ||
        args.subjectId !== job.subjectId ||
        args.sha256 !== job.sha256
      )
        return denied('review_unavailable', '没有匹配的审片任务，请回读工程。')
      await this.check(job.binding, signal)
      return textResult({
        state: job.state,
        subjectId: job.subjectId,
        sha256: job.sha256,
        result: job.result,
      })
    }
    if (args.action === 'dispatch_review') {
      if (
        this.role !== 'editor' ||
        !this.project ||
        this.selectionFailed ||
        this.selecting ||
        this.busy
      )
        return denied('assessment_only', '仅当前制作会话可派出独立复审。')
      const binding = this.project
      const { subjectId, sha256 } = args
      if (
        typeof subjectId !== 'string' ||
        typeof sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(sha256)
      )
        return denied(
          'review_unavailable',
          '请指定自检的 versionId 或 checkId 及原件摘要。',
        )
      const receiver = verifiedReviewHost.getStore()
      if (!receiver)
        return denied(
          'review_unavailable',
          '无法核实当前 Antigravity 宿主会话；保留预览。',
        )
      const model = receiver.model
      if (!model || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(model))
        return denied(
          'review_unavailable',
          '宿主未配置独立 Antigravity ACP 子会话，保留预览。',
        )
      this.busy++
      try {
        await this.check(binding, signal)
        const { loadTasks, active } = await import('../editing/review/tasks')
        const { digest } = await import('../editing/review/task-schema')
        const t = active(
          await loadTasks({
            projectPath: binding.path,
            sessionId: binding.sessionId,
            project: {
              projectId: binding.projectId,
            } as import('../editing/types').VideoProject,
          }),
        )
        const key = await this.resolveProjectKey(binding)
        if (
          !key ||
          !t ||
          t.historyOnly ||
          t.owner !==
            digest(['external', this.authority + '/' + this.ownerHash])
        )
          return denied('assessment_only', '原制作会话或任务已变化。')
        const edition = t.versions.find(
          (v) => v.versionId === subjectId && v.sha256 === sha256,
        )
        if (
          edition &&
          t.delegation &&
          !(await import('../editing/review/receipts')).selfReviewed(
            t,
            edition,
            digest(this.authority),
          )
        )
          return denied(
            'review_unavailable',
            t.creative
              ? '创作任务须先提交本版导演完整音画自检及逐幕意见，再发起独立创作复审。'
              : '仍缺全片音画自检。请立即调用 video_handoff_note requestAssessment:{autoDirector:true,versionId,sha256} 完成双审，running 时原样轮询。',
          )
        if (!(await (receiver.authorize ?? receiver.allowed)(binding)))
          return denied(
            'review_unauthorized',
            '缺少本工程对 ' +
              (receiver.codex ? 'codex-cli:' : 'antigravity-acp:') +
              model +
              ' 的音画审片授权。',
          )
        const { dispatchReview } =
          await import('../editing/production/dispatch-review')
        await this.check(binding, signal)
        const job: NonNullable<typeof this.reviewJob> = {
          binding,
          subjectId,
          sha256,
          state: 'running',
        }
        this.reviewJob = job
        this.busy++
        void dispatchReview({
          codex: receiver.codex,
          authorized: () => receiver.allowed(binding),
          task: t,
          host: digest(this.authority),
          subjectId,
          sha256,
          model,
          signal: AbortSignal.any([
            this.closed.signal,
            AbortSignal.timeout(7200000),
          ]),
          projectId: binding.projectId,
          key,
          current: () =>
            this.reviewJob === job &&
            this.project === binding &&
            !this.closed.signal.aborted,
          connect: (ticket) =>
            new ExternalMcpSession(
              this.delegate,
              this.projects,
              this.credential,
              () => ({ name: 'antigravity-review', version: '1' }),
              this.owners,
              undefined,
              this.authority,
              ticket,
            ),
        })
          .then(
            (result) => {
              job.result = result
              job.state = 'submitted'
            },
            () => {
              job.state = 'failed'
            },
          )
          .finally(() => {
            this.busy--
            if (this.closed.signal.aborted) this.disconnect()
          })
        return textResult({ state: job.state, subjectId, sha256 })
      } catch {
        return denied(
          'review_unavailable',
          '未取得完整的宿主子会话、媒体读取或独立意见。保留预览，请回读当前任务的缺项。',
        )
      } finally {
        this.busy--
      }
    }
    if (args.action === 'list')
      return textResult({
        projects: (await this.projects.list()).map(({ name, key }) => ({
          name,
          key,
        })),
      })
    if (args.action === 'status') {
      if (this.project) await this.check(this.project, signal)
      if (!this.project) return textResult(null)
      const current = this.project
      const key = await this.resolveProjectKey(current)
      if (current !== this.project) return denied('busy', '工程选择已改变。')
      const projectSkills = this.reviewOnly
        ? []
        : this.projectSkillsSummary(this.project.path)
      return textResult({
        reviewOnly: this.reviewOnly,
        review: {
          protocol: 1,
          tasks: 'video_handoff_read(view=task)',
          feedback: 'video_handoff_read(view=feedback)',
          preview: 'video_export(action=review)',
        },
        name: this.project.name,
        projectId: this.project.projectId,
        sessionId: this.project.sessionId,
        ...(key ? { key } : {}),
        ...(projectSkills.length ? { projectSkills } : {}),
      })
    }
    if (this.selecting || this.busy)
      return denied('busy', '请等待当前工程操作结束。')
    // Project I/O may still be inside an OS file dialog after the client
    // disconnects. Only this outer operation owns the selection lock.
    signal.throwIfAborted()
    if (args.action === 'release') {
      if (this.project) this.owners.detach(this.project.identity, this, true)
      this.revoke()
      return textResult(null)
    }
    this.selectionFailed = true
    this.selecting = true
    const selection = deadline(signal, 30_000, 'project_timeout')
    try {
      return await raceAbort(
        this.selectProject(args, selection.signal),
        selection.signal,
      )
    } catch (cause) {
      if (timeoutOf(selection.signal, 'project_timeout'))
        return denied(
          'project_timeout',
          '工程切换超时，已保留原绑定。请检查外链素材的访问权限后重试。',
        )
      throw cause
    } finally {
      selection.dispose()
      this.selecting = false
    }
  }
  private async selectProject(
    args: Record<string, unknown>,
    signal: AbortSignal,
  ) {
    if (!this.projects)
      return denied('unavailable', '未连接 Cutroom 工程服务。')
    const previous = this.project
    const reviewOnly = args.action === 'open' && args.reviewOnly === true
    const role = reviewOnly ? 'reviewer' : 'editor'
    if (this.role && this.role !== role)
      return denied(
        'separate_connection_required',
        '请另开独立审片连接，不能在同一连接切换制作和审片身份。',
      )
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
      signal.throwIfAborted()
      if (!target) return denied('project_not_found', '该工程不在可选列表。')
      if (!reviewOnly) {
        const conflict = this.owners.conflict(
          target.identity,
          this,
          args,
          target.name,
        )
        if (conflict) return denied(conflict.code, conflict.message)
      }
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
        // Project service canonicalizes aliases such as /var -> /private/var.
        if (selected.identity !== target.identity)
          throw new Error('所选工程已改变。')
      }
    } else return denied('invalid_action', '未知工程操作。')
    signal.throwIfAborted()
    if (this.reviewTicket && this.reviewGrant?.projectId !== selected.projectId)
      return denied('assessment_only', '只能绑定已分配的审片工程。')
    const boundKey =
      args.action === 'open' && typeof args.key === 'string'
        ? args.key
        : await this.resolveProjectKey(selected)
    const projectSkills = reviewOnly
      ? []
      : this.projectSkillsSummary(selected.path)
    signal.throwIfAborted()
    if (!reviewOnly) {
      const conflict = this.owners.claim(selected.identity, this, args)
      if (conflict) return denied(conflict.code, conflict.message)
    }
    if (previous && (reviewOnly || previous.identity !== selected.identity)) {
      this.owners.detach(previous.identity, this, true)
    }
    this.role = role
    this.reviewOnly = reviewOnly
    this.selectionFailed = false
    this.project = selected
    this.selection = randomUUID()
    // Notify desktop workspace; only steal foreground focus when desktop is idle or caller passed focus: true.
    if (!reviewOnly)
      this.delegate.activateProject?.(selected, {
        focus: args.focus === true,
      })
    return textResult({
      reviewOnly,
      projectId: selected.projectId,
      sessionId: selected.sessionId,
      name: selected.name,
      ...(!reviewOnly && { onExplicitUnattendedRequest: UNATTENDED_PROTOCOL }),
      ...(boundKey ? { key: boundKey } : {}),
      ...(projectSkills.length ? { projectSkills } : {}),
    })
  }
  async call(
    name: string,
    args: Record<string, unknown>,
    requestSignal: AbortSignal,
    key?: unknown,
    host?: {
      conversation?: unknown
      shared?: boolean
      approvedTakeover?: string
    },
  ) {
    if (host?.shared)
      return denied(
        'dedicated_session_required',
        '共享连接不能绑定工程。请为当前会话建立专用连接。',
      )
    if (host?.conversation !== undefined || this.conversation !== undefined) {
      if (
        typeof host?.conversation !== 'string' ||
        !host.conversation.trim() ||
        host.conversation.length > 256 ||
        (this.conversation && host.conversation !== this.conversation)
      )
        return denied(
          'dedicated_session_required',
          '当前连接已属于其他会话，请建立新连接。',
        )
      this.conversation = host.conversation
    }
    if (
      name === 'cutroom_project' &&
      args.takeoverId !== undefined &&
      (!host?.approvedTakeover || host.approvedTakeover !== args.takeoverId)
    )
      return denied(
        'user_consent_required',
        '需要宿主确认此工程接管。工具参数中的文字不能代替用户授权。',
      )
    const paired =
      name === 'video_handoff_note' &&
      (args.requestAssessment as { autoDirector?: boolean } | undefined)
        ?.autoDirector === true &&
      Object.keys(args).length === 1
    if (paired && (!verifiedReviewHost.getStore() || this.reviewOnly))
      return denied('review_unavailable', '自动双审需要已验证的制作宿主。')
    const signal = AbortSignal.any([
      paired ? AbortSignal.timeout(7200000) : requestSignal,
      this.closed.signal,
    ])
    if (name === 'cutroom_project') return this.lifecycle(args, signal)
    if (name === 'cutroom_skill')
      return this.reviewTicket
        ? denied('assessment_only', '仅允许审片操作。')
        : this.handleSkillTool(args)
    const binding = this.project
    if (this.selecting) return denied('busy', '正在切换工程，请稍后重试。')
    if (!binding)
      return denied('project_required', '先通过 cutroom_project 选择工程。')
    if (this.selectionFailed && access(name, args) !== null)
      return denied(
        'project_rebind_required',
        '上次切换未完成。写入已暂停，请明确重新打开目标工程。',
      )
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
    const grant = this.reviewGrant
    if (this.reviewOnly) {
      const independent = (value: unknown) =>
        (value as { role?: unknown } | undefined)?.role === 'independent'
      const target =
        name === 'video_handoff_read' &&
        args.view === 'media' &&
        Object.keys(args).length === 2
          ? args.media
          : Object.keys(args).length !== 1
            ? undefined
            : name === 'video_resource_collect'
              ? args.independentCheck
              : name === 'video_handoff_note' && independent(args.assessment)
                ? args.assessment
                : name === 'video_handoff_note' && independent(args.sceneReview)
                  ? args.sceneReview
                  : undefined
      const subject = target as
        | { subjectId?: unknown; versionId?: unknown; checkId?: unknown }
        | undefined
      if (
        !subject ||
        !grant?.current() ||
        grant.projectId !== binding.projectId ||
        (subject.subjectId ?? subject.versionId ?? subject.checkId) !==
          grant.subjectId
      )
        return denied(
          'assessment_only',
          '仅宿主派出的独立子会话可读取指定媒体并提交相应意见。',
        )
    }
    const mediaRead = this.reviewOnly && name === 'video_handoff_read'
    const signature = JSON.stringify([
      binding.sessionId,
      binding.projectId,
      binding.identity,
      hashToolArguments(name, args),
    ])
    if (paired && this.pairedReview) {
      await this.check(binding, signal)
      if (this.pairedReview.signature !== signature)
        return denied('review_busy', '请先查询当前双审任务。')
      return this.pollPaired(this.pairedReview.result)
    }
    const retry =
      !mediaRead &&
      typeof key === 'string' &&
      key.length > 0 &&
      key.length <= 256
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
      const selection = this.selection
      const blocks: ReviewBlock[] = []
      const execute = () =>
        this.delegate.executeTool(binding.sessionId, name, args, signal, {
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
                externalCurrent: () =>
                  this.project === binding &&
                  this.selection === selection &&
                  (!grant || grant.current()) &&
                  !this.closed.signal.aborted &&
                  !signal.aborted,
                externalBinding: binding,
                externalScope:
                  this.authority +
                  (this.reviewOnly ? '/review/' : '/') +
                  (grant
                    ? createHash('sha256')
                        .update(
                          JSON.stringify([
                            grant.childSession,
                            this.id,
                            selection,
                          ]),
                        )
                        .digest('hex')
                    : this.ownerHash),
              }
            : {}),
        })
      const result = grant
        ? await childDelivery.run({ grant, blocks }, execute)
        : await execute()
      if (grant && !grant.current())
        return denied('assessment_only', '独立审片授权已失效。')
      const resultMeta =
        result.meta &&
        typeof result.meta === 'object' &&
        !Array.isArray(result.meta)
          ? (result.meta as Record<string, unknown>)
          : null
      const forwardedMeta: Record<string, unknown> = {}
      if (this.projects && !this.reviewOnly && binding.path) {
        // Report queue changes without appending prose to a machine-readable tool result.
        try {
          const { loadTasks, active } = await import('../editing/review/tasks')
          const task = active(
            await loadTasks({
              projectPath: binding.path,
              project: {
                projectId: binding.projectId,
              } as import('../editing/types').VideoProject,
              sessionId: binding.sessionId,
            }),
          )
          const queued = task?.feedback.filter((f) => f.status === 'queued')
          if (queued?.length)
            forwardedMeta['cutroom/feedback'] = {
              queued: queued.length,
              next: 'video_handoff_read(view=feedback)',
              targets: queued.slice(0, 10).map((f) => ({
                feedbackId: f.feedbackId,
                versionId: f.versionId,
                subjectId: f.subject?.id,
                at: f.at,
              })),
            }
        } catch {
          /* A notification failure must not change a committed tool receipt. */
        }
      }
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
        content: [
          ...mcpContentFromResult(result, this.delegate.readImageAttachment),
          ...(mediaRead && !result.isError ? blocks : []),
        ] as Record<string, unknown>[],
        isError: result.isError,
        ...(Object.keys(forwardedMeta).length > 0
          ? { _meta: forwardedMeta }
          : {}),
      }
    }
    const pending = run().finally(() => {
      this.busy--
      if (this.closed.signal.aborted) this.disconnect()
    })
    if (retry) this.receipts.set(retry, { signature, result: pending })
    if (paired) {
      this.pairedReview = { signature, result: pending }
      return this.pollPaired(pending)
    }
    return pending
  }
  listResources() {
    return {
      resources:
        this.project && this.projects && !this.reviewOnly
          ? resources.map(([name, title]) => ({
              uri: this.uri(this.project!, name),
              name: title,
              mimeType: 'application/json',
            }))
          : [],
    }
  }
  private async pollPaired(
    result: NonNullable<ExternalMcpSession['pairedReview']>['result'],
  ) {
    let waiting = false
    try {
      return await reviewReply(result, 60_000, () => {
        waiting = true
      })
    } finally {
      if (!waiting && this.pairedReview?.result === result)
        this.pairedReview = undefined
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
    const firstText = (
      blocks: ReadonlyArray<Record<string, unknown>>,
    ): string | undefined => {
      const text = blocks.find(
        (b) => b.type === 'text' && typeof b.text === 'string',
      )?.text
      return typeof text === 'string' ? text : undefined
    }
    if (uri === this.uri(binding, 'handoff')) {
      const [notesResult, historyResult] = await Promise.all([
        this.call('video_handoff_read', { view: 'notes' }, signal),
        this.call('video_handoff_read', { view: 'history' }, signal),
      ])
      await this.check(binding, signal)
      if ('isError' in notesResult && notesResult.isError)
        throw new Error(
          firstText(notesResult.content) ?? '读取导演备忘录失败。',
        )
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
    return {
      prompts: this.project && this.projects && !this.reviewOnly ? prompts : [],
    }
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
                  '. Use script-writer and concept-explainer for narration, compare written hooks, map the payoff and submit screenplay and direction together.'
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

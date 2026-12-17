import type { ContentBlock } from '../types/messages'
import type { Session } from '../session-log/session'
import type { SessionEvent } from '../session-log/types'
import { MOTION_FPS } from './motion-constants'
import {
  MediaProcessProjection,
  type ProcessSnapshotView,
} from './media-process'

import type {
  EditingProcessNode,
  EditingProcessTree,
  ProcessBoardScene,
} from './process-tree-types'
export type {
  EditingProcessNode,
  EditingProcessTree,
  ProcessBoardScene,
} from './process-tree-types'
type Obj = Record<string, unknown>
function record(value: unknown): Obj {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Obj)
    : {}
}
function parse(text: string): Obj {
  try {
    return record(JSON.parse(text))
  } catch {
    return {}
  }
}
function line(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().replace(/\s+/g, ' ').slice(0, 320)
    : ''
}
function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}
function entries(value: unknown): Obj[] {
  return Array.isArray(value) ? value.map(record) : []
}
function plannedScenes(args: Obj): ProcessBoardScene[] {
  return entries(args.scenes).flatMap((scene) => {
    const start = number(scene.startSeconds),
      duration = number(scene.durationSeconds)
    const name = line(scene.name)
    return name && start !== undefined && duration !== undefined && duration > 0
      ? [{ name, start, duration, intent: line(scene.intent) }]
      : []
  })
}
const operations = {
  video_analyze_workspace: [
    'root',
    '工程分析',
    '正在分析剪辑工程',
    '已读取工程素材与时间线',
  ],
  video_structure_apply: [
    'outline',
    '剪辑大纲',
    '正在整理大纲',
    '剪辑大纲已更新',
  ],
  video_motion_propose: ['outline', '分镜方案', '整理分镜', '分镜已确认'],
  video_propose_treatment: [
    'outline',
    '剪辑方向',
    '整理剪辑方向',
    '剪辑方向已确认',
  ],
  video_import_assets: ['sources', '导入素材', '正在导入素材', '素材已导入'],
  video_transcribe: ['sources', '转写', '正在转写素材', '素材转写完成'],
  video_review_draft: ['root', '审片', '正在检查草稿', '草稿检查完成'],
  video_render_draft: ['root', '渲染', '正在渲染草稿', '草稿已渲染'],
  video_finish_draft: ['root', '交付', '正在交付成片', '草稿已交付'],
  video_speech_audit: ['root', '口播检查', '正在核查口播', '口播检查完成'],
} as const
const motionSteps: Record<string, string> = {
  video_motion_begin: '开始绘制动效',
  video_motion_object: '绘制视觉部件',
  video_motion_inspect: '检查本幕画面',
  video_motion_finish: '保存本幕动效',
  video_motion_cancel: '停止本幕制作',
}

interface Step {
  id: string
  args: Obj
  name: string
  done: string
  turn?: number
}

/** Fold actual calls and their receipts in log order. Keep working scenes alive between calls. */
export class EditingProcessProjection {
  private nodes = new Map<string, EditingProcessNode>()
  private pending = new Map<string, Step>()
  private latest = new Map<string, string>()
  private seen = new Set<string>()
  private workNodes = new Map<string, string>()
  private turns = new Map<string, number | undefined>()
  private planTurn?: number
  private planning = false
  private boards: ProcessBoardScene[] = []
  private readonly media: MediaProcessProjection
  constructor(
    private readonly projectId: string,
    sessionId?: string,
  ) {
    this.media = new MediaProcessProjection(projectId, sessionId)
  }

  apply(event: SessionEvent): void {
    this.media.apply(event)
    switch (event.type) {
      case 'tool/call':
      case 'mcp/request': {
        const d = event.data
        if (d.projectId && d.projectId !== this.projectId) return
        if (!d.name.startsWith('video_')) return
        this.begin(
          d.callId,
          d.name,
          d.arguments,
          'turn' in d ? d.turn : undefined,
        )
        break
      }
      case 'tool/result':
        for (const block of event.data.message.content)
          if (block.type === 'tool-result')
            this.finish(block.toolCallId, block.content, !!block.isError)
        break
      case 'mcp/receipt': {
        const { callId, result } = event.data
        this.finish(callId, result.content, !!result.isError)
        break
      }
      case 'turn/end':
        if (this.planTurn === event.data.turn) this.planning = false
        for (const [cid, step] of this.pending)
          if (step.turn === event.data.turn) this.pending.delete(cid)
        for (const [id, node] of this.nodes) {
          if (
            this.turns.get(id) === event.data.turn &&
            (node.state === 'working' || node.state === 'waiting')
          ) {
            node.state = 'stopped'
            node.body = '本轮已结束，尚无完成回执'
          }
        }
        break
    }
  }

  private begin(cid: string, name: string, raw: string, turn?: number): void {
    if (this.seen.has(cid)) return
    const op = operations[name as keyof typeof operations]
    if (
      !op &&
      !motionSteps[name] &&
      !['video_read_video', 'video_edit_apply', 'video_stage_edit'].includes(
        name,
      )
    )
      return
    const args = parse(raw)
    let scope: EditingProcessNode['scope'] = op?.[0] ?? 'root'
    let id: string = op?.[1] ?? ''
    let title: string = op?.[2] ?? ''
    let done: string = op?.[3] ?? ''
    let body = line(args.summary)
    let sceneId = line(args.sceneId)
    const assetId = line(args.assetId)
    const start = number(args.startFrame)
    if (name === 'video_structure_apply') {
      const op = entries(args.ops).find(
        (o) => o.op === 'set_outline' || o.op === 'set_thesis',
      )
      if (!op) return
      const outline = record(op.outline)
      body = [
        line(outline.direction),
        line(outline.contentSummary),
        line(op.thesis),
      ]
        .filter(Boolean)
        .join(' · ')
    }
    if (motionSteps[name]) {
      scope = 'scene'
      id = this.workNodes.get(line(args.workId)) ?? 'motion:' + (sceneId || cid)
      sceneId ||= this.nodes.get(id)?.sceneId ?? ''
      title = motionSteps[name]!
      body =
        line(args.story) ||
        entries(args.objects)
          .map((o) => line(o.name))
          .filter(Boolean)
          .join('、') ||
        line(record(args.object).name)
    } else if (name === 'video_read_video') {
      scope = args.from === 'source' ? 'sources' : 'root'
      id = 'read:' + (assetId || 'draft')
      title = scope === 'sources' ? '正在阅读素材' : '正在回看成片'
      done = scope === 'sources' ? '素材阅读进度' : '成片回看进度'
    } else if (name === 'video_edit_apply' || name === 'video_stage_edit') {
      const commands = entries(args.commands ?? [args.command])
      if (!commands.some((c) => /subtitle|caption/i.test(line(c.type)))) return
      id = '字幕'
      title = '正在编排字幕'
      done = '字幕已写入'
    } else if (scope === 'sources') {
      if (assetId) id += ':' + assetId
      if (Array.isArray(args.sourcePaths))
        body = args.sourcePaths
          .map((p) => line(p).split(/[/\\]/).pop())
          .join('、')
          .slice(0, 200)
    }
    const prev = this.nodes.get(id)
    const node: EditingProcessNode = {
      ...prev,
      id,
      scope,
      title,
      state: 'working',
      body: body || (scope === 'scene' ? (prev?.body ?? '') : ''),
      history: prev?.history ?? [],
      ...(sceneId ? { sceneId } : {}),
      ...(assetId ? { assetId } : {}),
      ...(scope === 'scene' && args.name ? { sceneName: line(args.name) } : {}),
      ...(start !== undefined ? { start: start / MOTION_FPS } : {}),
      ...(number(args.durationFrames) !== undefined
        ? { duration: Number(args.durationFrames) / MOTION_FPS }
        : {}),
      checkOnly: [
        'video_analyze_workspace',
        'video_read_video',
        'video_review_draft',
        'video_speech_audit',
      ].includes(name),
    }
    if (name.endsWith('_propose') || name === 'video_propose_treatment') {
      node.state = 'waiting'
      node.body ||= plannedScenes(args)
        .map((s) => s.name)
        .join(' · ')
    }
    this.seen.add(cid)
    this.pending.set(cid, { id, args, name, done, turn })
    this.turns.set(id, turn)
    this.latest.set(id, cid)
    this.nodes.delete(id)
    this.nodes.set(id, node)
  }

  private finish(
    cid: string,
    content: readonly ContentBlock[],
    error: boolean,
  ): void {
    const step = this.pending.get(cid)
    if (!step) return
    this.pending.delete(cid)
    const { id, args, name } = step
    const text = content.find((b) => b.type === 'text')?.text ?? ''
    const out = parse(text)
    if (name === 'video_motion_begin' && !error && out.workId)
      this.workNodes.set(line(out.workId), id)
    if (this.latest.get(id) !== cid) return
    const node = this.nodes.get(id)!
    if (error) {
      const reason =
        line(text.replace(/^Error:\s*/, '').split('\n')[0]) || '执行失败'
      node.state = 'issue'
      node.issue = reason
      if (node.history.at(-1) !== reason) node.history.push(reason)
      return
    }
    if (name === 'video_motion_propose' || name === 'video_propose_treatment') {
      if (out.approved !== true) {
        node.state = 'stopped'
        node.body = line(out.instruction) || '方案未获批准'
        return
      }
      node.confirmed = true
      if (name === 'video_motion_propose') {
        this.boards = plannedScenes(args)
        this.planTurn = step.turn
        this.planning = true
      }
    }
    delete node.issue
    if (node.scope === 'scene') {
      if (name === 'video_motion_cancel') {
        node.state = 'stopped'
        node.title = '本幕制作已停止'
        return
      }
      if (name === 'video_motion_inspect') {
        const frames = Array.isArray(args.frames) ? args.frames.length : 0
        const issues = entries(record(out.audit).issues).filter(
          (i) => i.severity === 'error',
        )
        if (issues.length) {
          node.check = '检查发现 ' + issues.length + ' 项待修问题'
          node.issue = issues
            .map((i) => line(i.message) || line(i.code))
            .join(' · ')
          node.state = 'issue'
          if (node.history.at(-1) !== node.issue) node.history.push(node.issue)
          return
        }
        node.check = frames ? '已抽查 ' + frames + ' 帧' : '已收到动效检查结果'
      }
      if (name !== 'video_motion_finish') return
      if (out.status !== 'committed' && out.status !== 'staged') {
        node.state = 'stopped'
        return
      }
      node.title = node.sceneName || '本幕动效'
      node.body = out.target === 'draft' ? '已写入草稿' : '已写入工程'
    } else {
      node.title = step.done
      if (id === '字幕' && number(out.subtitleCount) !== undefined)
        node.body = out.subtitleCount + ' 条字幕'
      if (node.checkOnly) {
        const coverage = record(out.coverage)
        node.check =
          number(coverage.duration) !== undefined &&
          number(coverage.readSeconds) !== undefined
            ? '已读 ' + coverage.readSeconds + ' / ' + coverage.duration + ' 秒'
            : node.title
        if (Array.isArray(out.issues) && out.issues.length) {
          node.check = '检查发现 ' + out.issues.length + ' 项问题'
          node.state = 'issue'
          node.issue =
            [
              ...new Set(
                out.issues
                  .map(
                    (i) =>
                      line(i) ||
                      line(record(i).message) ||
                      line(record(i).code),
                  )
                  .filter(Boolean),
              ),
            ]
              .join(' · ')
              .slice(0, 320) || '检查发现 ' + out.issues.length + ' 项问题'
          return
        }
      }
    }
    node.state = 'done'
  }

  snapshot(view?: ProcessSnapshotView): EditingProcessTree {
    return {
      boards: this.boards,
      planning: this.planning,
      nodes: [...this.nodes.values()]
        .map((n) => {
          const node = { ...n, history: [...n.history] }
          if (
            view?.activeExternalCalls &&
            this.turns.get(n.id) === undefined &&
            (n.state === 'working' || n.state === 'waiting') &&
            !view.activeExternalCalls.has(this.latest.get(n.id)!) &&
            !(
              n.scope === 'scene' &&
              n.sceneId &&
              n.sceneId === view.activeMotionSceneId
            )
          ) {
            node.state = 'stopped'
            node.body = '连接已结束，尚无完成回执'
          }
          return node
        })
        .concat(this.media.snapshot(view)),
    }
  }
}
const projections = new WeakMap<
  Session,
  { id: string; offset: number; projection: EditingProcessProjection }
>()
export function editingProcessTree(
  session: Session | undefined,
  projectId: string,
  view?: ProcessSnapshotView,
): EditingProcessTree {
  if (!session) return { boards: [], nodes: [] }
  let entry = projections.get(session)
  if (!entry || entry.id !== projectId || entry.offset > session.seq) {
    entry = {
      id: projectId,
      offset: session.header.seedLength ?? 0,
      projection: new EditingProcessProjection(projectId, session.id),
    }
    projections.set(session, entry)
  }
  if (entry.offset < session.seq) {
    const events = session.events
    while (entry.offset < events.length)
      entry.projection.apply(events[entry.offset++]!)
  }
  return entry.projection.snapshot(view)
}

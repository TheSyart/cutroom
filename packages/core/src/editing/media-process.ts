import type { ContentBlock } from '../types/messages'
import type { SessionEvent } from '../session-log/types'
import type {
  EditingProcessNode,
  EditingMediaProcess,
} from './process-tree-types'
import { resolveFilmStructureTreeWithFacts } from './structure-facts'
import type { VideoProject } from './types'

type Target = 'live' | 'draft'
export interface ProcessSnapshotView {
  target: Target
  project: VideoProject
  missingAssetIds?: readonly string[]
  runId?: string
  generation?: number
  activeExternalCalls?: ReadonlySet<string>
  activeMotionSceneId?: string
  nativeTurnActive?: boolean
}
type Origin = {
  projectId: string
  sessionId: string
  callId: string
  turn?: number
}
type Binding = {
  target: Target
  runId?: string
  generation?: number
  revision?: number
}
type PendingUse = {
  assetId: string
  sceneId: string
  objectId: string
  useId: string
}
type Start = Origin &
  Binding & {
    phase: 'start'
    name: string
    arguments: string
    retryOf?: string
    pendingUses?: PendingUse[]
  }
declare module '../session-log/types' {
  interface SessionEventMap {
    'editing/media-progress':
      | Start
      | (Origin & {
          phase: 'progress'
          progress?: number
          stage?: 'generating' | 'registering' | 'placing'
        })
  }
}
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Obj) : {}
function parse(text: string): Obj {
  try {
    return obj(JSON.parse(text))
  } catch {
    return {}
  }
}
const str = (v: unknown) => (typeof v === 'string' && v.length ? v : undefined)
const num = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined
const array = (v: unknown) => (Array.isArray(v) ? v.map(obj) : [])
const commandList = (args: Obj) => array(args.commands ?? [args.command])
const callKey = (id: string, turn?: number) =>
  JSON.stringify([turn ?? null, id])
const names = new Set([
  'video_generate_image',
  'video_synthesize_speech',
  'video_generate_sound',
  'video_edit_apply',
  'video_stage_edit',
  'video_motion_finish',
  'video_import_assets',
])
export function hasMediaWork(name: string, args: unknown) {
  if (!names.has(name)) return false
  return (
    name === 'video_generate_image' ||
    name === 'video_synthesize_speech' ||
    name === 'video_generate_sound' ||
    name === 'video_import_assets' ||
    name === 'video_motion_finish' ||
    commandList(obj(args)).some(
      (c) => c.type === 'addClip' || c.type === 'upsertMotionScene',
    )
  )
}
interface Entry {
  media: EditingMediaProcess
  state: EditingProcessNode['state']
  title: string
  start?: number
  body: string
  issue?: string
  receiptId?: string
}
interface Call {
  id: string
  name: string
  signature: string
  turn?: number
  terminal: boolean
  entries: Entry[]
  retryOf?: Call
  nextAttempt?: Call
  bound?: boolean
}
function initialEntries(
  name: string,
  args: Obj,
  callId: string,
  binding: Binding,
): Entry[] {
  const location = obj(args.location)
  const common = {
    callId,
    ...binding,
    sceneId: str(location.sceneId),
    objectId: str(location.objectId),
    materialized: false,
  }
  const entries: Entry[] = []
  if (
    name === 'video_generate_image' ||
    name === 'video_synthesize_speech' ||
    name === 'video_generate_sound'
  ) {
    const speech = name === 'video_synthesize_speech'
    const summary = (
      str(args.displayName) ??
      str(speech ? args.text : args.prompt) ??
      ''
    )
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 48)
    const title =
      name === 'video_generate_sound'
        ? '正在生成局部音效'
        : speech
          ? '正在合成旁白'
          : '正在生成配图'
    entries.push({
      media: {
        ...common,
        phase: 'generate',
        kind: name === 'video_generate_image' ? 'image' : 'audio',
      },
      state: 'working',
      title: summary ? title + ' · ' + summary : title,
      body: '',
    })
    if (speech && num(args.insertAtTime) !== undefined)
      entries.push({
        media: { ...common, phase: 'place', kind: 'audio' },
        state: 'waiting',
        title: summary ? '等待放置旁白 · ' + summary : '等待放置旁白',
        start: num(args.insertAtTime),
        body: '正在等待旁白文件',
      })
  } else {
    for (const c of commandList(args)) {
      if (c.type === 'addClip' && str(c.assetId))
        entries.push({
          media: {
            ...common,
            phase: 'place',
            kind: 'video',
            assetId: str(c.assetId),
          },
          state: 'working',
          title: '正在放置素材',
          start: num(c.timelineStart),
          body: '',
        })
    }
  }
  return entries
}
function reasonText(content: readonly ContentBlock[]) {
  const text = content.find((block) => block.type === 'text')?.text ?? ''
  const out = parse(text)
  return {
    out,
    text: (str(out.message) ?? str(out.error) ?? text)
      .replace(/^Error:\s*/, '')
      .slice(0, 320),
  }
}
/** Independent attempts, including same-name concurrent calls. Only a durable receipt can start a handoff. */
export class MediaProcessProjection {
  private readonly calls = new Map<string, Call>()
  private readonly unbound = new Map<
    string,
    { name: string; arguments: string }
  >()
  private readonly approvals = new Map<string, Call>()
  constructor(
    private readonly projectId: string,
    private readonly sessionId?: string,
  ) {}

  private start(
    name: string,
    raw: string,
    id: string,
    turn: number | undefined,
    binding: Binding,
    pendingUses: PendingUse[] = [],
    previousId?: string,
  ) {
    const key = callKey(id, turn)
    const existing = this.calls.get(key)
    if (existing?.terminal) return
    const args = parse(raw)
    previousId ??= str(args.retryOf)
    const signature = JSON.stringify([name, args], (_k, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(
            Object.entries(v).sort(([a], [b]) => a.localeCompare(b)),
          )
        : v,
    )
    const call =
      existing ??
      ({
        id,
        name,
        signature,
        turn,
        terminal: false,
        entries: initialEntries(name, args, id, binding),
      } as Call)
    if (binding.revision !== undefined) call.bound = true
    for (const e of call.entries) Object.assign(e.media, binding)
    for (const u of pendingUses)
      if (!call.entries.some((e) => e.media.useId === u.useId))
        call.entries.push({
          media: {
            ...binding,
            ...u,
            kind: 'motion',
            phase: 'place',
            callId: id,
            materialized: false,
          },
          state: 'working',
          title: '正在放置动效素材',
          body: '',
        })
    if (!existing) this.calls.set(key, call)
    if (
      call.retryOf &&
      (call.retryOf.entries[0]?.media.target !== binding.target ||
        call.retryOf.entries[0]?.media.runId !== binding.runId)
    ) {
      delete call.retryOf.nextAttempt
      delete call.retryOf
    }
    if (!call.retryOf && call.entries.length) {
      const address = call.entries[0]!.media
      const retry = [...this.calls.values()].filter(
        (c) =>
          c !== call &&
          (previousId
            ? c.id === previousId &&
              c.name === name &&
              c.entries[0]?.media.sceneId === address.sceneId &&
              c.entries[0]?.media.objectId === address.objectId
            : c.signature === signature) &&
          c.terminal &&
          c.entries.some((e) => e.state === 'issue') &&
          c.entries[0]?.media.target === binding.target &&
          c.entries[0]?.media.runId === binding.runId &&
          !c.nextAttempt,
      )
      const concurrent = [...this.calls.values()].some(
        (c) => c !== call && !c.terminal && c.signature === signature,
      )
      if (retry.length === 1 && (previousId || !concurrent)) {
        call.retryOf = retry[0]!
        call.retryOf.nextAttempt = call
      }
    }
  }
  apply(event: SessionEvent) {
    switch (event.type) {
      case 'tool/call':
      case 'mcp/request': {
        const d = event.data
        if (!names.has(d.name)) return
        if (!d.projectId && 'turn' in d)
          this.unbound.set(callKey(d.callId, d.turn), {
            name: d.name,
            arguments: d.arguments,
          })
        if (d.projectId !== this.projectId) return
        this.start(
          d.name,
          d.arguments,
          d.callId,
          'turn' in d ? d.turn : undefined,
          { target: d.name === 'video_stage_edit' ? 'draft' : 'live' },
        )
        return
      }
      case 'editing/media-progress': {
        const d = event.data
        if (
          d.projectId !== this.projectId ||
          (this.sessionId && d.sessionId !== this.sessionId)
        )
          return
        if (d.phase === 'start') {
          this.unbound.delete(callKey(d.callId, d.turn))
          const { target, runId, generation, revision } = d
          this.start(
            d.name,
            d.arguments,
            d.callId,
            d.turn,
            { target, runId, generation, revision },
            d.pendingUses,
            d.retryOf,
          )
        } else {
          const call = this.calls.get(callKey(d.callId, d.turn))
          if (!call || call.terminal) return
          for (const e of call.entries) {
            if (e.state !== 'working') continue
            if (
              d.progress !== undefined &&
              d.progress >= 0 &&
              d.progress <= 100
            )
              e.media.progress = d.progress
            if (d.stage) {
              e.media.stage = d.stage
              e.body = {
                generating: '生成引擎正在制作素材',
                registering: '正在将产物登记到工程',
                placing: '正在写入时间线',
              }[d.stage]
            }
          }
        }
        return
      }
      case 'approval/asked': {
        const { id, callId, automatic } = event.data
        if (!callId || automatic) return
        const matches = [...this.calls.values()].filter(
          (c) => !c.terminal && c.id === callId,
        )
        const call = matches.length === 1 ? matches[0] : undefined
        if (call) {
          this.approvals.set(id, call)
          for (const e of call.entries)
            if (e.state === 'working') {
              e.state = 'waiting'
              e.body = '等待操作授权'
            }
        }
        return
      }
      case 'approval/decided': {
        const call = this.approvals.get(event.data.id)
        if (!call || call.terminal) return
        this.approvals.delete(event.data.id)
        for (const e of call.entries)
          if (e.body === '等待操作授权') {
            if (event.data.outcome === 'allowed-once') {
              e.state = 'working'
              e.body = '已获授权，正在执行'
            } else {
              e.state = 'stopped'
              e.body = '操作未获授权'
            }
          }
        return
      }
      case 'tool/result': {
        for (const b of event.data.message.content)
          if (b.type === 'tool-result')
            this.finish(
              b.toolCallId,
              event.data.turn,
              b.content,
              !!b.isError,
              event.data.meta,
              event.data.error?.code,
            )
        return
      }
      case 'mcp/receipt': {
        const { callId, result } = event.data
        this.finish(
          callId,
          undefined,
          result.content,
          !!result.isError,
          result.meta,
        )
        return
      }
      case 'turn/end':
        for (const call of this.calls.values())
          if (call.turn === event.data.turn && !call.terminal) {
            call.terminal = true
            for (const e of call.entries) {
              e.state = 'stopped'
              e.body = '本轮已结束，尚无完成回执'
            }
          }
    }
  }
  private finish(
    id: string,
    turn: number | undefined,
    content: readonly ContentBlock[],
    error: boolean,
    meta: unknown,
    code?: string,
  ) {
    const key = callKey(id, turn)
    const legacy = this.unbound.get(key)
    this.unbound.delete(key)
    if (!this.calls.has(key) && !legacy) return
    const operation = obj(obj(meta).operation)
    if (
      (operation.projectId && operation.projectId !== this.projectId) ||
      (this.sessionId &&
        operation.sessionId &&
        operation.sessionId !== this.sessionId) ||
      (operation.callId && operation.callId !== id)
    )
      return
    const { out, text } = reasonText(content)
    if (
      (out.projectId && out.projectId !== this.projectId) ||
      (obj(meta).projectId && obj(meta).projectId !== this.projectId)
    )
      return
    if (
      legacy &&
      !this.calls.has(key) &&
      (out.projectId === this.projectId ||
        obj(meta).projectId === this.projectId ||
        operation.projectId === this.projectId)
    ) {
      this.start(legacy.name, legacy.arguments, id, turn, {
        target: out.runId ? 'draft' : 'live',
        runId: str(out.runId),
      })
    }
    const call = this.calls.get(key)
    if (!call || call.terminal) return
    call.terminal = true
    const placements = array(
      out.placements ?? (out.placement ? [out.placement] : []),
    )
    // External generation may predate this chat. Only a generator ledger receipt linked
    // to the imported file permits presenting the real video as a generated artifact.
    if (call.name === 'video_import_assets' && !error)
      for (const asset of array(out.assets)) {
        const receiptId = str(asset.receiptId),
          assetId = str(asset.id)
        if (asset.status === 'linked' && receiptId && assetId)
          call.entries.push({
            media: {
              phase: 'generate',
              kind: 'video',
              callId: id,
              target: 'live',
              assetId,
              materialized: false,
            },
            receiptId,
            state: 'working',
            title: '登记生成视频',
            body: '',
          })
      }
    for (const placement of placements)
      if (
        str(placement.useId) &&
        str(placement.sceneId) &&
        str(placement.objectId) &&
        !call.entries.some((e) => e.media.useId === placement.useId)
      ) {
        call.entries.push({
          media: {
            phase: 'place',
            kind: 'motion',
            callId: id,
            target: out.target === 'draft' || out.runId ? 'draft' : 'live',
            assetId: str(placement.assetId),
            sceneId: str(placement.sceneId),
            objectId: str(placement.objectId),
            useId: str(placement.useId),
            materialized: false,
          },
          state: 'working',
          title: '放置动效素材',
          body: '',
        })
      }
    for (const e of call.entries) {
      const m = e.media
      if (error) {
        const stopped =
          operation.status === 'cancelled' ||
          /aborted|outcome_unknown|not_started|approval_rejected/i.test(
            code ?? '',
          ) ||
          e.state === 'stopped'
        e.state = stopped ? 'stopped' : 'issue'
        e.body = text || (stopped ? '操作已停止' : '执行失败')
        e.issue = stopped ? undefined : e.body
        continue
      }
      const revision = num(out.revision) ?? num(operation.revisionAfter)
      // The pre-call revision / generation witnesses a start, never a completed write.
      m.revision = revision
      if (out.runId) m.target = 'draft'
      if (m.target === 'draft') {
        if (out.runId && m.runId && out.runId !== m.runId) {
          e.state = 'stopped'
          e.body = '回执属于另一次草稿'
          continue
        }
        m.runId = str(out.runId) ?? m.runId
        m.generation = num(out.generation)
      }
      if (m.phase === 'generate') m.assetId = str(out.assetId) ?? m.assetId
      else {
        const pos = placements.findIndex(
          (p) =>
            p.assetId === m.assetId &&
            (m.useId
              ? p.useId === m.useId
              : !p.useId &&
                (e.start === undefined || p.timelineStart === e.start)),
        )
        const placement = pos >= 0 ? placements.splice(pos, 1)[0] : undefined
        const singlePlace =
          call.entries.filter((x) => x.media.phase === 'place').length === 1
        const clipId =
          str(placement?.clipId) ??
          (singlePlace
            ? (str(out.clipId) ?? str(out.selectedClipId))
            : undefined)
        m.assetId = str(placement?.assetId) ?? str(out.assetId) ?? m.assetId
        if (m.kind === 'motion' && !placement) delete m.useId
        else if (clipId && m.kind !== 'motion')
          m.useId = 'clip/' + encodeURIComponent(clipId)
      }
      delete m.progress
      e.state = 'waiting'
      e.title = m.phase === 'generate' ? '生成回执已到' : '放置回执已到'
      e.body = '等待工程回读'
      if (!m.assetId || (m.phase === 'place' && !m.useId)) {
        e.state = 'stopped'
        e.body = '回执未提供可核对的产物 ID'
      }
    }
  }
  snapshot(view?: ProcessSnapshotView): EditingProcessNode[] {
    const nodes: EditingProcessNode[] = []
    let tree: ReturnType<typeof resolveFilmStructureTreeWithFacts> | undefined
    const facts = () =>
      (tree ??= resolveFilmStructureTreeWithFacts(view!.project))
    for (const [key, original] of this.calls) {
      if (original.retryOf) continue
      let call = original
      while (call.nextAttempt) call = call.nextAttempt
      call.entries.forEach((e, index) => {
        if (
          view?.activeExternalCalls &&
          !call.bound &&
          !call.terminal &&
          (call.turn !== undefined || view.activeExternalCalls.has(call.id))
        )
          return
        const media = { ...e.media }
        if (
          view &&
          (view.project.projectId !== this.projectId ||
            view.target !== media.target ||
            (media.target === 'draft' &&
              (!media.runId || media.runId !== view.runId)))
        )
          return
        const node: EditingProcessNode = {
          id: JSON.stringify([this.projectId, this.sessionId, key, index]),
          scope: media.sceneId
            ? 'scene'
            : media.phase === 'generate'
              ? 'sources'
              : 'root',
          sceneId: media.sceneId,
          assetId: media.assetId,
          start: e.start,
          media,
          state: e.state,
          title: e.title,
          body: e.body,
          issue: e.issue,
          history: e.issue ? [e.issue] : [],
        }
        for (let prior = call.retryOf; prior; prior = prior.retryOf) {
          const old = prior.entries[index]?.issue
          if (old && !node.history.includes(old)) node.history.unshift(old)
        }
        if (view) {
          const asset = media.assetId
            ? view.project.assets.find((a) => a.id === media.assetId)
            : undefined
          if (asset && !media.objectId) media.kind = asset.kind
          if (
            !media.sceneId &&
            e.start !== undefined &&
            media.phase === 'place'
          ) {
            const owners = facts()
              .chapters.flatMap((ch) => ch.scenes)
              .filter((s) => s.start <= e.start! && e.start! < s.end)
            if (owners.length === 1) {
              media.sceneId = owners[0]!.id
              node.sceneId = media.sceneId
              node.scope = 'scene'
            }
          }
          if (
            !call.terminal &&
            ((call.turn === undefined &&
              view.activeExternalCalls &&
              !view.activeExternalCalls.has(call.id)) ||
              (call.turn !== undefined && view.nativeTurnActive === false))
          ) {
            node.state = 'stopped'
            node.body = '连接已结束，尚无完成回执'
          } else if (call.terminal && e.state === 'waiting') {
            const wanted =
              media.target === 'live' ? media.revision : media.generation
            const seen =
              media.target === 'live' ? view.project.revision : view.generation
            if (wanted === undefined || seen === undefined) {
              node.state = 'stopped'
              node.body = '回执缺少工程版本，无法核对'
            } else if (seen >= wanted) {
              const file =
                asset && facts().facts.files.find((f) => f.assetId === asset.id)
              const use =
                media.useId &&
                facts().facts.uses.find(
                  (u) => u.id === media.useId && u.assetId === media.assetId,
                )
              const validReceipt =
                !e.receiptId ||
                (file?.origin.kind === 'generated' &&
                  'receiptId' in file.origin &&
                  file.origin.receiptId === e.receiptId)
              media.materialized =
                !!file &&
                validReceipt &&
                !view.missingAssetIds?.includes(file.assetId) &&
                (media.phase === 'generate' || !!use)
              node.state = media.materialized ? 'done' : 'stopped'
              node.title = media.materialized
                ? media.phase === 'generate'
                  ? '素材已生成'
                  : '素材已放置'
                : '产物未在当前版本中找到'
              node.body = media.materialized
                ? asset!.displayName
                : '保留操作记录，可回读当前工程核对'
            }
          }
        }
        nodes.push(node)
      })
    }
    return nodes
  }
}

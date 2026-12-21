import {
  ToolError,
  type ToolDefinition,
  type ToolRunContext,
  zodParameters,
} from '../../harness/tools/definition'
import { casePreview, setCaseListed } from './cases'
import { projectOperation } from '../mcp-operation'
import type { VideoProjectToolDeps } from '../project-tool-types'
import {
  collect,
  read,
  search,
  use,
  bindings,
  type Request,
  type Ref,
} from './contracts'
import { discover, lookup, bounded, same, type Scope } from './discover'
import { craftTierOf } from './index'
import { prepare } from './instance'
import { issueInstance, ownerKey } from './commit'
import { hash, recipes } from './recipe'
import { portFor } from './ports'
import { compare, verify, type Receipt } from './compare'
import { audition, renderPackage } from './audition'
import {
  shown,
  recordVisit,
  usage,
  enabled,
  enqueueAccepted,
  ownerId,
  packages,
  status,
  transition,
  work,
} from './jobs'
import { validatePackage } from './package'
import { originalCandidate } from './freesound'
import { resolveAccess } from './access'
import type { z } from 'zod'
const receipts = new Map<string, Receipt>()
const requests = new Map<
  string,
  { digest: string; response: Promise<unknown>; expires: number }
>()
function receipt(ctx: Scope, queryId: string, id: string, ref: Ref) {
  const r = receipts.get(id)
  if (!r || r.owner !== ctx.owner || r.queryId !== queryId || !same(ref, r.ref))
    throw new ToolError('试演不属于当前查询。', 'rights_blocked')
  return r
}
const stale = () =>
  new ToolError('工程或草稿已改变，请重新查库。', 'stale_revision')
async function route(
  deps: VideoProjectToolDeps,
  tool: ToolRunContext,
  req: Request,
) {
  if (!enabled('discover') || !tool.agent)
    throw new ToolError('当前会话不可检索。', 'rights_blocked')
  const agent = tool.agent,
    session = agent.session.id,
    library = deps.resourceLibrary!
  const snap = await deps.service.inspect(session)
  const isWrite = 'requestId' in req
  if (
    isWrite &&
    (snap.readOnlyReason ||
      projectOperation.getStore()?.externalCurrent?.() === false)
  )
    throw new ToolError('工程只读或已换会话。', 'project_read_only')
  const draft = await deps.generationDraft?.(
    agent,
    'runId' in req && req.runId && req.generation !== undefined
      ? { runId: req.runId, generation: req.generation }
      : undefined,
  )
  const project = draft?.project ?? snap.project
  const owner = ownerKey(session, project),
    root = library.reuseRoot
  const scope: Scope = {
    snap: { ...snap, project },
    owner: hash(
      JSON.stringify([
        owner,
        snap.projectPath,
        snap.project.revision,
        draft?.runId,
        draft?.generation,
      ]),
    ),
    library,
    signal: tool.signal,
  }
  tool.signal.throwIfAborted()
  const archiveOwner = ownerId(project)
  if (req.mode === 'discover') {
    const page = await discover(scope, req)
    if (!snap.readOnlyReason)
      recordVisit(
        root,
        archiveOwner,
        page.hits.map((h) => h.ref),
        'shown',
      )
    return page
  }
  if (req.mode === 'usage')
    return { entries: usage(root, snap.project, req.id) }
  if (req.mode === 'archive_status')
    return { jobs: status(root, archiveOwner, req.jobId) }
  if (req.mode === 'detail' || req.mode === 'compare') {
    const { hits } = lookup(scope.owner, req.queryId, req.refs)
    if (req.mode === 'compare') {
      if (req.evidenceIds.length !== req.refs.length) throw stale()
      return compare(
        req.refs.map((ref, i) =>
          receipt(scope, req.queryId, req.evidenceIds[i]!, ref),
        ),
      )
    }
    const previews = new Map<string, string>()
    for (const ref of req.refs)
      if (ref.kind === 'case')
        previews.set(ref.id, await casePreview(root, ref))
    if (!snap.readOnlyReason)
      recordVisit(root, archiveOwner, req.refs, 'inspected')
    return hits.map((h) => {
      if (h.ref.kind === 'shot' || h.ref.kind === 'case')
        return {
          ...h,
          ...(h.ref.kind === 'case' ? { media: previews.get(h.ref.id) } : {}),
          canDirectPrepare: false,
          adaptGuide:
            h.ref.kind === 'shot'
              ? 'Read camera-and-transitions ' +
                h.reference +
                '. Adapt the idea to the available views, layers and shot boundaries. Cite the ID and version. Do not insert study media.'
              : 'Use this reviewed example as a reference only. Recheck the present facts and assets. Cite its ID and version without copying private inputs.',
        }
      const item = h.ref.scope === 'builtin' ? recipes.get(h.ref.id) : undefined
      const port = item && portFor(item.id)
      const sourceFile =
        item && typeof (item as { sourceFile?: string }).sourceFile === 'string'
          ? (item as { sourceFile?: string }).sourceFile!
          : 'references/draw.md'
      const tier = item
        ? craftTierOf(
            item as { id: string; crafted?: boolean; body?: string },
            Boolean(port),
          )
        : undefined
      const sourceAnchor = item ? sourceFile + '#' + item.id : undefined
      return {
        ...h,
        ...(item
          ? {
              category: item.category,
              desc: item.desc,
              fit: item.fit,
              tags: item.tags,
              scenes: item.scenes ?? [],
              useHint: item.useHint,
              palette: item.palette,
              craftTier: tier,
              reference: item.ref,
              source: port ? 'motion-port:' + item.id : sourceAnchor,
              ...(port
                ? {
                    port: {
                      digest: port.digest,
                      frames: port.frames,
                      audio: !!port.audio,
                    },
                    fallbackSource: sourceAnchor,
                  }
                : {}),
              canDirectPrepare: h.usageMode !== 'reference_adapt',
              adaptGuide:
                (item.referenceOnly
                  ? 'Reference adaptation only. Recompute the comparison, speech and composition with this project’s evidence. Never put the sample on the timeline. Use native layers or a registered production flow. '
                  : tier === 'style_guide'
                    ? 'The preview is a sketch. Use the style reference for material, palette and motion before building the scene. '
                    : 'Use audition and prepare only for a matching 16:9 stage with unchanged copy and data. Adapt custom copy, data, overlays and other aspect ratios. ') +
                'Read motion-director ' +
                item.ref +
                ', ' +
                sourceAnchor +
                ' and references/draw.md#shared. For native work use video_motion_begin and video_motion_object with designBrief.referenceIds ["' +
                item.id +
                '"] and explain the change in referenceNote.',
              events: item.events,
              trackHash: item.track,
              parameters: { speed: [0.8, 1.2], zoom: [0.8, 1.2] },
              variants: [...recipes.values()]
                .filter((x) => x.familyId === item.familyId)
                .map((x) => x.id),
            }
          : {}),
      }
    })
  }
  if (
    draft
      ? !('runId' in req) ||
        req.runId !== draft.runId ||
        req.generation !== draft.generation
      : req.expectedRevision !== project.revision
  )
    throw stale()
  const now = Date.now()
  const key = scope.owner + ':' + req.requestId,
    digest = hash(JSON.stringify(req))
  const prior = requests.get(key)
  if (prior && prior.expires > now) {
    if (prior.digest !== digest)
      throw new ToolError('请求号已用于其他操作。', 'request_conflict')
    return prior.response
  }
  async function execute() {
    if (req.mode === 'case_visibility')
      return setCaseListed(root, req.ref, req.listed, project)
    if (
      req.mode === 'nominate' ||
      req.mode === 'retry' ||
      req.mode === 'withdraw' ||
      req.mode === 'restore'
    ) {
      if (!enabled('capture'))
        throw new ToolError('归档未启用。', 'rights_blocked')
      if (req.mode === 'withdraw' || req.mode === 'restore')
        return transition(root, archiveOwner, req.jobId, req.mode)
      const scene = project.motionScenes?.find((s) =>
        req.mode === 'nominate'
          ? s.id === req.sceneId
          : hash(JSON.stringify([archiveOwner, s, 'v2'])) === req.jobId,
      )
      if (!scene) throw stale()
      const jobId = enqueueAccepted(root, project, scene)!
      if (req.mode === 'retry') transition(root, archiveOwner, jobId, 'retry')
      if (enabled('audition'))
        await work(root, archiveOwner, jobId, (p) =>
          renderPackage(scope, deps, p),
        )
      return status(root, archiveOwner, jobId)[0]
    }
    if (req.mode !== 'audition' && req.mode !== 'prepare') throw stale()
    if (!enabled('audition'))
      throw new ToolError('试演未启用。', 'preview_unavailable')
    const refs = req.mode === 'prepare' ? [req.ref] : req.refs
    const { hits, q } = lookup(scope.owner, req.queryId, refs)
    if (hits.some((h) => h.usageMode === 'reference_adapt'))
      throw new ToolError(
        '该示例仅供参考改写。请用 video_resource_read 的 detail 查看源码和改写方法。',
        'unsupported_slot',
      )
    if (hits.some((h) => !['ready', 'project_only'].includes(h.access)))
      throw new ToolError('候选尚不可用。', 'resource_review_required')
    const b = req.bindings ?? bindings.parse({})
    if (
      refs.some((r) => ['recipe', 'native'].includes(r.kind)) &&
      projectOperation.getStore()?.source !== 'external_mcp' &&
      !deps.service.hasMotionConsent?.(session) &&
      !draft
    )
      throw new ToolError('请先取得动效制作授权。', 'rights_blocked')
    if (req.mode === 'audition') {
      const batch: Receipt[] = []
      for (const ref of refs) {
        const r = await audition(scope, deps, req.queryId, ref, b, q.intent)
        if (enabled('capture') && ref.scope === 'builtin')
          shown(root, archiveOwner, ref.version)
        bounded(receipts, r.auditionId, r, 300)
        batch.push(r)
      }
      const results = batch.map(({ owner: _owner, ...info }) => info)
      if (batch.length < 2) return { results }
      // Preserve the comparison at the point both renders are available.
      // A subsequent prepare still revalidates the selected media.
      const checked = await compare(batch)
      return {
        results,
        comparison: {
          decision: checked.decision,
          confidence: checked.confidence,
          evidenceIds: batch.map((r) => r.auditionId),
          eligible: checked.results.map((r) => r.eligible),
        },
      }
    }
    const ref = req.ref
    const r = receipt(scope, req.queryId, req.decision.auditionId, ref)
    if (r.binding !== hash(JSON.stringify([scope.owner, req.queryId, b])))
      throw stale()
    await verify(r)
    if (ref.scope === 'online')
      return originalCandidate(
        ref,
        project,
        deps.resourceCandidates!,
        tool.signal,
      )
    if (ref.kind === 'audio') {
      if (
        ref.scope === 'personal' &&
        !['ready', 'project_only'].includes(
          await resolveAccess(library, project.projectId, library.get(ref.id)),
        )
      )
        throw stale()
      return {
        resourceId: ref.scope === 'personal' ? ref.id : undefined,
        assetId: ref.scope === 'project' ? ref.id : undefined,
        startMs: b.startMs,
        decision: req.decision,
      }
    }
    const scene = prepare(scope, ref, b, q.intent)
    const instance = issueInstance(
      owner,
      scene,
      () =>
        ref.scope !== 'personal' ||
        packages(root).some((p) => validatePackage(p).version === ref.version),
      draft?.runId,
      draft?.generation,
    )
    return {
      ...instance,
      ref,
      bindings: b,
      decision: req.decision,
      begin: {
        ...instance.begin,
        ...(draft
          ? { runId: draft.runId, expectedGeneration: draft.generation }
          : { expectedRevision: project.revision }),
      },
    }
  }
  const response = execute()
  bounded(requests, key, { digest, response, expires: now + 900000 })
  try {
    return await response
  } catch (e) {
    requests.delete(key)
    throw e
  }
}
const schemas: Record<string, z.ZodType<Request>> = {
  video_resource_search: search,
  video_resource_read: read,
  video_resource_use: use,
  video_resource_collect: collect,
}
const hints: Record<string, string> = {
  video_resource_search:
    'mode=discover with intent {goal,kinds?,query?,events?,avoid?,scope?,purpose?,technique?,medium?,localOnly?} searches recipes, native scenes, components, shots, reviewed cases and media. Use a targeted lookup for a new creative decision. Skip mechanical fixes. Use localOnly:false for permitted sound searches after local misses.',
  video_resource_read:
    'mode=detail or compare with queryId,refs (returns desc, fit, tags, scenes, useHint, palette, reference, exact source, canDirectPrepare and adaptGuide. When canDirectPrepare=false, read the cited references and adapt without audition or prepare); for compare pass matching evidenceIds. mode=archive_status lists archive jobs. mode=usage with optional id reports viewing, application and delivery separately for this project.',
  video_resource_use:
    'mode=audition with refs or prepare with ref and decision {reason,auditionId} for direct reuse of matching 16:9 stage recipes/ports or personal archives. Include queryId,requestId,expectedRevision (draft: runId,generation), identical bindings. For bespoke script-specific scenes (custom copy/data/overlay/vertical), read detail + its source and reference to adapt via video_motion_begin(designBrief.referenceIds) + video_motion_object instead of forcing prepare.',
  video_resource_collect:
    'mode=case_visibility with ref,listed on a case collected by this project or mode=nominate with sceneId or retry/withdraw/restore with jobId. Include expectedRevision and requestId. This never grants approval.',
}
// Keep object-root schemas for host adapters that reject top-level unions.
// Strict branch validation is repeated at execution for direct host callers.
export function withReuse(
  tool: ToolDefinition,
  deps: VideoProjectToolDeps,
): ToolDefinition {
  const schema = schemas[tool.name]
  if (!schema) return tool
  const json = zodParameters(schema)
  const branches = (json.oneOf ?? json.anyOf ?? [json]) as {
    properties: Record<string, Record<string, unknown>>
  }[]
  const props = { ...(tool.parameters.properties as Record<string, unknown>) }
  const modes: string[] = []
  for (const branch of branches) {
    Object.assign(props, branch.properties)
    const m = branch.properties.mode!
    modes.push(...((m.enum as string[]) ?? [String(m.const)]))
  }
  props.mode = { type: 'string', enum: modes }
  function modern(a: unknown) {
    return a !== null && typeof a === 'object' && 'mode' in a
  }
  function parse(raw: unknown) {
    const p = schema!.safeParse(raw)
    if (!p.success)
      throw new ToolError(
        '复用参数无效：' +
          p.error.issues
            .map((i) => i.path.join('.') + ' ' + i.message)
            .join(', '),
        'invalid_resource',
      )
    return p.data
  }
  return {
    ...tool,
    parameters: { ...tool.parameters, required: [], properties: props },
    description: hints[tool.name] + ' ' + tool.description,
    parse: (raw) => (modern(raw) ? parse(raw) : tool.parse(raw)),
    execute: async (raw, ctx) =>
      modern(raw)
        ? JSON.stringify(await route(deps, ctx, parse(raw)))
        : tool.execute(raw, ctx),
  }
}

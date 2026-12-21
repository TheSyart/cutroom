import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import {
  realpathSync,
  mkdtempSync,
  rmSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { motionSceneSchema } from '../motion-schema'
import type { VideoProject } from '../types'
import { extract } from './extract'
import { verifyVariants, instantiate } from './portability'
import {
  enqueueAccepted,
  capture,
  status,
  transition,
  ownerId,
  work,
  acceptProof,
  packages,
  history,
  shown,
} from './jobs'
import { hash, resolveRecipe, recipes } from './recipe'
import pins from './port-lock.json'
import { portFor } from './ports'
import { intent } from './contracts'
import { onlineEntries, onlineMedia, originalCandidate } from './freesound'
import { ResourceCandidates } from '../../media/resource-candidates'
import { GeneratedResourceLibrary } from '../../media/resource-library'
import { compare, type Receipt } from './compare'
import { trialMix } from './audio'
import type { Scope } from './discover'
import { findExecutable } from '../analysis/paths'
let root: string
beforeEach(() => {
  root = mkdtempSync(join(realpathSync(tmpdir()), 'reuse-'))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})
function scene(i = 1) {
  const s = resolveRecipe('M1')
  const o = s.objects[0]!
  return motionSceneSchema.parse({
    ...s,
    mode: 'stage',
    objects: [
      {
        ...o,
        id: 'hero',
        draw: '',
        html: '<div class="subject">PRIVATE</div>',
        parts: [
          {
            id: 'subject',
            name: 'PRIVATE',
            selector: '.subject',
            originX: 0,
            originY: 0,
            durationFrames: 30 + i,
            rotationDegrees: i * 4,
            translation: { x: i * 2, y: 0 },
          },
        ],
      },
    ],
  })
}
const project = { projectId: 'test-project', name: 'PRIVATE' } as VideoProject
it('removes private content and rebinds twenty animations, refuses embedded code and undeclared sources', () => {
  const ids = new Set()
  for (let i = 1; i <= 20; i++) {
    const s = scene(i),
      item = extract(s)
    if (item.status !== 'candidate') throw Error(item.status)
    ids.add(item.version)
    const pair = verifyVariants(item.p)
    expect(pair.map((x) => x.durationFrames)).toEqual([90, 120])
    expect(JSON.stringify([pair, item])).not.toContain('PRIVATE')
    expect(instantiate(item.p, 'new', 135, 'photo').assets?.[0]?.assetId).toBe(
      'photo',
    )
    const o = s.objects[0]!
    if (i % 4 === 0) o.draw = 'ctx.fillText("PRIVATE",0,0)'
    else if (i % 4 === 1) o.html = '<img src="file:///PRIVATE.png">'
    else if (i % 4 === 2) o.parts![0]!.soundClipId = 'PRIVATE'
    else o.parts![0]!.selector = '#PRIVATE'
    expect(extract(s)).toEqual({ status: 'project_only' })
  }
  expect(ids.size).toBe(20)
})
it('deduplicates durable jobs, respects leases, undo, redo and refusal of forged review', async () => {
  const p = { ...project, motionScenes: [scene()] },
    owner = ownerId(p)
  capture(root, p)
  capture(root, p)
  const jobs = status(root, owner)
  expect(jobs).toHaveLength(1)
  const id = String(jobs[0]!.id)
  expect(() => transition(root, 'other', id, 'withdraw')).toThrow()
  capture(root, project)
  expect(status(root, owner)[0]?.state).toBe('superseded')
  capture(root, p)
  const render = vi.fn(async () => ({
    candidateId: 'c',
    resourceId: hash('media'),
  }))
  await Promise.all([
    work(root, owner, id, render),
    work(root, owner, id, render),
  ])
  expect(render).toHaveBeenCalledTimes(1)
  expect(status(root, owner)[0]?.state).toBe('waiting')
  expect(() => acceptProof(root, owner, 'c', hash('media'), {})).toThrow()
  expect(transition(root, owner, id, 'withdraw').state).toBe('withdrawn')
  expect(transition(root, owner, id, 'restore').state).toBe('waiting')
  expect(packages(root)).toEqual([])
  expect(readFileSync(join(root, 'ledger.sqlite')).includes('PRIVATE')).toBe(
    false,
  )
})
it('counts an adopted version once per project and reconciles undo', () => {
  const v = recipes.get('M1')!.version
  shown(root, ownerId(project), v)
  capture(root, {
    ...project,
    motionScenes: [resolveRecipe('M1'), resolveRecipe('M1')],
  })
  expect(history(root).get(v)).toEqual({ shown: 1, used: 1 })
  capture(root, project)
  expect(history(root).get(v)).toEqual({ shown: 1, used: 0 })
})
it('excludes stale, modified and mismatched comparisons', async () => {
  const path = join(root, 'test')
  writeFileSync(path, 'a')
  const r = {
    path,
    sha256: hash('a'),
    expires: Date.now() + 10000,
    binding: 'same',
  } as Receipt
  expect((await compare([r])).results[0]?.eligible).toBe(true)
  await expect(compare([r, { ...r, binding: 'other' }])).rejects.toThrow()
  expect((await compare([{ ...r, expires: 0 }])).decision).toBe('original')
  writeFileSync(path, 'b')
  expect((await compare([r])).decision).toBe('original')
})
it('denies by default, sends curated keywords only and rechecks rights before fetching audio', async () => {
  const signal = new AbortController().signal
  const q = intent.parse({
    goal: 'PRIVATE 扫过声',
    kinds: ['audio'],
    localOnly: false,
  })
  const sound = {
    id: 1,
    name: 'whoosh',
    username: 'user',
    duration: 1,
    license: 'https://creativecommons.org/publicdomain/zero/1.0/',
    url: 'https://freesound.org/people/user/sounds/1/',
    previews: { 'preview-hq-mp3': 'https://cdn.freesound.org/test.mp3' },
    num_downloads: 20,
    num_ratings: 10,
    avg_rating: 4,
    type: 'wav',
  }
  const fetcher = vi.fn(async (url: URL) =>
    url.pathname.includes('search')
      ? Response.json({
          results: [sound, { ...sound, id: 2, license: 'CC-BY' }],
        })
      : Response.json(sound),
  )
  vi.stubGlobal('fetch', fetcher)
  vi.stubEnv('CUTROOM_FREESOUND_NETWORK', '')
  expect((await onlineEntries(q, signal)).hits).toHaveLength(0)
  expect(fetcher).not.toHaveBeenCalled()
  vi.stubEnv('CUTROOM_FREESOUND_NETWORK', 'enabled')
  vi.stubEnv('CUTROOM_FREESOUND_LICENSE_REF', 'fixture')
  vi.stubEnv('CUTROOM_FREESOUND_TOKEN', 'fixture')
  vi.stubEnv('CUTROOM_FREESOUND_RETENTION', '')
  for (const access of ['', 'paid', 'unknown']) {
    vi.stubEnv('CUTROOM_FREESOUND_ACCESS', access)
    expect(await onlineEntries(q, signal)).toEqual({
      hits: [],
      reason: 'freesound:free_access_required',
    })
    expect(fetcher).not.toHaveBeenCalled()
  }
  vi.stubEnv('CUTROOM_FREESOUND_ACCESS', 'free')
  const { hits } = await onlineEntries(q, signal)
  expect(hits).toHaveLength(1)
  expect(fetcher.mock.calls[0]![0].searchParams.get('query')).toBe(
    'short soft whoosh',
  )
  expect(fetcher.mock.calls[0]![0].searchParams.get('filter')).toBe(
    'license:"Creative Commons 0"',
  )
  const ref = hits[0]!.ref
  vi.stubEnv('CUTROOM_FREESOUND_ACCESS', 'paid')
  await expect(onlineMedia(ref, signal)).rejects.toMatchObject({
    code: 'free_access_required',
  })
  expect(fetcher).toHaveBeenCalledTimes(1)
  vi.stubEnv('CUTROOM_FREESOUND_ACCESS', 'free')
  await expect(onlineMedia(ref, signal, true)).rejects.toThrow()
  fetcher.mockResolvedValueOnce(Response.json({ ...sound, license: 'CC-BY' }))
  await expect(onlineMedia(ref, signal)).rejects.toThrow()
  fetcher.mockResolvedValueOnce(new Response('busy', { status: 429 }))
  expect((await onlineEntries(q, signal)).reason).toContain('429')
  const ff = findExecutable('ffmpeg')
  if (!ff) return
  const bytes = (fmt: string) =>
    execFileSync(ff, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=700:duration=0.5',
      '-f',
      fmt,
      'pipe:1',
    ])
  const baseline = join(root, 'base.mp4')
  execFileSync(ff, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=black:s=160x90:d=1',
    baseline,
  ])
  fetcher
    .mockResolvedValueOnce(Response.json(sound))
    .mockResolvedValueOnce(new Response(Uint8Array.from(bytes('mp3'))))
  const mix = await trialMix({ signal } as Scope, ref, root, baseline)
  expect(
    execFileSync(ff, [
      '-v',
      'error',
      '-i',
      mix.path,
      '-map',
      '0:a',
      '-f',
      's16le',
      'pipe:1',
    ]).some((b) => b > 0),
  ).toBe(true)
  vi.stubEnv('CUTROOM_FREESOUND_RETENTION', 'allowed')
  vi.stubEnv('CUTROOM_FREESOUND_OAUTH', 'fixture')
  vi.stubEnv('CUTROOM_FREESOUND_ACCESS', 'paid')
  await expect(onlineMedia(ref, signal, true)).rejects.toMatchObject({
    code: 'free_access_required',
  })
  vi.stubEnv('CUTROOM_FREESOUND_ACCESS', 'free')
  const file = join(root, 'original.wav')
  execFileSync(ff, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=700:duration=0.5',
    file,
  ])
  const wav = readFileSync(file)
  fetcher
    .mockResolvedValueOnce(Response.json(sound))
    .mockResolvedValueOnce(new Response(Uint8Array.from(wav)))
  const candidates = new ResourceCandidates(
    root,
    new GeneratedResourceLibrary(root),
  )
  const original = await originalCandidate(ref, project, candidates, signal)
  expect(
    hash(
      readFileSync(
        await candidates.originalPath(project.projectId, original.candidateId),
      ),
    ),
  ).toBe(hash(wav))
})
it('maps narration anchors into the instance clock without editing the source', async () => {
  const { prepare } = await import('./instance')
  const { bindings } = await import('./contracts')
  const ref = {
    kind: 'recipe',
    scope: 'builtin',
    id: 'M1',
    version: recipes.get('M1')!.version,
  } as const
  const events = [0, 1000, 3500].map((localMs, i) => ({
    localMs,
    key: 'e' + i,
    action: '段落' + i,
  }))
  const ctx = {
    snap: { project: { canvas: { fit: 'contain', background: '#000' } } },
  } as Scope
  const adapted = prepare(
    ctx,
    ref,
    bindings.parse({}),
    intent.parse({ goal: 'M1', events }),
  )
  expect(adapted.objects[0]?.markers.map((m) => m.frame)).toEqual([0, 30, 105])
  expect(resolveRecipe('M1').objects[0]?.markers.map((m) => m.frame)).toEqual([
    0, 60, 120,
  ])
})
// Synthetic signatures exercise policy and persistence only. No claim of media review.
it('checks signed package lineage and scoring with isolated fixtures, then rechecks after withdrawal', async () => {
  vi.stubEnv('CUTROOM_DATA_DIR', root)
  vi.stubEnv('CUTROOM_REUSE_PUBLISH', undefined)
  const { randomUUID } = await import('node:crypto')
  const { originalProof, reviewStandard } =
    await import('../../media/resource-proof')
  const { publishVerified } = await import('./publish')
  const p = { ...project, motionScenes: [scene()] },
    owner = ownerId(p)
  for (let i = 0; i < 10; i++) capture(root, p)
  const jobs = status(root, owner)
  expect(jobs).toHaveLength(1)
  const id = String(jobs[0]!.id)
  const item = extract(scene())
  if (item.status !== 'candidate') throw Error()
  const { version } = item,
    sha = hash('synthetic')
  await work(root, owner, id, async () => ({
    candidateId: 'test',
    resourceId: sha,
  }))
  const taskId = randomUUID(),
    checkId = randomUUID(),
    reviewer = hash('reviewer')
  function proof(scores: number[]) {
    const review = (label: string) => ({
      sha256: sha,
      verdict: 'passed' as const,
      reusable: true,
      evidence: JSON.stringify({
        version,
        scores,
        observations: [label + ' 0-3s input A', label + ' 3-7s input B'],
      }),
    })
    return originalProof({
      projectId: p.projectId,
      taskId,
      checkId,
      epoch: 1,
      author: hash('author'),
      reviewer,
      standard: reviewStandard,
      dependency: sha,
      self: review('test self'),
      other: review('test other'),
      receipt: {
        taskId,
        jobId: randomUUID(),
        subjectId: checkId,
        epoch: 1,
        directionVersion: 1,
        reviewer,
        sha256: sha,
        source: 'mcp',
        duration: 7,
        kinds: ['video'],
        windows: [
          {
            start: 0,
            end: 7,
            confirmedAt: 1,
            tracks: [{ kind: 'video', first: 0, count: 210, sha256: sha }],
          },
        ],
      },
    })
  }
  const valid = proof([5, 5, 5, 5, 5])
  expect(() =>
    publishVerified(item.p, version, sha, proof([5, 5, 1, 5, 5]), owner),
  ).toThrow('quality_gate')
  expect(() => publishVerified(item.p, version, sha, valid, 'wrong')).toThrow()
  expect(() =>
    publishVerified(item.p, version, sha, proof([5, 5, 5, 3, 5]), owner),
  ).toThrow()
  expect(() =>
    publishVerified(item.p, version, sha, proof([3, 4, 3, 4, 3]), owner),
  ).toThrow()
  expect(() =>
    publishVerified(
      item.p,
      version,
      sha,
      { ...valid, seal: hash('altered') },
      owner,
    ),
  ).toThrow()
  // Signed negative controls. Neither a high aggregate with poor portability
  // nor a failed aggregate can be resubmitted as an ordinary archive.
  for (const [index, marks] of [
    [5, 5, 5, 3, 5],
    [4, 3, 4, 5, 5],
  ].entries()) {
    const alt = { ...scene(), id: 'negative' + index }
    const id = enqueueAccepted(root, p, alt)!
    const candidateId = 'negative' + index
    await work(root, owner, id, async () => ({ candidateId, resourceId: sha }))
    expect(acceptProof(root, owner, candidateId, sha, proof(marks)).state).toBe(
      'needs_revision',
    )
    expect(() => acceptProof(root, owner, candidateId, sha, valid)).toThrow()
    expect(packages(root)).toEqual([])
  }
  expect(acceptProof(root, owner, 'test', sha, valid).state).toBe('published')
  expect(packages(root)).toEqual([item.p])
  vi.stubEnv('CUTROOM_REUSE_PUBLISH', '0')
  expect(packages(root)).toEqual([])
  vi.stubEnv('CUTROOM_REUSE_PUBLISH', undefined)
  expect(packages(root)).toEqual([item.p])
  transition(root, owner, id, 'withdraw')
  expect(packages(root)).toEqual([])
  transition(root, owner, id, 'restore')
  expect(packages(root)).toEqual([item.p])
})
it('extracts only numeric motion from a bound image and replays after removing the original', () => {
  const a = scene()
  a.assets = [{ key: 'subject', assetId: 'PRIVATE-image' }]
  a.objects[0]!.html = '<img class="subject" data-asset="subject"/>'
  const item = extract(a)
  if (item.status !== 'candidate') throw Error(item.status)
  const persisted = JSON.stringify(item)
  expect(persisted).not.toContain('PRIVATE')
  a.assets = []
  expect(extract(a).status).toBe('project_only')
  const rebound = instantiate(
    JSON.parse(persisted).p,
    '',
    195,
    'new-project-image',
  )
  expect(rebound.assets).toEqual([
    { key: 'subject', assetId: 'new-project-image' },
  ])
  expect(rebound.durationFrames).toBe(195)
  expect(JSON.stringify(rebound)).not.toContain('PRIVATE')
})
it('resumes a crashed render only after lease expiry, and blocks stale completion', async () => {
  const { database } = await import('./index')
  const p = { ...project, motionScenes: [scene()] },
    owner = ownerId(p)
  capture(root, p)
  const id = String(status(root, owner)[0]!.id)
  database(root, 'ledger', (db) =>
    db
      .prepare(
        "UPDATE jobs SET state='rendering',lease='dead',untilMs=? WHERE id=?",
      )
      .run(Date.now() + 60000, id),
  )
  const render = vi.fn(async () => ({
    candidateId: 'new',
    resourceId: hash('new'),
  }))
  await work(root, owner, id, render)
  expect(render).not.toHaveBeenCalled()
  database(root, 'ledger', (db) =>
    db.prepare('UPDATE jobs SET untilMs=0 WHERE id=?').run(id),
  )
  await work(root, owner, id, render)
  expect(status(root, owner)[0]).toMatchObject({
    state: 'waiting',
    candidate: 'new',
  })
})
it('keeps voice references out of direct reuse and rejects delisted originals', async () => {
  const { resolveAccess } = await import('./access')
  const library = new GeneratedResourceLibrary(root)
  const item = {
    id: hash('x'),
    listed: true,
    name: 'voice',
    purpose: 'voice',
    kind: 'voice' as const,
    bytes: 1,
    extension: '.wav',
    sources: [],
  }
  expect(await resolveAccess(library, 'other', item)).toBe('reference_only')
  expect(
    await resolveAccess(library, 'other', { ...item, listed: false }),
  ).toBe('blocked')
})

const excluded = [
  'script',
  'private file',
  'external',
  'inline image',
  'audio',
  'selector',
  'depends',
  'css',
  'empty',
  'static',
  'black frame',
  'color only',
  'preset',
  'original',
  'undeclared',
  'duplicate',
  'undo',
  'withdrawn',
  'forged',
  'stale',
]
it.each(excluded)('negative archive control: %s', async (label) => {
  vi.stubEnv('CUTROOM_REUSE_PUBLISH', '1')
  vi.stubEnv('CUTROOM_DATA_DIR', root)
  let s = scene()
  const obj = s.objects[0]!,
    part = obj.parts![0]!
  switch (label) {
    case 'script':
      obj.draw = 'alert("PRIVATE")'
      break
    case 'private file':
      obj.html = '<img src="file:///PRIVATE.png">'
      break
    case 'external':
      obj.html = '<img src="https://example.org/PRIVATE">'
      break
    case 'inline image':
      obj.html = '<img src="data:image/png;base64,PRIVATE">'
      break
    case 'audio':
      part.soundClipId = 'PRIVATE'
      break
    case 'selector':
      part.selector = '#PRIVATE'
      break
    case 'depends':
      part.dependsOn = { partId: 'PRIVATE', offsetFrames: 0 }
      break
    case 'css':
      s.style = 'div{background:url(PRIVATE)}'
      break
    case 'empty':
      s.objects = []
      break
    case 'static':
      delete part.translation
      part.rotationDegrees = 0
      break
    case 'black frame':
      obj.draw = 'ctx.fillStyle="black";ctx.fillRect(0,0,1280,720)'
      break
    case 'color only':
      obj.html = '<div class="subject" style="color:blue">A</div>'
      break
    case 'preset':
      s = resolveRecipe('M1', { zoom: 1.1 })
      break
    case 'original':
      s = resolveRecipe('M1')
      break
    case 'undeclared':
      s.assets = [{ assetId: 'PRIVATE', key: 'background' }]
      break
  }
  const p = { ...project, motionScenes: [s] },
    owner = ownerId(p)
  capture(root, p)
  const [job] = status(root, owner)
  expect(job).toBeDefined()
  if (excluded.indexOf(label) < 15)
    expect(['adopted', 'preset', 'project_only']).toContain(job!.state)
  else {
    const id = String(job!.id),
      sha = hash('fixture')
    await work(root, owner, id, async () => ({
      candidateId: 'negative',
      resourceId: sha,
    }))
    if (label === 'duplicate') {
      capture(root, p)
      expect(status(root, owner)).toHaveLength(1)
    }
    if (label === 'undo') capture(root, { ...p, motionScenes: [] })
    if (label === 'withdrawn') transition(root, owner, id, 'withdraw')
    expect(() =>
      acceptProof(
        root,
        owner,
        'negative',
        label === 'stale' ? hash('new') : sha,
        { seal: hash('fake') },
      ),
    ).toThrow()
  }
  expect(packages(root)).toEqual([])
})

it('uses the gallery duration for unbound MotionFace instances and respects explicit retiming', async () => {
  const { prepare } = await import('./instance')
  const { builtin } = await import('./index')
  const { bindings } = await import('./contracts')
  const ctx = {
    snap: { project: { canvas: { fit: 'contain', background: '#000' } } },
  } as Scope
  for (const [id, duration] of [
    ['MF1', 30000],
    ['MF2', 2000],
    ['M1', 6000],
  ] as const) {
    const item = builtin.find(({ ref }) => ref.id === id)!
    expect(item.durationMs).toBe(duration)
    const goal = intent.parse({ goal: id })
    const scene = prepare(ctx, item.ref, bindings.parse({}), goal)
    expect(scene.durationFrames).toBe((duration * 30) / 1000)
    const retimed = prepare(
      ctx,
      item.ref,
      bindings.parse({ durationMs: 1000 }),
      goal,
    )
    expect(retimed.durationFrames).toBe(30)
  }
})

it('exposes rich tags, scene presets, useHint, bilingual retrieval, and avoids false exact-ID filtering', async () => {
  const { rank } = await import('./rank')
  const { builtin, SCENE_PRESETS } = await import('./index')
  expect(SCENE_PRESETS).toHaveLength(11)
  expect(builtin).toHaveLength(376)
  for (const item of builtin) {
    expect(item.tags?.length ?? 0).toBeGreaterThanOrEqual(3)
    expect(item.scenes?.length ?? 0).toBeGreaterThanOrEqual(1)
    expect(item.useHint?.length ?? 0).toBeGreaterThan(10)
    expect(item.sourceRef).toMatch(
      new RegExp(
        `^references/draw(?:-crafted/[a-z0-9-]+)?\\.md#${item.ref.id}$`,
      ),
    )
    const id = item.ref.id
    const pinned = Object.hasOwn(pins, id)
    const installed = Boolean(portFor(id))
    expect(item.hasLocalPort, id).toBe(installed)
    if (pinned) {
      expect(item.craftTier, id).toBe(installed ? 'full_port' : 'style_guide')
    } else {
      expect(installed, id).toBe(false)
      expect(item.craftTier, id).toBe(
        id === 'MF1' || id === 'MF2' ? 'full_source' : 'crafted',
      )
    }
  }

  // Previously zero-hit English creator queries now recall relevant motion styles
  for (const [goal, expectedAny] of [
    [
      'software product demo',
      ['UI1', 'UI2', 'MF1', 'L42', 'L59', 'IH1', 'IH2'],
    ],
    ['cyberpunk glitch intro', ['R1', 'R2', 'R4', 'CC3', 'G2', 'K34']],
    [
      'minimalist kinetic typography',
      ['KT1', 'KT2', 'M25', 'A1', 'A2', 'A3', 'E1', 'L33'],
    ],
    ['bar chart growth comparison', ['DT1', 'F1', 'F3', 'M22', 'L38']],
    ['hardware teardown 3d', ['IH1', 'M3D1', 'M3D3', 'L14', 'L36']],
  ] as const) {
    const hits = rank(intent.parse({ goal, kinds: ['recipe'] }), builtin)
    expect(hits.length, goal).toBeGreaterThan(0)
    const top5Ids = hits.slice(0, 5).map((h) => h.ref.id)
    expect(
      top5Ids.some((id) => (expectedAny as readonly string[]).includes(id)),
      `${goal} top5=${top5Ids.join(',')}`,
    ).toBe(true)
    expect(hits[0]?.desc).toBeTruthy()
    expect(hits[0]?.fit).toBeTruthy()
    expect(hits[0]?.scenes?.length).toBeGreaterThan(0)
    expect(hits[0]?.useHint).toBeTruthy()
    expect(hits[0]?.usageMode).toBe('direct_or_reference')
  }

  // Non-catalog alphanumeric tokens (e.g. GPT4, H100) must not wipe out search results
  const modelTokenHits = rank(
    intent.parse({ goal: 'GPT4 与 H100 算力柱状图对比', kinds: ['recipe'] }),
    builtin,
  )
  expect(modelTokenHits.length).toBeGreaterThan(0)
  expect(modelTokenHits.slice(0, 5).map((h) => h.ref.id)).toContain('DT1')

  // Overlay mode flags built-in recipes as reference_adapt instead of direct prepare
  const overlayHits = rank(
    intent.parse({
      goal: '白板手绘讲解',
      kinds: ['recipe'],
      mode: 'overlay',
    }),
    builtin,
  )
  expect(overlayHits[0]?.usageMode).toBe('reference_adapt')
})

it('finds comparison examples by intent and keeps demo facts out of project instances', async () => {
  const { rank } = await import('./rank')
  const { builtin } = await import('./index')
  const { prepare } = await import('./instance')
  const { bindings } = await import('./contracts')
  const ctx = {
    snap: { project: { canvas: { fit: 'contain', background: '#000' } } },
  } as Scope
  for (const [goal, id, durationMs] of [
    ['先看两款模型分数并列，再看每次任务谁更便宜', 'EV1', 9000],
    ['预算有限怎么选，横轴成本纵轴得分，哪些不划算', 'EV2', 12000],
    ['which reasoning tier gives tied scores for lower cost', 'EV1', 9000],
    ['两组方案花的钱和表现不一样，哪些值得保留？', 'EV2', 12000],
  ] as const) {
    const request = intent.parse({ goal, kinds: ['recipe'] })
    const [hit] = rank(request, builtin)
    expect(hit).toMatchObject({
      ref: { id },
      durationMs,
      usageMode: 'reference_adapt',
      access: 'reference_only',
      craftTier: 'crafted',
      reference: 'references/styles/benchmark.md#' + id,
      sourceRef: 'references/draw-crafted/benchmark.md#' + id,
    })
    expect(resolveRecipe(id).durationFrames).toBe(durationMs * 0.03)
    expect(() => prepare(ctx, hit!.ref, bindings.parse({}), request)).toThrow(
      '仅供参考改写',
    )
  }
})

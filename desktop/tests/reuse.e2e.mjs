#!/usr/bin/env node
// Real Electron acceptance for CR-REUSE: an external MCP client drives Cutroom
// with no approval popup while the desktop window follows the project live.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { _electron } from 'playwright-core'
import process from 'node:process'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, execFile } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  statSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const desktop = resolve(import.meta.dirname, '..')
const runRoot = mkdtempSync(join(tmpdir(), 'cutroom-mcp-desktop-'))
const replay = process.argv.includes('--rebound')
const state = replay
  ? realpathSync(process.env.CR_STATE)
  : join(runRoot, 'state')
if (replay) {
  const prefix = resolve(desktop, '../dist/reuse-qa/objects-v2') + '/'
  if (
    !state.startsWith(prefix) ||
    !/^audit-0-[A-Za-z0-9]+$/.test(state.slice(prefix.length)) ||
    !existsSync(join(state, 'audit.json'))
  )
    throw Error('isolated audit required')
  if (!existsSync(join(state, 'resource-library')))
    symlinkSync('library', join(state, 'resource-library'))
  if (realpathSync(join(state, 'resource-library')) !== join(state, 'library'))
    throw Error('unexpected library')
}
const projects = join(runRoot, 'projects')
const receipts = join(runRoot, 'receipts')
execFileSync('mkdir', ['-p', state, projects, receipts])
writeFileSync(
  join(state, 'model_config.json'),
  JSON.stringify({
    schemaVersion: 2,
    activeModelId: 'ui-test',
    models: [
      {
        entryId: 'ui-test',
        provider: 'deepseek',
        protocol: 'openai',
        modelId: 'deepseek-chat',
        displayName: '验收模型',
        apiBase: 'http://127.0.0.1:1/v1',
        apiKey: 'local-fixture',
        contextWindowTokens: 128000,
        maxTokens: 4096,
        reasoningEffort: null,
      },
    ],
  }),
)

const receipt = { runRoot, checks: [], errors: [] }
const ok = (name, detail) => {
  receipt.checks.push({ name, ok: true, detail })
  console.log('PASS', name, detail ? JSON.stringify(detail) : '')
}
const save = () => {
  writeFileSync(
    join(receipts, 'receipt.json'),
    JSON.stringify(receipt, null, 2) + '\n',
  )
}
const env = {
  ...process.env,
  CUTROOM_REUSE_PUBLISH: replay ? '1' : '0',
  CUTROOM_ROOT: resolve(desktop, '..'),
  CUTROOM_DATA_DIR: state,
  CUTROOM_CACHE_DIR: join(runRoot, 'cache'),
  CUTROOM_PROJECTS_DIR: projects,
  EMPEROR_CONFIG_DIR: state,
}
delete env.ELECTRON_RUN_AS_NODE
let app
let client
try {
  app = await _electron.launch({
    cwd: desktop,
    env,
    args: [
      desktop,
      '--user-data-dir=' + join(runRoot, 'chromium'),
      '-ApplePersistenceIgnoreState',
      'YES',
    ],
    timeout: 60_000,
  })
  const page = await app.firstWindow()
  page.setDefaultTimeout(20_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByTestId('topbar-utility-group').waitFor({ timeout: 20_000 })
  ok('Electron app frame ready', { url: page.url() })

  // The runtime credential is loopback-only and 0600.
  const runtimePath = join(state, 'runtime', 'mcp-bridge.json')
  let runtime
  for (let i = 0; i < 120; i++) {
    if (existsSync(runtimePath)) {
      runtime = JSON.parse(readFileSync(runtimePath, 'utf8'))
      break
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  if (!runtime) throw new Error('mcp-bridge.json was not written')
  const mode = statSync(runtimePath).mode & 0o777
  if (mode !== 0o600)
    throw new Error('runtime credential mode ' + mode.toString(8))
  if (!/^http:\/\/127\.0\.0\.1:/.test(runtime.url))
    throw new Error('runtime URL is not loopback: ' + runtime.url)
  ok('runtime credential is loopback + 0600', {
    mode: mode.toString(8),
    url: runtime.url,
  })
  receipt.runtime = { url: runtime.url, mode }

  client = new Client({ name: 'MCP Desktop E2E', version: '1.0' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL(runtime.url + '/mcp'), {
      requestInit: { headers: { Authorization: 'Bearer ' + runtime.token } },
    }),
  )
  const call = (name, args) => client.callTool({ name, arguments: args })
  const parse = (result) =>
    JSON.parse(result.content.find((b) => b.type === 'text').text)

  const tools = (await client.listTools()).tools
  if (tools.length !== 34) throw Error('unexpected MCP tool count')
  ok('tools', { count: tools.length })
  const invoke = async (name, args) => {
    const res = await call(name, args)
    if (res.isError)
      throw Error(name + ' ' + JSON.stringify(res.content).slice(0, 500))
    return parse(res)
  }
  if (process.argv.includes('--language')) {
    const allowed = [
      'cutroom_project',
      'video_resource_search',
      'video_resource_read',
    ]
    const photo = join(receipts, 'new.png')
    if (replay) {
      allowed.push(
        'video_import_assets',
        'video_resource_use',
        'video_motion_begin',
        'video_motion_object',
        'video_motion_inspect',
        'video_motion_finish',
        'video_tree_read',
      )
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=640x360',
        '-frames:v',
        '1',
        photo,
      ])
    }
    const languageRun = promisify(execFile)(
      'codex',
      [
        'exec',
        '--ignore-user-config',
        '--skip-git-repo-check',
        '--ephemeral',
        '--json',
        '--sandbox',
        'read-only',
        // Only the isolated profile. Never expose generation, export or publication.
        ...allowed.flatMap((name) => [
          '-c',
          'mcp_servers.cutroom.tools.' + name + '.approval_mode="approve"',
        ]),
        '-c',
        'features.memories=false',
        '-c',
        'features.multi_agent=false',
        '-c',
        'mcp_servers.cutroom.enabled_tools=' + JSON.stringify(allowed),
        '-c',
        'model_reasoning_effort="low"',
        '-c',
        'mcp_servers.cutroom.url="' + runtime.url + '/mcp"',
        '-c',
        'mcp_servers.cutroom.bearer_token_env_var="CR_QA_TOKEN"',
        replay
          ? '仅用 Cutroom，在隔离环境新建工程「换图验收」，用个人库里已审核的可替换主体动效，把图换成 ' +
            photo +
            '，长度改为6.5秒。配个轻微扫过声，只查本地，没有就静音。保存并核对实际画面对象，不导出。回答限80字。'
          : '在隔离的 Cutroom 新建一个空白测试工程「检索验收」，随后只查库，给我两种能讲清“噪声变清晰”的做法，别改工程。仅用 Cutroom，回答限 100 字。',
      ],
      {
        cwd: receipts,
        env: { ...process.env, CR_QA_TOKEN: runtime.token },
        timeout: replay ? 210000 : 120000,
        maxBuffer: 6000000,
      },
    )
    languageRun.child.stdin.end()
    const { stdout } = await languageRun.catch((e) => ({
      stdout: e.stdout ?? '',
    }))
    const events = stdout
      .trim()
      .split('\n')
      .flatMap((l) => {
        try {
          return [JSON.parse(l)]
        } catch {
          return []
        }
      })
    const items = events
      .filter((e) => e.type === 'item.completed')
      .map((e) => e.item)
    const calls = items
      .filter((i) => i.type === 'mcp_tool_call')
      .map((i) => ({
        tool: i.tool,
        mode: i.arguments?.mode,
        kinds: i.arguments?.intent?.kinds,
        ref: i.arguments?.ref,
        bindings: i.arguments?.bindings,
        action: i.arguments?.action,
        status: i.status,
        error: i.result?.isError,
        reason: i.error?.message
          ?.replaceAll(runtime.token, '[redacted]')
          ?.slice(0, 200),
      }))
    const answer = items
      .findLast((i) => i.type === 'agent_message')
      ?.text?.replaceAll(runtime.token, '[redacted]')
    receipt.language = {
      calls,
      eventTypes: [...new Set(events.map((e) => e.type))],
      answer,
      usage: events.findLast((e) => e.usage)?.usage,
    }
    console.log(JSON.stringify(receipt.language))
    if (
      !calls.some(
        (c) =>
          c.tool === 'video_resource_search' &&
          c.mode === 'discover' &&
          c.status === 'completed',
      ) ||
      !answer
    )
      throw Error('no verified discovery')
    if (replay) {
      const files = execFileSync('find', [projects, '-name', 'timeline.json'], {
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
      if (files.length !== 1 || !files[0])
        throw Error('missing isolated project')
      const timeline = JSON.parse(readFileSync(files[0], 'utf8'))
      const scene = timeline.motionScenes?.find(
        (s) =>
          s.durationFrames === 195 && s.objects.some((o) => o.parts?.length),
      )
      const choice = calls.find(
        (c) =>
          c.mode === 'prepare' &&
          c.ref?.kind === 'native' &&
          c.ref.scope === 'personal' &&
          !c.error,
      )
      if (
        !scene ||
        !choice?.bindings?.assetId ||
        scene.assets?.[0]?.assetId !== choice.bindings.assetId ||
        !calls.some((c) => c.kinds?.includes('audio') && !c.error)
      )
        throw Error('missing native or audio evidence')
      ok('native saved', {
        sceneId: scene.id,
        frames: scene.durationFrames,
        version: choice.ref.version,
      })
    }
  } else {
    const created = await invoke('cutroom_project', {
      action: 'create',
      name: '复用隔离验收',
    })
    const sessionId = created.sessionId
    const read = () =>
      page.evaluate(
        (id) =>
          window.emperor.invokeCore('videoProject.open', { sessionId: id }),
        sessionId,
      )
    if (process.env.PORT_BATCH !== undefined) {
      const { projectQA } =
        await import('../../scripts/motion-library/ports/project-qa.mjs')
      await projectQA({ invoke, read, page, sessionId, runRoot })
    }
    const ids = process.argv.slice(2).filter((id) => !id.startsWith('--'))
    let photo
    if (replay) {
      const source = join(runRoot, 'new.png')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=640x360',
        '-frames:v',
        '1',
        source,
      ])
      const imported = await page.evaluate(
        ({ sessionId, source, expectedRevision }) =>
          window.emperor.invokeCore('videoProject.importAssets', {
            sessionId,
            expectedRevision,
            sourcePaths: [source],
          }),
        {
          sessionId,
          source,
          expectedRevision: (await read()).project.revision,
        },
      )
      photo = imported.project.assets[0].id
      const q = await invoke('video_resource_search', {
        mode: 'discover',
        intent: { goal: '可替换主体动效', kinds: ['native'] },
        limit: 20,
      })
      const verified = q.hits
        .filter((h) => h.ref.scope === 'personal')
        .map((h) => h.ref.id)
      if (!verified.length) throw Error('no signed packages')
      if (!ids.length) ids.push(...verified)
    }
    if (process.argv.includes('--pair')) {
      const before = (await read()).project
      const intent = {
        goal: '两种叙事',
        kinds: ['recipe'],
        preferredIds: ['M1', 'V6'],
        events: [0, 1000, 3300].map((localMs, i) => ({
          key: 'part' + i,
          action: '步骤' + i,
          localMs,
        })),
      }
      const { queryId, hits } = await invoke('video_resource_search', {
        mode: 'discover',
        intent,
      })
      const refs = hits.map((h) => h.ref)
      if (refs.length !== 2) throw Error('missing alternatives')
      const args = {
        mode: 'audition',
        expectedRevision: before.revision,
        queryId,
        bindings: { durationMs: 5000 },
        refs,
        requestId: randomUUID(),
      }
      const { results, comparison } = await invoke('video_resource_use', args)
      const evidenceIds = results.map((r) => r.auditionId)
      if (
        comparison?.eligible?.length !== 2 ||
        !comparison.eligible.every(Boolean) ||
        JSON.stringify(comparison.evidenceIds) !==
          JSON.stringify(evidenceIds) ||
        comparison.confidence !== 'unreviewed'
      )
        throw Error('missing paired evidence')
      const replay = await invoke('video_resource_use', args)
      if (replay.results.some((r, i) => r.auditionId !== evidenceIds[i]))
        throw Error('re-rendered replay')
      const compare = () =>
        invoke('video_resource_read', {
          mode: 'compare',
          queryId,
          refs,
          evidenceIds,
        })
      const first = await compare()
      if (first.results.some((r) => !r.eligible))
        throw Error(JSON.stringify(results))
      if (results[0].sha256 === results[1].sha256) throw Error('same media')
      for (const r of results) {
        const duration = Number(
          execFileSync('ffprobe', [
            '-v',
            'error',
            '-show_entries',
            'format=duration',
            '-of',
            'csv=p=0',
            r.path,
          ]),
        )
        if (Math.abs(duration - 5) > 0.1) throw Error('wrong duration')
      }
      if (!results[0].path.includes('cutroom-audition-'))
        throw Error('unexpected scratch path')
      writeFileSync(results[0].path, 'modified test media')
      const second = await compare()
      if (second.results[0].eligible || !second.results[1].eligible)
        throw Error('bad candidate survived')
      const after = (await read()).project
      if (JSON.stringify(before) !== JSON.stringify(after))
        throw Error('trial modified project')
      ok(
        'two aligned variants, idempotency, tamper rejection and unchanged project',
        {
          refs,
          elapsedMs: results.map((r) => r.elapsedMs),
          valid: second.results.map((r) => r.eligible),
        },
      )
    }
    const corpus = process.argv.includes('--corpus')
    for (
      let index = 0;
      index < (corpus ? 20 : process.argv.includes('--archive') ? 1 : 0);
      index++
    ) {
      const angle = (2 * Math.PI * (index % 8)) / 8
      const motion = corpus
        ? {
            originX: 600,
            originY: 220,
            rotationDegrees: [0, 4, -5, 0, 6, -4, 0, 3][index % 8],
            durationFrames: [134, 135, 138, 140, 136][index % 5],
            easing: ['quintic', 'smooth', 'out-cubic'][index % 3],
            translation: {
              x: Math.round((index < 8 ? 190 : 125) * Math.cos(angle)),
              y: Math.round(160 * Math.sin(angle)),
            },
            ...(index >= 8
              ? { scale: { x: 0.78, y: 0.78 } }
              : { scale: { x: 1.08, y: 1.08 } }),
            ...(index >= 16 ? { opacity: { from: 0.35, to: 1 } } : {}),
          }
        : {}
      const expectedRevision = (await read()).project.revision
      const begin = await invoke('video_motion_begin', {
        sceneId: 'neutral',
        name: '换图',
        story: '位移',
        startFrame: 0,
        durationFrames: 150,
        mode: 'stage',
        expectedVersion: 0,
        expectedRevision,
      })
      const workId = begin.workId
      const obj = await invoke('video_motion_object', {
        workId,
        expectedSeq: begin.seq,
        object: {
          id: 'hero',
          name: '主体',
          html: '<div class="subject" style="font-size:60px">PRIVATE</div>',
          draw: '',
          bounds: corpus
            ? { x: 300, y: 360, width: 1200, height: 360 }
            : { x: 90, y: 90, width: 800, height: 400 },
          markers: [{ frame: 0, label: '进入' }],
          parts: [
            {
              id: 'subject',
              name: '主体',
              selector: '.subject',
              originX: 0,
              originY: 0,
              durationFrames: 75,
              rotationDegrees: 10,
              translation: { x: 200, y: 0 },
              ...motion,
            },
          ],
        },
      })
      const inspected = await invoke('video_motion_inspect', {
        workId,
        expectedSeq: obj.seq,
      })
      await invoke('video_motion_finish', {
        workId,
        expectedSeq: inspected.seq,
      })
      let job
      for (let i = 0; i < 90; i++) {
        await new Promise((r) => setTimeout(r, 500))
        job = (await invoke('video_resource_read', { mode: 'archive_status' }))
          .jobs[0]
        if (job && !['candidate', 'rendering'].includes(job.state)) break
      }
      if (job?.state !== 'waiting' || !job.sha || !job.candidate)
        throw Error('archive ' + JSON.stringify(job))
      if (corpus) {
        const original = execFileSync(
          'find',
          [
            join(state, 'resource-candidates'),
            '-path',
            '*/' + job.candidate + '/original.mp4',
          ],
          { encoding: 'utf8' },
        ).trim()
        const bytes = readFileSync(original)
        if (createHash('sha256').update(bytes).digest('hex') !== job.sha)
          throw Error('candidate mismatch')
        const dir = process.env.CUTROOM_REUSE_QA_DIR
        const raw = (await read()).project.motionScenes.find(
          (s) => s.id === 'neutral',
        )
        writeFileSync(join(dir, index + '.json'), JSON.stringify({ job, raw }))
        writeFileSync(join(dir, index + '.mp4'), bytes)
        save()
      }
      const current = (await read()).project
      if (current.revision !== expectedRevision + 1)
        throw Error('worker touched project')
      for (const [mode, want] of [
        ['withdraw', 'withdrawn'],
        ['restore', 'waiting'],
      ]) {
        const updated = await invoke('video_resource_collect', {
          mode,
          jobId: job.id,
          expectedRevision: current.revision,
          requestId: randomUUID(),
        })
        if (updated.state !== want) throw Error(JSON.stringify(updated))
      }
      ok('neutral dual input and withdrawal', job)
      await invoke('video_edit_history', { action: 'undo' })
    }
    for (const id of process.env.PORT_BATCH !== undefined ||
    ids.length ||
    process.argv.includes('--archive') ||
    process.argv.includes('--pair') ||
    corpus
      ? ids
      : 'IH1 IH2 M3D2 C2 L21 V4 M1 X29 M25 Z5 K20 H6 R1 O45 O47 V6'.split(
          ' ',
        )) {
      const before = (await read()).project
      const expectedRevision = before.revision
      const { queryId, hits } = await invoke('video_resource_search', {
        mode: 'discover',
        intent: replay
          ? { goal: '可替换主体动效', preferredIds: [id], kinds: ['native'] }
          : { goal: id, kinds: ['recipe'] },
      })
      const ref = hits[0]?.ref
      if (ref?.id !== id) throw Error(JSON.stringify(hits).slice(0, 300))
      const base = {
        expectedRevision,
        queryId,
        bindings: replay
          ? { durationMs: 6500, assetId: photo }
          : { durationMs: 6000 },
      }
      const test = await invoke('video_resource_use', {
        ...base,
        mode: 'audition',
        refs: [ref],
        requestId: randomUUID(),
      })
      const a = test.results[0]
      const check = await invoke('video_resource_read', {
        mode: 'compare',
        queryId,
        refs: [ref],
        evidenceIds: [a.auditionId],
      })
      if (!check.results[0]?.eligible) throw Error(JSON.stringify(a))
      if (
        !a.path ||
        createHash('sha256').update(readFileSync(a.path)).digest('hex') !==
          a.sha256
      )
        throw Error(JSON.stringify(a))
      if ((await read()).project.revision !== expectedRevision)
        throw Error('trial modified project')
      const output = execFileSync('ffmpeg', [
        '-v',
        'error',
        '-xerror',
        '-i',
        a.path,
        '-vf',
        'fps=3,scale=96:54',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      ])
      const frames = new Set()
      for (let i = 0; i < output.length; i += 96 * 54 * 3)
        frames.add(
          createHash('sha256')
            .update(output.subarray(i, i + 96 * 54 * 3))
            .digest('hex'),
        )
      if (frames.size < 2) throw Error('no motion')
      if (['IH1', 'IH2', 'M3D2'].includes(id)) {
        const samples = new Set()
        for (let i = 0; i < output.length; i += 3) {
          if ((i / 3) % 96 >= 48) samples.add(output.readUIntBE(i, 3))
        }
        if (samples.size < 12)
          throw Error('WebGL content missing on right half: ' + id)
      }
      const out = process.env.CUTROOM_REUSE_QA_DIR
      if (out)
        writeFileSync(join(out, a.sha256 + '.mp4'), readFileSync(a.path), {
          flag: 'wx',
          mode: 0o600,
        })
      const prepared = await invoke('video_resource_use', {
        ...base,
        mode: 'prepare',
        ref,
        requestId: randomUUID(),
        decision: {
          auditionId: a.auditionId,
          reason: 'QA 指定编号与动态帧检查',
        },
      })
      const begin = await invoke('video_motion_begin', prepared.begin)
      const workId = begin.workId
      const obj = await invoke('video_motion_object', {
        workId,
        expectedSeq: begin.seq,
        instanceId: prepared.instanceId,
      })
      const inspect = await invoke('video_motion_inspect', {
        workId,
        expectedSeq: obj.seq,
      })
      await invoke('video_motion_finish', { workId, expectedSeq: inspect.seq })
      const after = (await read()).project
      const scene = after.motionScenes.find(
        (x) => x.id === prepared.begin.sceneId,
      )
      if (
        replay
          ? scene?.assets?.[0]?.assetId !== photo ||
            scene.durationFrames !== 195 ||
            !scene.objects[0].parts?.length ||
            JSON.stringify(scene).includes('PRIVATE')
          : !scene?.objects.some((o) => o.id === 'art' + id)
      )
        throw Error('missing scene')
      await invoke('video_edit_history', { action: 'undo' })
      if ((await read()).project.motionScenes?.some((x) => x.id === scene.id))
        throw Error('undo failed')
      ok(id, {
        expectedRevision,
        after: after.revision,
        version: ref.version,
        queryId,
        auditionId: a.auditionId,
        elapsedMs: a.elapsedMs,
        sceneId: scene.id,
        frames: frames.size,
        sha256: a.sha256,
      })
      save()
    }
  }
} catch (e) {
  receipt.error = String(e)
  console.error(receipt.error)
  process.exitCode = 1
} finally {
  await client?.close().catch(() => undefined)
  if (app) await app.close().catch(() => undefined)
  save()
  console.log(JSON.stringify({ receipt: join(receipts, 'receipt.json') }))
}

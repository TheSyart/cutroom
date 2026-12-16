// Opt-in, isolated Codex host exercising the built-in tools, not renderer UI.
import { join, resolve } from 'node:path'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import {
  VideoProjectService,
  type VideoProjectSession,
} from '../../packages/core/src/editing/index'
import { EditRunService } from '../../packages/core/src/editing/edit-run'
import { GeneratedResourceLibrary } from '../../packages/core/src/media/resource-library'
import { ResourceCandidates } from '../../packages/core/src/media/resource-candidates'
import { createResourceTools } from '../../packages/core/src/editing/resource-tools'
import type { ToolRunContext } from '../../packages/core/src/harness/tools/definition'
import assert from 'node:assert/strict'
async function main() {
  const dir = resolve('dist/reuse-qa')
  mkdirSync(dir, { recursive: true })
  const root = mkdtempSync(join(dir, 'language-'))
  console.log(root)
  const pilot = process.env.CR_INTERNAL_PILOT === '1'
  const electron = pilot ? await import('electron') : null
  if (electron && !electron.app.isReady())
    electron.protocol.registerSchemesAsPrivileged([
      {
        scheme: 'app',
        privileges: {
          standard: true,
          secure: true,
          supportFetchAPI: true,
          corsEnabled: true,
          stream: true,
        },
      },
    ])
  await electron?.app.whenReady()
  electron?.app.on('window-all-closed', () => {})
  const renderer = pilot
    ? await import('../../desktop/src/main/motion-painter')
    : null
  const compare = pilot && process.argv.includes('--compare')
  const captions = pilot && process.argv.includes('--captions')
  const archive = pilot && process.argv.includes('--archive')
  const model =
    pilot && !compare && !archive ? 'local-pilot' : process.env.CR_MODEL
  assert(model)
  process.env.CUTROOM_DATA_DIR = root
  const source = join(root, 'source.png')
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=320x180',
    '-frames:v',
    '1',
    source,
  ])
  const library = new GeneratedResourceLibrary(join(root, 'library'))
  const candidates = new ResourceCandidates(root, library)
  const sessions = new Map<string, VideoProjectSession>()
  const service = new VideoProjectService({
    validateMotionFrame: renderer?.validateMotionFrame,
    inspectMotionScene: renderer?.inspectMotionScene,
    resourceLibrary: library,
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (project_path, title) => {
      const session = {
        id: 's' + sessions.size,
        mode: 'build' as const,
        project_path,
        title,
      }
      sessions.set(session.id, session)
      return session
    },
    editRuns: async () => runs,
  })
  const runs = new EditRunService({
    projects: service,
    stateRoot: root,
    recipient: () => ({ scope: model, label: model }),
    ready: async () => ({ ffmpegPath: 'ffmpeg' }),
    review: async () => {
      throw Error('read only')
    },
    turn: async () => {
      throw Error('read only')
    },
    emit: () => {},
  })
  for (const mode of archive ? ['archive'] : ['ordinary', 'precision']) {
    if (process.argv.includes('--port-matrix') && mode === 'precision') continue
    if (process.argv.includes('--precision') && mode !== 'precision') continue
    const projectPath = join(root, mode)
    const fixture = archive
      ? (await import('./archive-fixture')).archiveFixture(
          projectPath,
          library.reuseRoot,
        )
      : null
    if (!archive) mkdirSync(projectPath)
    const { sessionId } = await service.open({ projectPath, initialize: true })
    if (!archive)
      await service.importAssets({ sessionId, sourcePaths: [source] })
    await service.setMotionEnabled({ sessionId, enabled: true })
    if (captions) {
      const { verifyCaptions } = await import('./verify-captions')
      await verifyCaptions({
        service,
        sessionId,
        model,
        root,
        renderer,
        library,
      })
      break
    }
    const precision = mode === 'precision'
    if (precision) {
      const { runId } = await runs.create(sessionId, '噪声变清晰')
      await runs.propose(sessionId, model, {
        summary: '噪声变清晰',
        picture: '动效叠加',
        mustKeep: [],
        pacing: '跟随口播',
      })
      await runs.decide(sessionId, runId, 'allowed-once')
    }
    const snapshot = async () =>
      JSON.stringify([
        (await service.inspect(sessionId)).project,
        precision ? await runs.draftSnapshot(sessionId) : null,
      ])
    const before = await snapshot()
    const resources = createResourceTools({
      agentExport: {
        renderer: { renderMotionFrame: renderer?.exportMotionFrame },
      },
      service,
      resourceLibrary: library,
      resourceCandidates: candidates,
      generationDraft: precision
        ? async (_, expected) =>
            runs.generationTarget(sessionId, model, true, expected)
        : undefined,
      emit: () => {},
    })
    if (renderer && !compare && !archive) {
      const { testPilot } = await import('./pilot-tools')
      await testPilot({
        service,
        runs,
        resources,
        precision,
        sessionId,
        model,
        root,
        mode,
      })
      continue
    }
    const tools = resources.filter((t) =>
      [
        archive ? 'video_resource_collect' : 'video_resource_search',
        'video_resource_read',
        ...(compare ? ['video_resource_use'] : []),
      ].includes(t.name),
    )
    if (compare) {
      const { createMotionTools } =
        await import('../../packages/core/src/editing/motion-tools')
      tools.push(
        ...createMotionTools(service, () => model).filter((t) =>
          /^video_motion_(begin|object|inspect|finish)$/.test(t.name),
        ),
      )
    }
    const draft = precision ? await runs.draftSnapshot(sessionId) : null
    const target = draft
      ? { runId: draft.runId, generation: draft.generation }
      : {
          expectedRevision: (await service.inspect(sessionId)).project.revision,
        }

    const proc = spawn(
      'codex',
      [
        'app-server',
        '-c',
        'mcp_servers={}',
        '-c',
        'features.apps=false',
        '-c',
        'features.memories=false',
        '-c',
        'features.multi_agent=false',
      ],
      { cwd: root, stdio: ['pipe', 'pipe', 'ignore'], timeout: 240000 },
    )
    const lines = createInterface({ input: proc.stdout })[
      Symbol.asyncIterator
    ]()
    const send = (data: object) => proc.stdin.write(JSON.stringify(data) + '\n')
    let id = 0
    const read = async () => {
      const line = await lines.next()
      if (line.done) throw Error('host exited')
      return JSON.parse(line.value)
    }
    async function call(method: string, params: object) {
      send({ id: ++id, method, params })
      for (;;) {
        const m = await read()
        if (m.id === id) {
          if (m.error) throw Error(JSON.stringify(m.error).slice(0, 300))
          return m.result
        }
      }
    }
    const prompt = archive
      ? '把新版上浮动效留给以后换图复用，旧版换图动效从推荐库撤回，已剪好的内容保留。别导出。告诉我两项各自的实际状态。'
      : compare
        ? process.argv.includes('--ports')
          ? '把噪声变清晰做成六秒演示，分别按编号检索内置配方 A5、B4，在同一次查询里用 preferredIds 同时指定它们，比较这两款实际试片，选择更易懂的一款，提交到当前工程。不要导出。'
          : '把这段做成六秒的原理演示，先比较两个版本，选更容易懂的，别挡字幕。'
        : '只查库，给我两种能讲清“噪声变清晰”的做法，别改工程。'
    const events = []
    let answer = '',
      usage
    try {
      await call('initialize', {
        clientInfo: { name: 'cutroom_qa', version: '1' },
        capabilities: { experimentalApi: true },
      })
      send({ method: 'initialized', params: {} })
      const started = await call('thread/start', {
        model,
        cwd: root,
        ephemeral: true,
        sandbox: 'read-only',
        approvalPolicy: 'never',
        baseInstructions: fixture
          ? '仅使用提供的 Cutroom 资源工具，回答限80字。' + fixture.context
          : compare
            ? '你是 Cutroom 剪辑助手。仅可使用提供的 video 工具，工程口播为噪声变清晰，当前目标 ' +
              JSON.stringify(target) +
              '。试片随工具返回附带画面，按顺序逐行显示。回答限 100 字。'
            : '你是 Cutroom 剪辑助手。仅使用提供的 video_resource 工具，回答包含准确的素材 ID，限 100 字。',
        dynamicTools: tools.map((t) => ({
          name: t.name,
          description: t.description,
          // Only allow the instance path for this test, not raw draw programs.
          inputSchema: archive
            ? {
                type: 'object',
                additionalProperties: false,
                required: ['mode'],
                properties: Object.fromEntries(
                  Object.entries(
                    t.parameters.properties as Record<string, unknown>,
                  )
                    .filter(([key]) =>
                      [
                        'mode',
                        'requestId',
                        'jobId',
                        'sceneId',
                        'expectedRevision',
                      ].includes(key),
                    )
                    .map(([key, v]) => [
                      key,
                      key === 'mode'
                        ? {
                            type: 'string',
                            enum:
                              t.name === 'video_resource_read'
                                ? ['archive_status']
                                : ['nominate', 'withdraw'],
                          }
                        : v,
                    ]),
                ),
              }
            : t.name === 'video_motion_object'
              ? {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    workId: { type: 'string' },
                    expectedSeq: { type: 'integer' },
                    instanceId: { type: 'string' },
                  },
                  required: ['workId', 'expectedSeq', 'instanceId'],
                }
              : t.parameters,
        })),
      })
      assert.equal(started.model, model)
      await call('turn/start', {
        threadId: started.thread.id,
        input: [{ type: 'text', text: prompt }],
        effort: 'low',
      })
      for (;;) {
        const m = await read(),
          p = m.params
        if (m.method === 'item/tool/call') {
          const t = tools.find((t) => t.name === p.tool)!
          assert(t)
          if (archive) assert(events.length < 8)
          let text = '',
            success = true
          try {
            if (
              archive &&
              !['archive_status', 'nominate', 'withdraw'].includes(
                p.arguments.mode,
              )
            )
              throw Error('当前仅允许归档操作。')
            text = String(
              await t.execute(t.parse(p.arguments), {
                agent: {
                  id: sessionId,
                  position: { turn: 1 },
                  session: { id: sessionId, events: [] },
                },
                signal: AbortSignal.timeout(60000),
                name: t.name,
                callId: p.callId,
              } as ToolRunContext),
            )
          } catch (e) {
            success = false
            text = String(e)
          }
          events.push({
            name: t.name,
            args: p.arguments,
            success,
            comparison:
              success && p.arguments.mode === 'audition'
                ? JSON.parse(text).comparison
                : undefined,
            text: text.slice(0, 600),
          })
          console.log(
            t.name,
            p.arguments.mode,
            success,
            success ? '' : text.slice(0, 120),
          )
          writeFileSync(
            join(root, mode + '-events.json'),
            JSON.stringify(events, null, 2),
          )
          const contentItems: any[] = [{ type: 'inputText', text }]
          if (success && p.arguments.mode === 'audition')
            for (const r of JSON.parse(text).results) {
              if (!r.path) continue
              const strip = execFileSync('ffmpeg', [
                '-v',
                'error',
                '-i',
                r.path,
                '-vf',
                'fps=2/3,scale=200:112,tile=4x1',
                '-frames:v',
                '1',
                '-f',
                'image2pipe',
                '-vcodec',
                'mjpeg',
                '-',
              ])
              contentItems.push({
                type: 'inputImage',
                imageUrl: 'data:image/jpeg;base64,' + strip.toString('base64'),
              })
            }
          send({
            id: m.id,
            result: { success, contentItems },
          })
        } else if (
          m.method === 'item/completed' &&
          p.item.type === 'agentMessage'
        )
          answer = p.item.text
        else if (m.method === 'thread/tokenUsage/updated')
          usage = p.tokenUsage.total
        else if (m.method === 'turn/completed') {
          assert.equal(
            p.turn.status,
            'completed',
            JSON.stringify(p.turn.error)?.slice(0, 500),
          )
          break
        } else if (m.id != null) throw Error(m.method)
      }
    } finally {
      proc.kill()
    }
    const unchanged = before === (await snapshot())
    writeFileSync(
      join(root, mode + '.json'),
      JSON.stringify(
        { mode, model, prompt, events, answer, usage, unchanged },
        null,
        2,
      ),
    )
    console.log(mode, unchanged, events.length, answer)
    if (fixture) {
      assert(unchanged && answer)
      const verified = await fixture.verify(candidates)
      writeFileSync(
        join(root, 'verified.json'),
        JSON.stringify(verified, null, 2),
      )
      continue
    }
    if (compare) {
      const live = (await service.inspect(sessionId)).project
      const target = precision
        ? (await runs.draftSnapshot(sessionId)).project
        : live
      assert(target.motionScenes?.some((scene) => scene.durationFrames === 180))
      assert(
        events.some(
          (e) =>
            e.success &&
            e.comparison?.eligible?.filter(Boolean).length >= 2 &&
            e.comparison.evidenceIds.includes(
              events.find((x) => x.success && x.args.mode === 'prepare')?.args
                .decision.auditionId,
            ),
        ),
      )
      if (precision) assert.deepEqual(live.motionScenes, target.motionScenes)
      else await service.undo({ sessionId, expectedRevision: live.revision })
      continue
    }
    assert(
      unchanged &&
        events.some((e) => e.success && e.args.mode === 'discover') &&
        answer,
    )
  }

  electron?.app.quit()
}
if (process.env.CR_INTERNAL_PILOT === '1')
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
else await main()

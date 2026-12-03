import { execFileSync, spawnSync } from 'node:child_process'
import { lstatSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { HarnessHost } from '../harness/host/host'
import { CutroomMcpHost } from '../bridge/cutroom-mcp-host'
import { prepareSceneFilmstrip } from './filmstrip'
import { VideoProjectService } from './project-store'
import type { VideoAgentActivityEvent } from './agent-activity'

const tempDirs: string[] = []
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

async function mcpRpc(
  endpoint: string,
  token: string,
  method: string,
  params?: Record<string, unknown>,
): Promise<any> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 100000),
      method,
      params,
    }),
  })
  expect(res.status).toBe(200)
  return res.json()
}

describe('AI-First Film Structure Tree dual-path real-project acceptance', () => {
  it('verifies built-in Agent and external CutroomMcpHost share commands, drift-proof anchor resolution, undo/redo, and unified spatial telemetry on a real project copy', async () => {
    const root = makeTempDir('cutroom-dual-root-')
    const projectDir = makeTempDir('cutroom-dual-proj-')
    const mediaPath = join(projectDir, 'raw-talk.mp4')
    writeFileSync(mediaPath, Buffer.alloc(1024, 0))

    const events: Array<Record<string, unknown>> = []
    const host = await HarnessHost.create({
      root,
      stateRoot: join(root, 'home'),
      stateRootSource: 'explicit',
      emperorHomePrepared: false,
      eventSink: (event) => {
        events.push(event)
      },
    })

    const service = new VideoProjectService({
      getSession: (id) => {
        const entry = host.kept.sessionStore.get(id)
        if (!entry) return null
        return {
          id: entry.id,
          mode: entry.mode,
          project_path: entry.project_path ?? null,
          title: entry.title,
        }
      },
      createBuildSession: (projectPath, title) => {
        const entry = host.kept.sessionStore.create(title, {
          mode: 'build',
          project: { project_path: projectPath },
        })
        return {
          id: entry.id,
          mode: entry.mode,
          project_path: entry.project_path ?? projectPath,
          title: entry.title,
        }
      },
    })
    host.installVideoProjectTools(service)

    let mcpHost: CutroomMcpHost | null = null
    try {
      // 1. Create a real project on disk and bind an editing session
      const opened = await service.open({
        projectPath: projectDir,
        initialize: true,
      })
      const sessionId = opened.sessionId

      const imported = await service.importAssets({
        sessionId,
        sourcePaths: [mediaPath],
      })
      const asset = imported.project.assets[0]!
      const withMeta = await service.updateAssetMetadata({
        sessionId,
        expectedRevision: imported.project.revision,
        assetId: asset.id,
        duration: 30,
        width: 1920,
        height: 1080,
      })
      const withClip = await service.mutate({
        sessionId,
        expectedRevision: withMeta.project.revision,
        command: {
          type: 'addClip',
          assetId: asset.id,
        },
      })

      // 2. PATH A — Built-in Cutroom Agent builds the Film Structure Tree
      const agent = host.agentFor(sessionId)
      const builtinApply = await host.tools.execute({
        callId: 'builtin-1',
        name: 'video_structure_apply',
        arguments: {
          expectedRevision: withClip.project.revision,
          ops: [
            { op: 'set_thesis', thesis: '30 秒产品演示结构树' },
            {
              op: 'set_outline',
              outline: {
                contentSummary: '主讲人 30 秒口播演示 AI 成片结构树',
                direction: '强结论快节奏发布片',
                status: 'confirmed',
                notes: ['第一幕立痛点', '第二幕演实操'],
              },
            },
            {
              op: 'upsert_chapter',
              chapter: {
                id: 'ch-1',
                code: '01',
                title: '开场与痛点',
                plan: '先抛 3.4x 效率结论并去气口，紧接演示锚点重算',
                scenes: [
                  {
                    id: 'sc-1',
                    code: 'S1',
                    title: '开场结论',
                    plan: '剪掉前 4 秒冗余停顿，突出核心卖点',
                    planStatus: 'executed',
                    rationale: '先讲结果留住观众',
                    anchor: {
                      kind: 'source_range',
                      assetId: asset.id,
                      sourceIn: 0,
                      sourceOut: 12,
                    },
                  },
                  {
                    id: 'sc-2',
                    code: 'S2',
                    title: '核心演示',
                    plan: '展示双向画布与可视化动效节点',
                    planStatus: 'planned',
                    rationale: '展示 AI 操作结构树',
                    anchor: {
                      kind: 'source_range',
                      assetId: asset.id,
                      sourceIn: 12,
                      sourceOut: 30,
                    },
                  },
                ],
              },
            },
          ],
        },
        agent,
        signal: new AbortController().signal,
      })
      expect(builtinApply.isError).toBe(false)

      const activities = (): VideoAgentActivityEvent[] =>
        events.filter(
          (e) => e.event === 'video_agent_activity',
        ) as unknown as VideoAgentActivityEvent[]

      // Verify built-in Agent emitted unified video_agent_activity telemetry
      expect(
        activities().some(
          (a) =>
            a.agentLabel === 'Cutroom Agent' &&
            a.toolName === 'video_structure_apply' &&
            a.phase === 'start',
        ),
      ).toBe(true)
      expect(
        activities().some(
          (a) =>
            a.agentLabel === 'Cutroom Agent' &&
            a.toolName === 'video_structure_apply' &&
            a.phase === 'done' &&
            a.isError === false,
        ),
      ).toBe(true)

      // 3. Built-in Agent cuts 4 seconds [2, 6] out of Scene 1 via cutSourceRanges
      const cutResult = await host.tools.execute({
        callId: 'builtin-2',
        name: 'video_edit_apply',
        arguments: {
          command: {
            type: 'cutSourceRanges',
            assetId: asset.id,
            ranges: [{ start: 2, end: 6 }],
          },
        },
        agent,
        signal: new AbortController().signal,
      })
      expect(cutResult.isError).toBe(false)

      // 4. PATH B — Start real CutroomMcpHost (external ACP/MCP path)
      mcpHost = new CutroomMcpHost(join(root, 'mcp-state'), {
        resolveSessionId: () => sessionId,
        listToolSchemas: (sid, allowlist) =>
          host.tools
            .schemas(host.agentFor(sid))
            .filter((schema) => allowlist.has(schema.name)),
        executeTool: (sid, name, args, signal) =>
          host.executeBridgeTool(sid, name, args, signal),
      })
      const { url, token } = await mcpHost.ensureStarted()
      const endpoint = `${url}/mcp`

      // Verify MCP tools/list exposes video_tree_read, video_structure_apply, video_import_assets
      const listed = await mcpRpc(endpoint, token, 'tools/list')
      const toolNames = (listed.result.tools as Array<{ name: string }>).map(
        (t) => t.name,
      )
      expect(toolNames).toContain('video_tree_read')
      expect(toolNames).toContain('video_structure_apply')
      expect(toolNames).toContain('video_import_assets')
      expect(toolNames).toContain('video_edit_history')

      // Read tree via MCP with includeDiff: true -> verify 0-drift anchors, real rhythm, stale rationale, and real undo diff!
      const mcpRead1 = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_tree_read',
        arguments: { includeDiff: true },
      })
      expect(mcpRead1.result.isError).toBe(false)
      const tree1 = JSON.parse(mcpRead1.result.content[0].text)
      expect(tree1.thesis).toBe('30 秒产品演示结构树')
      expect(tree1.outline?.status).toBe('confirmed')
      expect(tree1.outline?.direction).toBe('强结论快节奏发布片')
      expect(tree1.chapters[0].plan).toContain('3.4x')
      expect(tree1.chapters[0].scenes[0].plan).toContain('冗余停顿')
      expect(tree1.chapters[0].scenes[1].planStatus).toBe('planned')
      expect(tree1.rhythm.buckets).toHaveLength(10)
      expect(tree1.rhythm.density).toBeGreaterThan(0)
      expect(tree1.diff).toBeTruthy()
      expect(tree1.diff.hasChanges).toBe(true)
      expect(tree1.diff.scenes['sc-1']?.kind).toBe('updated')
      const sc1 = tree1.chapters[0].scenes[0]
      const sc2 = tree1.chapters[0].scenes[1]
      expect(sc1.rhythm.buckets).toHaveLength(10)
      expect(sc1.rationaleStale).toBe(true)
      // Scene 1 was [0, 12], cutSourceRanges removes ~4s (with Cutroom's real safety pad)
      expect(sc1.start).toBeCloseTo(0, 3)
      expect(sc1.trimmedSeconds).toBeGreaterThan(3.8)
      expect(sc1.trimmedSeconds).toBeLessThanOrEqual(4.01)
      expect(sc1.end + sc1.trimmedSeconds).toBeCloseTo(12, 3)
      // Scene 2 was [12, 30], shifted cleanly to start right at sc1.end with ZERO drift!
      expect(sc2.start).toBeCloseTo(sc1.end, 3)
      expect(sc2.end - sc2.start).toBeCloseTo(18, 3)
      expect(sc2.trimmedSeconds).toBeCloseTo(0, 3)

      // Mutate Scene 2 & refresh Scene 1 stale rationale via external MCP Agent
      const beforeMcpApplyCount = activities().length
      const mcpApply = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_structure_apply',
        arguments: {
          expectedRevision: tree1.revision,
          ops: [
            {
              op: 'upsert_scene',
              chapterId: 'ch-1',
              index: 0,
              scene: {
                id: 'sc-1',
                code: 'S1',
                title: '开场结论',
                rationale: '精剪 4 秒停顿后节奏更紧，直切结论',
                anchor: {
                  kind: 'source_range',
                  assetId: asset.id,
                  sourceIn: 0,
                  sourceOut: 12,
                },
              },
            },
            {
              op: 'upsert_scene',
              chapterId: 'ch-1',
              index: 1,
              scene: {
                id: 'sc-2',
                code: 'S2',
                title: '核心演示（MCP 精修）',
                rationale: '通过 MCP 实时更新结构树节点',
                anchor: {
                  kind: 'source_range',
                  assetId: asset.id,
                  sourceIn: 12,
                  sourceOut: 30,
                },
              },
            },
          ],
        },
      })
      expect(mcpApply.result.isError).toBe(false)

      // Verify MCP path emitted unified video_agent_activity with MCP Agent label!
      const mcpActivities = activities().slice(beforeMcpApplyCount)
      expect(
        mcpActivities.some(
          (a) =>
            a.agentLabel === 'MCP Agent' &&
            a.toolName === 'video_structure_apply' &&
            a.phase === 'start',
        ),
      ).toBe(true)

      // Read back via MCP to confirm persistence AND stale rationale cleared!
      const mcpRead2 = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_tree_read',
        arguments: { includeDiff: true },
      })
      const tree2 = JSON.parse(mcpRead2.result.content[0].text)
      expect(tree2.chapters[0].scenes[0].rationaleStale).toBe(false)
      expect(tree2.chapters[0].scenes[1].title).toBe('核心演示（MCP 精修）')
      expect(tree2.diff.scenes['sc-2']?.titleChanged).toBe(true)

      // 5. Verify shared Undo & Redo across MCP and Built-in store
      const undoRes = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_edit_history',
        arguments: { action: 'undo' },
      })
      expect(undoRes.result.isError).toBe(false)
      const afterUndo = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_tree_read',
        arguments: {},
      })
      expect(
        JSON.parse(afterUndo.result.content[0].text).chapters[0].scenes[1].title,
      ).toBe('核心演示')

      const redoRes = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_edit_history',
        arguments: { action: 'redo' },
      })
      expect(redoRes.result.isError).toBe(false)
      const afterRedo = await mcpRpc(endpoint, token, 'tools/call', {
        name: 'video_tree_read',
        arguments: {},
      })
      expect(
        JSON.parse(afterRedo.result.content[0].text).chapters[0].scenes[1].title,
      ).toBe('核心演示（MCP 精修）')
    } finally {
      if (mcpHost) await mcpHost.close()
      await host.close()
    }
  })

  it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
    'generates and caches a real ffmpeg 1fps horizontal filmstrip sprite sheet',
    async () => {
      const dir = makeTempDir('cutroom-filmstrip-')
      const videoPath = join(dir, 'sample.mp4')
      execFileSync('ffmpeg', [
        '-nostdin',
        '-v',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'testsrc=duration=4:size=320x180:rate=15',
        '-pix_fmt',
        'yuv420p',
        videoPath,
      ])
      const first = await prepareSceneFilmstrip({
        sourceFile: videoPath,
        cacheDir: dir,
        ffmpegPath: 'ffmpeg',
        sourceIn: 0,
        sourceOut: 4,
        maxFrames: 4,
      })
      expect(first.frameCount).toBe(4)
      expect(first.frameWidth).toBe(240)
      expect(first.frameHeight).toBe(135)
      expect(lstatSync(first.file).size).toBeGreaterThan(500)

      // Second call hits cache identically
      const second = await prepareSceneFilmstrip({
        sourceFile: videoPath,
        cacheDir: dir,
        ffmpegPath: 'ffmpeg',
        sourceIn: 0,
        sourceOut: 4,
        maxFrames: 4,
      })
      expect(second.file).toBe(first.file)
    },
  )
})

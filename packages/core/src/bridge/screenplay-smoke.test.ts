import { randomUUID } from 'node:crypto'
import {
  readdirSync,
  realpathSync,
  cpSync,
  readFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { makeApi } from '../api/test-helpers'
import { view } from '../editing/review/tasks'

it('round trips one script decision over isolated MCP and the core task reader', async () => {
  const { api, root } = await makeApi()
  const projectsDir = join(root, 'projects')
  mkdirSync(projectsDir)
  vi.stubEnv('CUTROOM_PROJECTS_DIR', projectsDir)
  const client = new Client({ name: 'Cutroom Screenplay QA', version: '1' })

  try {
    const endpoint = await api.cliBridge.mcpHost.ensureStarted()
    await client.connect(
      new StreamableHTTPClientTransport(new URL(endpoint.url + '/mcp'), {
        requestInit: { headers: { Authorization: 'Bearer ' + endpoint.token } },
      }),
    )
    async function call(name: string, args: Record<string, unknown>) {
      const r = await client.callTool({ name, arguments: args })
      const s = (r.content as { text: string }[])[0]!.text
      expect(r.isError, s.slice(0, 260)).not.toBe(true)
      return JSON.parse(s)
    }
    const sample = process.env.CUTROOM_SCREENPLAY_FIXTURE
    if (sample)
      cpSync(sample, join(projectsDir, 'capture'), {
        recursive: true,
        verbatimSymlinks: true,
      })
    const open = sample
      ? await call('cutroom_project', {
          action: 'open',
          key: (await call('cutroom_project', { action: 'list' })).projects[0]
            .key,
        })
      : await call('cutroom_project', { action: 'create', name: '夜行' })
    const path = join(projectsDir, readdirSync(projectsDir)[0]!)
    const bytes = () => readFileSync(join(path, 'timeline.json'), 'utf8')
    const before = bytes()
    const speech = '为什么车灯拉成一条线？'
    const direction =
      '给这段夜景写一段科普口播，展示同一辆车在不同曝光时长下的轨迹。'
    const policy = {
      direction,
      input: 'topic',
      creative: { genres: ['knowledge'], goal: '解释曝光时间' },
      screenplay: {
        revision: 1,
        concepts: [
          {
            id: 'exposure',
            term: '曝光时间',
            depth: 'deep',
            question: '为什么光点变成长线？',
            reason: '感光过程不可见',
            demonstration: '同一辆车沿相同轨迹驶过',
            limit: '轨迹为示意',
            experiment: {
              anchor: '同一条路',
              variable: '曝光时长',
              before: '车灯定格为两点',
              after: '车灯留下连续光轨',
              misreading: '车速发生变化',
              payoff: 'a',
            },
          },
        ],
        segments: [
          {
            id: 'a',
            speech,
            concepts: ['exposure'],
            caption: '曝光时间',
            motion: '轨迹延长',
            camera: '固定',
            bgm: '静默',
            sfx: '快门',
            shots: [
              {
                cue: '一条线',
                action: '光点变线',
                camera: '固定',
                sound: '快门',
              },
            ],
          },
        ],
        opening: {
          selected: 0,
          reason: '画面可验证',
          payoff: 'a',
          candidates: [speech, '把时间停住', '先看这一帧'].map((line) => ({
            line,
            frame: line,
            change: '点变线',
            sound: '快门',
            comparison: '建立参照',
          })),
        },
      },
    }
    const t = await call('video_handoff_note', {
      taskAction: {
        kind: 'create',
        mode: 'ordinary',
        policy,
        requestId: randomUUID(),
      },
    })
    expect(t.script.spoken).toBe(speech)
    expect(t.script.explanationPlan[0]).toMatchObject({
      conceptId: 'exposure',
      payoff: 'a',
      variable: '曝光时长',
    })
    await call('video_edit_apply', {
      decision: {
        choice: 'approve',
        questionId: t.pending.questionId,
        taskId: t.taskId,
        epoch: t.epoch,
        reply: '确认这份文稿和制作方向',
      },
    })
    const live = await call('video_handoff_read', { view: 'task' })
    expect(live.task[0].approved).toBe(true)
    expect(live.task[0].pending).toBeNull()
    expect(live.task[0].script.spoken).toBe(speech)
    const state = await view(
      {
        sessionId: open.sessionId,
        projectPath: realpathSync(path),
        project: JSON.parse(before),
      },
      'task',
    )
    expect(state).toMatchObject({
      task: [{ script: { spoken: speech }, approved: true, pending: null }],
    })
    expect(JSON.parse(bytes()).clips).toEqual(JSON.parse(before).clips)
  } finally {
    await client.close()
    await api.close()
    vi.unstubAllEnvs()
    rmSync(root, { recursive: true, force: true })
  }
}, 30000)

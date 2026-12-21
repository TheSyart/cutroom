import { runInNewContext } from 'node:vm'
import { it, expect } from 'vitest'
import { externalStdioSource } from './external-mcp-stdio'

it('lets ordered assessments finish without extending ordinary requests, and keeps the launcher override', () => {
  // Exercise the standalone generated executable's actual timer selection.
  const script = externalStdioSource('/unused/runtime.json')
  const policy = script.slice(
    script.indexOf('function httpTimeout('),
    script.indexOf('const NOT_RUNNING_MSG'),
  )
  const timeout = (msg: unknown, override?: string) =>
    runInNewContext(policy + '\nhttpTimeout(msg)', {
      msg,
      process: { env: { CUTROOM_MCP_HTTP_TIMEOUT_MS: override } },
    })
  const review = (maxCalls?: number) => ({
    method: 'tools/call',
    params: {
      name: 'video_handoff_note',
      arguments: { requestAssessment: { maxCalls } },
    },
  })
  expect(script).toContain('timeoutMs=httpTimeout(msg)')
  expect(timeout(review(1))).toBeGreaterThan(7200000)
  expect(timeout(review())).toBe(timeout(review(1)) * 2)
  expect(timeout(review(4))).toBe(timeout(review(1)) * 4)
  expect(timeout(review(1), '180')).toBe(180)
  expect(timeout(review(1), 'Infinity')).toBe(timeout(review(1)))
  expect(timeout(review(0))).toBe(960000)
  expect(timeout(review(8))).toBe(960000)
  expect(
    timeout({
      method: 'tools/call',
      params: { name: 'video_handoff_note', arguments: { production: {} } },
    }),
  ).toBe(960000)
  const render = (args: Record<string, unknown> = {}) => ({
    method: 'tools/call',
    params: {
      name: 'video_handoff_note',
      arguments: { production: { kind: 'render', ...args } },
    },
  })
  expect(timeout(render())).toBeGreaterThan(6 * 3600_000)
  expect(timeout(render(), '1300')).toBe(1300)
  for (const args of [
    { preview: true },
    { background: true },
    { jobId: 'one' },
  ])
    expect(timeout(render(args))).toBe(960000)
  expect(timeout({ method: 'initialize' })).toBe(960000)
})

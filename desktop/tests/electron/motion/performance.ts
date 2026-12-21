import assert from 'node:assert/strict'

/** Match the shared-runner policy used by the visual suite. Reporting only
 * applies to wall-clock latency. Missing paints and invalid clocks still fail. */
export function motionBudget(
  ms: number | null,
  samples: number,
  mode = 'enforce',
): string | undefined {
  assert.ok(
    mode === 'enforce' || mode === 'report',
    'Invalid EMPEROR_PERF_BUDGETS value',
  )
  assert.ok(
    Number.isInteger(samples) && samples >= 18,
    'Insufficient real preview paints: ' + samples,
  )
  assert.ok(
    ms !== null && Number.isFinite(ms) && ms >= 0,
    'No valid step-to-paint P95',
  )
  const target = 300
  if (ms <= target) return
  const detail =
    'Step-to-paint warm P95 ' +
    ms.toFixed(1) +
    ' ms exceeds ' +
    target +
    ' ms (' +
    samples +
    ' paints)'
  if (mode === 'enforce') throw Error(detail)
  return detail
}

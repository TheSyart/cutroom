import type { IndependentMediaRoute } from './review-transport'
import { reviewCodex } from './review-codex'
import { reviewAcp } from './review-acp'
import { windowedReview } from './windowed-review'
type Options = {
  stateRoot: string
  provider: 'codex' | 'antigravity'
  model?: string
  pin?: string
  infer?: typeof reviewAcp
}

// Explicit operator configuration only. A subscription and a project grant
// authorize inference, never the unearned use of a formal panel seat.
export function cliReviewRoutes(stateRoot: string) {
  return [
    ...cliRoute({
      stateRoot,
      provider: 'antigravity',
      model: process.env.CUTROOM_ANTIGRAVITY_REVIEW_MODEL,
      pin: process.env.CUTROOM_ANTIGRAVITY_REVIEW_PIN,
    }),
    ...cliRoute({
      stateRoot,
      provider: 'codex',
      model: process.env.CUTROOM_CODEX_REVIEW_MODEL,
    }),
  ]
}
export function cliRoute({
  stateRoot,
  model,
  provider,
  pin,
  infer = provider === 'codex' ? reviewCodex : reviewAcp,
}: Options): IndependentMediaRoute[] {
  if (!model || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(model)) return []
  const calibration = pin?.startsWith(model + '@')
    ? pin.slice(model.length + 1)
    : ''
  const av = provider === 'antigravity'
  return [
    windowedReview({
      stateRoot,
      model,
      recipient: (av ? 'antigravity-acp:' : 'codex-cli:') + model,
      av,
      calibration,
      maxCostUsd: 0,
      infer,
    }),
  ]
}

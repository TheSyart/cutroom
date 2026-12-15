import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { withReviewChild } from './review-acp'
import { windowedReview } from './windowed-review'
import type { IndependentMediaRoute } from './review-transport'

// Explicit launch configuration for an Antigravity host. Keep configured
// CLI receivers, default model settings and fallback providers out of this.
export function acpHostRoute(
  selected?: string,
  codex = false,
): IndependentMediaRoute | undefined {
  const model = selected ?? process.env.CUTROOM_HOST_ACP_MODEL
  if (!model || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(model)) return
  const recipient = (codex ? 'codex-cli:' : 'antigravity-acp:') + model
  // The configured host child uses the existing CLI session. Advertise
  // the same incremental cost before scheduling and during window reads.
  const maxCostUsd = 0
  return {
    maxCostUsd,
    source: 'host',
    independent: true,
    video: true,
    audio: true,
    windowed: true,
    recipient,
    async send(call) {
      const stateRoot = await mkdtemp(join(tmpdir(), 'cutroom-child-'))
      try {
        const child = codex
          ? (await import('./codex-review-child')).withCodexReview
          : withReviewChild
        return await child(
          {
            model,
            signal: call.signal,
            audio: call.media.some((m) => m.kind === 'audio'),
          },
          async (hostSession, infer) => {
            const route = windowedReview({
              stateRoot,
              model,
              recipient,
              av: true,
              hostSession,
              infer: (window) =>
                infer({ ...window, ffmpegPath: call.ffmpegPath }),
              maxCostUsd,
            })
            const result = await route.send({ ...call, retryScope: undefined })
            return {
              ...result,
              child: {
                sessionId: call.sessionId,
                subagent: true,
                freshContext: true,
                hostSession,
              } as const,
            }
          },
        )
      } finally {
        await rm(stateRoot, { recursive: true, force: true })
      }
    },
  }
}

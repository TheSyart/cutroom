import type { CraftTier } from './contracts'

/** A catalog pin identifies an optional source. Only an installed, verified
 * port can override the tier of the bundled drawing on the user's Mac. */
export function craftTierOf(
  r: {
    crafted?: boolean
    body?: string
  },
  hasLocalPort: boolean,
): CraftTier {
  if (hasLocalPort) return 'full_port'
  if (r.crafted) return 'crafted'
  if ((r.body?.length ?? 0) >= 3500) return 'full_source'
  return 'style_guide'
}

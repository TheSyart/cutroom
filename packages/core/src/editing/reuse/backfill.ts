import type { Hit } from './rank'
export function planReview(hits: Hit[]) {
  return hits
    .filter((h) => h.access === 'needs_review')
    .map(({ ref }) => ({
      ref,
      action: 'review_original',
      requires: ['media_read', 'self_check', 'independent_review'],
    }))
}

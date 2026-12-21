import type { ConfirmNarrative, NarrativeReview } from '../narrative-review'
import type { VideoProject } from '../types'

// This contract belongs to the candidate edit. The draft lifecycle must not
// import the tool registry, which also depends on the project store.
export type ProductionReviewOptions = {
  preview?: boolean
  id?: string
  confirm?: ConfirmNarrative
}
export type ProductionStageResult = {
  generation: number
  runId: string
  narrativeReview?: NarrativeReview
}
export interface ProductionDraftTarget {
  preview(project: VideoProject): Promise<ProductionStageResult>
  apply(project: VideoProject): Promise<ProductionStageResult>
}

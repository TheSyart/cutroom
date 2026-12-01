export interface NarrativePassage {
  muted?: true
  assetId: string
  assetName: string
  sourceStart: number
  sourceEnd: number
  timelineStart?: number
  timelineEnd?: number
  text: string | null
  audition: string
  label?: string
}

export interface NarrativeCaption {
  timelineStart: number
  timelineEnd: number
  text: string
  /** Shown verbatim even when the user has entered temporary text. */
  placeholder: boolean
}

export interface NarrativeReview {
  treatmentMarkdown?: string
  readMore?: string
  captionWarnings?: string[]
  sourceCaptions: NarrativeCaption[]
  candidateCaptions: NarrativeCaption[]
  proposalId: string
  reasons: string[]
  source: NarrativePassage[]
  candidate: NarrativePassage[]
  removed: NarrativePassage[]
  protectedSections: NarrativePassage[]
  repair: string[]
}

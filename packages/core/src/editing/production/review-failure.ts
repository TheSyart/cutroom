// The caller can see the stage, never the CLI's stderr, media or credentials.
export class ReviewFailure extends Error {
  constructor(
    readonly reason:
      | 'review_access_revoked'
      | 'review_inference_failed'
      | 'review_response_invalid'
      | 'review_timed_out'
      | 'review_window_limit'
      | 'review_media_unreadable'
      | 'review_output_limit',
    detail?: string,
  ) {
    super(detail ?? reason)
  }
}

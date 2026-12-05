export function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

export function code(cause: unknown): string {
  return typeof (cause as { code?: unknown })?.code === 'string'
    ? (cause as { code: string }).code
    : ''
}

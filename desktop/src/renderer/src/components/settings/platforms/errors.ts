export function errorCode(error: unknown) {
  return error && typeof error === 'object' && 'code' in error
    ? String(error.code)
    : ''
}

export function errorText(
  error: unknown,
  fallback = '开放平台未能完成此操作。',
) {
  return error instanceof Error ? error.message : fallback
}

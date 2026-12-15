import guides from '../../../../../../../skills/display.zh-CN.json'

export function skillGuide(
  skill?: { name?: string; source?: string | null } | null,
) {
  const name = skill?.name
  return skill?.source === 'builtin' && name && Object.hasOwn(guides, name)
    ? guides[name as keyof typeof guides]
    : undefined
}

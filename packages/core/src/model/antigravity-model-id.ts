export function agyVariant(slug: string) {
  const match = /-(low|medium|high|xhigh|max)$/i.exec(slug)
  return {
    family: match ? slug.slice(0, match.index) : slug,
    effort: match?.[1]?.toLowerCase() ?? null,
  }
}

export function agyFamilyName(name: string, effort: string | null) {
  if (!effort) return name
  if (agyVariant(name).effort === effort && !name.includes(' '))
    return agyVariant(name).family
  return name.replace(new RegExp('\\s*\\(' + effort + '\\)$', 'i'), '').trim()
}

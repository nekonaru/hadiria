export const PINNED_COOKIE = 'hadiria_pinned'

export function parsePinnedCookie(raw: string | undefined): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, 50)
  } catch {
    return []
  }
}

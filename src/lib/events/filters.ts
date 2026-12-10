export interface AttendanceFilters {
  search?: string
  method?: 'qr' | 'manual'
  flagged?: boolean
  sessionId?: string
}

export function parseAttendanceFilters(params: URLSearchParams): AttendanceFilters {
  const search = params.get('q')?.trim() ?? ''
  const methodParam = params.get('method')
  const method = methodParam === 'qr' || methodParam === 'manual' ? methodParam : undefined
  const flagged = params.get('flagged') === '1' ? true : undefined
  const sessionId = params.get('session')?.trim() || undefined
  return { search: search || undefined, method, flagged, sessionId }
}

export function filtersToQuery(filters: AttendanceFilters): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.method) params.set('method', filters.method)
  if (filters.flagged) params.set('flagged', '1')
  if (filters.sessionId) params.set('session', filters.sessionId)
  const query = params.toString()
  return query ? `?${query}` : ''
}

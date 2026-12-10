export interface AttendanceFilters {
  search?: string
  method?: 'qr' | 'manual'
}

export function parseAttendanceFilters(params: URLSearchParams): AttendanceFilters {
  const search = params.get('q')?.trim() ?? ''
  const methodParam = params.get('method')
  const method = methodParam === 'qr' || methodParam === 'manual' ? methodParam : undefined
  return { search: search || undefined, method }
}

export function filtersToQuery(filters: AttendanceFilters): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.method) params.set('method', filters.method)
  const query = params.toString()
  return query ? `?${query}` : ''
}

export class DatabaseError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message)
    this.name = 'DatabaseError'
  }
}

export class DuplicateIdentityError extends Error {
  constructor() {
    super('identity already recorded')
    this.name = 'DuplicateIdentityError'
  }
}

export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = 'code' in error ? String((error as { code?: unknown }).code) : ''
  if (code === '23505') return true
  const message = error instanceof Error ? error.message : String(error)
  return message.includes('UNIQUE constraint failed') || message.includes('duplicate key value')
}

export function toDatabaseError(error: unknown): DatabaseError {
  if (error instanceof DatabaseError) return error
  if (error && typeof error === 'object' && 'message' in error) {
    const code = 'code' in error ? String((error as { code?: unknown }).code) : undefined
    return new DatabaseError(String((error as { message: unknown }).message), code)
  }
  return new DatabaseError(String(error))
}

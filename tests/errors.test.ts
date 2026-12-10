import { describe, expect, it } from 'vitest'
import { DatabaseError, isUniqueViolation, toDatabaseError } from '@/lib/db/errors'

describe('database errors', () => {
  it('detects unique violations from Postgres codes and SQLite messages', () => {
    expect(isUniqueViolation({ code: '23505' })).toBe(true)
    expect(isUniqueViolation(new Error('UNIQUE constraint failed: attendances.event_id'))).toBe(true)
    expect(isUniqueViolation(new Error('duplicate key value violates unique constraint'))).toBe(true)
    expect(isUniqueViolation(new Error('some other failure'))).toBe(false)
    expect(isUniqueViolation(null)).toBe(false)
    expect(isUniqueViolation('plain text')).toBe(false)
  })

  it('wraps unknown errors as DatabaseError with the code', () => {
    const wrapped = toDatabaseError({ message: 'boom', code: '42P01' })
    expect(wrapped).toBeInstanceOf(DatabaseError)
    expect(wrapped.message).toBe('boom')
    expect(wrapped.code).toBe('42P01')
  })

  it('keeps an existing DatabaseError unchanged', () => {
    const original = new DatabaseError('already wrapped', 'XX000')
    expect(toDatabaseError(original)).toBe(original)
  })

  it('wraps plain values', () => {
    expect(toDatabaseError('plain failure').message).toBe('plain failure')
  })
})

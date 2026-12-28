export type ErrorCode =
  | 'BAD_REQUEST'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'STALE_REVISION'
  | 'CONFLICT'
  | 'TARGET_UNAVAILABLE'
  | 'MARKER_INVALID'
  | 'BLOCK_CONFIRM_REQUIRED'
  | 'WRITE_CONFLICT'
  | 'WRITE_FAILED'
  | 'STORAGE_FAILED'
  | 'INTERNAL'

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 422,
  STALE_REVISION: 409,
  CONFLICT: 409,
  TARGET_UNAVAILABLE: 409,
  MARKER_INVALID: 409,
  BLOCK_CONFIRM_REQUIRED: 409,
  WRITE_CONFLICT: 409,
  WRITE_FAILED: 500,
  STORAGE_FAILED: 500,
  INTERNAL: 500,
}

export class DomainError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly details?: Record<string, unknown>

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'DomainError'
    this.code = code
    this.status = STATUS[code]
    this.details = details
  }
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

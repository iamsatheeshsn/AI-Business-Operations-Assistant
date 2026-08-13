import axios from 'axios'

type LaravelErrorPayload = {
  message?: string
  errors?: Record<string, string[] | string>
}

function errorPayload(error: unknown): LaravelErrorPayload | undefined {
  if (!axios.isAxiosError(error)) return undefined
  return error.response?.data as LaravelErrorPayload | undefined
}

/** Pull a human-readable message from a failed Axios/Laravel response. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = errorPayload(error)

  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first) && first[0]) return String(first[0])
    if (typeof first === 'string' && first) return first
  }

  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message
  }

  return fallback
}

/** Map Laravel validation errors to a flat field → message object. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  const data = errorPayload(error)
  if (!data?.errors || typeof data.errors !== 'object') return {}

  const next: Record<string, string> = {}
  for (const [key, value] of Object.entries(data.errors)) {
    if (Array.isArray(value) && value[0]) next[key] = String(value[0])
    else if (typeof value === 'string' && value) next[key] = value
  }
  return next
}

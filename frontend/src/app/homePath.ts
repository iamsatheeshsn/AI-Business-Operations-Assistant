import type { AuthUser } from '../types/auth'
import { isPlatformOnlyUser } from './navigation'

/** Default landing route after login for each actor type. */
export function homePathFor(user: AuthUser | null | undefined): string {
  if (isPlatformOnlyUser(user)) {
    return '/app/platform/dashboard'
  }
  return '/app/dashboard'
}

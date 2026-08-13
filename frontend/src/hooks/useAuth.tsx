import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthUser } from '../types/auth'
import * as authApi from '../services/auth'

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (payload: {
    company_name: string
    name: string
    email: string
    password: string
    password_confirmation: string
  }) => Promise<AuthUser>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUser: (user: AuthUser | null) => void
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('aiboa_token')
    if (!token) {
      setLoading(false)
      return
    }

    authApi
      .fetchMe()
      .then(setUser)
      .catch(() => localStorage.removeItem('aiboa_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password)
    localStorage.setItem('aiboa_token', data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(
    async (payload: {
      company_name: string
      name: string
      email: string
      password: string
      password_confirmation: string
    }) => {
      const data = await authApi.register(payload)
      localStorage.setItem('aiboa_token', data.token)
      setUser(data.user)
      return data.user
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      localStorage.removeItem('aiboa_token')
      setUser(null)
    }
  }, [])

  const refreshUser = useCallback(async () => {
    const next = await authApi.fetchMe()
    setUser(next)
  }, [])

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false
      // Platform-only Super Admin is not a tenant actor — workspace perms stay off in UI.
      if (user.is_platform_admin && !user.tenant_id) {
        return permission.startsWith('platform.')
      }
      if (user.is_platform_admin) return true
      return (user.permissions ?? []).includes(permission)
    },
    [user],
  )

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, setUser, hasPermission }),
    [user, loading, login, register, logout, refreshUser, hasPermission],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/types'

interface AuthContextType {
  user: UserRecord | null
  isLoading: boolean
  login: (email: string, pass: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserRecord | null>(() => {
    if (pb.authStore.isValid && pb.authStore.record) {
      return {
        id: pb.authStore.record.id,
        email: pb.authStore.record.email || '',
        name: pb.authStore.record.name || '',
        avatar: pb.authStore.record.avatar || '',
        created: pb.authStore.record.created,
        updated: pb.authStore.record.updated,
      }
    }
    return null
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsub = pb.authStore.onChange((_, model) => {
      if (model && pb.authStore.isValid) {
        setUser({
          id: model.id,
          email: model.email || '',
          name: model.name || '',
          avatar: model.avatar || '',
          created: model.created,
          updated: model.updated,
        })
      } else {
        setUser(null)
      }
      setIsLoading(false)
    }, true)

    setIsLoading(false)
    return () => unsub()
  }, [])

  const login = async (email: string, pass: string) => {
    const authData = await pb.collection('users').authWithPassword(email, pass)
    if (authData.record) {
      setUser({
        id: authData.record.id,
        email: authData.record.email || '',
        name: authData.record.name || '',
        avatar: authData.record.avatar || '',
        created: authData.record.created,
        updated: authData.record.updated,
      })
    }
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        isAuthenticated: !!user && pb.authStore.isValid,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

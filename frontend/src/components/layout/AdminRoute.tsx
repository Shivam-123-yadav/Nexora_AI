import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-void"><div className="h-6 w-6 animate-spin rounded-full border-2 border-nova border-t-transparent" /></div>
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  if (!user?.isSuperuser) return <Navigate to="/app" replace />
  return <>{children}</>
}

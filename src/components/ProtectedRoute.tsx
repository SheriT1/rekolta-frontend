import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'

type Role = 'PRODUCER' | 'RESTAURANT' | 'ADMIN'

type ProtectedRouteProps = {
  user: { role: Role } | null
  loading: boolean
  allowedRoles?: Role[]
  children: ReactNode
}

export default function ProtectedRoute({
  user,
  loading,
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  if (loading) {
    return <p>Loading...</p>
  }

  if (!user) {
    return <Navigate to="/auth" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
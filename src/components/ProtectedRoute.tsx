
import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'

// Defines the three authenticated user roles supported by the system.
type Role = 'PRODUCER' | 'RESTAURANT' | 'ADMIN'

// Defines the authentication state, permitted roles, and protected content.
type ProtectedRouteProps = {
  user: { role: Role } | null
  loading: boolean
  allowedRoles?: Role[]
  children: ReactNode
}

// Controls access to protected frontend routes based on
// authentication status and user role.
export default function ProtectedRoute({
  user,
  loading,
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  // Waits for authentication verification before determining route access.
  if (loading) {
    return <p>Loading...</p>
  }

  // Redirects unauthenticated visitors to the authentication page.
  if (!user) {
    return <Navigate to="/auth" replace />
  }

  // Redirects authenticated users who do not have a permitted role
  // to the dashboard.
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  // Renders the protected content when all access conditions are satisfied.
  return <>{children}</>
}

import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

interface PublicRouteProps {
  children: React.ReactNode
}

export function PublicRoute({ children }: PublicRouteProps) {
  const { user, loading } = useAuth()

  // Evitar flash mientras verificamos la sesión
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    )
  }

  // Middleware: Si ya está logeado y va a login/register, patearlo al dashboard
  if (user) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

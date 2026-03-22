import { useAuth } from '@/context/AuthContext'
import { Link } from 'react-router-dom'

export default function Header() {
  const { user } = useAuth()

  // Extraer inicial del usuario
  const userInitial = user?.email?.charAt(0).toUpperCase() || 'U'

  return (
    <header style={{ 
      height: '64px', 
      backgroundColor: 'var(--color-bg-elevated)', 
      borderBottom: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 var(--spacing-xl)',
      position: 'sticky',
      top: 0,
      zIndex: 10
    }}>
      <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, color: 'var(--color-text)' }}>
        Calendario de Publicaciones
      </h2>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Placeholder TICKET-031: Botón de Notificaciones */}
        <button style={{ 
          width: '36px', height: '36px', 
          borderRadius: '50%', 
          background: 'var(--color-bg)', 
          border: '1px solid var(--color-border)', 
          display: 'flex', alignItems: 'center', justifyContent: 'center', 
          cursor: 'pointer', transition: 'all 0.2s' 
        }}>
          🛎️
        </button>
        
        {/* Avatar Usuario -> Enlace a Perfil */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '0.5rem', paddingLeft: '1.5rem', borderLeft: '1px solid var(--color-border)' }}>
          <Link to="/profile" title="Mi Perfil" style={{ 
            width: '36px', height: '36px', 
            borderRadius: '50%', 
            background: 'var(--color-primary-100)', 
            color: 'var(--color-primary)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', 
            fontWeight: 700,
            textDecoration: 'none'
          }}>
            {userInitial}
          </Link>
        </div>
      </div>
    </header>
  )
}

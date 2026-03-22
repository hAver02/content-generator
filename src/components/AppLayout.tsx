import React from 'react'
import Sidebar from './Sidebar'
import Header from './Header'

interface AppLayoutProps {
  children: React.ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
        {/* Sidebar Fijo Izquierdo */}
        <Sidebar />
        
        {/* Contenedor Principal (Flexible y scrolleable) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Header />
          
          {/* Contenido Dinámico de la Ruta */}
          <main style={{ flex: 1, padding: 'var(--spacing-xl)', overflowY: 'auto' }}>
            {children}
          </main>
        </div>
      </div>
  )
}

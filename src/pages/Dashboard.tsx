import AppLayout from '@/components/AppLayout'
import CalendarGrid from '@/components/CalendarGrid'
import { Link } from 'react-router-dom'
import { useProject } from '@/context/ProjectContext'

export default function Dashboard() {
  const { projects, isLoadingProjects } = useProject()

  const hasProjects = projects.length > 0

  return (
    <AppLayout>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        
        {isLoadingProjects ? (
           <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem', flex: 1, alignItems: 'center' }}>
             <div className="spinner" style={{ borderColor: 'var(--color-border)', borderTopColor: 'var(--color-primary)' }} />
           </div>
        ) : !hasProjects ? (
           <div className="card" style={{ maxWidth: '600px', padding: '4rem 2rem', textAlign: 'center', backgroundColor: 'var(--color-bg-elevated)', margin: 'auto' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>👋</div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: '1rem' }}>
              ¡Hola! Primero, armá tu entorno
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: '2.5rem', fontSize: 'var(--font-size-base)', margin: '0 auto 2.5rem' }}>
              SmartFlow AI funciona basándose en Negocios u Organizaciones llamadas "Proyectos". 
              Crea tu primer proyecto para revelar la cuadrilla visual del calendario.
            </p>

            <Link to="/projects/new" className="btn btn-primary" style={{ display: 'inline-flex', padding: '1rem 2rem', fontSize: 'var(--font-size-base)' }}>
              + Crear mi primer Proyecto
            </Link>
          </div>
        ) : (
          <div style={{ 
            flex: 1, 
            backgroundColor: 'var(--color-bg-elevated)', 
            borderRadius: 'var(--radius-xl)', 
            padding: '1.5rem', 
            border: '1px solid var(--color-border)', 
            boxShadow: 'var(--shadow-sm)' 
          }}>
             <CalendarGrid />
          </div>
        )}

      </div>
    </AppLayout>
  )
}

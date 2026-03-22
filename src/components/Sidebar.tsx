import { useAuth } from '@/context/AuthContext'
import { useProject } from '@/context/ProjectContext'
import { useNavigate, Link, NavLink, useLocation } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import { useCalendar } from '@/context/CalendarContext'

export default function Sidebar() {
  const { logout } = useAuth()
  const { projects, activeProject, setActiveProject, isLoadingProjects } = useProject()
  const navigate = useNavigate()
  const location = useLocation()
  
  // Use Calendar context unconditionally. Data is empty or idle on non-calendar routes.
  const { posts, filters, toggleFilter } = useCalendar()
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Cerrar el dropdown al clickear afuera de él
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <aside style={{ 
      width: '260px', 
      backgroundColor: 'var(--color-bg-elevated)', 
      borderRight: '1px solid var(--color-border)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh', 
      position: 'sticky',
      top: 0
    }}>
      
      {/* Brand Logo */}
      <div style={{ padding: '1.5rem', fontWeight: 700, fontSize: 'var(--font-size-xl)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text)' }}>
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '24px' }}>🌊</span> SmartFlow
        </Link>
      </div>

      <nav style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto' }}>
        
        {/* NAVEGACIÓN PRINCIPAL */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
            NAVEGACIÓN
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <NavLink 
              to="/" 
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm)', textDecoration: 'none',
                color: isActive ? 'var(--color-primary-dark)' : 'var(--color-text)',
                background: isActive ? 'var(--color-primary-50)' : 'transparent',
                fontWeight: isActive ? 600 : 400, fontSize: 'var(--font-size-sm)'
              })}
            >
              📅 Calendario
            </NavLink>
            <NavLink 
              to="/projects/settings" 
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm)', textDecoration: 'none',
                color: isActive ? 'var(--color-primary-dark)' : 'var(--color-text)',
                background: isActive ? 'var(--color-primary-50)' : 'transparent',
                fontWeight: isActive ? 600 : 400, fontSize: 'var(--font-size-sm)'
              })}
            >
              ⚙️ Ajustes del Proyecto
            </NavLink>
            <NavLink 
              to="/profile" 
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm)', textDecoration: 'none',
                color: isActive ? 'var(--color-primary-dark)' : 'var(--color-text)',
                background: isActive ? 'var(--color-primary-50)' : 'transparent',
                fontWeight: isActive ? 600 : 400, fontSize: 'var(--font-size-sm)'
              })}
            >
              👤 Mi Perfil
            </NavLink>
          </div>
        </div>

        {/* TICKET-010: Selector de Proyectos Dinámico */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)', fontWeight: 700, letterSpacing: '0.05em' }}>
            PROYECTO ACTIVO
          </div>
        </div>
        
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            style={{ 
              width: '100%', 
              padding: '0.75rem', 
              background: 'var(--color-bg)', 
              borderRadius: 'var(--radius-md)', 
              border: `1px solid ${isDropdownOpen ? 'var(--color-primary)' : 'var(--color-border)'}`, 
              fontSize: 'var(--font-size-sm)', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
          >
            {isLoadingProjects ? (
              <span style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px', borderColor: 'var(--color-border)', borderTopColor: 'var(--color-primary)' }}></span>
                Cargando...
              </span>
            ) : activeProject ? (
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                 {activeProject.logo_url ? (
                   <img src={activeProject.logo_url} alt="Logo" style={{ width: '20px', height: '20px', borderRadius: '4px', objectFit: 'cover' }} />
                 ) : (
                   <div style={{ width: '20px', height: '20px', borderRadius: '4px', background: 'var(--color-primary-100)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                     {activeProject.name.charAt(0).toUpperCase()}
                   </div>
                 )}
                 <span style={{ fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                   {activeProject.name}
                 </span>
               </div>
            ) : (
              <span style={{ color: 'var(--color-text-muted)' }}>Ningún proyecto</span>
            )}
            
            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>▼</span>
          </button>

          {/* Menú Desplegable con todos los proyectos */}
          {isDropdownOpen && (
            <div style={{ 
              position: 'absolute', 
              top: '100%', 
              left: 0, 
              width: '100%', 
              background: 'var(--color-bg-elevated)',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              marginTop: '0.25rem',
              zIndex: 20,
              maxHeight: '200px',
              overflowY: 'auto'
            }}>
              {projects.length > 0 ? (
                <div style={{ padding: '0.25rem' }}>
                  {projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        setActiveProject(proj)
                        setIsDropdownOpen(false)
                      }}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: activeProject?.id === proj.id ? 'var(--color-primary-50)' : 'transparent',
                        border: 'none',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: 'var(--font-size-sm)',
                        color: activeProject?.id === proj.id ? 'var(--color-primary-dark)' : 'var(--color-text)',
                        fontWeight: activeProject?.id === proj.id ? 600 : 400,
                        transition: 'background 0.2s'
                      }}
                    >
                      {proj.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '0.75rem', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                  No hay proyectos
                </div>
              )}
              
              <div style={{ borderTop: '1px solid var(--color-border)', padding: '0.25rem' }}>
                <button
                  onClick={() => {
                     setIsDropdownOpen(false)
                     navigate('/projects/new')
                  }}
                  style={{
                    width: '100%', padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-primary)', fontWeight: 600, fontSize: 'var(--font-size-sm)'
                  }}
                >
                  <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>+</span> Nuevo Proyecto
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Placeholder TICKET-013: Instagram */}
        <div style={{ opacity: activeProject ? 1 : 0.4, pointerEvents: activeProject ? 'auto' : 'none', transition: 'opacity 0.2s' }}>
          <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '2.5rem' }}>
            CONEXIONES
          </div>
          <div style={{ padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--color-border)', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Instagram no conectado</span>
          </div>

          {location.pathname === '/' && activeProject && (
            <>
              {/* TICKET-018: Estadísticas */}
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '2.5rem' }}>
                RESUMEN DEL MES
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <div style={{ background: 'var(--color-bg)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, color: 'var(--color-primary)' }}>{posts.filter(p => p.status === 'programado').length}</div>
                  <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Programados</div>
                </div>
                <div style={{ background: 'var(--color-bg)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, color: 'var(--color-success)' }}>{posts.filter(p => p.status === 'publicado').length}</div>
                  <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Publicados</div>
                </div>
              </div>

              {/* TICKET-019: Filtros */}
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '1.5rem' }}>
                VISTA CALENDARIO
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={filters.post} onChange={() => toggleFilter('post')} style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px' }} /> 
                  <span style={{ flex: 1 }}>Posts estáticos</span>
                  <span style={{ fontSize: '10px', background: '#e0b3ff', color: '#5a0099', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>{posts.filter(p => p.type === 'post').length}</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={filters.story} onChange={() => toggleFilter('story')} style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px' }} /> 
                  <span style={{ flex: 1 }}>Stories</span>
                  <span style={{ fontSize: '10px', background: '#b3ffcc', color: '#006622', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>{posts.filter(p => p.type === 'story').length}</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={filters.reel} onChange={() => toggleFilter('reel')} style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px' }} /> 
                  <span style={{ flex: 1 }}>Reels</span>
                  <span style={{ fontSize: '10px', background: '#ffb3b3', color: '#cc0000', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>{posts.filter(p => p.type === 'reel').length}</span>
                </label>
              </div>
            </>
          )}
        </div>
      </nav>

      <div style={{ padding: '1rem', borderTop: '1px solid var(--color-border)' }}>
        <button 
          onClick={logout} 
          className="btn btn-secondary btn-full" 
          style={{ fontSize: 'var(--font-size-sm)', padding: '0.6rem', color: 'var(--color-text-muted)' }}
        >
          Cerrar Sesión
        </button>
      </div>
    </aside>
  )
}

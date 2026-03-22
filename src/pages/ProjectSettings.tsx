import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProject } from '@/context/ProjectContext'
import { updateProject, deleteProject } from '@/services/projects'
import { uploadProjectLogo } from '@/services/storage'
import AppLayout from '@/components/AppLayout'

export default function ProjectSettings() {
  const { activeProject, refreshProjects } = useProject()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Cargar datos actuales
  useEffect(() => {
    if (activeProject) {
      setName(activeProject.name)
      setDescription(activeProject.description || '')
      setLogoUrl(activeProject.logo_url || '')
    }
  }, [activeProject])

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeProject) return
    if (!e.target.files || !e.target.files[0]) return
    
    setIsSaving(true)
    setError('')
    try {
      const file = e.target.files[0]
      const newLogoUrl = await uploadProjectLogo(file, activeProject.user_id)
      await updateProject(activeProject.id, { logo_url: newLogoUrl })
      setLogoUrl(newLogoUrl)
      await refreshProjects() // Refresca Sidebars globalmente
    } catch (err: any) {
      setError('Error al subir el logo.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeProject) return

    setIsSaving(true)
    setError('')
    setSuccess(false)

    try {
      await updateProject(activeProject.id, { name, description })
      setSuccess(true)
      await refreshProjects()
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError('Error guardando los cambios del proyecto.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!activeProject) return
    if (window.confirm('🚨 ¿Seguro quieres eliminar este proyecto?\n\nEsta acción no se puede deshacer y borrará permanentemente todas tus publicaciones y configuraciones asociadas.')) {
      setIsDeleting(true)
      try {
        await deleteProject(activeProject.id)
        await refreshProjects() // Borrará el proyecto del cache
        navigate('/') // Mandamos a salvo tras la baja
      } catch (err: any) {
        setError('Error eliminando el proyecto.')
        setIsDeleting(false)
      }
    }
  }

  if (!activeProject) return null

  return (
    <AppLayout>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: '2rem' }}>Ajustes del Proyecto</h1>

        <div className="card">
          {/* Top: Cambiar Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ 
              width: '80px', height: '80px', 
              borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-bg)',
              border: '2px dashed var(--color-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', fontSize: '2rem', fontWeight: 600, color: 'var(--color-primary)'
            }}>
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                name.charAt(0).toUpperCase()
              )}
            </div>
            
            <div>
              <h3 style={{ marginBottom: '0.25rem', fontSize: 'var(--font-size-base)' }}>Logo del Proyecto</h3>
              <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1rem', fontSize: 'var(--font-size-xs)' }}>
                Se utiliza para identificar a tu organización.
              </p>
              <input type="file" id="logo-upload" accept="image/*" onChange={handleLogoChange} style={{ display: 'none' }} />
              <label htmlFor="logo-upload" className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', padding: '0.5rem 1rem', fontSize: 'var(--font-size-sm)' }}>
                Subir nuevo logo
              </label>
            </div>
          </div>

          {/* Form Principal */}
          <form onSubmit={handleSave} className="form-group">
            <div className="form-field">
              <label className="form-label">Nombre del Negocio / Proyecto</label>
              <input 
                type="text" 
                required
                className="form-input" 
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            
            <div className="form-field">
              <label className="form-label">Descripción interna</label>
              <textarea 
                className="form-input" 
                rows={3}
                placeholder="¿De qué trata? Notas sobre el contenido..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && <div className="form-error">{error}</div>}
            {success && <div style={{ color: 'var(--color-success)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>Cambios guardados con éxito.</div>}

            <button type="submit" className="btn btn-primary" disabled={isSaving} style={{ marginTop: '1.5rem', width: 'fit-content' }}>
               {isSaving ? <div className="spinner" style={{ borderColor: 'var(--color-primary-light)', borderTopColor: 'white' }} /> : 'Guardar Cambios'}
            </button>
          </form>

          {/* Zona Destructiva */}
          <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--color-error)' }}>
            <h3 style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-base)', marginBottom: '0.5rem' }}>Zona de Peligro</h3>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Eliminar el proyecto es permanente. Eliminarás con cascada todas las publicaciones programadas de este proyecto.
            </p>
            <button 
              onClick={handleDelete} 
              className="btn btn-secondary" 
              style={{ backgroundColor: '#fef2f2', color: 'var(--color-error)', border: '1px solid #fecaca', width: '100%' }} 
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando ecosistema...' : 'Eliminar Proyecto Completamente'}
            </button>
          </div>

        </div>
      </div>
    </AppLayout>
  )
}

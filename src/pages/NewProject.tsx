import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createProject } from '@/services/projects'
import { uploadProjectLogo } from '@/services/storage'
import { useAuth } from '@/context/AuthContext'

export default function NewProject() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  
  const navigate = useNavigate()
  const { user } = useAuth()

  // Manejo del select de archivo de logo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0])
    }
  }

  // Creación en cadena: Si hay logo sube a storage primero, luego a BD projects
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setIsLoading(true)

    try {
      let logoUrl = ''
      
      // Si el compa subió logo, procesarlo primero
      if (logoFile) {
        logoUrl = await uploadProjectLogo(logoFile, user.id)
      }
      
      // Crear el proyecto
      const newProject = await createProject(name, user.id, description, logoUrl !== '' ? logoUrl : undefined)
      
      // TICKET-010: Persistir como "Proyecto Activo" en el dispositivo
      localStorage.setItem('smartflow_active_project', newProject.id)
      
      // Enviarlo al Dashboard donde va a tener su primer proyecto 🎉
      navigate('/')
    } catch (err: any) {
      setError(err.message || 'Error al crear el proyecto. Intentá de nuevo.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '500px' }}>
        <div className="auth-header">
          <h1 className="auth-title">Nuevo Proyecto</h1>
          <p className="auth-subtitle" style={{ fontSize: 'var(--font-size-sm)' }}>
            Configurá un espacio de trabajo para tu negocio
          </p>
        </div>

        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label className="form-label">Nombre del Negocio <span style={{ color: 'var(--color-error)' }}>*</span></label>
            <input 
              type="text" 
              required
              className="form-input" 
              placeholder="Ej: La Panadería de Juan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Descripción (Opcional)</label>
            <textarea 
              className="form-input" 
              style={{ padding: '0.875rem 1rem', resize: 'vertical' }}
              placeholder="¿De qué trata tu negocio?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Logo (Opcional)</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={handleFileChange}
              style={{ fontSize: 'var(--font-size-sm)' }}
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => navigate('/')}
              style={{ flex: 1 }}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={isLoading}
              style={{ flex: 1 }}
            >
              {isLoading ? <div className="spinner" /> : 'Crear Proyecto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

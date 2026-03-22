import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getProfile, updateProfile } from '@/services/profiles'
import { uploadAvatar } from '@/services/storage'
import AppLayout from '@/components/AppLayout'

export default function Profile() {
  const { user } = useAuth()
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (user) {
      getProfile(user.id)
        .then(profile => {
          setFullName(profile?.full_name || '')
          setAvatarUrl(profile?.avatar_url || '')
        })
        .catch(err => {
          console.error(err)
          setError('Error cargando el perfil')
        })
        .finally(() => setIsLoading(false))
    }
  }, [user])

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return
    if (!e.target.files || !e.target.files[0]) return
    
    setIsSaving(true)
    setError('')
    try {
      const file = e.target.files[0]
      const newAvatarUrl = await uploadAvatar(file, user.id)
      await updateProfile(user.id, { avatar_url: newAvatarUrl })
      setAvatarUrl(newAvatarUrl)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || 'Error al subir la imagen')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setIsSaving(true)
    setError('')
    setSuccess(false)
    
    try {
      await updateProfile(user.id, { full_name: fullName })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || 'Error guardando perfil')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="loading-screen" style={{ height: '50vh' }}>
          <div className="spinner" style={{ borderColor: 'var(--color-border)', borderTopColor: 'var(--color-primary)' }} />
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', marginBottom: '2rem' }}>Mi Perfil</h1>
        
        <div className="card">
          {/* Sección de Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ 
              width: '100px', height: '100px', 
              borderRadius: '50%', backgroundColor: 'var(--color-bg)',
              border: '2px solid var(--color-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', fontSize: '2.5rem', fontWeight: 600, color: 'var(--color-primary)'
            }}>
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (fullName || user?.email || 'U').charAt(0).toUpperCase()
              )}
            </div>
            
            <div>
              <h3 style={{ marginBottom: '0.5rem', fontSize: 'var(--font-size-lg)' }}>Foto de perfil</h3>
              <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1rem', fontSize: 'var(--font-size-sm)' }}>
                Se mostrará en la navegación principal. Recomiendo PNG o JPG (Max 5MB).
              </p>
              <input type="file" id="avatar-upload" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} />
              <label htmlFor="avatar-upload" className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', pointerEvents: isSaving ? 'none' : 'auto', opacity: isSaving ? 0.5 : 1 }}>
                Cambiar imagen
              </label>
            </div>
          </div>

          {/* Form Section */}
          <form onSubmit={handleSubmit} className="form-group">
            <div className="form-field">
              <label className="form-label">Nombre Completo</label>
              <input 
                type="text" 
                className="form-input" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Email (No modificable)</label>
              <input 
                type="email" 
                className="form-input" 
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.6, cursor: 'not-allowed', backgroundColor: 'var(--color-bg)' }}
              />
            </div>

            {error && <div className="form-error">{error}</div>}
            {success && <div style={{ color: 'var(--color-success)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>¡Guardado correctamente!</div>}

            <div style={{ marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={isSaving}>
                {isSaving ? <div className="spinner" style={{ borderColor: 'var(--color-primary-light)', borderTopColor: 'white' }} /> : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}

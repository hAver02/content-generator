import { useState } from 'react'
import { Link } from 'react-router-dom'
import { registerUser } from '@/services/auth'

export default function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setIsLoading(true)

    try {
      await registerUser(email, password, fullName)
      // Como arriba, auth se actualiza solo y nos manda a Home
    } catch (err: any) {
      setError(err.message || 'Error al registrarse. Quizás el email ya esté en uso.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Crear Cuenta</h1>
          <p className="auth-subtitle">Empezá a potenciar tu contenido</p>
        </div>
        
        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label className="form-label">Nombre Completo</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Juan Pérez"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Email</label>
            <input 
              type="email" 
              required 
              className="form-input" 
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div className="form-field">
            <label className="form-label">Contraseña (Mín. 8 caracteres)</label>
            <input 
              type="password" 
              required 
              minLength={8}
              className="form-input" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <div className="form-field">
            <label className="form-label">Confirmar Contraseña</label>
            <input 
              type="password" 
              required 
              className="form-input" 
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          
          {error && <div className="form-error">{error}</div>}
          
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
            {isLoading ? <div className="spinner" /> : 'Registrarme'}
          </button>
        </form>

        <p style={{ marginTop: '2.5rem', textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
          ¿Ya tenés cuenta? <Link to="/login" style={{ fontWeight: 600 }}>Iniciar sesión</Link>
        </p>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loginUser } from '@/services/auth'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await loginUser(email, password)
      // No hace falta navigate() acá. Tras actualizarse el context, 
      // el middleware nos empuja automáticamente al Dashboard!
    } catch (err: any) {
      setError('Email o contraseña incorrectos.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Bienvenido</h1>
          <p className="auth-subtitle">Inicia sesión en tu cuenta para continuar</p>
        </div>
        
        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label className="form-label">Email</label>
            <input 
              type="email" 
              required 
              className="form-input" 
              placeholder="nombre@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div className="form-field">
            <label className="form-label">Contraseña</label>
            <input 
              type="password" 
              required 
              className="form-input" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          {error && <div className="form-error">{error}</div>}
          
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
            {isLoading ? <div className="spinner" /> : 'Entrar'}
          </button>
        </form>

        <p style={{ marginTop: '2.5rem', textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
          ¿No tenés cuenta? <Link to="/register" style={{ fontWeight: 600 }}>Registrate</Link>
        </p>
      </div>
    </div>
  )
}

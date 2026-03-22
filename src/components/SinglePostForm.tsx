import React, { useState, useEffect } from 'react'
import type { PostType } from '@/types/database.types'
import FileUploader from './FileUploader'
import { uploadPostMedia } from '@/services/storage'
import { createPost } from '@/services/posts'

interface SinglePostFormProps {
  projectId: string
  userId: string
  defaultDate?: string
  onSuccess: () => void
  onCancel: () => void
}

export default function SinglePostForm({ projectId, userId, defaultDate, onSuccess, onCancel }: SinglePostFormProps) {
  const [type, setType] = useState<PostType>('post')
  const [file, setFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [date, setDate] = useState(defaultDate || '')
  const [time, setTime] = useState('12:00')
  const [errorDesc, setErrorDesc] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    } else {
      setPreviewUrl(null)
    }
  }, [file])

  const allowedFormats: Record<PostType, string> = {
    post: 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime',
    story: 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime',
    reel: 'video/mp4,video/quicktime',
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorDesc('')

    if (!file) return setErrorDesc('Debes seleccionar un archivo.')
    if (!date || !time) return setErrorDesc('La fecha y hora son obligatorias.')

    // check if it's in the past
    const scheduledAt = new Date(`${date}T${time}`)
    if (scheduledAt.getTime() < Date.now()) {
      return setErrorDesc('No se puede programar en el pasado.')
    }

    try {
      setIsSubmitting(true)
      const fileUrl = await uploadPostMedia(file, userId, projectId)
      await createPost({
        project_id: projectId,
        social_account_id: null as any, // Nullable temporarily since no IG integration yet
        type,
        file_url: fileUrl,
        caption,
        hashtags,
        location: null,
        scheduled_at: scheduledAt.toISOString(),
        published_at: null,
        status: 'programado',
        instagram_post_id: null,
        error_message: null
      })
      onSuccess()
    } catch (err: any) {
      setErrorDesc(err.message || 'Error al programar publicación')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Selector de Tipo */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {(['post', 'story', 'reel'] as PostType[]).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => { setType(t); setFile(null) }}
            className={type === t ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{
              flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', 
              textTransform: 'capitalize', fontSize: 'var(--font-size-sm)',
              boxShadow: type === t ? 'var(--shadow-md)' : 'none',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {!file ? (
        <FileUploader accepts={allowedFormats[type]} onFileSelect={setFile} />
      ) : (
        <div style={{ 
          position: 'relative', width: '100%', borderRadius: 'var(--radius-md)', 
          overflow: 'hidden', border: '1px solid var(--color-border)', 
          backgroundColor: 'var(--color-bg-elevated)', boxShadow: 'var(--shadow-sm)'
        }}>
          {previewUrl && (
            file.type.startsWith('video/') ? (
              <video src={previewUrl} controls style={{ width: '100%', maxHeight: '300px', display: 'block', backgroundColor: '#000' }} />
            ) : (
              <img src={previewUrl} alt="Preview" style={{ width: '100%', maxHeight: '300px', display: 'block', objectFit: 'cover' }} />
            )
          )}
          
          <button
            type="button"
            onClick={() => setFile(null)}
            style={{ 
              position: 'absolute', top: '0.5rem', left: '0.5rem', 
              background: 'white', color: 'var(--color-error)', border: 'none', 
              borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: 'var(--shadow-md)', fontWeight: 'bold', fontSize: '14px',
            }}
            title="Quitar archivo"
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label className="form-label">Caption de la publicación</label>
        <textarea
          placeholder="Escribe lo que querés decir aquí..."
          value={caption}
          onChange={e => setCaption(e.target.value)}
          rows={3}
          className="form-input"
          style={{ resize: 'vertical' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label className="form-label">Hashtags</label>
        <input
          type="text"
          placeholder="Ej: #marketing #design"
          value={hashtags}
          onChange={e => setHashtags(e.target.value)}
          className="form-input"
        />
      </div>

      <div style={{ display: 'flex', gap: '1rem', background: 'var(--color-bg)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1.2 }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-primary-light)' }}>
            📅 Fecha
          </label>
          <input
            type="date"
            value={date}
            required
            onChange={e => setDate(e.target.value)}
            className="form-input"
            style={{ cursor: 'pointer', background: 'var(--color-bg-elevated)' }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-primary-light)' }}>
            🕒 Hora exacta
          </label>
          <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
            <select
              value={time.split(':')[0]}
              onChange={e => setTime(`${e.target.value}:${time.split(':')[1]}`)}
              className="form-input"
              style={{ flex: 1, padding: '0.875rem 0.5rem', cursor: 'pointer', background: 'var(--color-bg-elevated)', textAlign: 'center' }}
            >
              {Array.from({length: 24}).map((_, i) => {
                const h = i.toString().padStart(2, '0')
                return <option key={h} value={h}>{h} h</option>
              })}
            </select>
            <span style={{ fontWeight: 800, color: 'var(--color-text-muted)' }}>:</span>
            <select
              value={time.split(':')[1]}
              onChange={e => setTime(`${time.split(':')[0]}:${e.target.value}`)}
              className="form-input"
              style={{ flex: 1, padding: '0.875rem 0.5rem', cursor: 'pointer', background: 'var(--color-bg-elevated)', textAlign: 'center' }}
            >
              <option value="00">00</option>
              <option value="15">15</option>
              <option value="30">30</option>
              <option value="45">45</option>
            </select>
          </div>
        </div>
      </div>

      {errorDesc && <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', padding: '0.5rem', background: '#fee2e2', borderRadius: 'var(--radius-sm)' }}>❌ {errorDesc}</div>}

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
        <button type="button" onClick={onCancel} className="btn btn-secondary">Cancelar</button>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? (
             <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px', borderTopColor: 'white' }}></span>
               Programando...
             </span>
          ) : 'Programar Publicación'}
        </button>
      </div>

    </form>
  )
}

import { useState } from 'react'
import type { Post } from '@/types/database.types'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { deletePost } from '@/services/posts'

interface PostDetailModalProps {
  post: Post
  onClose: () => void
  onDeleted: () => void
}

export default function PostDetailModal({ post, onClose, onDeleted }: PostDetailModalProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm('¿Estás seguro de eliminar permanentemente esta publicación?')) return
    try {
      setIsDeleting(true)
      await deletePost(post.id)
      onDeleted()
    } catch (err) {
      alert('Error eliminando la publicación')
    } finally {
      setIsDeleting(false)
    }
  }

  const mediaUrls = post.file_url ? post.file_url.split(',') : []

  return (
    <div className="overlay-fade" style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'flex-end', zIndex: 1100
    }} onClick={onClose}>
      <div className="slide-over-panel" style={{
        background: 'var(--color-bg-elevated)', padding: '2.5rem',
        width: '100%', maxWidth: '500px', height: '100vh', overflowY: 'auto',
        boxShadow: '-10px 0 30px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column'
      }} onClick={e => e.stopPropagation()}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: 'var(--color-primary-dark)', textTransform: 'uppercase', letterSpacing: '0.05em', background: 'var(--color-primary-50)', padding: '0.4rem 0.75rem', borderRadius: '50px' }}>
              ✦ {post.type}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem', borderRadius: '50px', background: post.status === 'programado' ? '#e0f2fe' : '#dcfce7', color: post.status === 'programado' ? '#0369a1' : '#166534', fontWeight: 600, fontSize: 'var(--font-size-xs)' }}>
              {post.status === 'programado' ? '⏳' : '✅'} {post.status.toUpperCase()}
            </span>
          </div>
          <button onClick={onClose} style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--color-text)', fontSize: '1.25rem', transition: 'background 0.2s' }}>&times;</button>
        </div>

        {/* Media Container Aspect Ratio 4:5 */}
        <div style={{ borderRadius: 'var(--radius-md)', overflowX: 'auto', overflowY: 'hidden', backgroundColor: 'var(--color-bg)', marginBottom: '1.5rem', display: 'flex', border: '1px solid var(--color-border)', scrollSnapType: 'x mandatory' }}>
          {mediaUrls.map((url, idx) => {
             const isVideoUrl = url.includes('.mp4') || url.includes('.mov') || url.includes('.webm') || post.type === 'reel'
             return (
               <div key={idx} style={{ flex: '0 0 100%', aspectRatio: '4/5', position: 'relative', scrollSnapAlign: 'start', backgroundColor: '#000' }}>
                 {isVideoUrl ? (
                   <video src={url} controls style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                 ) : (
                   <img src={url} alt={`Media ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                 )}
                 {mediaUrls.length > 1 && (
                   <div style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.6)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '20px', fontSize: '11px', fontWeight: 800, backdropFilter: 'blur(4px)' }}>
                     {idx + 1} / {mediaUrls.length}
                   </div>
                 )}
               </div>
             )
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
             <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--color-primary-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
               📅
             </div>
             <div>
               <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Programado para</p>
               <p style={{ margin: '0', fontSize: 'var(--font-size-base)', fontWeight: 600, color: 'var(--color-text)' }}>
                 {format(parseISO(post.scheduled_at), "d 'de' MMMM • HH:mm", { locale: es })}
               </p>
             </div>
          </div>

          <div style={{ padding: '1.25rem', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
             <p style={{ margin: '0 0 0.5rem 0', fontSize: 'var(--font-size-base)', color: 'var(--color-text)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
               {post.caption || <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>Sin pie de foto asignado.</span>}
             </p>
             <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: '#0ea5e9', fontWeight: 500 }}>
               {post.hashtags || ''}
             </p>
          </div>
        </div>

        <div style={{ marginTop: '2.5rem', display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleDelete} disabled={isDeleting} className="btn" style={{ flex: 1, backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', transition: 'all 0.2s' }}>
            {isDeleting ? 'Eliminando...' : '🗑️ Eliminar publicación'}
          </button>
        </div>
      </div>
    </div>
  )
}

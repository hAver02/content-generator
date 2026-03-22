import type { Post } from '@/types/database.types'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

interface DailyPostsModalProps {
  date: string
  posts: Post[]
  onClose: () => void
  onOpenPost: (post: Post) => void
  onNewPost: (date: string) => void
}

export default function DailyPostsModal({ date, posts, onClose, onOpenPost, onNewPost }: DailyPostsModalProps) {
  // Use a reliable date parsing to avoid timezone offsets parsing yyyy-MM-dd directly
  const [year, month, day] = date.split('-').map(Number)
  const dayDate = new Date(year, month - 1, day, 12, 0, 0)

  return (
    <div className="overlay-fade" style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }} onClick={onClose}>
      <div className="slide-over-panel" style={{
        background: 'var(--color-bg-elevated)', padding: '2rem', borderRadius: 'var(--radius-xl)',
        width: '100%', maxWidth: '400px', boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto'
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: 'var(--font-size-xl)', margin: 0, textTransform: 'capitalize' }}>
            {format(dayDate, "EEEE d", { locale: es })}
          </h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--color-text-muted)' }}>&times;</button>
        </div>

        <button 
          onClick={() => { onClose(); onNewPost(date) }} 
          className="btn btn-secondary btn-full"
          style={{ marginBottom: '1.5rem', borderStyle: 'dashed', padding: '1.25rem' }}
        >
          + Nueva Postulación
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {posts.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', margin: '2rem 0' }}>Día disponible. ¿Arrancamos acá?</p>
          ) : (
            posts.sort((a,b) => a.scheduled_at.localeCompare(b.scheduled_at)).map(post => {
              const isPost = post.type === 'post'
              const isStory = post.type === 'story'
              const bgColor = isPost ? '#f3e8ff' : isStory ? '#dcfce7' : '#fee2e2'
              const textColor = isPost ? '#5a0099' : isStory ? '#006622' : '#cc0000'

              return (
                <div 
                  key={post.id} 
                  onClick={() => { onClose(); onOpenPost(post) }}
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', 
                    borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)',
                    cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.2s', background: 'var(--color-bg)'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}
                >
                  <div style={{ width: '48px', height: '48px', borderRadius: '8px', overflow: 'hidden', background: '#000', flexShrink: 0 }}>
                    {(() => {
                      const firstUrl = post.file_url ? post.file_url.split(',')[0] : ''
                      return post.type === 'reel' || firstUrl.endsWith('.mp4') || firstUrl.endsWith('.mov') || firstUrl.endsWith('.webm') ? (
                        <video src={firstUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                      ) : (
                        <img src={firstUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Media" />
                      )
                    })()}
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                       <span style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', color: 'var(--color-text)' }}>{format(parseISO(post.scheduled_at), 'HH:mm')}</span>
                       <span style={{ background: bgColor, color: textColor, padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }}>
                         {post.type}
                       </span>
                     </div>
                     <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                       {post.caption || 'Sin texto'}
                     </p>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

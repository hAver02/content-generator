import SinglePostForm from './SinglePostForm'

interface PostFormModalProps {
  projectId: string
  userId: string
  defaultDate?: string
  onClose: () => void
  onSuccess: () => void
}

export default function PostFormModal({ projectId, userId, defaultDate, onClose, onSuccess }: PostFormModalProps) {

  return (
    <div className="overlay-fade" style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000
    }} onClick={onClose}>
      <div className="slide-over-panel" style={{
        background: 'var(--color-bg-elevated)', padding: '2.5rem',
        width: '100%', maxWidth: '540px', height: '100vh', overflowY: 'auto',
        boxShadow: '-10px 0 30px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column'
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: 'var(--font-size-xl)', margin: 0 }}>Nueva Publicación</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--color-text-muted)' }}>&times;</button>
        </div>

        <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '1rem' }}>
           <div style={{ paddingBottom: '0.5rem', borderBottom: '2px solid var(--color-primary)', fontWeight: 600, color: 'var(--color-primary-dark)' }}>
             Nueva publicación
           </div>
        </div>

        <SinglePostForm projectId={projectId} userId={userId} defaultDate={defaultDate} onSuccess={onSuccess} onCancel={onClose} />
      </div>
    </div>
  )
}

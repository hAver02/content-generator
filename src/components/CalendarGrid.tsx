import { useState } from 'react'
import { 
  format, startOfWeek, endOfWeek, eachDayOfInterval, 
  startOfMonth, endOfMonth, isSameMonth, isToday, parseISO 
} from 'date-fns'
import { es } from 'date-fns/locale'
import { useAuth } from '@/context/AuthContext'
import { useProject } from '@/context/ProjectContext'
import { useCalendar } from '@/context/CalendarContext'
import type { Post } from '@/types/database.types'
import PostFormModal from './PostFormModal'
import DailyPostsModal from './DailyPostsModal'
import PostDetailModal from './PostDetailModal'
import BatchUploadModal from './BatchUploadModal'

export default function CalendarGrid() {
  const { user } = useAuth()
  const { activeProject } = useProject()
  
  const { currentDate, setCurrentDate, posts, loadPosts, filters } = useCalendar()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [selectedDateForModal, setSelectedDateForModal] = useState<string | undefined>()

  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(monthStart)
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }) // Arranca Lunes
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 })

  // Genera cada recuadro visible
  const days = eachDayOfInterval({ start: startDate, end: endDate })
  const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

  const openModal = (dateStr?: string) => {
    setSelectedDateForModal(dateStr)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedDateForModal(undefined)
  }

  const handleSuccess = () => {
    closeModal()
    loadPosts()
  }
  
  const handlePrevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  const handleNextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  const handleToday = () => setCurrentDate(new Date())

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {/* 1. Barra de Navegación del Calendario */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: 'var(--font-size-xl)', textTransform: 'capitalize', fontWeight: 700 }}>
          {format(monthStart, 'MMMM yyyy', { locale: es })}
        </h2>
        
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => setIsBatchModalOpen(true)} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: 'var(--font-size-sm)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            🚀 Carga Masiva
          </button>
          <button onClick={() => openModal()} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: 'var(--font-size-sm)' }}>
            + Nueva Post
          </button>
          <button onClick={handleToday} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: 'var(--font-size-sm)' }}>
            Ver Hoy
          </button>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
             {/* Flechas */}
            <button onClick={handlePrevMonth} className="btn btn-secondary" style={{ padding: '0.5rem 0.75rem' }}>&lsaquo;</button>
            <button onClick={handleNextMonth} className="btn btn-secondary" style={{ padding: '0.5rem 0.75rem' }}>&rsaquo;</button>
          </div>
        </div>
      </div>

      {/* 2. Días de la semana */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', paddingBottom: '0.75rem' }}>
        {weekDays.map((day) => (
          <div key={day} style={{ textAlign: 'center', fontWeight: 'bold', color: 'var(--color-text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {day}
          </div>
        ))}
      </div>

      {/* 3. Matriz del mes */}
      <div style={{ 
        flex: 1, 
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)', 
        gridAutoRows: 'minmax(120px, 1fr)', 
        gap: '1px', 
        backgroundColor: 'var(--color-border)', 
        border: '1px solid var(--color-border)', 
        borderRadius: 'var(--radius-lg)', 
        overflow: 'hidden' 
      }}>
        {days.map((day, idx) => {
          const isCurrentMonth = isSameMonth(day, monthStart)
          const isCurrentDay = isToday(day)

          return (
            <div 
              key={idx} 
              style={{ 
                backgroundColor: isCurrentMonth ? 'var(--color-bg-elevated)' : 'var(--color-bg)',
                padding: '0.5rem',
                display: 'flex',
                flexDirection: 'column',
                transition: 'background-color 0.2s',
                opacity: isCurrentMonth ? 1 : 0.4
              }}
            >
              {/* Fecha Numérica (Círculo si es HOY) */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                <span style={{ 
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '28px', height: '28px', borderRadius: '50%',
                  fontSize: 'var(--font-size-sm)',
                  color: isCurrentDay ? 'white' : 'var(--color-text)',
                  backgroundColor: isCurrentDay ? 'var(--color-primary)' : 'transparent',
                  fontWeight: isCurrentDay ? 700 : 500
                }}>
                  {format(day, 'd')}
                </span>
              </div>

              {/* Contenedor de Posts */}
              <div 
                onClick={() => setSelectedDay(format(day, 'yyyy-MM-dd'))}
                style={{ flex: 1, border: '1px dashed transparent', borderRadius: 'var(--radius-sm)', position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingTop: '0.2rem', cursor: 'pointer' }}
                className="calendar-day-content"
              >
                {posts
                  .filter(p => filters[p.type as keyof typeof filters])
                  .filter(p => p.scheduled_at && format(parseISO(p.scheduled_at), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'))
                  .map(post => {
                   const isPost = post.type === 'post'
                   const isStory = post.type === 'story'
                   const bgColor = isPost ? '#e0b3ff' : isStory ? '#b3ffcc' : '#ffb3b3'
                   const textColor = isPost ? '#5a0099' : isStory ? '#006622' : '#cc0000'
                   
                   return (
                     <div key={post.id} onClick={(e) => { e.stopPropagation(); setSelectedPost(post); }} style={{ 
                       background: bgColor, color: textColor, padding: '0.2rem 0.4rem', 
                       borderRadius: '4px', fontSize: '10px', fontWeight: 600, 
                       textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap',
                       cursor: 'pointer'
                     }}>
                       {format(parseISO(post.scheduled_at), 'HH:mm')} • {post.type.slice(0,1).toUpperCase() + post.type.slice(1)}
                     </div>
                   )
                })}
                
                {/* Hover + button */}
                <div 
                  onClick={(e) => { e.stopPropagation(); openModal(format(day, 'yyyy-MM-dd')) }}
                  style={{ 
                    position: 'absolute', bottom: -5, right: -5, width: '24px', height: '24px', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'var(--color-bg)', border: '1px solid var(--color-border)',
                    borderRadius: '50%', cursor: 'pointer', opacity: 0.6,
                    fontSize: '14px', lineHeight: 1, boxShadow: 'var(--shadow-sm)'
                  }}
                  title="Añadir publicación aquí"
                >
                  +
                </div>
              </div>
            </div>
          )
        })}
      </div>
      
      {isModalOpen && user && activeProject && (
        <PostFormModal
          projectId={activeProject.id}
          userId={user.id}
          defaultDate={selectedDateForModal}
          onClose={closeModal}
          onSuccess={handleSuccess}
        />
      )}

      {isBatchModalOpen && user && activeProject && (
        <BatchUploadModal
          projectId={activeProject.id}
          userId={user.id}
          onClose={() => setIsBatchModalOpen(false)}
          onSuccess={() => {
            setIsBatchModalOpen(false)
            loadPosts()
          }}
        />
      )}

      {selectedDay && (
        <DailyPostsModal
          date={selectedDay}
          posts={posts.filter(p => p.scheduled_at && format(parseISO(p.scheduled_at), 'yyyy-MM-dd') === selectedDay)}
          onClose={() => setSelectedDay(null)}
          onOpenPost={post => setSelectedPost(post)}
          onNewPost={date => openModal(date)}
        />
      )}

      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onDeleted={() => {
            setSelectedPost(null)
            loadPosts()
          }}
        />
      )}
    </div>
  )
}

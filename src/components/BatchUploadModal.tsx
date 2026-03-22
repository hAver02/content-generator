import { useState, useRef } from 'react'
import type { PostType } from '@/types/database.types'
import { uploadPostMedia } from '@/services/storage'
import { createPost } from '@/services/posts'
import { format, addDays, startOfToday, parseISO } from 'date-fns'
import MultiFileUploader from './MultiFileUploader'

interface MediaFile {
  file: File
  previewUrl: string
}

interface RuleItem {
  id: string
  files: MediaFile[]
  type: PostType
  caption: string
  hashtags: string
  patternDays: number[]
  patternTime: string
  patternStartDate: string
  weeksToRun: number
}

interface BatchUploadModalProps {
  projectId: string
  userId: string
  onClose: () => void
  onSuccess: () => void
}

export default function BatchUploadModal({ projectId, userId, onClose, onSuccess }: BatchUploadModalProps) {
  const [items, setItems] = useState<RuleItem[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorDesc, setErrorDesc] = useState('')
  const [zoomedImage, setZoomedImage] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = (newFiles: File[]) => {
    // Si la lista está vacía, cada archivo crea un RuleItem nuevo
    // (comportamiento ideal para iniciar)
    const newItems = newFiles.map(f => ({
      id: Math.random().toString(36).substr(2, 9),
      files: [{ file: f, previewUrl: URL.createObjectURL(f) }],
      type: (f.type.startsWith('video/') ? 'reel' : 'post') as PostType,
      caption: '',
      hashtags: '',
      patternDays: [],
      patternTime: '12:00',
      patternStartDate: format(startOfToday(), 'yyyy-MM-dd'),
      weeksToRun: 4 // Defaults to 4 semanas (1 mes aprox)
    }))
    setItems(prev => [...prev, ...newItems].slice(0, 30))
  }

  const handleAddMediaToItem = (itemId: string, newFiles: File[]) => {
    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item
      const addedMedia = newFiles.map(f => ({ file: f, previewUrl: URL.createObjectURL(f) }))
      return { ...item, files: [...item.files, ...addedMedia] }
    }))
  }

  const handleRemove = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id)
      if (item) {
        item.files.forEach(m => URL.revokeObjectURL(m.previewUrl))
      }
      return prev.filter(i => i.id !== id)
    })
  }

  const togglePatternDay = (id: string, day: number) => {
    setItems(prev => prev.map(item => {
       if (item.id !== id) return item;
       const newDays = item.patternDays.includes(day) 
         ? item.patternDays.filter(d => d !== day) 
         : [...item.patternDays, day];
       return { ...item, patternDays: newDays }
    }))
  }

  const calculateTotalPosts = () => {
    return items.reduce((acc, item) => acc + (item.patternDays.length * item.weeksToRun), 0)
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (items.some(i => i.patternDays.length === 0)) {
       setErrorDesc('Todos los archivos deben tener al menos un día seleccionado.')
       return
    }
    
    setIsSubmitting(true)
    setErrorDesc('')

    try {
      for (const item of items) {
        // Sube todos los archivos asociados a este ítem
        const uploadedUrls = []
        for (const mFile of item.files) {
          const url = await uploadPostMedia(mFile.file, userId, projectId)
          uploadedUrls.push(url)
        }
        
        let currentDate = parseISO(item.patternStartDate)
        
        let postsCreated = 0
        let daysChecked = 0
        const targetPosts = item.patternDays.length * item.weeksToRun

        while (postsCreated < targetPosts && daysChecked < 365) {
          const checkDate = addDays(currentDate, daysChecked)
          if (item.patternDays.includes(checkDate.getDay())) {
            const isoTimestamp = `${format(checkDate, 'yyyy-MM-dd')}T${item.patternTime}:00`
            
            await createPost({
              project_id: projectId,
              social_account_id: null as any, // Temp until IG Integration
              type: item.type,
              file_url: uploadedUrls.join(','),
              caption: item.caption,
              hashtags: item.hashtags,
              scheduled_at: new Date(isoTimestamp).toISOString(),
              status: 'programado',
              location: null,
              published_at: null,
              instagram_post_id: null,
              error_message: null
            })
            postsCreated++
          }
          daysChecked++
        }
      }
      onSuccess()
    } catch (err: any) {
      setErrorDesc('Ups, falló la carga masiva: ' + err.message)
      setIsSubmitting(false)
    }
  }

  const weekLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

  return (
    <div className="overlay-fade" style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: 'var(--color-bg)', display: 'flex', flexDirection: 'column', zIndex: 1000
    }}>
      {/* Header Full Page: Super Mini */}
      <div style={{ padding: '0.5rem 1rem', background: 'var(--color-bg-elevated)', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: '1rem', margin: 0, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>⚙️</span> Asistente Automático de Contenido Semanal
        </h2>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--color-text-muted)', lineHeight: 1 }}>&times;</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--color-bg)' }}>
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>

          {items.length === 0 ? (
            <MultiFileUploader onFilesSelect={handleFiles} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '0.5rem' }}>
                 <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                    + Agregar más archivos
                 </button>
                 <input type="file" multiple accept="image/*,video/*" ref={fileInputRef} style={{ display: 'none' }} onChange={(e) => {
                    if (e.target.files) handleFiles(Array.from(e.target.files))
                    e.target.value = '' // Reset para volver a seleccionar los mismos si fuera necesario
                 }} />
              </div>

              {errorDesc && <div style={{ color: 'var(--color-error)', padding: '0.75rem', background: '#fee2e2', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>{errorDesc}</div>}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {items.map((item) => (
                   <div key={item.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', background: 'var(--color-bg-elevated)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', position: 'relative' }}>
                     <button type="button" onClick={() => handleRemove(item.id)} style={{ position: 'absolute', top: -10, right: -10, background: '#fee2e2', color: '#dc2626', width: 24, height: 24, borderRadius: '50%', border: '1px solid #fca5a5', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>✕</button>
                     
                     {/* Left: Media Grid */}
                     <div style={{ width: '240px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', background: 'var(--color-bg)', padding: '0.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', minHeight: '80px', maxHeight: '160px', overflowY: 'auto' }}>
                            {item.files.map((m, mIdx) => (
                              <div key={mIdx} style={{ width: '45px', height: '60px', borderRadius: '4px', overflow: 'hidden', background: '#000', flexShrink: 0, cursor: 'zoom-in' }} onClick={() => setZoomedImage(m.previewUrl)}>
                                  {m.file.type.startsWith('video/') ? (
                                    <video src={m.previewUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                                  ) : (
                                    <img src={m.previewUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  )}
                              </div>
                            ))}
                            {/* Add more files to THIS item */}
                            <label style={{ width: '45px', height: '60px', borderRadius: '4px', border: '1px dashed var(--color-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--color-text-muted)', background: 'var(--color-primary-50)' }}>
                              +
                              <input type="file" multiple accept="image/*,video/*" style={{ display: 'none' }} onChange={e => {
                                 if (e.target.files) handleAddMediaToItem(item.id, Array.from(e.target.files))
                                 e.target.value = ''
                              }} />
                            </label>
                        </div>
                        <select value={item.type} onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, type: e.target.value as PostType} : i))} className="form-input" style={{ width: '100%', padding: '0.3rem', fontSize: '11px' }}>
                           <option value="post">Post (Carrusel si hay varios)</option>
                           <option value="story">Story (Doble si hay varios)</option>
                           <option value="reel">Reel de IG</option>
                        </select>
                     </div>

                     {/* Right: Rules */}
                     <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: '300px' }}>

                       <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: '220px' }}>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase' }}>Días a publicar</label>
                            <div style={{ display: 'flex', gap: '0.2rem' }}>
                               {weekLabels.map((lbl, dIdx) => (
                                 <button type="button" key={dIdx} onClick={() => togglePatternDay(item.id, dIdx)} style={{
                                   flex: 1, padding: '0.3rem 0', borderRadius: '4px', border: item.patternDays.includes(dIdx) ? '1px solid var(--color-primary-dark)' : '1px solid var(--color-border)',
                                   background: item.patternDays.includes(dIdx) ? 'var(--color-primary-dark)' : 'var(--color-bg)',
                                   color: item.patternDays.includes(dIdx) ? 'white' : 'var(--color-text)', cursor: 'pointer', fontSize: '11px', fontWeight: 700
                                 }}>
                                   {lbl}
                                 </button>
                               ))}
                            </div>
                          </div>

                          <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase' }}>Iniciar el</label>
                            <input type="date" required value={item.patternStartDate} onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, patternStartDate: e.target.value} : i))} className="form-input" style={{ padding: '0.3rem', fontSize: '12px', width: '105px' }} />
                          </div>

                          <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase' }}>Hora</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <select
                                value={item.patternTime.split(':')[0] || '12'}
                                onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, patternTime: `${e.target.value}:${i.patternTime.split(':')[1] || '00'}`} : i))}
                                className="form-input" style={{ padding: '0.3rem', fontSize: '12px', width: '50px', background: 'var(--color-bg)' }}
                              >
                                {Array.from({length: 24}).map((_, i) => <option key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</option>)}
                              </select>
                              <span style={{ fontWeight: 800 }}>:</span>
                              <select
                                value={item.patternTime.split(':')[1] || '00'}
                                onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, patternTime: `${i.patternTime.split(':')[0] || '12'}:${e.target.value}`} : i))}
                                className="form-input" style={{ padding: '0.3rem', fontSize: '12px', width: '50px', background: 'var(--color-bg)' }}
                              >
                                <option value="00">00</option><option value="15">15</option><option value="30">30</option><option value="45">45</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase' }}>Duración</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                               <input type="number" min="1" max="52" required value={item.weeksToRun} onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, weeksToRun: parseInt(e.target.value)} : i))} className="form-input" style={{ padding: '0.3rem', fontSize: '12px', width: '50px', textAlign: 'center' }} />
                               <span style={{ fontSize: '11px', color: 'var(--color-text)' }}>semanas</span>
                            </div>
                          </div>
                       </div>

                       <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                         <div style={{ flex: 1 }}>
                             <textarea placeholder={`Agregá un texto para estas repeticiones...`} value={item.caption} onChange={e => setItems(prev => prev.map(i => i.id === item.id ? {...i, caption: e.target.value} : i))} className="form-input" style={{ padding: '0.5rem', fontSize: '12px', width: '100%', height: '50px', resize: 'vertical' }} />
                         </div>
                         <div style={{ width: '100px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <div style={{ padding: '0.4rem', background: 'var(--color-primary-50)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-primary-100)', textAlign: 'center' }}>
                               <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-primary)', display: 'block', lineHeight: 1 }}>{item.patternDays.length * item.weeksToRun}</span>
                               <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-primary-dark)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Generados</span>
                            </div>
                         </div>
                       </div>

                     </div>
                   </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Footer: Ultra Minimal */}
      {items.length > 0 && (
        <div style={{ 
           padding: '0.75rem 1.5rem', background: 'var(--color-bg)', 
           borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-text)' }}>Total: {calculateTotalPosts()} publicaciones creadas</span>
          </div>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Cancelar</button>
            <button type="button" onClick={handleSubmit} disabled={isSubmitting || calculateTotalPosts() === 0} className="btn btn-primary" style={{ padding: '0.5rem 1.5rem', fontSize: '0.85rem', fontWeight: 700 }}>
              {isSubmitting ? 'Programando...' : `Confirmar`}
            </button>
          </div>
        </div>
      )}

      {zoomedImage && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setZoomedImage(null)}>
           <img src={zoomedImage} style={{ maxWidth: '90%', maxHeight: '90%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }} />
           <button style={{ position: 'absolute', top: '1rem', right: '2rem', background: 'transparent', border: 'none', color: 'white', fontSize: '2rem', cursor: 'pointer' }}>&times;</button>
        </div>
      )}

    </div>
  )
}

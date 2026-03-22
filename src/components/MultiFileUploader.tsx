import React, { useState, useRef } from 'react'

interface MultiFileUploaderProps {
  onFilesSelect: (files: File[]) => void
}

export default function MultiFileUploader({ onFilesSelect }: MultiFileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelect(Array.from(e.dataTransfer.files))
    }
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      style={{
        border: `2px dashed ${isDragging ? 'var(--color-primary)' : 'var(--color-border)'}`,
        background: isDragging ? 'var(--color-primary-50)' : 'var(--color-bg)',
        padding: '3rem 1.5rem',
        borderRadius: 'var(--radius-lg)',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
    >
      <div style={{ fontSize: '3rem', marginBottom: '1rem', transform: isDragging ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.2s' }}>
        📸
      </div>
      <p style={{ margin: 0, fontWeight: 700, color: 'var(--color-primary-dark)', fontSize: '1.2rem' }}>
        Arrastrá varias imágenes o videos acá
      </p>
      <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--font-size-base)', color: 'var(--color-text-muted)' }}>
        o hacé clic para explorar tus archivos (Hasta 30 a la vez)
      </p>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files) onFilesSelect(Array.from(e.target.files))
        }}
      />
    </div>
  )
}

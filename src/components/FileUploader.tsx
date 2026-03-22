import React, { useState, useRef } from 'react'

interface FileUploaderProps {
  onFileSelect: (file: File) => void
  accepts: string
}

export default function FileUploader({ onFileSelect, accepts }: FileUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0])
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        border: `2px dashed ${isDragOver ? 'var(--color-primary)' : 'var(--color-border)'}`,
        borderRadius: 'var(--radius-md)',
        padding: '2.5rem 1.5rem',
        textAlign: 'center',
        backgroundColor: isDragOver ? 'var(--color-primary-50)' : 'var(--color-bg-input)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        type="file"
        ref={inputRef}
        onChange={handleChange}
        accept={accepts}
        style={{ display: 'none' }}
      />
      <div style={{ fontSize: '2.5rem', marginBottom: '1rem', transition: 'transform 0.2s ease', transform: isDragOver ? 'scale(1.1)' : 'scale(1)' }}>
        📁
      </div>
      <p style={{ fontWeight: 600, margin: 0, fontSize: 'var(--font-size-base)', color: 'var(--color-text)' }}>
        Arrastra un archivo o haz clic para subir
      </p>
      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
        Archivos soportados (Máx 100MB)
      </p>
    </div>
  )
}

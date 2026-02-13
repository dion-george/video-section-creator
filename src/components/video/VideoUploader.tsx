import { useCallback, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { useProjectStore } from '@/stores/project-store'
import { cn } from '@/lib/utils'

interface VideoUploaderProps {
  mode: 'full' | 'button'
}

export function VideoUploader({ mode }: VideoUploaderProps) {
  const addClip = useProjectStore((s) => s.addClip)
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validateAndAddFile = useCallback(
    async (file: File) => {
      setError(null)

      const ext = file.name.toLowerCase()
      const isWebM =
        file.type === 'video/webm' || ext.endsWith('.webm')
      if (isWebM) {
        setError('WebM not yet supported. Please convert to MP4.')
        return
      }

      const isValid =
        file.type === 'video/mp4' ||
        file.type === 'video/quicktime' ||
        ext.endsWith('.mp4') ||
        ext.endsWith('.mov')
      if (!isValid) {
        setError('Unsupported file format. Please use MP4 or MOV.')
        return
      }

      try {
        await addClip(file)
      } catch {
        setError('Failed to process video file.')
      }
    },
    [addClip]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer.files)
      files.forEach(validateAndAddFile)
    },
    [validateAndAddFile]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || [])
      files.forEach(validateAndAddFile)
      if (inputRef.current) inputRef.current.value = ''
    },
    [validateAndAddFile]
  )

  if (mode === 'button') {
    return (
      <>
        <button
          onClick={() => inputRef.current?.click()}
          className="flex items-center justify-center w-28 h-20 rounded-lg border-2 border-dashed border-border hover:border-muted-foreground transition-colors cursor-pointer"
        >
          <Upload className="h-5 w-5 text-muted-foreground" />
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".mp4,.mov,.webm"
          onChange={handleFileChange}
          className="hidden"
          multiple
        />
      </>
    )
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragEnter={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        'flex flex-col items-center justify-center h-full cursor-pointer transition-colors rounded-lg border-2 border-dashed m-4',
        isDragging
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-muted-foreground'
      )}
    >
      <Upload className="h-12 w-12 mb-4 text-muted-foreground" />
      <h2 className="text-xl font-semibold mb-2">Drop a video here</h2>
      <p className="text-sm text-muted-foreground">
        or click to browse (MP4, MOV)
      </p>
      {error && (
        <p className="text-sm text-destructive mt-4">{error}</p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".mp4,.mov,.webm"
        onChange={handleFileChange}
        className="hidden"
        multiple
      />
    </div>
  )
}

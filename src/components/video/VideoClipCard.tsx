import { X } from 'lucide-react'
import type { VideoClip } from '@/types'
import { cn } from '@/lib/utils'

interface VideoClipCardProps {
  clip: VideoClip
  isActive?: boolean
  onDelete: (clipId: string) => void
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function VideoClipCard({ clip, isActive, onDelete }: VideoClipCardProps) {
  return (
    <div
      className={cn(
        'relative group flex-shrink-0 w-28 rounded-lg overflow-hidden border transition-colors',
        isActive ? 'border-primary' : 'border-border hover:border-muted-foreground'
      )}
    >
      <div className="aspect-video bg-muted">
        {clip.thumbnailUrl && (
          <img
            src={clip.thumbnailUrl}
            alt={clip.fileName}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="px-2 py-1">
        <p className="text-xs truncate" title={clip.fileName}>
          {clip.fileName}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDuration(clip.duration)}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete(clip.id)
        }}
        className="absolute top-1 right-1 p-0.5 rounded-full bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  )
}

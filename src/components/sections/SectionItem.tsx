import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import type { Section } from '@/types'
import { formatTime } from '@/lib/utils/time'
import { cn } from '@/lib/utils'

interface SectionItemProps {
  section: Section
  isActive: boolean
  onEdit: (section: Section) => void
  onDelete: (sectionId: string) => void
  dragHandleProps?: Record<string, unknown>
}

export function SectionItem({
  section,
  isActive,
  onEdit,
  onDelete,
  dragHandleProps,
}: SectionItemProps) {
  return (
    <div
      className={cn(
        'group flex items-center gap-2 px-2 py-2 rounded-md transition-colors',
        isActive ? 'bg-white/5' : 'hover:bg-white/[0.02]'
      )}
    >
      <div {...dragHandleProps} className="cursor-grab text-muted-foreground">
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{section.title}</p>
        {section.subtitle && (
          <p className="text-xs text-muted-foreground truncate">
            {section.subtitle}
          </p>
        )}
      </div>

      <span className="text-xs text-muted-foreground tabular-nums flex-shrink-0">
        {formatTime(section.startTime)}
      </span>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(section)}
          className="p-1 rounded hover:bg-muted transition-colors"
        >
          <Pencil className="h-3 w-3 text-muted-foreground" />
        </button>
        <button
          onClick={() => onDelete(section.id)}
          className="p-1 rounded hover:bg-destructive/20 transition-colors"
        >
          <Trash2 className="h-3 w-3 text-muted-foreground" />
        </button>
      </div>
    </div>
  )
}

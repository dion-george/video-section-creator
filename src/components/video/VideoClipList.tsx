import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useProjectStore } from '@/stores/project-store'
import { VideoClipCard } from '@/components/video/VideoClipCard'
import { VideoUploader } from '@/components/video/VideoUploader'
import type { VideoClip } from '@/types'

function SortableClipCard({
  clip,
  onDelete,
}: {
  clip: VideoClip
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: clip.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <VideoClipCard clip={clip} onDelete={onDelete} />
    </div>
  )
}

export function VideoClipList() {
  const clips = useProjectStore((s) => s.project.clips)
  const reorderClips = useProjectStore((s) => s.reorderClips)
  const removeClip = useProjectStore((s) => s.removeClip)
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const fromIndex = clips.findIndex((c) => c.id === active.id)
    const toIndex = clips.findIndex((c) => c.id === over.id)
    if (fromIndex !== -1 && toIndex !== -1) {
      reorderClips(fromIndex, toIndex)
    }
  }

  const activeClip = activeId
    ? clips.find((c) => c.id === activeId)
    : null

  if (clips.length === 0) return null

  return (
    <div className="flex items-center gap-3 overflow-x-auto px-2 py-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={clips.map((c) => c.id)}
          strategy={horizontalListSortingStrategy}
        >
          {clips.map((clip) => (
            <SortableClipCard
              key={clip.id}
              clip={clip}
              onDelete={removeClip}
            />
          ))}
        </SortableContext>
        <DragOverlay>
          {activeClip ? (
            <VideoClipCard
              clip={activeClip}
              onDelete={() => {}}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
      <VideoUploader mode="button" />
    </div>
  )
}

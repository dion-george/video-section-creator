import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useProjectStore } from '@/stores/project-store'
import { SectionItem } from '@/components/sections/SectionItem'
import { SectionForm } from '@/components/sections/SectionForm'
import type { Section } from '@/types'

function SortableSectionItem({
  section,
  isActive,
  onEdit,
  onDelete,
}: {
  section: Section
  isActive: boolean
  onEdit: (s: Section) => void
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: section.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <SectionItem
        section={section}
        isActive={isActive}
        onEdit={onEdit}
        onDelete={onDelete}
        dragHandleProps={listeners}
      />
    </div>
  )
}

interface SectionPanelProps {
  activeIndex: number
}

export function SectionPanel({ activeIndex }: SectionPanelProps) {
  const sections = useProjectStore((s) => s.project.sections)
  const removeSection = useProjectStore((s) => s.removeSection)
  const reorderSections = useProjectStore((s) => s.reorderSections)

  const [formOpen, setFormOpen] = useState(false)
  const [editSection, setEditSection] = useState<Section | undefined>()
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')

  const handleAdd = () => {
    setFormMode('add')
    setEditSection(undefined)
    setFormOpen(true)
  }

  const handleEdit = (section: Section) => {
    setFormMode('edit')
    setEditSection(section)
    setFormOpen(true)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    reorderSections()
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Sections
        </h2>
        <Button variant="outline" size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4 mr-1" />
          Add Section
        </Button>
      </div>

      {sections.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          No sections yet. Add your first section to get started.
        </p>
      ) : (
        <ScrollArea className="flex-1">
          <DndContext
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1">
                {sections.map((section, index) => (
                  <SortableSectionItem
                    key={section.id}
                    section={section}
                    isActive={index === activeIndex}
                    onEdit={handleEdit}
                    onDelete={removeSection}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </ScrollArea>
      )}

      <SectionForm
        mode={formMode}
        section={editSection}
        open={formOpen}
        onOpenChange={setFormOpen}
      />
    </div>
  )
}

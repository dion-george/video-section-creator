import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useProjectStore } from '@/stores/project-store'
import { parseTime, formatTime } from '@/lib/utils/time'
import type { Section } from '@/types'

interface SectionFormProps {
  mode: 'add' | 'edit'
  section?: Section
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SectionForm({
  mode,
  section,
  open,
  onOpenChange,
}: SectionFormProps) {
  const addSection = useProjectStore((s) => s.addSection)
  const updateSection = useProjectStore((s) => s.updateSection)

  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [timeInput, setTimeInput] = useState('')
  const [timeError, setTimeError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      if (mode === 'edit' && section) {
        setTitle(section.title)
        setSubtitle(section.subtitle)
        setTimeInput(formatTime(section.startTime))
      } else {
        setTitle('')
        setSubtitle('')
        setTimeInput('')
      }
      setTimeError(null)
    }
  }, [open, mode, section])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim()) return

    const parsed = parseTime(timeInput)
    if (parsed === null) {
      setTimeError('Invalid time. Use mm:ss or seconds.')
      return
    }

    if (mode === 'add') {
      addSection(title.trim(), subtitle.trim(), parsed)
    } else if (section) {
      updateSection(section.id, {
        title: title.trim(),
        subtitle: subtitle.trim(),
        startTime: parsed,
      })
    }

    onOpenChange(false)
  }

  const parsedPreview = parseTime(timeInput)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === 'add' ? 'Add Section' : 'Edit Section'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Introduction"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subtitle">Subtitle (optional)</Label>
            <Input
              id="subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Opening thoughts"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="startTime">Start Time</Label>
            <Input
              id="startTime"
              value={timeInput}
              onChange={(e) => {
                setTimeInput(e.target.value)
                setTimeError(null)
              }}
              placeholder="mm:ss or seconds"
            />
            {timeError && (
              <p className="text-xs text-destructive">{timeError}</p>
            )}
            {parsedPreview !== null && !timeError && timeInput && (
              <p className="text-xs text-muted-foreground">
                Parsed: {formatTime(parsedPreview)} ({parsedPreview}s)
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!title.trim()}>
              {mode === 'add' ? 'Add Section' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

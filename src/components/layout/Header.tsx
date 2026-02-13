import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Film } from 'lucide-react'

interface HeaderProps {
  projectName: string
  onProjectNameChange: (name: string) => void
  onRender: () => void
  hasClips: boolean
}

export function Header({
  projectName,
  onProjectNameChange,
  onRender,
  hasClips,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-3">
      <Input
        value={projectName}
        onChange={(e) => onProjectNameChange(e.target.value)}
        className="w-64 bg-transparent border-none text-lg font-semibold focus-visible:ring-0 px-0"
        placeholder="Untitled Project"
      />
      <Button size="sm" onClick={onRender} disabled={!hasClips}>
        <Film className="h-4 w-4 mr-2" />
        Export Video
      </Button>
    </header>
  )
}

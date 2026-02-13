import { Upload } from 'lucide-react'

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
      <Upload className="h-12 w-12 mb-4" />
      <h2 className="text-xl font-semibold mb-2">No videos added</h2>
      <p className="text-sm">Drag and drop a video file to get started</p>
    </div>
  )
}

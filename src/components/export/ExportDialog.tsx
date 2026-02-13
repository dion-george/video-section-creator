import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { RenderProgress } from './RenderProgress'
import { Download, AlertCircle } from 'lucide-react'

interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isRendering: boolean
  progress: number
  phase: string
  etaMs: number | null
  resultBlob: Blob | null
  error: string | null
  outputWidth: number
  outputHeight: number
  onStart: () => void
  onCancel: () => void
  onDownload: () => void
  onReset: () => void
}

export function ExportDialog({
  open,
  onOpenChange,
  isRendering,
  progress,
  phase,
  etaMs,
  resultBlob,
  error,
  outputWidth,
  outputHeight,
  onStart,
  onCancel,
  onDownload,
  onReset,
}: ExportDialogProps) {
  const handleOpenChange = (newOpen: boolean) => {
    // Prevent closing during rendering
    if (isRendering && !newOpen) return
    // Clear stale results when opening so user always sees "Start Export"
    if (newOpen && resultBlob) {
      onReset()
    }
    onOpenChange(newOpen)
  }

  const fileSizeMB = resultBlob ? (resultBlob.size / (1024 * 1024)).toFixed(1) : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Video</DialogTitle>
          <DialogDescription>
            Output resolution: {outputWidth} x {outputHeight}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Ready state */}
          {!isRendering && !resultBlob && !error && (
            <Button onClick={onStart} className="w-full">
              Start Export
            </Button>
          )}

          {/* Rendering state */}
          {isRendering && (
            <>
              <RenderProgress progress={progress} phase={phase} etaMs={etaMs} />
              <Button variant="destructive" onClick={onCancel} className="w-full">
                Cancel
              </Button>
            </>
          )}

          {/* Complete state */}
          {resultBlob && !isRendering && (
            <>
              <div className="text-center text-sm text-muted-foreground">
                Export complete — {fileSizeMB} MB
              </div>
              <Button onClick={onDownload} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download MP4
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  onReset()
                  onOpenChange(false)
                }}
                className="w-full"
              >
                Close
              </Button>
            </>
          )}

          {/* Error state */}
          {error && !isRendering && (
            <>
              <div className="flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
              <Button onClick={onStart} className="w-full">
                Try Again
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

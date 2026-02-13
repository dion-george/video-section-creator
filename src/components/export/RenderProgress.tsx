import { Progress } from '@/components/ui/progress'
import { formatTime } from '@/lib/utils/time'

interface RenderProgressProps {
  progress: number
  phase: string
  etaMs: number | null
}

export function RenderProgress({ progress, phase, etaMs }: RenderProgressProps) {
  const etaText =
    etaMs !== null ? `Estimated ${formatTime(Math.ceil(etaMs / 1000))} remaining` : ''

  return (
    <div className="space-y-3">
      <Progress value={progress} className="h-2" />
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {phase} — {Math.round(progress)}%
        </span>
        {etaText && (
          <span className="text-muted-foreground">{etaText}</span>
        )}
      </div>
    </div>
  )
}

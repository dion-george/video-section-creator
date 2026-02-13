import { Play, Pause } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { formatTime } from '@/lib/utils/time'

interface PlaybackControlsProps {
  isPlaying: boolean
  currentTime: number
  totalDuration: number
  onPlay: () => void
  onPause: () => void
  onSeek: (time: number) => void
}

export function PlaybackControls({
  isPlaying,
  currentTime,
  totalDuration,
  onPlay,
  onPause,
  onSeek,
}: PlaybackControlsProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={isPlaying ? onPause : onPlay}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" />
        ) : (
          <Play className="h-4 w-4" />
        )}
      </Button>
      <Slider
        value={[currentTime]}
        min={0}
        max={totalDuration || 1}
        step={0.1}
        onValueChange={([v]) => onSeek(v)}
        className="flex-1"
      />
      <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
        {formatTime(currentTime)} / {formatTime(totalDuration)}
      </span>
    </div>
  )
}

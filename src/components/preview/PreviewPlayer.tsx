import { useRef, useState, useEffect } from 'react'
import { useProjectStore } from '@/stores/project-store'
import { useVideoPlayback } from '@/hooks/use-video-playback'
import { useActiveSectionIndex } from '@/hooks/use-sidebar-animation'
import { PlaybackControls } from '@/components/preview/PlaybackControls'
import { SidebarOverlay } from '@/components/preview/SidebarOverlay'

export function PreviewPlayer() {
  const clips = useProjectStore((s) => s.project.clips)
  const sections = useProjectStore((s) => s.project.sections)
  const clipFiles = useProjectStore((s) => s.clipFiles)

  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerHeight, setContainerHeight] = useState(400)

  const {
    isPlaying,
    currentTime,
    totalDuration,
    play,
    pause,
    seek,
  } = useVideoPlayback(videoRef, clips, clipFiles)

  const activeIndex = useActiveSectionIndex(sections, currentTime)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (clips.length === 0) return null

  return (
    <div className="flex flex-col h-full">
      <div
        ref={containerRef}
        className="flex-1 flex overflow-hidden"
      >
        {/* Video area - 75% */}
        <div className="flex-[3] bg-black flex items-center justify-center">
          <video
            ref={videoRef}
            className="max-w-full max-h-full"
            playsInline
          />
        </div>

        {/* Sidebar overlay - 25% */}
        <div className="flex-1" style={{ containerType: 'inline-size' }}>
          <SidebarOverlay
            sections={sections}
            activeIndex={activeIndex}
            height={containerHeight}
          />
        </div>
      </div>

      <PlaybackControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        totalDuration={totalDuration}
        onPlay={play}
        onPause={pause}
        onSeek={seek}
      />
    </div>
  )
}

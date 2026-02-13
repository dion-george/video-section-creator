import { useRef, useState, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { VideoUploader } from '@/components/video/VideoUploader'
import { VideoClipList } from '@/components/video/VideoClipList'
import { SectionPanel } from '@/components/sections/SectionPanel'
import { PreviewPlayer } from '@/components/preview/PreviewPlayer'
import { ExportDialog } from '@/components/export/ExportDialog'
import { useProjectStore } from '@/stores/project-store'
import { useProjectPersistence } from '@/hooks/use-project-persistence'
import { useVideoPlayback } from '@/hooks/use-video-playback'
import { useActiveSectionIndex } from '@/hooks/use-sidebar-animation'
import { useExport } from '@/hooks/use-export'

function App() {
  const { isLoaded } = useProjectPersistence()
  const projectName = useProjectStore((s) => s.project.name)
  const setProjectName = useProjectStore((s) => s.setProjectName)
  const clips = useProjectStore((s) => s.project.clips)
  const sections = useProjectStore((s) => s.project.sections)
  const clipFiles = useProjectStore((s) => s.clipFiles)

  const videoRef = useRef<HTMLVideoElement>(null)
  const { isPlaying, currentTime, play, pause, seek } = useVideoPlayback(videoRef, clips, clipFiles)
  const activeIndex = useActiveSectionIndex(sections, currentTime)

  const [exportDialogOpen, setExportDialogOpen] = useState(false)

  const {
    isRendering,
    progress,
    phase,
    etaMs,
    resultBlob,
    error,
    startExport,
    cancelExport,
    downloadResult,
    resetState,
  } = useExport()

  // Compute output dimensions for display
  const firstClip = clips[0]
  const outputWidth = firstClip ? Math.ceil(firstClip.width / 0.75) : 0
  const outputWidthEven = outputWidth % 2 === 0 ? outputWidth : outputWidth + 1
  const outputHeight = firstClip ? (firstClip.height % 2 === 0 ? firstClip.height : firstClip.height + 1) : 0

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      switch (e.code) {
        case 'Space':
          e.preventDefault()
          if (isPlaying) {
            pause()
          } else {
            play()
          }
          break
        case 'ArrowLeft':
          e.preventDefault()
          seek(currentTime - 5)
          break
        case 'ArrowRight':
          e.preventDefault()
          seek(currentTime + 5)
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, play, pause, seek, currentTime])

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-foreground">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen min-w-[1024px] bg-background text-foreground font-[Inter,sans-serif]">
      <Header
        projectName={projectName}
        onProjectNameChange={setProjectName}
        onRender={() => {
          resetState()
          setExportDialogOpen(true)
        }}
        hasClips={clips.length > 0}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Preview Player */}
        <div className="flex-1">
          {clips.length === 0 ? (
            <VideoUploader mode="full" />
          ) : (
            <PreviewPlayer />
          )}
        </div>

        {/* Section Panel */}
        <div className="w-80 border-l border-border p-4">
          <SectionPanel activeIndex={activeIndex} />
        </div>
      </div>

      {/* Video Clips Strip */}
      <div className="border-t border-border px-4 h-28">
        {clips.length > 0 ? (
          <VideoClipList />
        ) : (
          <div className="flex items-center h-full px-2">
            <p className="text-sm text-muted-foreground">Video Clips</p>
          </div>
        )}
      </div>

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        isRendering={isRendering}
        progress={progress}
        phase={phase}
        etaMs={etaMs}
        resultBlob={resultBlob}
        error={error}
        outputWidth={outputWidthEven}
        outputHeight={outputHeight}
        onStart={startExport}
        onCancel={cancelExport}
        onDownload={downloadResult}
        onReset={resetState}
      />
    </div>
  )
}

export default App

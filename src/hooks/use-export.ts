import { useState, useCallback, useRef } from 'react'
import { useProjectStore } from '@/stores/project-store'
import { RenderApi } from '@/lib/rendering/render-api'
import type { RenderConfig } from '@/lib/rendering/types'

interface ExportState {
  isRendering: boolean
  progress: number
  phase: string
  framesProcessed: number
  totalFramesEstimate: number
  elapsedMs: number
  resultBlob: Blob | null
  error: string | null
}

export function useExport() {
  const [state, setState] = useState<ExportState>({
    isRendering: false,
    progress: 0,
    phase: '',
    framesProcessed: 0,
    totalFramesEstimate: 0,
    elapsedMs: 0,
    resultBlob: null,
    error: null,
  })

  const renderApiRef = useRef<RenderApi | null>(null)

  const startExport = useCallback(async () => {
    // Read fresh state directly from store to avoid stale closures
    const { project: { clips, sections }, clipFiles } = useProjectStore.getState()
    if (clips.length === 0) return

    // Only pass sections within the actual timeline
    const totalDur = clips.reduce((sum, c) => sum + c.duration, 0)
    const validSections = sections.filter((s) => s.startTime < totalDur)

    setState({
      isRendering: true,
      progress: 0,
      phase: 'Preparing...',
      framesProcessed: 0,
      totalFramesEstimate: 0,
      elapsedMs: 0,
      resultBlob: null,
      error: null,
    })

    try {
      // Compute output dimensions from first clip
      const firstClip = clips[0]
      const videoAreaWidth = firstClip.width
      const outputWidth = Math.ceil(firstClip.width / 0.75)
      // Ensure even dimensions
      const outputWidthEven = outputWidth % 2 === 0 ? outputWidth : outputWidth + 1
      const outputHeightEven = firstClip.height % 2 === 0 ? firstClip.height : firstClip.height + 1
      const sidebarWidth = outputWidthEven - videoAreaWidth

      // Read all clip files into ArrayBuffers
      const renderClips = await Promise.all(
        clips.map(async (clip) => {
          const file = clipFiles.get(clip.id)
          if (!file) throw new Error(`File not found for clip: ${clip.fileName}`)
          const fileBuffer = await file.arrayBuffer()
          return {
            id: clip.id,
            fileName: clip.fileName,
            duration: clip.duration,
            width: clip.width,
            height: clip.height,
            fileBuffer,
          }
        })
      )

      // Resolve Inter font URL
      let fontUrl = ''
      try {
        const fontModule = await import('@fontsource/inter/files/inter-latin-600-normal.woff2')
        fontUrl = fontModule.default
      } catch {
        // Font may not be available as a direct import
      }

      const config: RenderConfig = {
        clips: renderClips,
        sections: validSections,
        outputWidth: outputWidthEven,
        outputHeight: outputHeightEven,
        videoAreaWidth,
        sidebarWidth,
        fontUrl,
      }

      const api = new RenderApi()
      renderApiRef.current = api

      api.start(config, {
        onProgress: (phase, percent, framesProcessed, totalFramesEstimate, elapsedMs) => {
          setState((prev) => ({
            ...prev,
            phase,
            progress: percent,
            framesProcessed,
            totalFramesEstimate,
            elapsedMs,
          }))
        },
        onComplete: (buffer) => {
          const blob = new Blob([buffer], { type: 'video/mp4' })
          setState((prev) => ({
            ...prev,
            isRendering: false,
            progress: 100,
            phase: 'Complete',
            resultBlob: blob,
          }))
          renderApiRef.current = null
        },
        onError: (_stage, message) => {
          setState((prev) => ({
            ...prev,
            isRendering: false,
            error: message,
          }))
          renderApiRef.current = null
        },
      })
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isRendering: false,
        error: err instanceof Error ? err.message : String(err),
      }))
    }
  }, [])

  const cancelExport = useCallback(() => {
    renderApiRef.current?.cancel()
    renderApiRef.current = null
    setState({
      isRendering: false,
      progress: 0,
      phase: '',
      framesProcessed: 0,
      totalFramesEstimate: 0,
      elapsedMs: 0,
      resultBlob: null,
      error: null,
    })
  }, [])

  const downloadResult = useCallback(() => {
    if (!state.resultBlob) return
    const url = URL.createObjectURL(state.resultBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'export.mp4'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [state.resultBlob])

  const resetState = useCallback(() => {
    setState({
      isRendering: false,
      progress: 0,
      phase: '',
      framesProcessed: 0,
      totalFramesEstimate: 0,
      elapsedMs: 0,
      resultBlob: null,
      error: null,
    })
  }, [])

  // Compute ETA
  let etaMs: number | null = null
  if (state.isRendering && state.progress > 5 && state.elapsedMs > 0) {
    etaMs = (state.elapsedMs / state.progress) * (100 - state.progress)
  }

  return {
    ...state,
    etaMs,
    startExport,
    cancelExport,
    downloadResult,
    resetState,
  }
}

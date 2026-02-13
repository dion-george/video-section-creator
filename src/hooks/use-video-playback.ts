import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import type { VideoClip } from '@/types'

interface PlaybackState {
  isPlaying: boolean
  currentTime: number
  totalDuration: number
  currentClipIndex: number
  play: () => void
  pause: () => void
  seek: (globalTime: number) => void
}

export function useVideoPlayback(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  clips: VideoClip[],
  clipFiles: Map<string, File>
): PlaybackState {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [currentClipIndex, setCurrentClipIndex] = useState(0)
  const rafId = useRef<number>(0)
  const blobUrls = useRef<Map<string, string>>(new Map())

  const clipBoundaries = useMemo(() => {
    const boundaries = [0]
    for (const clip of clips) {
      boundaries.push(boundaries[boundaries.length - 1] + clip.duration)
    }
    return boundaries
  }, [clips])

  const totalDuration = clipBoundaries[clipBoundaries.length - 1] || 0

  const getBlobUrl = useCallback(
    (clipId: string): string | null => {
      if (blobUrls.current.has(clipId)) {
        return blobUrls.current.get(clipId)!
      }
      const file = clipFiles.get(clipId)
      if (!file) return null
      const url = URL.createObjectURL(file)
      blobUrls.current.set(clipId, url)
      return url
    },
    [clipFiles]
  )

  const loadClip = useCallback(
    (index: number, localTime = 0): Promise<void> => {
      return new Promise((resolve, reject) => {
        const video = videoRef.current
        if (!video || !clips[index]) {
          reject(new Error('No video element or clip'))
          return
        }

        const url = getBlobUrl(clips[index].id)
        if (!url) {
          reject(new Error('No blob URL'))
          return
        }

        if (video.src === url) {
          video.currentTime = localTime
          resolve()
          return
        }

        const onLoaded = () => {
          video.removeEventListener('loadeddata', onLoaded)
          video.removeEventListener('error', onError)
          video.currentTime = localTime
          resolve()
        }
        const onError = () => {
          video.removeEventListener('loadeddata', onLoaded)
          video.removeEventListener('error', onError)
          reject(new Error('Failed to load clip'))
        }

        video.addEventListener('loadeddata', onLoaded)
        video.addEventListener('error', onError)
        video.src = url
        video.load()
      })
    },
    [videoRef, clips, getBlobUrl]
  )

  // rAF loop to update currentTime
  const startTimeLoop = useCallback(() => {
    const update = () => {
      const video = videoRef.current
      if (video && !video.paused) {
        const globalTime =
          clipBoundaries[currentClipIndex] + video.currentTime
        setCurrentTime(globalTime)
      }
      rafId.current = requestAnimationFrame(update)
    }
    rafId.current = requestAnimationFrame(update)
  }, [videoRef, clipBoundaries, currentClipIndex])

  const stopTimeLoop = useCallback(() => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current)
      rafId.current = 0
    }
  }, [])

  // Handle clip end - advance to next
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleEnded = async () => {
      const nextIndex = currentClipIndex + 1
      if (nextIndex < clips.length) {
        setCurrentClipIndex(nextIndex)
        await loadClip(nextIndex, 0)
        video.play()
      } else {
        setIsPlaying(false)
        stopTimeLoop()
      }
    }

    video.addEventListener('ended', handleEnded)
    return () => video.removeEventListener('ended', handleEnded)
  }, [videoRef, currentClipIndex, clips.length, loadClip, stopTimeLoop])

  // Load first clip when clips change (or clear video when all removed)
  useEffect(() => {
    if (clips.length > 0 && videoRef.current) {
      setCurrentClipIndex(0)
      setCurrentTime(0)
      loadClip(0, 0).catch(() => {})
    } else if (clips.length === 0 && videoRef.current) {
      // All clips removed — clear the video element
      videoRef.current.removeAttribute('src')
      videoRef.current.load()
      setCurrentClipIndex(0)
      setCurrentTime(0)
    }
  }, [clips]) // eslint-disable-line react-hooks/exhaustive-deps

  // Revoke blob URLs for clips that no longer exist
  useEffect(() => {
    const currentClipIds = new Set(clips.map((c) => c.id))
    for (const [clipId, url] of blobUrls.current) {
      if (!currentClipIds.has(clipId)) {
        URL.revokeObjectURL(url)
        blobUrls.current.delete(clipId)
      }
    }
  }, [clips])

  // Cleanup all blob URLs on unmount
  useEffect(() => {
    return () => {
      blobUrls.current.forEach((url) => URL.revokeObjectURL(url))
      blobUrls.current.clear()
      stopTimeLoop()
    }
  }, [stopTimeLoop])

  const play = useCallback(async () => {
    const video = videoRef.current
    if (!video || clips.length === 0) return
    try {
      await video.play()
      setIsPlaying(true)
      startTimeLoop()
    } catch {
      // play() can fail if user hasn't interacted yet
    }
  }, [videoRef, clips.length, startTimeLoop])

  const pause = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.pause()
    setIsPlaying(false)
    stopTimeLoop()
  }, [videoRef, stopTimeLoop])

  const seek = useCallback(
    async (globalTime: number) => {
      const clamped = Math.max(0, Math.min(globalTime, totalDuration))

      // Find which clip this time falls in
      let targetIndex = 0
      for (let i = 0; i < clipBoundaries.length - 1; i++) {
        if (clamped >= clipBoundaries[i] && clamped < clipBoundaries[i + 1]) {
          targetIndex = i
          break
        }
        if (i === clipBoundaries.length - 2) {
          targetIndex = i
        }
      }

      const localTime = clamped - clipBoundaries[targetIndex]
      const wasPlaying = isPlaying

      if (targetIndex !== currentClipIndex) {
        setCurrentClipIndex(targetIndex)
        await loadClip(targetIndex, localTime)
        if (wasPlaying) {
          videoRef.current?.play()
        }
      } else {
        const video = videoRef.current
        if (video) {
          video.currentTime = localTime
        }
      }

      setCurrentTime(clamped)
    },
    [
      totalDuration,
      clipBoundaries,
      isPlaying,
      currentClipIndex,
      loadClip,
      videoRef,
    ]
  )

  return {
    isPlaying,
    currentTime,
    totalDuration,
    currentClipIndex,
    play,
    pause,
    seek,
  }
}

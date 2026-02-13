export async function extractVideoMetadata(
  file: File
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    const url = URL.createObjectURL(file)
    video.src = url

    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
      })
      URL.revokeObjectURL(url)
      video.remove()
    }

    video.onerror = () => {
      URL.revokeObjectURL(url)
      video.remove()
      reject(new Error('Failed to load video metadata'))
    }
  })
}

export async function extractThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'auto'
    const url = URL.createObjectURL(file)
    video.src = url
    video.muted = true

    video.onloadedmetadata = () => {
      video.currentTime = 0.1
    }

    video.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        video.remove()
        reject(new Error('Failed to get canvas context'))
        return
      }
      ctx.drawImage(video, 0, 0)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.7)
      URL.revokeObjectURL(url)
      video.remove()
      resolve(dataUrl)
    }

    video.onerror = () => {
      URL.revokeObjectURL(url)
      video.remove()
      reject(new Error('Failed to load video for thumbnail'))
    }
  })
}

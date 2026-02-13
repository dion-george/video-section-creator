import type { RenderConfig, WorkerInMessage, WorkerOutMessage } from './types'

interface RenderCallbacks {
  onProgress: (phase: string, percent: number, framesProcessed: number, totalFramesEstimate: number, elapsedMs: number) => void
  onComplete: (buffer: ArrayBuffer) => void
  onError: (stage: string, message: string) => void
}

export class RenderApi {
  private worker: Worker | null = null

  start(config: RenderConfig, callbacks: RenderCallbacks): void {
    this.worker = new Worker(
      new URL('./render-worker.ts', import.meta.url),
      { type: 'module' }
    )

    this.worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
      const msg = e.data

      switch (msg.type) {
        case 'progress':
          callbacks.onProgress(
            msg.phase,
            msg.percent,
            msg.framesProcessed,
            msg.totalFramesEstimate,
            msg.elapsedMs
          )
          break
        case 'complete':
          callbacks.onComplete(msg.buffer)
          this.cleanup()
          break
        case 'error':
          callbacks.onError(msg.stage, msg.message)
          this.cleanup()
          break
      }
    }

    this.worker.onerror = (err) => {
      callbacks.onError('worker', err.message || 'Unknown worker error')
      this.cleanup()
    }

    // Transfer ArrayBuffers to worker
    const transferables = config.clips.map((c) => c.fileBuffer)
    const startMsg: WorkerInMessage = { type: 'start', config }
    this.worker.postMessage(startMsg, transferables)
  }

  cancel(): void {
    if (this.worker) {
      const cancelMsg: WorkerInMessage = { type: 'cancel' }
      this.worker.postMessage(cancelMsg)
      // Give a moment for cleanup, then terminate
      setTimeout(() => {
        this.cleanup()
      }, 100)
    }
  }

  private cleanup(): void {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
  }
}

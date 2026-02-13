const MAX_QUEUE_SIZE = 3

export class VideoDecoderWrapper {
  private decoder: VideoDecoder
  private frameQueue: VideoFrame[] = []
  private waitingResolve: ((frame: VideoFrame | null) => void) | null = null
  private flushed = false
  private error: DOMException | null = null

  constructor(config: VideoDecoderConfig) {
    this.decoder = new VideoDecoder({
      output: (frame: VideoFrame) => {
        if (this.waitingResolve) {
          const resolve = this.waitingResolve
          this.waitingResolve = null
          resolve(frame)
        } else {
          this.frameQueue.push(frame)
        }
      },
      error: (err: DOMException) => {
        this.error = err
        // Resolve any waiting consumer so it doesn't hang
        if (this.waitingResolve) {
          this.waitingResolve(null)
          this.waitingResolve = null
        }
      },
    })
    this.decoder.configure(config)
  }

  decode(chunk: EncodedVideoChunk): void {
    if (this.decoder.state !== 'configured') {
      throw this.error ?? new Error('VideoDecoder is not in configured state')
    }
    this.decoder.decode(chunk)
  }

  async getNextFrame(): Promise<VideoFrame | null> {
    if (this.frameQueue.length > 0) {
      return this.frameQueue.shift()!
    }

    if (this.flushed) {
      return null
    }

    return new Promise((resolve) => {
      this.waitingResolve = resolve
    })
  }

  get queueSize(): number {
    return this.frameQueue.length
  }

  get decodeQueueSize(): number {
    if (this.decoder.state !== 'configured') return 0
    return this.decoder.decodeQueueSize
  }

  get isFull(): boolean {
    return this.frameQueue.length >= MAX_QUEUE_SIZE
  }

  async flush(): Promise<void> {
    if (this.decoder.state !== 'configured') {
      this.flushed = true
      if (this.waitingResolve) {
        this.waitingResolve(null)
        this.waitingResolve = null
      }
      return
    }
    await this.decoder.flush()
    this.flushed = true
    if (this.waitingResolve) {
      this.waitingResolve(null)
      this.waitingResolve = null
    }
  }

  close(): void {
    this.flushed = true
    if (this.waitingResolve) {
      this.waitingResolve(null)
      this.waitingResolve = null
    }
    // Close any remaining frames
    for (const frame of this.frameQueue) {
      frame.close()
    }
    this.frameQueue = []
    try {
      this.decoder.close()
    } catch {
      // may already be closed
    }
  }
}

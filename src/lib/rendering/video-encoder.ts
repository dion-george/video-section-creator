export class VideoEncoderWrapper {
  private encoder: VideoEncoder
  private onChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void
  private frameCount = 0
  private keyFrameInterval: number
  private error: DOMException | null = null

  constructor(
    config: VideoEncoderConfig,
    onChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void,
    keyFrameIntervalFrames = 60
  ) {
    this.onChunk = onChunk
    this.keyFrameInterval = keyFrameIntervalFrames

    this.encoder = new VideoEncoder({
      output: (chunk, meta) => {
        this.onChunk(chunk, meta ?? undefined)
      },
      error: (err: DOMException) => {
        this.error = err
      },
    })

    this.encoder.configure({
      ...config,
      hardwareAcceleration: 'prefer-software',
    })
  }

  encode(frame: VideoFrame): void {
    if (this.encoder.state !== 'configured') {
      frame.close()
      throw this.error ?? new Error('VideoEncoder is not in configured state')
    }
    const keyFrame = this.frameCount % this.keyFrameInterval === 0
    this.encoder.encode(frame, { keyFrame })
    frame.close()
    this.frameCount++
  }

  get encodeQueueSize(): number {
    if (this.encoder.state !== 'configured') return 0
    return this.encoder.encodeQueueSize
  }

  async flush(): Promise<void> {
    if (this.encoder.state !== 'configured') {
      throw this.error ?? new Error('VideoEncoder is not in configured state')
    }
    await this.encoder.flush()
  }

  close(): void {
    try {
      this.encoder.close()
    } catch {
      // may already be closed
    }
  }
}

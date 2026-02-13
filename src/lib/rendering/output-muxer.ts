import { Muxer, ArrayBufferTarget } from 'mp4-muxer'

interface MuxerConfig {
  width: number
  height: number
  fps: number
  hasAudio: boolean
  audioSampleRate?: number
  audioChannelCount?: number
}

export class OutputMuxer {
  private muxer: Muxer<ArrayBufferTarget>
  private target: ArrayBufferTarget
  private hasAudio: boolean

  constructor(config: MuxerConfig) {
    this.hasAudio = config.hasAudio
    this.target = new ArrayBufferTarget()

    this.muxer = new Muxer({
      target: this.target,
      video: {
        codec: 'avc',
        width: config.width,
        height: config.height,
      },
      audio: config.hasAudio
        ? {
            codec: 'aac',
            sampleRate: config.audioSampleRate ?? 44100,
            numberOfChannels: config.audioChannelCount ?? 2,
          }
        : undefined,
      firstTimestampBehavior: 'offset',
      fastStart: 'in-memory',
    })
  }

  addVideoChunk(
    chunk: EncodedVideoChunk,
    meta?: EncodedVideoChunkMetadata
  ): void {
    this.muxer.addVideoChunk(chunk, meta)
  }

  addAudioChunk(
    chunk: EncodedAudioChunk,
    meta?: EncodedAudioChunkMetadata
  ): void {
    if (this.hasAudio) {
      this.muxer.addAudioChunk(chunk, meta)
    }
  }

  finalize(): ArrayBuffer {
    this.muxer.finalize()
    return this.target.buffer
  }
}

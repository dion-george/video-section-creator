import type { MP4Sample } from 'mp4box'
import type { RenderConfig } from './types'
import { MP4Demuxer, type TrackConfig } from './demuxer'
import { VideoDecoderWrapper } from './video-decoder'
import { FrameCompositor } from './frame-compositor'
import { VideoEncoderWrapper } from './video-encoder'
import { OutputMuxer } from './output-muxer'

const MAX_PENDING_VIDEO_SAMPLES = 200
const MAX_DECODER_QUEUE_SIZE = 5
const MAX_ENCODER_QUEUE_SIZE = 5

interface ProgressCallback {
  (phase: string, percent: number, framesProcessed: number, totalFramesEstimate: number, elapsedMs: number): void
}

export class PipelineController {
  private config: RenderConfig
  private onProgress: ProgressCallback
  private cancelled = false

  constructor(config: RenderConfig, onProgress: ProgressCallback) {
    this.config = config
    this.onProgress = onProgress
  }

  cancel(): void {
    this.cancelled = true
  }

  async run(): Promise<ArrayBuffer> {
    const { clips, sections, outputWidth, outputHeight, videoAreaWidth, sidebarWidth, fontUrl } =
      this.config

    // Initialize compositor
    const compositor = new FrameCompositor({
      outputWidth,
      outputHeight,
      videoAreaWidth,
      sidebarWidth,
      sections,
      totalDuration: clips.reduce((sum, c) => sum + c.duration, 0),
      fontUrl,
    })
    await compositor.init()

    // We'll determine audio config from the first clip that has audio
    let muxerCreated = false
    let muxer: OutputMuxer | null = null
    let hasAudio = false
    let audioSampleRate = 44100
    let audioChannelCount = 2

    // Estimate total frames across all clips (assume 30fps as default)
    const totalFramesEstimate = clips.reduce((sum, c) => sum + Math.ceil(c.duration * 30), 0)
    let totalFramesProcessed = 0
    let cumulativeTimestampOffsetUs = 0

    const startTime = performance.now()

    for (let clipIndex = 0; clipIndex < clips.length; clipIndex++) {
      if (this.cancelled) throw new Error('Cancelled')

      const clip = clips[clipIndex]
      const phase = clips.length > 1 ? `Processing clip ${clipIndex + 1} of ${clips.length}` : 'Rendering'

      // Demux this clip
      const demuxer = new MP4Demuxer(clip.fileBuffer)
      const { videoTrack, audioTrack } = await demuxer.initialize()

      // Create muxer on first clip (determines output format)
      if (!muxerCreated) {
        if (audioTrack) {
          audioSampleRate = audioTrack.sampleRate ?? 44100
          audioChannelCount = audioTrack.channelCount ?? 2

          // Audio passthrough: only supported for AAC (mp4a) since that's what mp4-muxer outputs
          hasAudio = audioTrack.codec.startsWith('mp4a')
        }

        // Compute fps from first clip
        const fps = videoTrack.nbSamples / clip.duration || 30

        muxer = new OutputMuxer({
          width: outputWidth,
          height: outputHeight,
          fps,
          hasAudio,
          audioSampleRate,
          audioChannelCount,
        })
        muxerCreated = true
      }

      // Process this clip
      await this.processClip(
        demuxer,
        videoTrack,
        audioTrack,
        compositor,
        muxer!,
        hasAudio,
        cumulativeTimestampOffsetUs,
        clip.duration,
        phase,
        totalFramesEstimate,
        () => totalFramesProcessed,
        (n) => { totalFramesProcessed = n },
        startTime
      )

      cumulativeTimestampOffsetUs += Math.round(clip.duration * 1e6)
    }

    if (this.cancelled) throw new Error('Cancelled')

    // Finalize
    this.onProgress(
      'Finalizing',
      99,
      totalFramesProcessed,
      totalFramesEstimate,
      performance.now() - startTime
    )

    const buffer = muxer!.finalize()
    return buffer
  }

  private async processClip(
    demuxer: MP4Demuxer,
    videoTrack: TrackConfig,
    audioTrack: TrackConfig | null,
    compositor: FrameCompositor,
    muxer: OutputMuxer,
    hasAudio: boolean,
    timestampOffsetUs: number,
    clipDuration: number,
    phase: string,
    totalFramesEstimate: number,
    getFramesProcessed: () => number,
    setFramesProcessed: (n: number) => void,
    startTime: number
  ): Promise<void> {
    const pendingVideoSamples: EncodedVideoChunk[] = []
    const pendingAudioSamples: EncodedAudioChunk[] = []
    let demuxerStopped = false
    let demuxingComplete = false

    // Video decoder
    const decoder = new VideoDecoderWrapper({
      codec: videoTrack.codec,
      codedWidth: videoTrack.width,
      codedHeight: videoTrack.height,
      description: videoTrack.codecDescription.length > 0 ? videoTrack.codecDescription : undefined,
    })

    // Video encoder
    const encoder = new VideoEncoderWrapper(
      {
        codec: 'avc1.640028',
        width: this.config.outputWidth,
        height: this.config.outputHeight,
        bitrate: 8_000_000,
        framerate: clipDuration > 0 ? videoTrack.nbSamples / clipDuration : 30,
      },
      (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta)
      },
      60 // keyframe every ~2s at 30fps
    )

    // Set up sample callbacks
    demuxer.setVideoSampleCallback((samples: MP4Sample[]) => {
      for (const sample of samples) {
        const timestampUs = Math.round((1e6 * sample.cts) / videoTrack.timescale) + timestampOffsetUs
        const durationUs = Math.round((1e6 * sample.duration) / videoTrack.timescale)
        const chunk = new EncodedVideoChunk({
          type: sample.is_sync ? 'key' : 'delta',
          timestamp: timestampUs,
          duration: durationUs,
          data: sample.data,
        })
        pendingVideoSamples.push(chunk)
      }
    })

    demuxer.setAudioSampleCallback((samples: MP4Sample[]) => {
      if (!audioTrack) return
      for (const sample of samples) {
        const timestampUs = Math.round((1e6 * sample.cts) / audioTrack.timescale) + timestampOffsetUs
        const durationUs = Math.round((1e6 * sample.duration) / audioTrack.timescale)
        const chunk = new EncodedAudioChunk({
          type: sample.is_sync ? 'key' : 'delta',
          timestamp: timestampUs,
          duration: durationUs,
          data: sample.data,
        })
        pendingAudioSamples.push(chunk)
      }
    })

    // Start demuxing
    demuxer.start()
    demuxingComplete = true

    // Process all samples
    while (pendingVideoSamples.length > 0 || !demuxingComplete) {
      if (this.cancelled) {
        decoder.close()
        encoder.close()
        throw new Error('Cancelled')
      }

      // Backpressure: pause demuxer if queues are too full
      if (!demuxerStopped && pendingVideoSamples.length > MAX_PENDING_VIDEO_SAMPLES) {
        demuxer.stop()
        demuxerStopped = true
      }

      if (demuxerStopped && pendingVideoSamples.length <= MAX_PENDING_VIDEO_SAMPLES / 2) {
        demuxer.start()
        demuxerStopped = false
      }

      // Audio passthrough: feed encoded audio samples directly to muxer (no decode/re-encode)
      while (pendingAudioSamples.length > 0 && hasAudio) {
        muxer.addAudioChunk(pendingAudioSamples.shift()!)
      }

      // Feed video samples to decoder (respecting backpressure)
      while (
        pendingVideoSamples.length > 0 &&
        decoder.decodeQueueSize <= MAX_DECODER_QUEUE_SIZE &&
        !decoder.isFull
      ) {
        decoder.decode(pendingVideoSamples.shift()!)
      }

      // Pull decoded frames, composite, and encode
      while (decoder.queueSize > 0) {
        const frame = await decoder.getNextFrame()
        if (!frame) break

        // Wait for encoder backpressure
        while (encoder.encodeQueueSize >= MAX_ENCODER_QUEUE_SIZE) {
          await sleep(1)
        }

        const compositedFrame = compositor.composite(frame, frame.timestamp)
        frame.close()

        encoder.encode(compositedFrame)
        // compositedFrame is closed inside encoder.encode

        const processed = getFramesProcessed() + 1
        setFramesProcessed(processed)

        // Report progress periodically
        if (processed % 10 === 0) {
          const elapsed = performance.now() - startTime
          const percent = Math.min(98, (processed / totalFramesEstimate) * 100)
          this.onProgress(phase, percent, processed, totalFramesEstimate, elapsed)
        }
      }

      // If no pending samples and demuxing complete, try to get remaining frames
      if (pendingVideoSamples.length === 0 && demuxingComplete) {
        break
      }

      // Yield to event loop
      await sleep(0)
    }

    // Flush any remaining audio samples to muxer
    while (pendingAudioSamples.length > 0 && hasAudio) {
      muxer.addAudioChunk(pendingAudioSamples.shift()!)
    }

    // Flush decoder to get remaining frames
    await decoder.flush()

    // Process any remaining decoded frames
    let frame = await decoder.getNextFrame()
    while (frame) {
      if (this.cancelled) {
        frame.close()
        decoder.close()
        encoder.close()
        throw new Error('Cancelled')
      }

      while (encoder.encodeQueueSize >= MAX_ENCODER_QUEUE_SIZE) {
        await sleep(1)
      }

      const compositedFrame = compositor.composite(frame, frame.timestamp)
      frame.close()
      encoder.encode(compositedFrame)

      const processed = getFramesProcessed() + 1
      setFramesProcessed(processed)

      frame = await decoder.getNextFrame()
    }

    // Flush encoder
    await encoder.flush()

    // Cleanup
    decoder.close()
    encoder.close()
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

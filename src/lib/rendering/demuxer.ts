import MP4Box, { type MP4Info, type MP4Sample, DataStream } from 'mp4box'

const CHUNK_SIZE = 512 * 1024 // 512KB

export interface TrackConfig {
  id: number
  codec: string
  width?: number
  height?: number
  timescale: number
  nbSamples: number
  channelCount?: number
  sampleRate?: number
  codecDescription: Uint8Array
}

export class MP4Demuxer {
  private file: ReturnType<typeof MP4Box.createFile>
  private buffer: ArrayBuffer
  private offset = 0
  private videoSampleCallback: ((samples: MP4Sample[]) => void) | null = null
  private audioSampleCallback: ((samples: MP4Sample[]) => void) | null = null
  private readyResolve: ((info: { videoTrack: TrackConfig; audioTrack: TrackConfig | null }) => void) | null = null
  private readyReject: ((error: Error) => void) | null = null

  constructor(buffer: ArrayBuffer) {
    this.buffer = buffer
    this.file = MP4Box.createFile()
  }

  async initialize(): Promise<{ videoTrack: TrackConfig; audioTrack: TrackConfig | null }> {
    return new Promise((resolve, reject) => {
      this.readyResolve = resolve
      this.readyReject = reject

      this.file.onReady = (info: MP4Info) => {
        try {
          const result = this.handleReady(info)
          this.readyResolve?.(result)
        } catch (err) {
          this.readyReject?.(err instanceof Error ? err : new Error(String(err)))
        }
      }

      this.file.onError = (error: string) => {
        this.readyReject?.(new Error(error))
      }

      // Feed initial data to parse moov box
      this.feedData()
    })
  }

  private feedData(): void {
    while (this.offset < this.buffer.byteLength) {
      const end = Math.min(this.offset + CHUNK_SIZE, this.buffer.byteLength)
      const chunk = this.buffer.slice(this.offset, end)
      ;(chunk as ArrayBuffer & { fileStart: number }).fileStart = this.offset
      this.file.appendBuffer(chunk)
      this.offset = end

      if (this.readyResolve) {
        // Still waiting for onReady, keep feeding
        continue
      }
      break
    }
  }

  private handleReady(info: MP4Info): { videoTrack: TrackConfig; audioTrack: TrackConfig | null } {
    const vt = info.videoTracks[0]
    if (!vt) throw new Error('No video track found')

    const videoTrack: TrackConfig = {
      id: vt.id,
      codec: vt.codec,
      width: vt.width,
      height: vt.height,
      timescale: vt.timescale,
      nbSamples: vt.nb_samples,
      codecDescription: this.extractCodecDescription(vt.id, 'video'),
    }

    let audioTrack: TrackConfig | null = null
    const at = info.audioTracks[0]
    if (at) {
      audioTrack = {
        id: at.id,
        codec: at.codec,
        timescale: at.timescale,
        nbSamples: at.nb_samples,
        channelCount: at.channel_count,
        sampleRate: at.sample_rate,
        codecDescription: this.extractCodecDescription(at.id, 'audio'),
      }
    }

    // Set up sample extraction
    this.file.onSamples = (trackId: number, _user: unknown, samples: MP4Sample[]) => {
      if (trackId === videoTrack.id) {
        this.videoSampleCallback?.(samples)
      } else if (audioTrack && trackId === audioTrack.id) {
        this.audioSampleCallback?.(samples)
      }
    }

    this.file.setExtractionOptions(videoTrack.id, undefined, { nbSamples: 50 })
    if (audioTrack) {
      this.file.setExtractionOptions(audioTrack.id, undefined, { nbSamples: 50 })
    }

    return { videoTrack, audioTrack }
  }

  private extractCodecDescription(trackId: number, type: 'video' | 'audio'): Uint8Array {
    const track = this.file.getTrackById(trackId)
    const entry = track.mdia.minf.stbl.stsd.entries[0]

    let box: { write(stream: InstanceType<typeof DataStream>): void } | undefined
    if (type === 'video') {
      box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C
    } else {
      box = entry.esds
    }

    if (!box) {
      return new Uint8Array(0)
    }

    const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN)
    box.write(stream)
    // Skip the 8-byte box header (size + type) to get the raw codec description
    return new Uint8Array(stream.buffer, 8)
  }

  setVideoSampleCallback(cb: (samples: MP4Sample[]) => void): void {
    this.videoSampleCallback = cb
  }

  setAudioSampleCallback(cb: (samples: MP4Sample[]) => void): void {
    this.audioSampleCallback = cb
  }

  start(): void {
    this.file.start()
    // Continue feeding remaining data
    this.feedData()
    this.file.flush()
  }

  stop(): void {
    this.file.stop()
  }

  flush(): void {
    this.file.flush()
  }
}

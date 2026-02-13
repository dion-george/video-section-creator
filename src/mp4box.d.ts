declare module 'mp4box' {
  interface MP4File {
    onReady: ((info: MP4Info) => void) | null
    onSamples: ((trackId: number, user: unknown, samples: MP4Sample[]) => void) | null
    onError: ((error: string) => void) | null
    appendBuffer(buffer: ArrayBuffer & { fileStart?: number }): number
    start(): void
    stop(): void
    flush(): void
    setExtractionOptions(trackId: number, user?: unknown, options?: { nbSamples?: number }): void
    getTrackById(trackId: number): MP4Track
  }

  interface MP4Info {
    duration: number
    timescale: number
    isFragmented: boolean
    brands: string[]
    videoTracks: MP4VideoTrack[]
    audioTracks: MP4AudioTrack[]
  }

  interface MP4VideoTrack {
    id: number
    codec: string
    width: number
    height: number
    timescale: number
    duration: number
    nb_samples: number
  }

  interface MP4AudioTrack {
    id: number
    codec: string
    timescale: number
    duration: number
    nb_samples: number
    channel_count: number
    sample_rate: number
  }

  interface MP4Sample {
    number: number
    track_id: number
    timescale: number
    cts: number
    dts: number
    duration: number
    size: number
    data: ArrayBuffer
    is_sync: boolean
    is_leading: number
    depends_on: number
    is_depended_on: number
    has_redundancy: number
    description_index: number
    description: unknown
  }

  interface MP4BoxEntry {
    avcC?: MP4Box
    hvcC?: MP4Box
    vpcC?: MP4Box
    av1C?: MP4Box
    esds?: MP4Box
    [key: string]: unknown
  }

  interface MP4Track {
    mdia: {
      minf: {
        stbl: {
          stsd: {
            entries: MP4BoxEntry[]
          }
        }
      }
    }
  }

  interface MP4Box {
    write(stream: DataStream): void
    [key: string]: unknown
  }

  function createFile(): MP4File

  class DataStream {
    constructor(buffer?: ArrayBuffer, byteOffset?: number, endianness?: boolean)
    static BIG_ENDIAN: boolean
    buffer: ArrayBuffer
  }
}

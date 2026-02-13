import type { Section } from '@/types'

export interface RenderClipConfig {
  id: string
  fileName: string
  duration: number
  width: number
  height: number
  fileBuffer: ArrayBuffer
}

export interface RenderConfig {
  clips: RenderClipConfig[]
  sections: Section[]
  outputWidth: number
  outputHeight: number
  videoAreaWidth: number
  sidebarWidth: number
  fontUrl: string
}

export type WorkerInMessage =
  | { type: 'start'; config: RenderConfig }
  | { type: 'cancel' }

export type WorkerOutMessage =
  | {
      type: 'progress'
      phase: string
      percent: number
      framesProcessed: number
      totalFramesEstimate: number
      elapsedMs: number
    }
  | { type: 'complete'; buffer: ArrayBuffer }
  | { type: 'error'; stage: string; message: string }

export interface PipelineStats {
  framesDecoded: number
  framesComposited: number
  framesEncoded: number
  totalFramesEstimate: number
}

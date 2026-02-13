import type { WorkerInMessage, WorkerOutMessage } from './types'
import { PipelineController } from './pipeline-controller'

const workerSelf = self as unknown as {
  onmessage: ((e: MessageEvent<WorkerInMessage>) => void) | null
  postMessage(msg: WorkerOutMessage, transfer?: Transferable[]): void
}

let controller: PipelineController | null = null

workerSelf.onmessage = async (e: MessageEvent<WorkerInMessage>) => {
  const msg = e.data

  if (msg.type === 'cancel') {
    controller?.cancel()
    controller = null
    return
  }

  if (msg.type === 'start') {
    const { config } = msg

    controller = new PipelineController(config, (phase, percent, framesProcessed, totalFramesEstimate, elapsedMs) => {
      const outMsg: WorkerOutMessage = {
        type: 'progress',
        phase,
        percent,
        framesProcessed,
        totalFramesEstimate,
        elapsedMs,
      }
      workerSelf.postMessage(outMsg)
    })

    try {
      const buffer = await controller.run()
      const outMsg: WorkerOutMessage = { type: 'complete', buffer }
      workerSelf.postMessage(outMsg, [buffer])
    } catch (err) {
      if (err instanceof Error && err.message === 'Cancelled') {
        return
      }
      const outMsg: WorkerOutMessage = {
        type: 'error',
        stage: 'pipeline',
        message: err instanceof Error ? err.message : String(err),
      }
      workerSelf.postMessage(outMsg)
    } finally {
      controller = null
    }
  }
}

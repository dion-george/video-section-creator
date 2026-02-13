import { get, set, del, keys } from 'idb-keyval'

const VIDEO_BLOB_PREFIX = 'video-blob-'

export async function storeVideoBlob(clipId: string, file: File): Promise<void> {
  await set(`${VIDEO_BLOB_PREFIX}${clipId}`, file)
}

export async function getVideoBlob(clipId: string): Promise<File | undefined> {
  return get<File>(`${VIDEO_BLOB_PREFIX}${clipId}`)
}

export async function deleteVideoBlob(clipId: string): Promise<void> {
  await del(`${VIDEO_BLOB_PREFIX}${clipId}`)
}

export async function getAllVideoKeys(): Promise<string[]> {
  const allKeys = await keys()
  return allKeys
    .filter((k): k is string => typeof k === 'string' && k.startsWith(VIDEO_BLOB_PREFIX))
    .map((k) => k.slice(VIDEO_BLOB_PREFIX.length))
}

export async function clearAllVideoBlobs(): Promise<void> {
  const clipIds = await getAllVideoKeys()
  await Promise.all(clipIds.map((id) => deleteVideoBlob(id)))
}

import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { Project, VideoClip, Section } from '@/types'
import { storeVideoBlob, deleteVideoBlob, getVideoBlob } from '@/lib/persistence/indexed-db'
import { extractVideoMetadata, extractThumbnail } from '@/lib/utils/video-thumbnail'
import { loadProjectFromLocalStorage, clearProjectFromLocalStorage } from '@/lib/persistence/local-storage'

interface ProjectStore {
  project: Project
  clipFiles: Map<string, File>

  addClip: (file: File) => Promise<void>
  removeClip: (clipId: string) => Promise<void>
  reorderClips: (fromIndex: number, toIndex: number) => void

  addSection: (title: string, subtitle: string, startTime: number) => void
  updateSection: (sectionId: string, updates: Partial<Section>) => void
  removeSection: (sectionId: string) => void
  reorderSections: () => void

  setProjectName: (name: string) => void
  resetProject: () => void
  loadProject: () => Promise<void>

  totalDuration: () => number
}

function createDefaultProject(): Project {
  return {
    id: crypto.randomUUID(),
    name: 'Untitled Project',
    clips: [],
    sections: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export const useProjectStore = create<ProjectStore>()(
  subscribeWithSelector((set, get) => ({
    project: createDefaultProject(),
    clipFiles: new Map(),

    addClip: async (file: File) => {
      const clipId = crypto.randomUUID()

      const metadata = await extractVideoMetadata(file)
      const thumbnailUrl = await extractThumbnail(file)

      await storeVideoBlob(clipId, file)

      const clip: VideoClip = {
        id: clipId,
        fileName: file.name,
        fileSize: file.size,
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        order: get().project.clips.length,
        thumbnailUrl,
      }

      set((state) => {
        const newClipFiles = new Map(state.clipFiles)
        newClipFiles.set(clipId, file)
        return {
          clipFiles: newClipFiles,
          project: {
            ...state.project,
            clips: [...state.project.clips, clip],
            updatedAt: Date.now(),
          },
        }
      })
    },

    removeClip: async (clipId: string) => {
      const clip = get().project.clips.find((c) => c.id === clipId)
      if (clip?.thumbnailUrl) {
        URL.revokeObjectURL(clip.thumbnailUrl)
      }

      await deleteVideoBlob(clipId)

      set((state) => {
        const newClipFiles = new Map(state.clipFiles)
        newClipFiles.delete(clipId)
        const newClips = state.project.clips
          .filter((c) => c.id !== clipId)
          .map((c, i) => ({ ...c, order: i }))

        // Cascading cleanup: remove sections beyond new timeline
        const newTotalDuration = newClips.reduce((sum, c) => sum + c.duration, 0)
        const newSections = newClips.length === 0
          ? []
          : state.project.sections.filter((s) => s.startTime < newTotalDuration)

        return {
          clipFiles: newClipFiles,
          project: {
            ...state.project,
            clips: newClips,
            sections: newSections,
            updatedAt: Date.now(),
          },
        }
      })
    },

    reorderClips: (fromIndex: number, toIndex: number) => {
      set((state) => {
        const clips = [...state.project.clips]
        const [moved] = clips.splice(fromIndex, 1)
        clips.splice(toIndex, 0, moved)
        const reordered = clips.map((c, i) => ({ ...c, order: i }))
        return {
          project: {
            ...state.project,
            clips: reordered,
            updatedAt: Date.now(),
          },
        }
      })
    },

    addSection: (title: string, subtitle: string, startTime: number) => {
      const section: Section = {
        id: crypto.randomUUID(),
        title,
        subtitle,
        startTime,
      }
      set((state) => {
        const sections = [...state.project.sections, section].sort(
          (a, b) => a.startTime - b.startTime
        )
        return {
          project: {
            ...state.project,
            sections,
            updatedAt: Date.now(),
          },
        }
      })
    },

    updateSection: (sectionId: string, updates: Partial<Section>) => {
      set((state) => {
        const sections = state.project.sections
          .map((s) => (s.id === sectionId ? { ...s, ...updates } : s))
          .sort((a, b) => a.startTime - b.startTime)
        return {
          project: {
            ...state.project,
            sections,
            updatedAt: Date.now(),
          },
        }
      })
    },

    removeSection: (sectionId: string) => {
      set((state) => ({
        project: {
          ...state.project,
          sections: state.project.sections.filter((s) => s.id !== sectionId),
          updatedAt: Date.now(),
        },
      }))
    },

    reorderSections: () => {
      set((state) => ({
        project: {
          ...state.project,
          sections: [...state.project.sections].sort(
            (a, b) => a.startTime - b.startTime
          ),
        },
      }))
    },

    setProjectName: (name: string) => {
      set((state) => ({
        project: {
          ...state.project,
          name,
          updatedAt: Date.now(),
        },
      }))
    },

    resetProject: async () => {
      const state = get()
      await Promise.all(
        state.project.clips.map((clip) => {
          if (clip.thumbnailUrl) URL.revokeObjectURL(clip.thumbnailUrl)
          return deleteVideoBlob(clip.id)
        })
      )
      clearProjectFromLocalStorage()
      set({
        project: createDefaultProject(),
        clipFiles: new Map(),
      })
    },

    loadProject: async () => {
      const saved = loadProjectFromLocalStorage()
      if (!saved) return

      const clipFiles = new Map<string, File>()
      const restoredClips: VideoClip[] = []

      for (const clip of saved.clips) {
        const file = await getVideoBlob(clip.id)
        if (file) {
          clipFiles.set(clip.id, file)
          const thumbnailUrl = await extractThumbnail(file)
          restoredClips.push({ ...clip, thumbnailUrl })
        }
      }

      // Filter sections that reference beyond restored clip timeline
      const totalDuration = restoredClips.reduce((sum, c) => sum + c.duration, 0)
      const validSections = restoredClips.length === 0
        ? []
        : saved.sections.filter((s) => s.startTime < totalDuration)

      set({
        project: { ...saved, clips: restoredClips, sections: validSections },
        clipFiles,
      })
    },

    totalDuration: () => {
      return get().project.clips.reduce((sum, clip) => sum + clip.duration, 0)
    },
  }))
)

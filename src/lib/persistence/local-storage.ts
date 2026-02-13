import type { Project } from '@/types'

const PROJECT_KEY = 'vsc-project'

export function saveProjectToLocalStorage(project: Project): void {
  localStorage.setItem(
    PROJECT_KEY,
    JSON.stringify({
      id: project.id,
      name: project.name,
      clips: project.clips,
      sections: project.sections,
      createdAt: project.createdAt,
      updatedAt: Date.now(),
    })
  )
}

export function loadProjectFromLocalStorage(): Project | null {
  const saved = localStorage.getItem(PROJECT_KEY)
  if (!saved) return null
  try {
    return JSON.parse(saved) as Project
  } catch {
    return null
  }
}

export function clearProjectFromLocalStorage(): void {
  localStorage.removeItem(PROJECT_KEY)
}

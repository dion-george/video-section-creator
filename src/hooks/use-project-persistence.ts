import { useEffect, useRef, useState } from 'react'
import { useProjectStore } from '@/stores/project-store'
import { saveProjectToLocalStorage } from '@/lib/persistence/local-storage'

export function useProjectPersistence() {
  const [isLoaded, setIsLoaded] = useState(false)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    useProjectStore
      .getState()
      .loadProject()
      .then(() => setIsLoaded(true))
      .catch(() => setIsLoaded(true))
  }, [])

  useEffect(() => {
    const unsub = useProjectStore.subscribe(
      (state) => state.project,
      (project) => {
        if (debounceTimer.current) clearTimeout(debounceTimer.current)
        debounceTimer.current = setTimeout(() => {
          saveProjectToLocalStorage(project)
        }, 300)
      }
    )
    return () => {
      unsub()
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [])

  return { isLoaded }
}

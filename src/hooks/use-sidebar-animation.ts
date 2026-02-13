import { useMemo } from 'react'
import type { Section } from '@/types'

export function useActiveSectionIndex(
  sections: Section[],
  currentTime: number
): number {
  return useMemo(() => {
    if (sections.length === 0) return -1

    let lo = 0
    let hi = sections.length - 1
    let result = -1

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (sections[mid].startTime <= currentTime) {
        result = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }

    return result
  }, [sections, currentTime])
}

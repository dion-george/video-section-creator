export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

export function parseTime(input: string): number | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':')
    if (parts.length !== 2) return null
    const minutes = parseInt(parts[0], 10)
    const seconds = parseInt(parts[1], 10)
    if (isNaN(minutes) || isNaN(seconds)) return null
    if (seconds < 0 || seconds >= 60 || minutes < 0) return null
    return minutes * 60 + seconds
  }

  const num = parseFloat(trimmed)
  if (isNaN(num) || num < 0) return null
  return num
}

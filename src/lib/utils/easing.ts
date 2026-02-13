export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export const EASE_OUT_CUBIC_BEZIER = [0.33, 1, 0.68, 1] as const

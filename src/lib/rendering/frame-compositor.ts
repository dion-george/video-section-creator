import { SIDEBAR_STYLE } from '@/constants/sidebar'
import { easeOutCubic } from '@/lib/utils/easing'
import type { Section } from '@/types'

interface CompositorConfig {
  outputWidth: number
  outputHeight: number
  videoAreaWidth: number
  sidebarWidth: number
  sections: Section[]
  totalDuration: number
  fontUrl: string
}

export class FrameCompositor {
  private canvas: OffscreenCanvas
  private ctx: OffscreenCanvasRenderingContext2D
  private config: CompositorConfig
  private prevActiveIndex = -1
  private transitionStartTimeS = 0
  private highlightY = 0
  private targetHighlightY = 0

  // Cached layout values (constant for the lifetime of the compositor)
  private paddingY: number
  private itemHeight: number
  private titleFontSize: number
  private subtitleFontSize: number
  private textX: number
  private maxTextWidth: number
  private hlX: number
  private hlW: number

  constructor(config: CompositorConfig) {
    this.config = config
    this.canvas = new OffscreenCanvas(config.outputWidth, config.outputHeight)
    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Failed to get 2d context from OffscreenCanvas')
    this.ctx = ctx

    // Pre-compute layout values that don't change between frames
    const { outputHeight, sidebarWidth, videoAreaWidth, sections } = config
    this.paddingY = outputHeight * SIDEBAR_STYLE.verticalPaddingRatio
    const availableHeight = outputHeight - this.paddingY * 2
    this.itemHeight = sections.length > 0 ? availableHeight / sections.length : 0

    const defaultTitleSize = sidebarWidth * SIDEBAR_STYLE.title.sizeRatio
    const autoScaledSize = sections.length > 0 ? outputHeight / (sections.length * 2.5) : defaultTitleSize
    this.titleFontSize = Math.max(12, Math.min(defaultTitleSize, autoScaledSize))
    this.subtitleFontSize = Math.max(10, sidebarWidth * SIDEBAR_STYLE.subtitle.sizeRatio)

    this.textX = videoAreaWidth + SIDEBAR_STYLE.highlight.paddingX
    this.maxTextWidth = sidebarWidth - SIDEBAR_STYLE.highlight.paddingX * 2
    this.hlX = videoAreaWidth + SIDEBAR_STYLE.highlight.paddingX / 2
    this.hlW = sidebarWidth - SIDEBAR_STYLE.highlight.paddingX
  }

  async init(): Promise<void> {
    if (this.config.fontUrl) {
      try {
        const font = new FontFace('Inter', `url(${this.config.fontUrl})`, { weight: '600' })
        await font.load()
        ;(self as unknown as { fonts: FontFaceSet }).fonts.add(font)
      } catch {
        // Font loading may fail in some worker contexts; fall back to system fonts
      }
    }
  }

  composite(sourceFrame: VideoFrame, timestampUs: number): VideoFrame {
    const { outputHeight, videoAreaWidth, sidebarWidth, sections } = this.config
    const { paddingY, itemHeight, titleFontSize, subtitleFontSize, textX, maxTextWidth, hlX, hlW } = this
    const ctx = this.ctx

    // Draw video frame at left
    ctx.drawImage(sourceFrame, 0, 0, videoAreaWidth, outputHeight)

    // Draw sidebar background
    ctx.fillStyle = SIDEBAR_STYLE.backgroundColor
    ctx.fillRect(videoAreaWidth, 0, sidebarWidth, outputHeight)

    if (sections.length === 0) {
      return new VideoFrame(this.canvas, { timestamp: timestampUs })
    }

    // Determine active section
    const currentTimeS = timestampUs / 1e6
    let activeIndex = -1
    for (let i = sections.length - 1; i >= 0; i--) {
      if (sections[i].startTime <= currentTimeS) {
        activeIndex = i
        break
      }
    }

    // Animate highlight position
    if (activeIndex !== this.prevActiveIndex && activeIndex >= 0) {
      this.targetHighlightY = paddingY + activeIndex * itemHeight
      if (this.prevActiveIndex === -1) {
        this.highlightY = this.targetHighlightY
      }
      this.transitionStartTimeS = currentTimeS
      this.prevActiveIndex = activeIndex
    }

    // Interpolate highlight position
    if (activeIndex >= 0) {
      const elapsed = currentTimeS - this.transitionStartTimeS
      const progress = Math.min(1, elapsed / SIDEBAR_STYLE.transition.durationSec)
      const easedProgress = easeOutCubic(progress)
      this.highlightY =
        this.highlightY + (this.targetHighlightY - this.highlightY) * easedProgress

      if (progress >= 1) {
        this.highlightY = this.targetHighlightY
      }

      // Draw highlight
      ctx.fillStyle = SIDEBAR_STYLE.highlight.backgroundColor
      ctx.beginPath()
      ctx.roundRect(hlX, this.highlightY, hlW, itemHeight, SIDEBAR_STYLE.highlight.borderRadius)
      ctx.fill()
    }

    // Draw section titles
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i]
      const isActive = i === activeIndex
      const y = paddingY + i * itemHeight

      // Title
      ctx.font = `${isActive ? SIDEBAR_STYLE.title.fontWeight : 400} ${titleFontSize}px ${SIDEBAR_STYLE.title.fontFamily}`
      ctx.fillStyle = isActive ? SIDEBAR_STYLE.title.color : SIDEBAR_STYLE.title.inactiveColor
      ctx.textBaseline = 'middle'

      if (section.subtitle) {
        const titleY = y + itemHeight * 0.4
        ctx.fillText(section.title, textX, titleY, maxTextWidth)

        // Subtitle
        ctx.font = `${SIDEBAR_STYLE.subtitle.fontWeight} ${subtitleFontSize}px ${SIDEBAR_STYLE.title.fontFamily}`
        ctx.fillStyle = isActive
          ? SIDEBAR_STYLE.subtitle.activeColor
          : SIDEBAR_STYLE.subtitle.inactiveColor
        const subtitleY = y + itemHeight * 0.65
        ctx.fillText(section.subtitle, textX, subtitleY, maxTextWidth)
      } else {
        const titleY = y + itemHeight / 2
        ctx.fillText(section.title, textX, titleY, maxTextWidth)
      }
    }

    return new VideoFrame(this.canvas, { timestamp: timestampUs })
  }
}

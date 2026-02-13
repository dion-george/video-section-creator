import { motion, AnimatePresence } from 'framer-motion'
import { SIDEBAR_STYLE } from '@/constants/sidebar'
import type { Section } from '@/types'

interface SidebarOverlayProps {
  sections: Section[]
  activeIndex: number
  height: number
}

export function SidebarOverlay({
  sections,
  activeIndex,
  height,
}: SidebarOverlayProps) {
  if (sections.length === 0) {
    return (
      <div
        className="h-full"
        style={{ backgroundColor: SIDEBAR_STYLE.backgroundColor }}
      />
    )
  }

  const paddingY = height * SIDEBAR_STYLE.verticalPaddingRatio
  const availableHeight = height - paddingY * 2
  const itemHeight = availableHeight / sections.length

  return (
    <div
      className="relative h-full flex flex-col justify-center overflow-hidden"
      style={{
        backgroundColor: SIDEBAR_STYLE.backgroundColor,
        paddingTop: paddingY,
        paddingBottom: paddingY,
      }}
    >
      <AnimatePresence>
        {activeIndex >= 0 && (
          <motion.div
            key="highlight"
            layoutId="section-highlight"
            className="absolute left-2 right-2 rounded-lg"
            style={{
              backgroundColor: SIDEBAR_STYLE.highlight.backgroundColor,
              borderRadius: SIDEBAR_STYLE.highlight.borderRadius,
              height: itemHeight,
              top: paddingY + activeIndex * itemHeight,
            }}
            animate={{
              top: paddingY + activeIndex * itemHeight,
            }}
            transition={{
              type: 'tween',
              ease: [0.33, 1, 0.68, 1] as [number, number, number, number],
              duration: SIDEBAR_STYLE.transition.durationSec,
            }}
          />
        )}
      </AnimatePresence>

      {sections.map((section, index) => {
        const isActive = index === activeIndex
        return (
          <div
            key={section.id}
            className="relative z-10 flex flex-col justify-center"
            style={{
              height: itemHeight,
              paddingLeft: SIDEBAR_STYLE.highlight.paddingX,
              paddingRight: SIDEBAR_STYLE.highlight.paddingX,
            }}
          >
            <p
              className="leading-tight truncate"
              style={{
                fontFamily: SIDEBAR_STYLE.title.fontFamily,
                fontWeight: isActive
                  ? SIDEBAR_STYLE.title.fontWeight
                  : 400,
                color: isActive
                  ? SIDEBAR_STYLE.title.color
                  : SIDEBAR_STYLE.title.inactiveColor,
                fontSize: `max(12px, min(${SIDEBAR_STYLE.title.sizeRatio * 100}cqw, ${height / (sections.length * 2.5)}px))`,
              }}
            >
              {section.title}
            </p>
            {section.subtitle && (
              <p
                className="leading-tight truncate mt-0.5"
                style={{
                  fontFamily: SIDEBAR_STYLE.title.fontFamily,
                  fontWeight: SIDEBAR_STYLE.subtitle.fontWeight,
                  color: isActive
                    ? SIDEBAR_STYLE.subtitle.activeColor
                    : SIDEBAR_STYLE.subtitle.inactiveColor,
                  fontSize: `max(10px, ${SIDEBAR_STYLE.subtitle.sizeRatio * 100}cqw)`,
                }}
              >
                {section.subtitle}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

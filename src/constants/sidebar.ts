export const SIDEBAR_STYLE = {
  /** Sidebar width as fraction of total output width */
  widthRatio: 0.25,

  /** Background color of sidebar strip */
  backgroundColor: 'rgba(17, 17, 17, 0.95)',

  /** Highlight box styles */
  highlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    paddingX: 16,
    paddingY: 8,
  },

  /** Typography */
  title: {
    fontFamily: 'Inter, sans-serif',
    fontWeight: 600,
    color: '#FFFFFF',
    inactiveColor: 'rgba(255, 255, 255, 0.35)',
    /** Font size as fraction of sidebar width */
    sizeRatio: 0.065,
  },

  subtitle: {
    fontWeight: 400,
    activeColor: 'rgba(255, 255, 255, 0.65)',
    inactiveColor: 'rgba(255, 255, 255, 0.2)',
    /** Font size as fraction of sidebar width */
    sizeRatio: 0.045,
  },

  /** Animation */
  transition: {
    durationSec: 0.4,
    easing: 'easeOutCubic',
  },

  /** Vertical layout */
  verticalPaddingRatio: 0.05,
} as const;

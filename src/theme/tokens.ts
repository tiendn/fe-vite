/**
 * Trading Memo Design Tokens
 *
 * Central design system tokens for consistent UI/UX across the application.
 * Inspired by the trading-memo-firebase design: dark theme, orange accent.
 */

// ===== COLORS =====
/**
 * Color palette using CSS custom properties for theme consistency
 * Base: zinc-950 (dark background)
 * Accent: orange-500 (primary action color)
 */
export const colors = {
  // Background colors
  bg: {
    base: 'bg-zinc-950',
    surface: 'bg-zinc-900/40',
    surfaceHover: 'bg-zinc-900/60',
    elevated: 'bg-zinc-900/50',
    input: 'bg-zinc-950',
  },

  // Border colors
  border: {
    base: 'border-zinc-900',
    hover: 'border-zinc-800',
    focus: 'border-orange-500/50',
  },

  // Text colors
  text: {
    primary: 'text-zinc-100',
    secondary: 'text-zinc-400',
    muted: 'text-zinc-500',
    inverse: 'text-black',
  },

  // Accent colors (orange)
  accent: {
    base: 'bg-orange-500',
    hover: 'hover:bg-orange-600',
    text: 'text-orange-500',
    bgSubtle: 'bg-orange-500/10',
    borderSubtle: 'border-orange-500/30',
    ringSubtle: 'ring-orange-500/10',
    shadow: 'shadow-orange-500/20',
  },

  // Status colors
  status: {
    // Idea status
    idea: {
      text: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      ring: 'ring-blue-500/10',
    },
    // Planned status
    planned: {
      text: 'text-orange-400',
      bg: 'bg-orange-500/10',
      border: 'border-orange-500/30',
      ring: 'ring-orange-500/10',
    },
    // Active status
    active: {
      text: 'text-yellow-400',
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30',
      ring: 'ring-yellow-500/10',
    },
    // Closed status
    closed: {
      text: 'text-green-400',
      bg: 'bg-green-500/10',
      border: 'border-green-500/30',
    },
    // Missed status
    missed: {
      text: 'text-zinc-500',
      bg: 'bg-zinc-500/10',
      border: 'border-zinc-500/30',
    },
    // PnL colors
    profit: 'text-green-500',
    loss: 'text-red-500',
    // Emotion colors
    calm: 'bg-green-500/10 text-green-500',
    emotional: 'bg-orange-500/10 text-orange-500',
  },
} as const

// ===== SPACING =====
/**
 * Spacing scale using Tailwind's spacing scale
 */
export const spacing = {
  xs: 'p-2 px-2 py-2',
  sm: 'p-3 px-3 py-3',
  md: 'p-4 px-4 py-4',
  lg: 'p-6 px-6 py-6',
  xl: 'p-8 px-8 py-8',
  gap: {
    xs: 'gap-2',
    sm: 'gap-3',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8',
  },
} as const

// ===== RADIUS =====
/**
 * Border radius values for rounded corners
 */
export const radius = {
  sm: 'rounded-lg',
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  full: 'rounded-full',
} as const

// ===== TYPOGRAPHY =====
/**
 * Typography scale for consistent text styling
 */
export const typography = {
  // Font sizes
  size: {
    xs: 'text-[10px]',
    sm: 'text-xs',
    base: 'text-sm',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
  },
  // Font weights
  weight: {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
  },
  // Text transforms
  transform: {
    uppercase: 'uppercase',
    lowercase: 'lowercase',
    capitalize: 'capitalize',
  },
  // Letter spacing
  tracking: {
    tight: 'tracking-tight',
    normal: 'tracking-normal',
    wide: 'tracking-wider',
    wider: 'tracking-widest',
  },
  // Font families
  family: {
    sans: 'font-sans',
    mono: 'font-mono',
    italic: 'italic',
  },
} as const

// ===== SHADOWS =====
/**
 * Shadow values for elevation
 */
export const shadow = {
  sm: 'shadow-sm',
  md: 'shadow-lg',
  lg: 'shadow-xl',
  xl: 'shadow-2xl',
  glow: 'shadow-lg shadow-orange-500/20',
  black: 'shadow-lg shadow-black/20',
} as const

// ===== TRANSITIONS =====
/**
 * Transition values for smooth animations
 */
export const transition = {
  base: 'transition-all duration-200',
  fast: 'transition-all duration-150',
  slow: 'transition-all duration-300',
  colors: 'transition-colors',
  transform: 'transition-transform',
} as const

// ===== LAYOUT =====
/**
 * Common layout patterns
 */
export const layout = {
  // Container sizes
  container: {
    sm: 'max-w-2xl',
    md: 'max-w-4xl',
    lg: 'max-w-5xl',
    xl: 'max-w-7xl',
  },
  // Grid layouts
  grid: {
    cols2: 'grid-cols-2',
    cols3: 'grid-cols-3',
    cols4: 'grid-cols-4',
  },
  // Sidebar
  sidebar: {
    width: 'w-64',
    bg: 'bg-zinc-950/50 backdrop-blur-xl',
  },
} as const

// ===== COMPONENT PATTERNS =====
/**
 * Reusable component class combinations
 */
export const patterns = {
  // Card pattern
  card: `${radius.lg} ${colors.bg.surface} ${colors.border.base}`,

  // Input pattern
  input: `${colors.bg.input} ${colors.border.base} ${radius.md} ${spacing.md} ${colors.text.primary} focus:outline-none focus:outline-2 focus:outline-offset-2 focus:outline-orange-500/50 ${transition.base}`,

  // Button patterns
  button: {
    primary: `${colors.accent.base} ${colors.accent.hover} ${colors.text.inverse} ${radius.md} ${typography.weight.bold} ${transition.base}`,
    secondary: `${colors.bg.surface} ${colors.border.base} hover:${colors.bg.surfaceHover} ${colors.text.primary} ${radius.md} ${typography.weight.medium} ${transition.base}`,
    ghost: `hover:${colors.bg.surface} ${colors.text.secondary} hover:${colors.text.primary} ${radius.md} ${transition.base}`,
  },

  // Status badge
  statusBadge: `${radius.sm} ${spacing.xs} ${typography.size.xs} ${typography.weight.bold} ${typography.transform.uppercase} ${typography.tracking.wider}`,

  // Navigation item
  navItem: `${spacing.md} ${radius.md} ${colors.text.secondary} hover:${colors.text.primary} ${transition.base}`,

  // Form section
  formSection: `${radius.lg} ${colors.bg.elevated} ${spacing.lg} space-y-4`,
} as const

// ===== STATUS MAPPINGS =====
/**
 * Map entry statuses to their visual styles
 */
export const statusStyles = {
  idea: colors.status.idea,
  planned: colors.status.planned,
  active: colors.status.active,
  closed: colors.status.closed,
  missed: colors.status.missed,
} as const

/**
 * Get status color class
 */
export function getStatusColor(status: keyof typeof statusStyles): string {
  return statusStyles[status].text
}

/**
 * Get status background class
 */
export function getStatusBg(status: keyof typeof statusStyles): string {
  return statusStyles[status].bg
}

/**
 * Get status border class
 */
export function getStatusBorder(status: keyof typeof statusStyles): string {
  return statusStyles[status].border
}

// ===== TYPE EXPORTS =====
export type ColorKeys = typeof colors
export type SpacingKeys = typeof spacing
export type RadiusKeys = typeof radius
export type TypographyKeys = typeof typography
export type ShadowKeys = typeof shadow
export type TransitionKeys = typeof transition
export type LayoutKeys = typeof layout
export type PatternKeys = typeof patterns
export type StatusStyleKeys = typeof statusStyles

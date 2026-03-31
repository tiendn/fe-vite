/**
 * Theme utility functions for applying design tokens
 */

import { getStatusColor } from './tokens'
import { cn } from '@/lib/utils'

// ===== STATUS HELPERS =====

/**
 * Get status-specific classes for a card/section
 */
export function getStatusClasses(
  status: 'idea' | 'planned' | 'active' | 'closed' | 'missed',
  isActive: boolean,
): string {
  if (!isActive) {
    return 'border-zinc-900 opacity-60 grayscale-[0.5]'
  }

  const statusMap = {
    idea: 'border-blue-500/30 ring-1 ring-blue-500/10',
    planned: 'border-orange-500/30 ring-1 ring-orange-500/10',
    active: 'border-yellow-500/30 ring-1 ring-yellow-500/10',
    closed: 'border-green-500/30 ring-1 ring-green-500/10',
    missed: 'border-zinc-500/30 ring-1 ring-zinc-500/10',
  }

  return statusMap[status]
}

/**
 * Get status text color class
 */
export function getStatusTextColor(status: 'idea' | 'planned' | 'active' | 'closed' | 'missed'): string {
  return getStatusColor(status)
}

// ===== PNL HELPERS =====

/**
 * Get PnL color class based on percentage
 */
export function getPnLColor(pnlPercentage?: number): string {
  if (!pnlPercentage) return 'text-zinc-400'
  return pnlPercentage > 0 ? 'text-green-500' : 'text-red-500'
}

/**
 * Get PnL background class for badges
 */
export function getPnLBg(pnlPercentage?: number): string {
  if (!pnlPercentage) return 'bg-zinc-800 text-zinc-400'
  return pnlPercentage > 0 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
}

// ===== EMOTION HELPERS =====

/**
 * Get emotion badge classes
 */
export function getEmotionClasses(emotion: string, isSelected: boolean): string {
  if (!isSelected) {
    return 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'
  }

  // Calm is positive, others are "emotional"
  return emotion === 'calm' ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-orange-500/10 border-orange-500 text-orange-500'
}

// ===== COMPONENT CLASS BUILDERS =====

/**
 * Build card classes
 */
export function cardClassName(variant: 'default' | 'hover' = 'default', extra?: string): string {
  return cn(
    'bg-zinc-900/40 border border-zinc-900 rounded-2xl',
    variant === 'hover' && 'hover:border-zinc-800 transition-all group cursor-pointer',
    extra,
  )
}

/**
 * Build input classes
 */
export function inputClassName(extra?: string): string {
  return cn(
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm',
    'focus:outline-none focus:border-orange-500/50 transition-colors',
    extra,
  )
}

/**
 * Build button classes
 */
export function buttonClassName(
  variant: 'primary' | 'secondary' | 'ghost' = 'primary',
  extra?: string,
): string {
  const variants = {
    primary: 'bg-orange-500 hover:bg-orange-600 text-black',
    secondary: 'bg-zinc-800 hover:bg-zinc-700 text-white',
    ghost: 'hover:bg-zinc-900 text-zinc-500 hover:text-white',
  }

  return cn(
    'px-4 py-3 rounded-xl font-medium transition-all',
    variants[variant],
    extra,
  )
}

/**
 * Build status badge classes
 */
export function badgeClassName(extra?: string): string {
  return cn(
    'px-2 py-0.5 rounded-full text-xs uppercase tracking-tighter font-bold',
    'bg-zinc-800 text-zinc-500',
    extra,
  )
}

// ===== LAYOUT HELPERS =====

/**
 * Build section container classes
 */
export function sectionClassName(extra?: string): string {
  return cn(
    'bg-zinc-900/50 border rounded-2xl p-6 space-y-4',
    'transition-all duration-500',
    extra,
  )
}

/**
 * Build form section classes with status highlight
 */
export function formSectionClassName(
  status: 'idea' | 'planned' | 'active' | 'closed' | 'missed',
  currentStatus: 'idea' | 'planned' | 'active' | 'closed' | 'missed',
): string {
  return cn(
    sectionClassName(),
    getStatusClasses(status, status === currentStatus),
  )
}

// ===== TEXT HELPERS =====

/**
 * Build heading classes
 */
export function headingClassName(size: '2xl' | '3xl' = '3xl'): string {
  const sizes = {
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
  }
  return cn('font-bold tracking-tight', sizes[size])
}

/**
 * Build label classes for form inputs
 */
export function labelClassName(): string {
  return 'text-xs text-zinc-500 font-medium uppercase tracking-wider'
}

/**
 * Build muted text classes
 */
export function mutedClassName(): string {
  return 'text-zinc-500'
}

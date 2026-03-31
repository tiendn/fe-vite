# Trading Memo Design System

## Overview

Complete design system for Trading Memo application with design tokens, utilities, and helper functions. Theme: Dark mode with orange accent.

## Structure

```
src/theme/
├── tokens.ts      # Design tokens (colors, spacing, typography, etc.)
├── utils.ts       # Helper functions for common UI patterns
└── index.ts       # Main export file
```

## Usage

### Import Design Tokens

```tsx
import { colors, spacing, radius, typography } from '@/theme'
```

### Use Helper Functions

```tsx
import {
  getStatusClasses,
  getPnLColor,
  getEmotionClasses,
  cardClassName,
  inputClassName,
  buttonClassName,
} from '@/theme'
```

## Design Tokens

### Colors

```tsx
import { colors } from '@/theme'

// Background colors
colors.bg.base        // 'bg-zinc-950'
colors.bg.surface     // 'bg-zinc-900/40'
colors.bg.elevated    // 'bg-zinc-900/50'

// Accent colors (orange)
colors.accent.base    // 'bg-orange-500'
colors.accent.text    // 'text-orange-500'

// Status colors
colors.status.idea.text     // 'text-blue-400'
colors.status.profit        // 'text-green-500'
colors.status.loss          // 'text-red-500'
```

### Spacing

```tsx
import { spacing } from '@/theme'

spacing.md     // 'p-4 px-4 py-4'
spacing.gap.md // 'gap-4'
```

### Radius

```tsx
import { radius } from '@/theme'

radius.md  // 'rounded-xl'
radius.lg  // 'rounded-2xl'
```

### Typography

```tsx
import { typography } from '@/theme'

typography.size.xs     // 'text-[10px]'
typography.weight.bold // 'font-bold'
typography.tracking.wider // 'tracking-widest'
```

## Helper Functions

### Status Helpers

```tsx
import { getStatusClasses, getStatusTextColor } from '@/theme'

// Get status-specific classes for form sections
<div className={getStatusClasses('idea', status === 'idea')}>
  {/* content */}
</div>

// Get status text color
<span className={getStatusTextColor('closed')}>Closed</span>
```

### PnL Helpers

```tsx
import { getPnLColor, getPnLBg } from '@/theme'

// Get PnL color based on percentage
<span className={getPnLColor(entry.pnlPercentage)}>
  {entry.pnlPercentage}%
</span>

// Get PnL background for badges
<div className={getPnLBg(entry.pnlPercentage)}>
  Profit/Loss
</div>
```

### Emotion Helpers

```tsx
import { getEmotionClasses } from '@/theme'

<button
  className={getEmotionClasses('calm', emotion === 'calm')}
  onClick={() => setEmotion('calm')}
>
  Calm
</button>
```

### Component Builders

```tsx
import {
  cardClassName,
  inputClassName,
  buttonClassName,
  badgeClassName,
} from '@/theme'

// Card
<div className={cardClassName('hover', 'p-6')}>
  Hoverable card
</div>

// Input
<input className={inputClassName()} placeholder="Enter text..." />

// Button
<button className={buttonClassName('primary', 'px-6')}>
  Primary Button
</button>

// Badge
<span className={badgeClassName()}>Badge</span>
```

## Theme Guidelines

### Color Usage

- **Base Background**: `bg-zinc-950` - Main app background
- **Surface**: `bg-zinc-900/40` - Card/panel backgrounds
- **Elevated**: `bg-zinc-900/50` - Form sections, dropdowns
- **Input**: `bg-zinc-950` - Input fields
- **Primary Accent**: `orange-500` - CTAs, active states
- **Borders**: `border-zinc-900` (base), `border-zinc-800` (hover)

### Status Colors

| Status | Color | Usage |
|--------|-------|-------|
| Idea | Blue | Initial trade ideas |
| Planned | Orange | Trades with entry plan |
| Active | Yellow | Open positions |
| Closed | Green | Closed trades |
| Missed | Gray | Missed opportunities |
| Profit | Green | Positive PnL |
| Loss | Red | Negative PnL |

### Typography Scale

| Size | Class | Usage |
|------|-------|-------|
| 10px | `text-[10px]` | Labels, badges |
| xs | `text-xs` | Small text |
| sm | `text-sm` | Body text |
| lg | `text-lg` | Subheadings |
| xl | `text-xl` | Page titles |
| 3xl | `text-3xl` | Hero headings |

### Spacing

| Size | Class | Usage |
|------|-------|-------|
| xs | `p-2` | Compact elements |
| sm | `p-3` | Small components |
| md | `p-4` | Default padding |
| lg | `p-6` | Cards, sections |
| xl | `p-8` | Large containers |

### Border Radius

| Size | Class | Usage |
|------|-------|-------|
| lg | `rounded-xl` | Buttons, inputs |
| lg | `rounded-2xl` | Cards, sections |
| full | `rounded-full` | Badges, pills |

## Custom CSS Utilities

Located in `src/assets/css/index.css`:

- **Custom scrollbar**: Styled for dark theme
- **Focus styles**: Orange ring for accessibility
- **Animations**: `animate-pulse-subtle`, `animate-fade-in`
- **Utilities**: `.line-clamp-2`, `.glass`, `.gradient-text`

## Examples

### Card Component

```tsx
import { cardClassName, headingClassName, mutedClassName } from '@/theme'

export function Card({ title, children }: Props) {
  return (
    <div className={cardClassName()}>
      <h3 className={headingClassName('2xl')}>{title}</h3>
      <p className={mutedClassName()}>{children}</p>
    </div>
  )
}
```

### Form Section

```tsx
import { formSectionClassName, labelClassName, inputClassName } from '@/theme'

export function FormSection({ status, currentStatus }: Props) {
  return (
    <section className={formSectionClassName(status, currentStatus)}>
      <label className={labelClassName()}>Symbol</label>
      <input className={inputClassName()} placeholder="BTC/USDT" />
    </section>
  )
}
```

## Best Practices

1. **Use tokens over hardcoded values**: Always import from theme instead of hardcoding classes
2. **Use helper functions**: They provide consistent styling and handle edge cases
3. **Follow the status color mapping**: Use predefined status colors for consistency
4. **Maintain spacing consistency**: Use spacing tokens instead of arbitrary values
5. **Use semantic class names**: Helper functions make code more readable

## Migration Guide

### Before (Hardcoded)

```tsx
<div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6">
  <h3 className="text-3xl font-bold tracking-tight">Title</h3>
</div>
```

### After (Using Tokens)

```tsx
import { cardClassName, headingClassName } from '@/theme'

<div className={cardClassName()}>
  <h3 className={headingClassName()}>Title</h3>
</div>
```

## Future Enhancements

- [ ] Add light mode support
- [ ] Add more animation presets
- [ ] Create component library with Storybook
- [ ] Add responsive breakpoint utilities

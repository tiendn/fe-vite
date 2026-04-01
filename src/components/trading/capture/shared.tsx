import { Clock3 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function CaptureSectionHeader({
  icon,
  title,
  toneClass,
}: {
  icon: React.ReactNode
  title: string
  toneClass: string
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className={cn('flex items-center gap-2', toneClass)}>
        {icon}
        <h3 className="text-base font-semibold uppercase tracking-[0.18em] italic">{title}</h3>
      </div>
    </div>
  )
}

export function CaptureHint({
  children,
  className,
}: {
  children: React.ReactNode
  className: string
}) {
  return <div className={cn('mt-4 rounded-2xl px-4 py-4 text-sm leading-relaxed', className)}>{children}</div>
}

export function CaptureChecklist({ items }: { items: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-300"
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export function TimeModeField({
  label,
  mode,
  onNow,
  onManual,
  value,
  onChange,
  accentClass,
}: {
  label: string
  mode: 'now' | 'manual'
  onNow: () => void
  onManual: () => void
  value: string
  onChange: (value: string) => void
  accentClass: string
}) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">{label}</label>
      <div className="space-y-2 rounded-2xl border border-zinc-700 bg-zinc-950 p-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onNow}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
              mode === 'now' ? 'bg-zinc-800 text-white' : 'text-zinc-400',
            )}
          >
            Now
          </button>
          <button
            type="button"
            onClick={onManual}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
              mode === 'manual' ? 'bg-zinc-800 text-white' : 'text-zinc-400',
            )}
          >
            Manual
          </button>
        </div>
        {mode === 'manual' ? (
          <input
            type="datetime-local"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={cn(
              'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:outline-none',
              accentClass,
            )}
          />
        ) : (
          <p className="flex items-center gap-2 text-sm text-zinc-300">
            <Clock3 size={14} />
            Timestamp will use the current time on save
          </p>
        )}
      </div>
    </div>
  )
}

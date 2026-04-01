import { cn } from '@/lib/utils'

export function StatsCard({
  label,
  value,
  subValue,
  colorClass,
  icon,
}: {
  label: string
  value: string
  subValue: string
  colorClass: string
  icon: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">{label}</span>
        <div className={cn('rounded-lg p-2', colorClass)}>{icon}</div>
      </div>
      <div className="mt-4 flex items-end gap-3">
        <span className="font-mono text-3xl font-bold tracking-tight text-zinc-50">{value}</span>
        <span className="pb-1 text-xs text-zinc-300">{subValue}</span>
      </div>
    </div>
  )
}

export function StatsPanel({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-lg shadow-black/20">
      <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300">{title}</h3>
      <div className="mt-6">{children}</div>
    </div>
  )
}

export function StatsKeyValue({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-4">
      <span className="text-zinc-300">{label}</span>
      <span className="font-mono font-bold text-zinc-50">{value}</span>
    </div>
  )
}

export function StatsMiniCard({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">{label}</p>
      <p className="mt-3 font-mono text-2xl font-bold text-zinc-50">{value}</p>
    </div>
  )
}

export function StatsEmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-12 text-center text-sm text-zinc-300">
      {children}
    </div>
  )
}

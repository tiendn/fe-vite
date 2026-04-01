import { ArrowRight, Target } from 'lucide-react'
import { type TradeSide } from '@/features/trading/model'
import { cn } from '@/lib/utils'

export function JournalStatusBadge({
  status,
  positive,
}: {
  status: string
  positive?: boolean
}) {
  const className =
    status === 'closed'
      ? positive
        ? 'border-green-400/30 text-green-300 bg-green-500/15 shadow-[0_0_0_1px_rgba(74,222,128,0.12)]'
        : 'border-red-400/30 text-red-300 bg-red-500/15 shadow-[0_0_0_1px_rgba(248,113,113,0.12)]'
      : status === 'active'
        ? 'border-yellow-400/30 text-yellow-200 bg-yellow-500/15 shadow-[0_0_0_1px_rgba(250,204,21,0.12)]'
        : status === 'planned'
          ? 'border-orange-400/30 text-orange-200 bg-orange-500/15 shadow-[0_0_0_1px_rgba(251,146,60,0.12)]'
          : status === 'missed'
            ? 'border-zinc-400/20 text-zinc-200 bg-zinc-500/15 shadow-[0_0_0_1px_rgba(161,161,170,0.08)]'
            : 'border-blue-400/30 text-blue-200 bg-blue-500/15 shadow-[0_0_0_1px_rgba(96,165,250,0.12)]'

  return (
    <span className={cn('rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]', className)}>
      {status}
    </span>
  )
}

export function TradeSideBadge({ side }: { side?: TradeSide }) {
  if (!side) return null

  const className =
    side === 'long'
      ? 'border-emerald-400/30 text-emerald-300 bg-emerald-500/15 shadow-[0_0_0_1px_rgba(52,211,153,0.12)]'
      : 'border-red-400/30 text-red-300 bg-red-500/15 shadow-[0_0_0_1px_rgba(248,113,113,0.12)]'

  return (
    <span className={cn('rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]', className)}>
      {side}
    </span>
  )
}

export function JournalActionButtons({
  primaryLabel,
  onPrimary,
  onSecondary,
}: {
  primaryLabel: string
  onPrimary: () => void
  onSecondary: () => void
}) {
  return (
    <div className="flex flex-wrap gap-2 lg:justify-end">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onPrimary()
        }}
        className="rounded-2xl bg-zinc-800 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-black/20 transition-colors hover:bg-zinc-700"
      >
        <span className="flex items-center gap-2">
          {primaryLabel}
          <ArrowRight size={14} />
        </span>
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onSecondary()
        }}
        className="rounded-2xl border border-zinc-700 px-4 py-3 text-xs font-bold uppercase tracking-widest text-zinc-200 transition-colors hover:bg-zinc-900"
      >
        Open entry
      </button>
    </div>
  )
}

export function JournalLearningPanel({ text }: { text: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm text-zinc-300">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
        <Target size={13} />
        Latest learning
      </div>
      <p className="mt-2 line-clamp-2">{text}</p>
    </div>
  )
}

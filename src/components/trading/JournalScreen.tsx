import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { ArrowRight, Clock3, Plus, Search, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatHoldTime, hasReflection, type EntryStatus, type TradingEntry } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'

const getNextAction = (entry: TradingEntry) => {
  switch (entry.status) {
    case 'idea':
      return 'Continue planning'
    case 'planned':
      return 'Mark active'
    case 'active':
      return 'Close trade'
    case 'closed':
      return 'Review reflection'
    case 'missed':
      return 'Review missed trade'
  }
}

const getStatusBadge = (entry: TradingEntry) => {
  if (entry.status === 'closed') {
    return entry.pnlPercentage && entry.pnlPercentage > 0 ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'
  }

  if (entry.status === 'active') {
    return 'text-yellow-300 bg-yellow-500/10'
  }

  if (entry.status === 'planned') {
    return 'text-orange-300 bg-orange-500/10'
  }

  if (entry.status === 'missed') {
    return 'text-zinc-300 bg-zinc-500/10'
  }

  return 'text-blue-300 bg-blue-500/10'
}

export const JournalScreen = () => {
  const navigate = useNavigate()
  const entries = useTradingStore((state) => state.entries)
  const [filter, setFilter] = useState<EntryStatus | 'all'>('all')
  const [search, setSearch] = useState('')

  const filteredEntries = useMemo(() => {
    return [...entries]
      .filter((entry) => {
        const matchesStatus = filter === 'all' || entry.status === filter
        const needle = search.toLowerCase().trim()

        if (!needle) return matchesStatus

        const haystack = [entry.symbol, entry.thesis, entry.setupTags.join(' ')].join(' ').toLowerCase()
        return matchesStatus && haystack.includes(needle)
      })
      .sort((left, right) => right.updatedAt - left.updatedAt)
  }, [entries, filter, search])

  const openEntry = (entryId?: string) => {
    if (!entryId) {
      navigate({ to: '/capture' as never })
      return
    }

    navigate({ to: '/capture' as never, search: { entryId } } as never)
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Journal</h2>
          <p className="mt-1 text-zinc-500">Track what is still open, what needs review, and what you learned most recently.</p>
        </div>
        <button
          type="button"
          onClick={() => openEntry()}
          className="rounded-2xl bg-orange-500 px-6 py-3 font-bold text-black transition-colors hover:bg-orange-600"
        >
          <span className="flex items-center gap-2">
            <Plus size={18} />
            New Entry
          </span>
        </button>
      </header>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by symbol, thesis, or setup"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 pl-12 pr-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
          />
        </div>

        <div className="flex overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          {(['all', 'idea', 'planned', 'active', 'closed', 'missed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap',
                filter === status ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200',
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredEntries.map((entry) => {
          const missingReview = (entry.status === 'closed' || entry.status === 'missed') && !hasReflection(entry)

          return (
            <article
              key={entry.id}
              className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-6 transition-colors hover:border-zinc-800"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xl font-bold">{entry.symbol}</h3>
                    <span className={cn('rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]', getStatusBadge(entry))}>
                      {entry.status}
                    </span>
                    {missingReview && (
                      <span className="rounded-full bg-red-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-red-300">
                        Needs attention
                      </span>
                    )}
                  </div>

                  <p className="max-w-2xl text-sm italic leading-relaxed text-zinc-300">"{entry.thesis}"</p>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs uppercase tracking-widest text-zinc-500">
                    <span>{dayjs(entry.updatedAt).format('MMM D, YYYY • HH:mm')}</span>
                    {entry.setupTags.length > 0 ? <span>Setup: {entry.setupTags.join(', ')}</span> : null}
                    {entry.actualEntryTime && entry.actualExitTime ? (
                      <span className="flex items-center gap-1">
                        <Clock3 size={12} />
                        Hold: {formatHoldTime(entry.actualEntryTime, entry.actualExitTime)}
                      </span>
                    ) : null}
                    {typeof entry.isCorrectPlan === 'boolean' ? <span>Plan: {entry.isCorrectPlan ? 'correct' : 'broken'}</span> : null}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 lg:items-end">
                  {entry.status === 'closed' ? (
                    <div className={cn('text-right font-mono text-2xl font-bold', entry.pnlPercentage && entry.pnlPercentage > 0 ? 'text-green-400' : 'text-red-400')}>
                      {entry.pnlPercentage && entry.pnlPercentage > 0 ? '+' : ''}
                      {entry.pnlPercentage ?? 0}%
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-400">
                      {getNextAction(entry)}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => openEntry(entry.id)}
                    className="rounded-2xl bg-zinc-800 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-zinc-700"
                  >
                    <span className="flex items-center gap-2">
                      {getNextAction(entry)}
                      <ArrowRight size={14} />
                    </span>
                  </button>
                </div>
              </div>

              {(entry.status === 'closed' || entry.status === 'missed') && (
                <div className="mt-4 rounded-2xl border border-zinc-900/60 bg-zinc-950/60 p-4 text-sm text-zinc-400">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-500">
                    <Target size={13} />
                    Latest learning
                  </div>
                  <p className="mt-2 line-clamp-2">{entry.lessons ?? entry.reflection ?? 'No review captured yet.'}</p>
                </div>
              )}
            </article>
          )
        })}

        {filteredEntries.length === 0 && (
          <div className="rounded-3xl border border-zinc-900 bg-zinc-900/30 py-20 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-900 text-zinc-600">
              <Search size={28} />
            </div>
            <p className="text-zinc-500">No journal entries match this view yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}

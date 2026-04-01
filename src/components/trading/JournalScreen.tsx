import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { Plus, Search } from 'lucide-react'
import {
  JournalActionButtons,
  JournalLearningPanel,
  JournalStatusBadge,
  TradeSideBadge,
} from '@/components/trading/journal/shared'
import { cn } from '@/lib/utils'
import {
  buildJournalEntryViewModel,
  filterJournalEntries,
} from '@/features/trading/selectors'
import { type CaptureIntent, type EntryStatus, type TradingEntry } from '@/features/trading/model'
import { useTradingStore } from '@/stores/trading'

export const JournalScreen = () => {
  const navigate = useNavigate()
  const entries = useTradingStore((state) => state.entries)
  const [filter, setFilter] = useState<EntryStatus | 'all'>('all')
  const [search, setSearch] = useState('')

  const filteredEntries = useMemo(() => {
    return filterJournalEntries(entries, filter, search)
  }, [entries, filter, search])

  const getIntentForEntry = (entry: TradingEntry): CaptureIntent => {
    switch (entry.status) {
      case 'idea':
        return 'plan'
      case 'planned':
        return 'activate'
      case 'active':
        return 'close'
      case 'closed':
        return 'review'
      case 'missed':
        return 'review'
    }
  }

  const openEntry = (entryId?: string, intent?: CaptureIntent) => {
    if (!entryId) {
      navigate({ to: '/capture' as never })
      return
    }

    navigate({ to: '/capture' as never, search: { entryId, intent } } as never)
  }

  const handleQuickAction = (entry: TradingEntry) => {
    openEntry(entry.id, getIntentForEntry(entry))
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Journal</h2>
          <p className="mt-1 text-zinc-300">Track what is still open, what needs review, and what you learned most recently.</p>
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
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by symbol, thesis, or setup"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 pl-12 pr-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-orange-500/50 focus:outline-none"
          />
        </div>

        <div className="flex overflow-x-auto rounded-xl border border-zinc-700 bg-zinc-900 p-1">
          {(['all', 'idea', 'planned', 'active', 'closed', 'missed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap',
                filter === status ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:text-white',
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredEntries.map((entry) => {
          const viewModel = buildJournalEntryViewModel(entry)

          return (
            <article
              key={entry.id}
              onClick={() => openEntry(entry.id)}
              className="cursor-pointer rounded-2xl border border-zinc-800 bg-zinc-900/65 p-6 shadow-lg shadow-black/20 transition-colors hover:border-zinc-700"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xl font-bold">{entry.symbol}</h3>
                    <TradeSideBadge side={entry.side} />
                    <JournalStatusBadge
                      status={entry.status}
                      positive={entry.status === 'closed' ? (entry.pnlPercentage ?? 0) > 0 : undefined}
                    />
                    {viewModel.needsAttention && (
                      <span className="rounded-full bg-red-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-red-300">
                        Needs attention
                      </span>
                    )}
                  </div>

                  <p className="max-w-2xl text-base leading-relaxed text-zinc-100">"{entry.thesis}"</p>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs uppercase tracking-widest text-zinc-400">
                    <span>{dayjs(entry.updatedAt).format('MMM D, YYYY • HH:mm')}</span>
                    {entry.setupTags.length > 0 ? <span>Setup: {entry.setupTags.join(', ')}</span> : null}
                    {viewModel.holdTime ? <span>Hold: {viewModel.holdTime}</span> : null}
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
                    <div className="rounded-2xl border border-zinc-800 bg-transparent px-4 py-3 text-right">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Next Step</p>
                      <p className="mt-1 text-sm font-medium text-zinc-200">{viewModel.nextActionLabel}</p>
                    </div>
                  )}

                  <JournalActionButtons
                    primaryLabel={viewModel.nextActionLabel}
                    onPrimary={() => handleQuickAction(entry)}
                    onSecondary={() => openEntry(entry.id)}
                  />
                </div>
              </div>

              {(entry.status === 'closed' || entry.status === 'missed') && (
                <JournalLearningPanel text={viewModel.latestLearning} />
              )}
            </article>
          )
        })}

        {filteredEntries.length === 0 && (
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 py-20 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-900 text-zinc-400">
              <Search size={28} />
            </div>
            <p className="text-zinc-300">
              {search || filter !== 'all'
                ? 'No journal entries match this view yet.'
                : 'No entries yet. Start with a quick idea capture.'}
            </p>
            {!search && filter === 'all' && (
              <button
                type="button"
                onClick={() => openEntry()}
                className="mt-6 rounded-2xl bg-orange-500 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-orange-600"
              >
                Create your first entry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

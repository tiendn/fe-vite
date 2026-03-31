import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { Search, Plus, Tag, Clock } from 'lucide-react'
import type { TradingEntry, EntryStatus } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

export const JournalScreen = () => {
  const navigate = useNavigate()
  const entries = useTradingStore((s) => s.entries)
  const [filter, setFilter] = useState<EntryStatus | 'all'>('all')
  const [search, setSearch] = useState('')

  const filteredEntries = entries.filter((entry) => {
    const matchesStatus = filter === 'all' || entry.status === filter
    const matchesSearch =
      entry.symbol.toLowerCase().includes(search.toLowerCase()) ||
      entry.asset.toLowerCase().includes(search.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const handleNewEntry = () => {
    navigate({ to: '/capture' as any })
  }

  const handleEditEntry = (entry: TradingEntry) => {
    navigate({ to: '/capture' as any, search: { entryId: entry.id } } as any)
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Journal</h2>
          <p className="text-zinc-500 mt-1">Review your past decisions and patterns.</p>
        </div>
        <button
          onClick={handleNewEntry}
          className="bg-orange-500 hover:bg-orange-600 text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-orange-500/20"
        >
          <Plus size={20} />
          New Entry
        </button>
      </header>

      <div className="flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input
            placeholder="Search by symbol or asset..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
          />
        </div>

        <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 overflow-x-auto">
          {(['all', 'idea', 'planned', 'active', 'closed', 'missed'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-medium uppercase tracking-wider transition-all whitespace-nowrap',
                filter === s ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredEntries.map((entry) => (
          <div
            key={entry.id}
            onClick={() => handleEditEntry(entry)}
            className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6 hover:border-zinc-800 transition-all group cursor-pointer"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg',
                    entry.status === 'closed'
                      ? entry.pnlPercentage && entry.pnlPercentage > 0
                        ? 'bg-green-500/10 text-green-500'
                        : 'bg-red-500/10 text-red-500'
                      : entry.status === 'active'
                        ? 'bg-blue-500/10 text-blue-500 animate-pulse'
                        : 'bg-zinc-800 text-zinc-400',
                  )}
                >
                  {entry.symbol.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg">{entry.symbol}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500 uppercase tracking-tighter font-bold">
                      {entry.asset}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 font-mono mt-0.5">
                    {dayjs(entry.createdAt).format('MMM D, YYYY • HH:mm')}
                  </p>
                </div>
              </div>

              <div className="text-right">
                {entry.status === 'closed' ? (
                  <div
                    className={cn(
                      'text-xl font-bold font-mono',
                      entry.pnlPercentage && entry.pnlPercentage > 0 ? 'text-green-500' : 'text-red-500',
                    )}
                  >
                    {entry.pnlPercentage && entry.pnlPercentage > 0 ? '+' : ''}
                    {entry.pnlPercentage}%
                    <span className="text-xs ml-1 opacity-60">({entry.rMultiple}R)</span>
                  </div>
                ) : (
                  <div
                    className={cn(
                      'text-sm font-bold uppercase tracking-widest italic',
                      entry.status === 'active' ? 'text-blue-500' : 'text-zinc-600',
                    )}
                  >
                    {entry.status}
                  </div>
                )}
              </div>
            </div>

            <p className="text-zinc-400 text-sm line-clamp-2 mb-4 leading-relaxed italic">"{entry.thesis}"</p>

            <div className="flex items-center gap-6 pt-4 border-t border-zinc-900/50">
              <div className="flex items-center gap-2 text-zinc-500">
                <Tag size={14} />
                <div className="flex gap-1">
                  {entry.setupTags.map((tag) => (
                    <span key={tag} className="text-[10px] uppercase font-bold tracking-wider">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 text-zinc-500">
                <Clock size={14} />
                <span className="text-[10px] uppercase font-bold tracking-wider">
                  {entry.actualEntryTime && entry.actualExitTime
                    ? dayjs(entry.actualExitTime - entry.actualEntryTime).format('H[h] m[m]')
                    : 'N/A'}
                </span>
              </div>

              {(entry.status === 'planned' || entry.status === 'active') && entry.capital && (
                <div className="flex items-center gap-2 text-zinc-500">
                  <span className="text-[10px] uppercase font-bold tracking-wider opacity-50">Vốn:</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider">${entry.capital}</span>
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <span
                  className={cn(
                    'text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-md',
                    entry.emotion === 'calm' ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500',
                  )}
                >
                  {entry.emotion}
                </span>
              </div>
            </div>
          </div>
        ))}

        {filteredEntries.length === 0 && (
          <div className="py-20 text-center space-y-4">
            <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto text-zinc-700">
              <Search size={32} />
            </div>
            <p className="text-zinc-500">No entries found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  )
}

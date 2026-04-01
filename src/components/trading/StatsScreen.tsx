import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, Brain, Target, TrendingUp } from 'lucide-react'
import {
  StatsCard,
  StatsEmptyHint,
  StatsKeyValue,
  StatsMiniCard,
  StatsPanel,
} from '@/components/trading/stats/shared'
import { cn } from '@/lib/utils'
import { PERIOD_FILTERS, type PeriodFilter } from '@/features/trading/model'
import { getEmotionPerformance, getScopedEntries, getStatsSummary } from '@/features/trading/selectors'
import { useTradingStore } from '@/stores/trading'

export const StatsScreen = () => {
  const entries = useTradingStore((state) => state.entries)
  const [period, setPeriod] = useState<PeriodFilter>('all')

  const scopedEntries = useMemo(() => getScopedEntries(entries, period), [entries, period])
  const summary = useMemo(() => getStatsSummary(scopedEntries), [scopedEntries])
  const closedEntries = useMemo(() => scopedEntries.filter((entry) => entry.status === 'closed'), [scopedEntries])
  const emotionPerformance = useMemo(() => getEmotionPerformance(scopedEntries), [scopedEntries])

  const reflectionCompletionRate =
    summary.reflectionBase > 0 ? (summary.reflectionCount / summary.reflectionBase) * 100 : 0
  const correctPlanRate =
    summary.correctPlanBase > 0 ? (summary.correctPlanCount / summary.correctPlanBase) * 100 : 0

  const winningEntries = closedEntries.filter((entry) => (entry.rMultiple ?? 0) > 0)
  const losingEntries = closedEntries.filter((entry) => (entry.rMultiple ?? 0) <= 0)
  const avgRWin =
    winningEntries.length > 0
      ? winningEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / winningEntries.length
      : 0
  const avgRLoss =
    losingEntries.length > 0
      ? Math.abs(losingEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / losingEntries.length)
      : 0
  const hasAnyData = scopedEntries.length > 0

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Stats</h2>
          <p className="mt-1 text-zinc-300">Review process quality first, then look for performance patterns underneath it.</p>
        </div>

        <div className="flex rounded-xl border border-zinc-700 bg-zinc-900 p-1">
          {PERIOD_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPeriod(value)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                period === value ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:text-white',
              )}
            >
              {value === 'all' ? 'All-time' : value}
            </button>
          ))}
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <StatsCard
          label="Expectancy"
          value={`${summary.expectancy.toFixed(2)}R`}
          subValue="Average edge per closed trade"
          icon={<TrendingUp size={18} />}
          colorClass="bg-green-500/10 text-green-400"
        />
        <StatsCard
          label="Correct Plan Rate"
          value={`${correctPlanRate.toFixed(0)}%`}
          subValue={`${summary.correctPlanCount}/${summary.correctPlanBase || 0} active + closed entries`}
          icon={<Target size={18} />}
          colorClass="bg-orange-500/10 text-orange-400"
        />
        <StatsCard
          label="Reflection Completion"
          value={`${reflectionCompletionRate.toFixed(0)}%`}
          subValue={`${summary.reflectionCount}/${summary.reflectionBase || 0} closed + missed outcomes`}
          icon={<Brain size={18} />}
          colorClass="bg-blue-500/10 text-blue-400"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <StatsPanel title="Activity Summary">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300">Activity Summary</h3>
            <Activity size={16} className="text-zinc-400" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {[
              ['Ideas', String(summary.ideas)],
              ['Planned', String(summary.planned)],
              ['Active', String(summary.active)],
              ['Closed', String(summary.closed)],
              ['Missed', String(summary.missed)],
              ['Total R', `${summary.totalR.toFixed(1)}R`],
            ].map(([label, value]) => (
              <StatsMiniCard key={label} label={label} value={value} />
            ))}
          </div>
        </StatsPanel>

        <StatsPanel title="Performance Summary">
          <div className="mt-6 space-y-4 text-sm text-zinc-200">
            <StatsKeyValue
              label="Win rate"
              value={summary.closed > 0 ? `${((summary.winCount / summary.closed) * 100).toFixed(1)}%` : '0.0%'}
            />
            <StatsKeyValue label="Average win" value={`${avgRWin.toFixed(2)}R`} />
            <StatsKeyValue label="Average loss" value={`${avgRLoss.toFixed(2)}R`} />
            <StatsKeyValue label="Closed trades in period" value={`${summary.closed}`} />
          </div>
        </StatsPanel>
      </section>

      <StatsPanel title="Emotion-linked Performance">
        {hasAnyData && emotionPerformance.length > 0 ? (
          <div className="mt-6 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={emotionPerformance}>
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#a1a1aa', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#a1a1aa', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px', color: '#fafafa' }}
                />
                <Bar dataKey="avgR" radius={[8, 8, 0, 0]}>
                  {emotionPerformance.map((entry) => (
                    <Cell key={entry.name} fill={entry.avgR >= 0 ? '#f97316' : '#ef4444'} fillOpacity={0.75} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <StatsEmptyHint>
            Add a few closed trades with reflections to unlock emotion-linked review.
          </StatsEmptyHint>
        )}
      </StatsPanel>
    </div>
  )
}

import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, Brain, Target, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PERIOD_FILTERS, type PeriodFilter, type TradingEntry } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'

const StatCard = ({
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
}) => (
  <div className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-6">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">{label}</span>
      <div className={cn('rounded-lg p-2', colorClass)}>{icon}</div>
    </div>
    <div className="mt-4 flex items-end gap-3">
      <span className="font-mono text-3xl font-bold tracking-tight">{value}</span>
      <span className="pb-1 text-xs text-zinc-500">{subValue}</span>
    </div>
  </div>
)

const getPeriodStart = (period: PeriodFilter) => {
  if (period === 'all') return 0

  const now = dayjs()
  return period === 'week' ? now.startOf('week').valueOf() : now.startOf('month').valueOf()
}

const isEntryInPeriod = (entry: TradingEntry, period: PeriodFilter) => {
  const start = getPeriodStart(period)
  if (period === 'all') return true

  if (entry.status === 'closed') {
    return (entry.actualExitTime ?? entry.updatedAt) >= start
  }

  if (entry.status === 'active') {
    return (entry.actualEntryTime ?? entry.updatedAt) >= start
  }

  return entry.createdAt >= start
}

export const StatsScreen = () => {
  const entries = useTradingStore((state) => state.entries)
  const [period, setPeriod] = useState<PeriodFilter>('all')

  const scopedEntries = useMemo(
    () => entries.filter((entry) => isEntryInPeriod(entry, period)),
    [entries, period],
  )

  const ideas = scopedEntries.filter((entry) => entry.status === 'idea')
  const planned = scopedEntries.filter((entry) => entry.status === 'planned')
  const active = scopedEntries.filter((entry) => entry.status === 'active')
  const closed = scopedEntries.filter((entry) => entry.status === 'closed')
  const missed = scopedEntries.filter((entry) => entry.status === 'missed')
  const outcomes = [...closed, ...missed]

  const winCount = closed.filter((entry) => (entry.pnlPercentage ?? 0) > 0).length
  const lossCount = closed.length - winCount
  const correctPlanCount = [...active, ...closed].filter((entry) => entry.isCorrectPlan === true).length
  const correctPlanBase = [...active, ...closed].filter((entry) => typeof entry.isCorrectPlan === 'boolean').length
  const reflectionCount = outcomes.filter((entry) => entry.reflection?.trim() && entry.lessons?.trim()).length
  const reflectionCompletionRate = outcomes.length > 0 ? (reflectionCount / outcomes.length) * 100 : 0
  const correctPlanRate = correctPlanBase > 0 ? (correctPlanCount / correctPlanBase) * 100 : 0

  const winningEntries = closed.filter((entry) => (entry.rMultiple ?? 0) > 0)
  const losingEntries = closed.filter((entry) => (entry.rMultiple ?? 0) <= 0)
  const avgRWin = winningEntries.length > 0 ? winningEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / winningEntries.length : 0
  const avgRLoss =
    losingEntries.length > 0
      ? Math.abs(losingEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / losingEntries.length)
      : 0
  const totalR = closed.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0)
  const expectancy =
    closed.length > 0
      ? (winCount / closed.length) * avgRWin - (lossCount / closed.length) * avgRLoss
      : 0

  const emotionPerformance = useMemo(() => {
    const groups = new Map<string, { name: string; avgR: number; count: number }>()

    closed.forEach((entry) => {
      if (!entry.emotion) return

      const current = groups.get(entry.emotion) ?? { name: entry.emotion, avgR: 0, count: 0 }
      current.avgR += entry.rMultiple ?? 0
      current.count += 1
      groups.set(entry.emotion, current)
    })

    return [...groups.values()].map((item) => ({
      name: item.name,
      avgR: Number((item.avgR / item.count).toFixed(2)),
      count: item.count,
    }))
  }, [closed])

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Stats</h2>
          <p className="mt-1 text-zinc-500">Review process quality first, then look for performance patterns underneath it.</p>
        </div>

        <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          {PERIOD_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPeriod(value)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                period === value ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200',
              )}
            >
              {value === 'all' ? 'All-time' : value}
            </button>
          ))}
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <StatCard
          label="Expectancy"
          value={`${expectancy.toFixed(2)}R`}
          subValue="Average edge per closed trade"
          icon={<TrendingUp size={18} />}
          colorClass="bg-green-500/10 text-green-400"
        />
        <StatCard
          label="Correct Plan Rate"
          value={`${correctPlanRate.toFixed(0)}%`}
          subValue={`${correctPlanCount}/${correctPlanBase || 0} active + closed entries`}
          icon={<Target size={18} />}
          colorClass="bg-orange-500/10 text-orange-400"
        />
        <StatCard
          label="Reflection Completion"
          value={`${reflectionCompletionRate.toFixed(0)}%`}
          subValue={`${reflectionCount}/${outcomes.length || 0} closed + missed outcomes`}
          icon={<Brain size={18} />}
          colorClass="bg-blue-500/10 text-blue-400"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Activity Summary</h3>
            <Activity size={16} className="text-zinc-600" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {[
              ['Ideas', ideas.length],
              ['Planned', planned.length],
              ['Active', active.length],
              ['Closed', closed.length],
              ['Missed', missed.length],
              ['Total R', `${totalR.toFixed(1)}R`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-zinc-900/80 bg-zinc-950/70 p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">{label}</p>
                <p className="mt-3 font-mono text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Performance Summary</h3>
          <div className="mt-6 space-y-4 text-sm text-zinc-300">
            <div className="flex items-center justify-between rounded-2xl border border-zinc-900/80 bg-zinc-950/70 px-4 py-4">
              <span>Win rate</span>
              <span className="font-mono font-bold">{closed.length > 0 ? `${((winCount / closed.length) * 100).toFixed(1)}%` : '0.0%'}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-zinc-900/80 bg-zinc-950/70 px-4 py-4">
              <span>Average win</span>
              <span className="font-mono font-bold">{avgRWin.toFixed(2)}R</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-zinc-900/80 bg-zinc-950/70 px-4 py-4">
              <span>Average loss</span>
              <span className="font-mono font-bold">{avgRLoss.toFixed(2)}R</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-zinc-900/80 bg-zinc-950/70 px-4 py-4">
              <span>Closed trades in period</span>
              <span className="font-mono font-bold">{closed.length}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Emotion-linked Performance</h3>
        <div className="mt-6 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={emotionPerformance}>
              <CartesianGrid stroke="#18181b" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                contentStyle={{ backgroundColor: '#09090b', border: '1px solid #18181b', borderRadius: '12px' }}
              />
              <Bar dataKey="avgR" radius={[8, 8, 0, 0]}>
                {emotionPerformance.map((entry) => (
                  <Cell key={entry.name} fill={entry.avgR >= 0 ? '#f97316' : '#ef4444'} fillOpacity={0.75} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}

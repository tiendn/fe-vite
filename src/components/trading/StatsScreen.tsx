import dayjs from 'dayjs'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'
import { TrendingUp, Target, Zap, Activity, BarChart3 } from 'lucide-react'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

const StatCard = ({
  label,
  value,
  subValue,
  icon,
  color,
}: {
  label: string
  value: string | number
  subValue?: string
  icon: React.ReactNode
  color: string
}) => (
  <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6 space-y-2">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest italic">{label}</span>
      <div className={cn('p-2 rounded-lg', color)}>{icon}</div>
    </div>
    <div className="flex items-baseline gap-2">
      <span className="text-3xl font-bold tracking-tighter font-mono">{value}</span>
      {subValue && <span className="text-xs text-zinc-500 font-medium">{subValue}</span>}
    </div>
  </div>
)

export const StatsScreen = () => {
  const entries = useTradingStore((s) => s.entries)
  const closedEntries = entries.filter((e) => e.status === 'closed')
  const winCount = closedEntries.filter((e) => e.pnlPercentage && e.pnlPercentage > 0).length
  const lossCount = closedEntries.length - winCount
  const winRate = closedEntries.length > 0 ? (winCount / closedEntries.length) * 100 : 0

  const totalR = closedEntries.reduce((acc, curr) => acc + (curr.rMultiple || 0), 0)
  const avgR = closedEntries.length > 0 ? totalR / closedEntries.length : 0

  // Expectancy = (Win Rate * Avg R Win) - (Loss Rate * Avg R Loss)
  const winningEntries = closedEntries.filter((e) => e.rMultiple && e.rMultiple > 0)
  const losingEntries = closedEntries.filter((e) => e.rMultiple && e.rMultiple <= 0)

  const avgRWin = winningEntries.length > 0 ? winningEntries.reduce((acc, curr) => acc + (curr.rMultiple || 0), 0) / winningEntries.length : 0
  const avgRLoss =
    losingEntries.length > 0
      ? Math.abs(losingEntries.reduce((acc, curr) => acc + (curr.rMultiple || 0), 0) / losingEntries.length)
      : 0

  const expectancy = winRate / 100 * avgRWin - (1 - winRate / 100) * avgRLoss

  // Calculate equity curve from actual entries
  let currentEquity = 10000
  const equityData = closedEntries
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((e) => {
      // Use pnl if available, otherwise estimate from pnlPercentage if capital is available
      const profit = e.pnl || (e.capital && e.pnlPercentage ? (e.capital * e.pnlPercentage) / 100 : 0)
      currentEquity += profit
      return {
        name: dayjs(e.createdAt).format('MM/DD'),
        equity: currentEquity,
      }
    })

  // Add initial point
  if (equityData.length > 0) {
    equityData.unshift({ name: 'Start', equity: 10000 })
  }

  const emotionData = [
    { name: 'Calm', count: entries.filter((e) => e.emotion === 'calm').length },
    { name: 'FOMO', count: entries.filter((e) => e.emotion === 'FOMO').length },
    { name: 'Anxious', count: entries.filter((e) => e.emotion === 'anxious').length },
    { name: 'Greedy', count: entries.filter((e) => e.emotion === 'greedy').length },
  ]

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">Performance Stats</h2>
        <p className="text-zinc-500 mt-1">Data-driven insights into your trading behavior.</p>
      </header>

      <div className="grid grid-cols-3 gap-6">
        <StatCard
          label="Win Rate"
          value={`${winRate.toFixed(1)}%`}
          subValue={`${winCount}W / ${lossCount}L`}
          icon={<Target size={18} />}
          color="bg-orange-500/10 text-orange-500"
        />
        <StatCard
          label="Total R"
          value={`${totalR.toFixed(1)}R`}
          subValue={`Avg: ${avgR.toFixed(2)}R`}
          icon={<TrendingUp size={18} />}
          color="bg-green-500/10 text-green-500"
        />
        <StatCard
          label="Expectancy"
          value={expectancy.toFixed(2)}
          subValue="R per trade"
          icon={<Zap size={18} />}
          color="bg-blue-500/10 text-blue-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-widest italic text-zinc-400">Equity Curve</h3>
            <Activity size={16} className="text-zinc-600" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={equityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#18181b" vertical={false} />
                <XAxis dataKey="name" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #18181b', borderRadius: '12px' }}
                  itemStyle={{ color: '#f97316' }}
                />
                <Line
                  type="monotone"
                  dataKey="equity"
                  stroke="#f97316"
                  strokeWidth={3}
                  dot={{ fill: '#f97316', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-widest italic text-zinc-400">
              Emotion Distribution
            </h3>
            <BarChart3 size={16} className="text-zinc-600" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={emotionData}>
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #18181b', borderRadius: '12px' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {emotionData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#f97316'} fillOpacity={0.6} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-8 text-center space-y-4">
        <h3 className="text-lg font-bold italic">
          "Đúng hay sai không quan trọng, cái chính là kiếm được bao nhiêu khi đúng và mất bao nhiêu khi sai."
        </h3>
        <p className="text-zinc-500 text-sm max-w-xl mx-auto">
          Your process is more important than your outcome. Focus on discipline, execution, and emotional
          control.
        </p>
      </div>
    </div>
  )
}

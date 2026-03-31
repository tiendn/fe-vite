import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { motion, AnimatePresence } from 'motion/react'
import {
  CheckCircle2,
  XCircle,
  Info,
  Target,
  TrendingUp,
  ShieldAlert,
  Heart,
  MessageSquare,
  ChevronRight,
  Save,
  X,
} from 'lucide-react'
import type { TradingEntry, EntryStatus, Emotion } from '@/models/trading'
import { EMOTIONS, ENTRY_STATUSES, ASSET_TYPES } from '@/models/trading'
import { useTradingStore } from '@/stores/trading'
import { cn } from '@/lib/utils'

interface CaptureScreenProps {
  initialEntry?: TradingEntry | null
}

export const CaptureScreen = ({ initialEntry }: CaptureScreenProps) => {
  const navigate = useNavigate()
  const addEntry = useTradingStore((s) => s.addEntry)
  const updateEntry = useTradingStore((s) => s.updateEntry)

  const [status, setStatus] = useState<EntryStatus>(initialEntry?.status || 'idea')
  const [formData, setFormData] = useState<Partial<TradingEntry>>(
    initialEntry || {
      asset: 'Crypto',
      symbol: '',
      thesis: '',
      setupTags: [],
      emotion: 'calm',
      emotionIntensity: 3,
      reflection: '',
      lessons: '',
      capital: 10000,
      size: 0,
      isCorrectPlan: true,
    },
  )

  useEffect(() => {
    if (initialEntry) {
      setFormData(initialEntry)
      setStatus(initialEntry.status)
    } else {
      setFormData({
        asset: 'Crypto',
        symbol: '',
        thesis: '',
        setupTags: [],
        emotion: 'calm',
        emotionIntensity: 3,
        reflection: '',
        lessons: '',
        capital: 10000,
        size: 0,
        isCorrectPlan: true,
      })
      setStatus('idea')
    }
  }, [initialEntry])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    const numValue = e.target.type === 'number' ? Number(value) : value

    setFormData((prev) => {
      const newData = { ...prev, [name]: numValue }

      // Auto-calculate PnL% and R-Multiple if we have the necessary data
      if (status === 'closed') {
        const entry = newData.actualEntry || newData.entryPlan || 0
        const exit = newData.actualExit || 0
        const sl = newData.stopLoss || 0

        if (entry > 0 && exit > 0) {
          // PnL %
          const pnlPct = ((exit - entry) / entry) * 100
          newData.pnlPercentage = Number(pnlPct.toFixed(2))

          // PnL (Absolute)
          if (newData.capital) {
            newData.pnl = Number((newData.capital * pnlPct) / 100).toFixed(2) as any
          }

          // R Multiple
          if (sl > 0 && sl !== entry) {
            const risk = Math.abs(entry - sl)
            const reward = exit - entry
            newData.rMultiple = Number((reward / risk).toFixed(2))
          }
        }
      }

      return newData
    })
  }

  const handleStatusChange = (newStatus: EntryStatus) => {
    setStatus(newStatus)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const entryData = { ...formData, status }

    if (initialEntry?.id) {
      updateEntry(initialEntry.id, entryData)
    } else {
      addEntry(entryData as Omit<TradingEntry, 'id' | 'createdAt' | 'updatedAt'>)
    }

    navigate({ to: '/' })
  }

  const getStatusColor = (s: EntryStatus) => {
    switch (s) {
      case 'idea':
        return 'text-blue-400'
      case 'planned':
        return 'text-orange-400'
      case 'active':
        return 'text-yellow-400'
      case 'closed':
        return 'text-green-400'
      case 'missed':
        return 'text-zinc-500'
      default:
        return 'text-zinc-400'
    }
  }

  return (
    <div className="space-y-8 pb-32">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate({ to: '/' })}
            className="p-2 hover:bg-zinc-900 rounded-lg text-zinc-500 transition-colors"
          >
            <X size={20} />
          </button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{initialEntry ? 'Edit Entry' : 'New Entry'}</h2>
            <p className="text-zinc-500 mt-1 flex items-center gap-2">
              Status:{' '}
              <span className={cn('font-bold uppercase tracking-widest text-xs', getStatusColor(status))}>
                {status}
              </span>
            </p>
          </div>
        </div>

        <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 overflow-x-auto">
          {ENTRY_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleStatusChange(s)}
              className={cn(
                'px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap',
                status === s ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6">
          {/* STEP 1: IDEA */}
          <section
            className={cn(
              'bg-zinc-900/50 border rounded-2xl p-6 space-y-4 transition-all duration-500',
              status === 'idea'
                ? 'border-blue-500/30 ring-1 ring-blue-500/10'
                : 'border-zinc-900 opacity-60 grayscale-[0.5]',
            )}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-blue-400">
                <Info size={16} />
                <h3 className="text-sm font-semibold uppercase tracking-widest italic">1. The Idea</h3>
              </div>
              {status !== 'idea' && <CheckCircle2 size={16} className="text-blue-500" />}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Asset</label>
                <select
                  name="asset"
                  value={formData.asset}
                  onChange={handleInputChange}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
                >
                  {ASSET_TYPES.map((asset) => (
                    <option key={asset}>{asset}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Symbol</label>
                <input
                  name="symbol"
                  placeholder="e.g. BTC/USDT"
                  value={formData.symbol}
                  onChange={handleInputChange}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Thesis</label>
              <textarea
                name="thesis"
                placeholder="Why this trade?"
                rows={3}
                value={formData.thesis}
                onChange={handleInputChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500/50 transition-colors resize-none"
              />
            </div>

            {status === 'idea' && (
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => handleStatusChange('planned')}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                >
                  Plan Trade <ChevronRight size={14} />
                </button>
              </div>
            )}
          </section>

          {/* STEP 2: PLAN */}
          <AnimatePresence>
            {(['planned', 'active', 'closed', 'missed'] as EntryStatus[]).includes(status) && (
              <motion.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className={cn(
                  'bg-zinc-900/50 border rounded-2xl p-6 space-y-4 transition-all duration-500 overflow-hidden',
                  status === 'planned'
                    ? 'border-orange-500/30 ring-1 ring-orange-500/10'
                    : 'border-zinc-900 opacity-60 grayscale-[0.5]',
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-orange-400">
                    <Target size={16} />
                    <h3 className="text-sm font-semibold uppercase tracking-widest italic">2. The Plan</h3>
                  </div>
                  {(['active', 'closed', 'missed'] as EntryStatus[]).includes(status) && (
                    <CheckCircle2 size={16} className="text-orange-500" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                      Capital (Vốn)
                    </label>
                    <input
                      name="capital"
                      type="number"
                      value={formData.capital || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                      Amount (Size)
                    </label>
                    <input
                      name="size"
                      type="number"
                      placeholder="Position size"
                      value={formData.size || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Entry</label>
                    <input
                      name="entryPlan"
                      type="number"
                      value={formData.entryPlan || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                      Stop Loss
                    </label>
                    <input
                      name="stopLoss"
                      type="number"
                      value={formData.stopLoss || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                      Target
                    </label>
                    <input
                      name="target"
                      type="number"
                      value={formData.target || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                    />
                  </div>
                </div>

                {status === 'planned' && (
                  <div className="pt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => handleStatusChange('active')}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-black py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                    >
                      Enter Trade <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange('missed')}
                      className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                    >
                      Missed <XCircle size={14} />
                    </button>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          {/* STEP 3: ACTIVE / CLOSED */}
          <AnimatePresence>
            {(status === 'active' || status === 'closed') && (
              <motion.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className={cn(
                  'bg-zinc-900/50 border rounded-2xl p-6 space-y-4 transition-all duration-500 overflow-hidden',
                  status === 'active'
                    ? 'border-yellow-500/30 ring-1 ring-yellow-500/10'
                    : 'border-zinc-900 opacity-60 grayscale-[0.5]',
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-yellow-400">
                    <TrendingUp size={16} />
                    <h3 className="text-sm font-semibold uppercase tracking-widest italic">3. Execution</h3>
                  </div>
                  {status === 'closed' && <CheckCircle2 size={16} className="text-green-500" />}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                      Actual Entry
                    </label>
                    <input
                      name="actualEntry"
                      type="number"
                      value={formData.actualEntry || ''}
                      onChange={handleInputChange}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-500/50 transition-colors"
                    />
                  </div>
                  {status === 'closed' && (
                    <div className="space-y-2">
                      <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        Actual Exit
                      </label>
                      <input
                        name="actualExit"
                        type="number"
                        value={formData.actualExit || ''}
                        onChange={handleInputChange}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500/50 transition-colors"
                      />
                    </div>
                  )}
                </div>

                {status === 'closed' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        PnL %
                      </label>
                      <input
                        name="pnlPercentage"
                        type="number"
                        value={formData.pnlPercentage || ''}
                        onChange={handleInputChange}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500/50 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        R Multiple
                      </label>
                      <input
                        name="rMultiple"
                        type="number"
                        value={formData.rMultiple || ''}
                        onChange={handleInputChange}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500/50 transition-colors"
                      />
                    </div>
                  </div>
                )}

                {status === 'active' && (
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => handleStatusChange('closed')}
                      className="w-full bg-green-500 hover:bg-green-600 text-black py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                    >
                      Close Trade <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          {/* MISSED REASON */}
          <AnimatePresence>
            {status === 'missed' && (
              <motion.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-zinc-900/50 border border-zinc-500/30 rounded-2xl p-6 space-y-4 overflow-hidden"
              >
                <div className="flex items-center gap-2 text-zinc-400 mb-2">
                  <ShieldAlert size={16} />
                  <h3 className="text-sm font-semibold uppercase tracking-widest italic">Missed Reason</h3>
                </div>
                <textarea
                  name="missedReason"
                  placeholder="Why did you skip this?"
                  rows={2}
                  value={formData.missedReason || ''}
                  onChange={handleInputChange}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-zinc-500/50 transition-colors resize-none"
                />
              </motion.section>
            )}
          </AnimatePresence>

          {/* FINAL STEP: REFLECTION (Only for closed/missed) */}
          <AnimatePresence>
            {(status === 'closed' || status === 'missed') && (
              <motion.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-zinc-900/50 border border-zinc-900 rounded-2xl p-6 space-y-6 overflow-hidden"
              >
                <div className="flex items-center gap-2 text-zinc-400 mb-2">
                  <Heart size={16} />
                  <h3 className="text-sm font-semibold uppercase tracking-widest italic">Reflection</h3>
                </div>

                <div className="space-y-4">
                  <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                    Primary Emotion
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EMOTIONS.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, emotion: e as Emotion }))}
                        className={cn(
                          'px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all uppercase tracking-wider',
                          formData.emotion === e
                            ? 'bg-orange-500/10 border-orange-500 text-orange-500'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700',
                        )}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-zinc-400 mb-2">
                    <MessageSquare size={16} />
                    <h3 className="text-sm font-semibold uppercase tracking-widest italic">
                      Post-Trade Review
                    </h3>
                  </div>
                  <textarea
                    name="reflection"
                    placeholder="What did you learn? What went well?"
                    rows={3}
                    value={formData.reflection || ''}
                    onChange={handleInputChange}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors resize-none"
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-lg px-4">
          <button
            type="submit"
            className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-4 rounded-2xl transition-all shadow-xl shadow-orange-500/20 flex items-center justify-center gap-2 group"
          >
            <Save size={18} />
            {initialEntry ? 'Update Entry' : 'Save Entry'}
          </button>
        </div>
      </form>
    </div>
  )
}

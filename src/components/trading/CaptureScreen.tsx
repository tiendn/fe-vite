import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, CheckCircle2, ChevronRight, Clock3, Heart, Save, Target, TrendingUp, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  EMOTIONS,
  type Emotion,
  type EntryStatus,
  type TradingEntry,
  type TradingEntryDraft,
} from '@/models/trading'
import { useTradingStore } from '@/stores/trading'

interface CaptureScreenProps {
  initialEntry?: TradingEntry | null
}

const toDatetimeLocal = (timestamp?: number) => {
  if (!timestamp) return ''

  const date = new Date(timestamp)
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const fromDatetimeLocal = (value: string) => {
  if (!value) return undefined

  const timestamp = new Date(value).getTime()
  return Number.isNaN(timestamp) ? undefined : timestamp
}

const createEmptyDraft = (): TradingEntryDraft => ({
  status: 'idea',
  symbol: '',
  thesis: '',
  setupTags: [],
  positionSizingMode: 'size',
})

const getStatusTone = (status: EntryStatus) => {
  switch (status) {
    case 'idea':
      return 'text-blue-400 border-blue-500/30 ring-blue-500/10'
    case 'planned':
      return 'text-orange-400 border-orange-500/30 ring-orange-500/10'
    case 'active':
      return 'text-yellow-400 border-yellow-500/30 ring-yellow-500/10'
    case 'closed':
      return 'text-green-400 border-green-500/30 ring-green-500/10'
    case 'missed':
      return 'text-zinc-400 border-zinc-500/30 ring-zinc-500/10'
  }
}

export const CaptureScreen = ({ initialEntry }: CaptureScreenProps) => {
  const navigate = useNavigate()
  const addEntry = useTradingStore((state) => state.addEntry)
  const updateEntry = useTradingStore((state) => state.updateEntry)

  const [status, setStatus] = useState<EntryStatus>(initialEntry?.status ?? 'idea')
  const [formData, setFormData] = useState<TradingEntryDraft>(initialEntry ?? createEmptyDraft())
  const [errors, setErrors] = useState<string[]>([])
  const [entryTimeMode, setEntryTimeMode] = useState<'now' | 'manual'>('now')
  const [exitTimeMode, setExitTimeMode] = useState<'now' | 'manual'>('now')

  useEffect(() => {
    if (initialEntry) {
      setStatus(initialEntry.status)
      setFormData(initialEntry)
      setEntryTimeMode(initialEntry.actualEntryTime ? 'manual' : 'now')
      setExitTimeMode(initialEntry.actualExitTime ? 'manual' : 'now')
      return
    }

    setStatus('idea')
    setFormData(createEmptyDraft())
    setEntryTimeMode('now')
    setExitTimeMode('now')
  }, [initialEntry])

  const statusTone = useMemo(() => getStatusTone(status), [status])

  const updateField = <K extends keyof TradingEntryDraft>(field: K, value: TradingEntryDraft[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const updateTags = (value: string) => {
    updateField(
      'setupTags',
      value
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    )
  }

  const handleSubmit = (targetStatus: EntryStatus) => {
    const nextEntry: TradingEntryDraft = {
      ...formData,
      status: targetStatus,
      actualEntryTime: targetStatus === 'active' || targetStatus === 'closed'
        ? entryTimeMode === 'now'
          ? formData.actualEntryTime ?? Date.now()
          : formData.actualEntryTime
        : formData.actualEntryTime,
      actualExitTime: targetStatus === 'closed'
        ? exitTimeMode === 'now'
          ? formData.actualExitTime ?? Date.now()
          : formData.actualExitTime
        : formData.actualExitTime,
    }

    const result = initialEntry?.id ? updateEntry(initialEntry.id, nextEntry) : addEntry(nextEntry)

    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors([])
    navigate({ to: '/' })
  }

  const primaryActionLabel = (() => {
    switch (status) {
      case 'idea':
        return 'Save Idea'
      case 'planned':
        return 'Save Plan'
      case 'active':
        return 'Save Active Trade'
      case 'closed':
        return 'Save Review'
      case 'missed':
        return 'Save Missed Trade'
    }
  })()

  return (
    <div className="space-y-8 pb-28">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => navigate({ to: '/' })}
            className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-200"
          >
            <X size={18} />
          </button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{initialEntry ? 'Review Entry' : 'New Entry'}</h2>
            <p className="mt-1 text-sm text-zinc-500">Capture quickly first, then tighten the plan before execution.</p>
          </div>
        </div>

        <div className={cn('rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.24em]', statusTone.split(' ')[0])}>
          {status}
        </div>
      </header>

      {errors.length > 0 && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <AlertCircle size={16} />
            <span>There are still a few things to complete</span>
          </div>
          <ul className="space-y-1 text-red-100/90">
            {errors.map((error) => (
              <li key={error}>- {error}</li>
            ))}
          </ul>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          handleSubmit(status)
        }}
        className="space-y-6"
      >
        <section className={cn('rounded-2xl border bg-zinc-900/50 p-6 ring-1', statusTone)}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-400">
              <Target size={16} />
              <h3 className="text-sm font-semibold uppercase tracking-widest italic">1. The Idea</h3>
            </div>
            {status !== 'idea' && <CheckCircle2 size={16} className="text-blue-500" />}
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Symbol</label>
              <input
                value={formData.symbol}
                onChange={(event) => updateField('symbol', event.target.value)}
                placeholder="e.g. BTC/USDT"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-blue-500/50 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Thesis</label>
              <textarea
                value={formData.thesis}
                onChange={(event) => updateField('thesis', event.target.value)}
                placeholder="Why is this setup worth tracking?"
                rows={3}
                className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-blue-500/50 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Setup Tags</label>
                <input
                  value={formData.setupTags.join(', ')}
                  onChange={(event) => updateTags(event.target.value)}
                  placeholder="breakout, retest, trend"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-blue-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">TradingView Snapshot</label>
                <input
                  value={formData.tradingViewSnapshot ?? ''}
                  onChange={(event) => updateField('tradingViewSnapshot', event.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-blue-500/50 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Context</label>
              <textarea
                value={formData.context ?? ''}
                onChange={(event) => updateField('context', event.target.value)}
                placeholder="Anything relevant about market context, timing, or invalidation clues."
                rows={2}
                className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-blue-500/50 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {status !== 'idea' && (
          <section className="rounded-2xl border border-orange-500/30 bg-zinc-900/50 p-6 ring-1 ring-orange-500/10">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-orange-400">
                <Target size={16} />
                <h3 className="text-sm font-semibold uppercase tracking-widest italic">2. The Plan</h3>
              </div>
              {status === 'active' || status === 'closed' ? <CheckCircle2 size={16} className="text-orange-500" /> : null}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Capital</label>
                <input
                  type="number"
                  value={formData.capital ?? ''}
                  onChange={(event) => updateField('capital', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Sizing Mode</label>
                <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                  {(['size', 'risk'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField('positionSizingMode', mode)}
                      className={cn(
                        'flex-1 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest transition-colors',
                        formData.positionSizingMode === mode
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-500 hover:text-zinc-200',
                      )}
                    >
                      {mode === 'size' ? 'Amount' : 'Risk %'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Entry Plan</label>
                <input
                  type="number"
                  value={formData.entryPlan ?? ''}
                  onChange={(event) => updateField('entryPlan', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Stop Loss</label>
                <input
                  type="number"
                  value={formData.stopLoss ?? ''}
                  onChange={(event) => updateField('stopLoss', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Target</label>
                <input
                  type="number"
                  value={formData.target ?? ''}
                  onChange={(event) => updateField('target', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {formData.positionSizingMode === 'risk' ? (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Risk %</label>
                  <input
                    type="number"
                    value={formData.inputRiskPercentage ?? ''}
                    onChange={(event) =>
                      updateField('inputRiskPercentage', event.target.value === '' ? undefined : Number(event.target.value))
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Amount</label>
                  <input
                    type="number"
                    value={formData.size ?? ''}
                    onChange={(event) => updateField('size', event.target.value === '' ? undefined : Number(event.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Leverage</label>
                <input
                  type="number"
                  value={formData.leverage ?? ''}
                  onChange={(event) => updateField('leverage', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Invalidation</label>
                <textarea
                  value={formData.invalidation ?? ''}
                  onChange={(event) => updateField('invalidation', event.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm text-zinc-300">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Auto-compute Preview</p>
                <div className="mt-3 space-y-2">
                  <p>Risk amount: {formData.riskAmount ? `$${formData.riskAmount}` : 'Will calculate after save'}</p>
                  <p>Risk %: {formData.computedRiskPercentage ? `${formData.computedRiskPercentage}%` : 'Will calculate after save'}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {(status === 'active' || status === 'closed') && (
          <section className="rounded-2xl border border-yellow-500/30 bg-zinc-900/50 p-6 ring-1 ring-yellow-500/10">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-yellow-400">
                <TrendingUp size={16} />
                <h3 className="text-sm font-semibold uppercase tracking-widest italic">3. Execution</h3>
              </div>
              {status === 'closed' ? <CheckCircle2 size={16} className="text-green-500" /> : null}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Actual Entry</label>
                <input
                  type="number"
                  value={formData.actualEntry ?? ''}
                  onChange={(event) => updateField('actualEntry', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-yellow-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Entry Time</label>
                <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEntryTimeMode('now')
                        updateField('actualEntryTime', Date.now())
                      }}
                      className={cn(
                        'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
                        entryTimeMode === 'now' ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                      )}
                    >
                      Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryTimeMode('manual')}
                      className={cn(
                        'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
                        entryTimeMode === 'manual' ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                      )}
                    >
                      Manual
                    </button>
                  </div>
                  {entryTimeMode === 'manual' ? (
                    <input
                      type="datetime-local"
                      value={toDatetimeLocal(formData.actualEntryTime)}
                      onChange={(event) => updateField('actualEntryTime', fromDatetimeLocal(event.target.value))}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-yellow-500/50 focus:outline-none"
                    />
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-zinc-400">
                      <Clock3 size={14} />
                      Timestamp will use the current time on save
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-zinc-500">Plan Check</p>
              <div className="flex gap-2">
                {[true, false].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    onClick={() => updateField('isCorrectPlan', value)}
                    className={cn(
                      'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-widest',
                      formData.isCorrectPlan === value ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                    )}
                  >
                    {value ? 'Correct Plan' : 'Broke Plan'}
                  </button>
                ))}
              </div>
            </div>

            {status === 'closed' && (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Actual Exit</label>
                  <input
                    type="number"
                    value={formData.actualExit ?? ''}
                    onChange={(event) => updateField('actualExit', event.target.value === '' ? undefined : Number(event.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-green-500/50 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Exit Time</label>
                  <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setExitTimeMode('now')
                          updateField('actualExitTime', Date.now())
                        }}
                        className={cn(
                          'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
                          exitTimeMode === 'now' ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                        )}
                      >
                        Now
                      </button>
                      <button
                        type="button"
                        onClick={() => setExitTimeMode('manual')}
                        className={cn(
                          'rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest',
                          exitTimeMode === 'manual' ? 'bg-zinc-800 text-white' : 'text-zinc-500',
                        )}
                      >
                        Manual
                      </button>
                    </div>
                    {exitTimeMode === 'manual' ? (
                      <input
                        type="datetime-local"
                        value={toDatetimeLocal(formData.actualExitTime)}
                        onChange={(event) => updateField('actualExitTime', fromDatetimeLocal(event.target.value))}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-green-500/50 focus:outline-none"
                      />
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-zinc-400">
                        <Clock3 size={14} />
                        Timestamp will use the current time on save
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {(status === 'closed' || status === 'missed') && (
          <section className="rounded-2xl border border-zinc-700 bg-zinc-900/50 p-6">
            <div className="mb-4 flex items-center gap-2 text-zinc-300">
              <Heart size={16} />
              <h3 className="text-sm font-semibold uppercase tracking-widest italic">4. Reflection</h3>
            </div>

            {status === 'missed' && (
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Missed Reason</label>
                <textarea
                  value={formData.missedReason ?? ''}
                  onChange={(event) => updateField('missedReason', event.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-zinc-500/50 focus:outline-none"
                />
              </div>
            )}

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Primary Emotion</label>
              <div className="flex flex-wrap gap-2">
                {EMOTIONS.map((emotion) => (
                  <button
                    key={emotion}
                    type="button"
                    onClick={() => updateField('emotion', emotion as Emotion)}
                    className={cn(
                      'rounded-full border px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-all',
                      formData.emotion === emotion
                        ? 'border-orange-500 bg-orange-500/10 text-orange-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700',
                    )}
                  >
                    {emotion}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Emotion Intensity</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateField('emotionIntensity', value as TradingEntryDraft['emotionIntensity'])}
                    className={cn(
                      'h-10 w-10 rounded-full border text-xs font-bold transition-colors',
                      formData.emotionIntensity === value
                        ? 'border-orange-500 bg-orange-500 text-black'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500',
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Reflection</label>
              <textarea
                value={formData.reflection ?? ''}
                onChange={(event) => updateField('reflection', event.target.value)}
                placeholder="What happened in this trade? What did you do well or poorly?"
                rows={3}
                className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
              />
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Lessons</label>
              <textarea
                value={formData.lessons ?? ''}
                onChange={(event) => updateField('lessons', event.target.value)}
                placeholder="What rule or lesson should carry into the next trade?"
                rows={2}
                className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm transition-colors focus:border-orange-500/50 focus:outline-none"
              />
            </div>
          </section>
        )}

        <div className="fixed bottom-8 left-1/2 w-full max-w-3xl -translate-x-1/2 px-4">
          <div className="flex flex-wrap gap-3 rounded-3xl border border-zinc-900 bg-zinc-950/90 p-3 shadow-2xl shadow-black/30 backdrop-blur">
            <button
              type="submit"
              className="flex-1 rounded-2xl bg-orange-500 py-4 font-bold text-black transition-colors hover:bg-orange-600"
            >
              <span className="flex items-center justify-center gap-2">
                <Save size={16} />
                {primaryActionLabel}
              </span>
            </button>

            {status === 'idea' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('planned')
                    handleSubmit('planned')
                  }}
                  className="rounded-2xl bg-zinc-800 px-5 py-4 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-zinc-700"
                >
                  <span className="flex items-center gap-2">
                    Upgrade to Planned <ChevronRight size={14} />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('missed')
                    handleSubmit('missed')
                  }}
                  className="rounded-2xl bg-zinc-900 px-5 py-4 text-xs font-bold uppercase tracking-widest text-zinc-300 transition-colors hover:bg-zinc-800"
                >
                  Mark Missed
                </button>
              </>
            )}

            {status === 'planned' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('active')
                    handleSubmit('active')
                  }}
                  className="rounded-2xl bg-yellow-500 px-5 py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-yellow-400"
                >
                  Mark Active
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('missed')
                    handleSubmit('missed')
                  }}
                  className="rounded-2xl bg-zinc-900 px-5 py-4 text-xs font-bold uppercase tracking-widest text-zinc-300 transition-colors hover:bg-zinc-800"
                >
                  Mark Missed
                </button>
              </>
            )}

            {status === 'active' && (
              <button
                type="button"
                onClick={() => {
                  setStatus('closed')
                }}
                className="rounded-2xl bg-green-500 px-5 py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400"
              >
                Close Trade
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

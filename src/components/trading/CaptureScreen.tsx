import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, ChevronRight, Heart, Save, Target, TrendingUp, X } from 'lucide-react'
import {
  CaptureChecklist,
  CaptureHint,
  CaptureSectionHeader,
  TimeModeField,
} from '@/components/trading/capture/shared'
import { cn } from '@/lib/utils'
import {
  EMOTIONS,
  computeTradingEntry,
  normalizeTradingEntry,
  type CaptureIntent,
  type Emotion,
  type EntryStatus,
  type TradingEntry,
  type TradingEntryDraft,
} from '@/features/trading/model'
import { useTradingStore } from '@/stores/trading'

interface CaptureScreenProps {
  initialEntry?: TradingEntry | null
  initialIntent?: CaptureIntent
}

interface ConfirmActionState {
  title: string
  description: string
  confirmLabel: string
  tone: 'warning' | 'danger'
  run: () => void
}

type IntentSection = 'plan' | 'execution' | 'reflection'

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
  side: 'long',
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

const getStatusChecklist = (status: EntryStatus) => {
  switch (status) {
    case 'idea':
      return ['Symbol', 'Thesis']
    case 'planned':
      return ['Entry', 'Stop loss', 'Target', 'Capital', 'Position sizing']
    case 'active':
      return ['Actual entry', 'Entry time', 'Plan check']
    case 'closed':
      return ['Actual exit', 'Exit time', 'Emotion', 'Reflection', 'Lessons']
    case 'missed':
      return ['Missed reason', 'Emotion', 'Reflection', 'Lessons']
  }
}

const resolveStatusFromIntent = (intent?: CaptureIntent, currentStatus?: EntryStatus): EntryStatus | undefined => {
  if (!intent) return currentStatus

  switch (intent) {
    case 'plan':
      return 'planned'
    case 'activate':
      return 'active'
    case 'close':
    case 'review':
      return currentStatus === 'missed' ? 'missed' : 'closed'
    case 'miss':
      return 'missed'
  }
}

const resolveSectionFromIntent = (intent?: CaptureIntent): IntentSection | undefined => {
  if (!intent) return undefined

  switch (intent) {
    case 'plan':
      return 'plan'
    case 'activate':
    case 'close':
      return 'execution'
    case 'review':
    case 'miss':
      return 'reflection'
  }
}

export const CaptureScreen = ({ initialEntry, initialIntent }: CaptureScreenProps) => {
  const navigate = useNavigate()
  const addEntry = useTradingStore((state) => state.addEntry)
  const updateEntry = useTradingStore((state) => state.updateEntry)

  const [status, setStatus] = useState<EntryStatus>(initialEntry?.status ?? 'idea')
  const [formData, setFormData] = useState<TradingEntryDraft>(initialEntry ?? createEmptyDraft())
  const [errors, setErrors] = useState<string[]>([])
  const [entryTimeMode, setEntryTimeMode] = useState<'now' | 'manual'>('now')
  const [exitTimeMode, setExitTimeMode] = useState<'now' | 'manual'>('now')
  const [snapshotPreviewFailed, setSnapshotPreviewFailed] = useState(false)
  const [isSnapshotOpen, setIsSnapshotOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null)
  const [highlightedSection, setHighlightedSection] = useState<IntentSection | null>(null)
  const planSectionRef = useRef<HTMLElement | null>(null)
  const executionSectionRef = useRef<HTMLElement | null>(null)
  const reflectionSectionRef = useRef<HTMLElement | null>(null)
  const initialDraftRef = useRef<TradingEntryDraft>({ ...createEmptyDraft() })

  useEffect(() => {
    if (initialEntry) {
      const resolvedStatus = resolveStatusFromIntent(initialIntent, initialEntry.status) ?? initialEntry.status
      const seededEntry = { ...initialEntry, side: initialEntry.side ?? 'long' }

      initialDraftRef.current = { ...seededEntry, status: resolvedStatus }
      setStatus(resolvedStatus)
      setFormData(seededEntry)
      setEntryTimeMode(initialEntry.actualEntryTime ? 'manual' : 'now')
      setExitTimeMode(initialEntry.actualExitTime ? 'manual' : 'now')
      return
    }

    const resolvedStatus = resolveStatusFromIntent(initialIntent, 'idea') ?? 'idea'
    const emptyDraft = createEmptyDraft()

    initialDraftRef.current = { ...emptyDraft, status: resolvedStatus }
    setStatus(resolvedStatus)
    setFormData(emptyDraft)
    setEntryTimeMode('now')
    setExitTimeMode('now')
  }, [initialEntry, initialIntent])

  useEffect(() => {
    setSnapshotPreviewFailed(false)
    setIsSnapshotOpen(false)
  }, [formData.tradingViewSnapshot])

  useEffect(() => {
    if (!initialIntent) return

    const targetSection = resolveSectionFromIntent(initialIntent)
    if (!targetSection) return

    const targetRef =
      targetSection === 'plan'
        ? planSectionRef
        : targetSection === 'execution'
          ? executionSectionRef
          : reflectionSectionRef

    const frame = window.requestAnimationFrame(() => {
      setHighlightedSection(targetSection)
      targetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })

    const timeout = window.setTimeout(() => {
      setHighlightedSection((current) => (current === targetSection ? null : current))
    }, 2200)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [initialIntent, status])

  useEffect(() => {
    if (formData.isCorrectPlan !== true) return
    if (typeof formData.actualEntry === 'number') return
    if (typeof formData.entryPlan !== 'number') return

    setFormData((prev) => ({
      ...prev,
      actualEntry: typeof prev.actualEntry === 'number' ? prev.actualEntry : prev.entryPlan,
    }))
  }, [formData.actualEntry, formData.entryPlan, formData.isCorrectPlan])

  const statusTone = useMemo(() => getStatusTone(status), [status])
  const computedDraft = useMemo(() => computeTradingEntry({ ...formData, status }), [formData, status])
  const statusChecklist = useMemo(() => getStatusChecklist(status), [status])
  const isDirty = useMemo(() => {
    const baseline = JSON.stringify(normalizeTradingEntry(initialDraftRef.current))
    const current = JSON.stringify(normalizeTradingEntry({ ...formData, status }))
    return baseline !== current
  }, [formData, status])
  const amountAtRisk = useMemo(() => {
    if (
      typeof computedDraft.size !== 'number' ||
      !computedDraft.side ||
      typeof computedDraft.entryPlan !== 'number' ||
      typeof computedDraft.stopLoss !== 'number' ||
      computedDraft.entryPlan <= 0
    ) {
      return undefined
    }

    const ratio =
      computedDraft.side === 'short'
        ? (computedDraft.stopLoss - computedDraft.entryPlan) / computedDraft.entryPlan
        : (computedDraft.entryPlan - computedDraft.stopLoss) / computedDraft.entryPlan

    if (ratio <= 0) return undefined

    return Number(((ratio * computedDraft.size).toFixed(2)))
  }, [computedDraft])
  const amountAtTarget = useMemo(() => {
    if (
      typeof computedDraft.size !== 'number' ||
      !computedDraft.side ||
      typeof computedDraft.entryPlan !== 'number' ||
      typeof computedDraft.target !== 'number' ||
      computedDraft.entryPlan <= 0
    ) {
      return undefined
    }

    const ratio =
      computedDraft.side === 'short'
        ? (computedDraft.entryPlan - computedDraft.target) / computedDraft.entryPlan
        : (computedDraft.target - computedDraft.entryPlan) / computedDraft.entryPlan

    if (ratio <= 0) return undefined

    return Number(((ratio * computedDraft.size).toFixed(2)))
  }, [computedDraft])
  const rewardRiskRatio = useMemo(() => {
    if (
      !computedDraft.side ||
      typeof computedDraft.entryPlan !== 'number' ||
      typeof computedDraft.stopLoss !== 'number' ||
      typeof computedDraft.target !== 'number'
    ) {
      return undefined
    }

    const risk =
      computedDraft.side === 'short'
        ? computedDraft.stopLoss - computedDraft.entryPlan
        : computedDraft.entryPlan - computedDraft.stopLoss
    const reward =
      computedDraft.side === 'short'
        ? computedDraft.entryPlan - computedDraft.target
        : computedDraft.target - computedDraft.entryPlan

    if (risk <= 0) return undefined
    if (reward <= 0) return undefined

    return Number((reward / risk).toFixed(2))
  }, [computedDraft])
  const statusGuidance = useMemo(() => {
    switch (status) {
      case 'idea':
        return 'Capture the idea quickly. Only the symbol and thesis are truly required here.'
      case 'planned':
        return 'Tighten the trade plan before you allow yourself to execute it.'
      case 'active':
        return 'Log the real execution and check whether you respected the original plan.'
      case 'closed':
        return 'Close the loop while the memory is still fresh. Review behavior, emotion, and lessons now.'
      case 'missed':
        return 'Treat a missed trade as learning data. Record why you skipped and what that reveals.'
    }
  }, [status])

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

  const openConfirm = (action: ConfirmActionState) => {
    setConfirmAction(action)
  }

  const closeConfirm = () => {
    setConfirmAction(null)
  }

  const runConfirmedAction = () => {
    if (!confirmAction) return

    confirmAction.run()
    setConfirmAction(null)
  }

  const attemptCloseEditor = () => {
    if (!isDirty) {
      navigate({ to: '/' })
      return
    }

    openConfirm({
      title: 'Discard your unsaved changes?',
      description: 'You still have edits in progress. If you close now, those changes will be lost.',
      confirmLabel: 'Discard Changes',
      tone: 'danger',
      run: () => navigate({ to: '/' }),
    })
  }

  const submitWithStatusConfirmation = () => {
    const persistedStatus = initialEntry?.status

    if (persistedStatus === 'planned' && status === 'active') {
      openConfirm({
        title: 'Mark this trade as active?',
        description: 'This will save the execution details and move the trade from planned to active.',
        confirmLabel: 'Mark Active',
        tone: 'warning',
        run: () => handleSubmit('active'),
      })
      return
    }

    if (persistedStatus === 'planned' && status === 'missed') {
      openConfirm({
        title: 'Mark this planned trade as missed?',
        description: 'This will save the missed-trade review and move the trade out of planned.',
        confirmLabel: 'Mark Missed',
        tone: 'danger',
        run: () => handleSubmit('missed'),
      })
      return
    }

    if (persistedStatus === 'active' && status === 'closed') {
      openConfirm({
        title: 'Close this trade?',
        description: 'This will save the exit details and finalize the trade as closed.',
        confirmLabel: 'Close Trade',
        tone: 'danger',
        run: () => handleSubmit('closed'),
      })
      return
    }

    handleSubmit(status)
  }

  const saveActionLabel = initialEntry ? 'Save Changes' : 'Create Entry'

  const saveActionHint = (() => {
    switch (status) {
      case 'idea':
        return 'Save this capture without changing its workflow stage.'
      case 'planned':
        return 'Save plan edits while keeping the trade in planned.'
      case 'active':
        return 'Save execution updates while keeping the trade active.'
      case 'closed':
        return 'Save the close review for this trade.'
      case 'missed':
        return 'Save the missed-trade review and lesson.'
    }
  })()

  const actionBarHint = (() => {
    switch (status) {
      case 'idea':
        return 'Change status only updates this draft. Use Save Changes to persist the current stage.'
      case 'planned':
        return 'Choose the next workflow stage when you are ready, then save to commit that transition.'
      case 'active':
        return 'Execution details can be edited freely. Save Changes keeps them in sync with the active trade.'
      case 'closed':
        return 'Closing details are staged here first. Save Changes finalizes the closed review.'
      case 'missed':
        return 'Review the miss here, then save once you want that outcome recorded.'
    }
  })()

  const updateStatusDraft = (nextStatus: EntryStatus, section?: IntentSection) => {
    setStatus(nextStatus)
    setErrors([])

    if (!section) return

    const targetRef =
      section === 'plan' ? planSectionRef : section === 'execution' ? executionSectionRef : reflectionSectionRef

    setTimeout(() => {
      targetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }

  return (
    <div className="space-y-8 pb-28">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={attemptCloseEditor}
            className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-200"
          >
            <X size={18} />
          </button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{initialEntry ? 'Review Entry' : 'New Entry'}</h2>
            <p className="mt-1 text-sm text-zinc-300">{statusGuidance}</p>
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
          submitWithStatusConfirmation()
        }}
        className="space-y-6"
      >
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-4 text-sm text-zinc-300 shadow-lg shadow-black/20">
          <p className="leading-relaxed text-zinc-200">The workflow is strict by design: plan first, execute second, review immediately after outcome.</p>
          <CaptureChecklist items={statusChecklist} />
        </div>

        <section className={cn('rounded-2xl border bg-zinc-900/50 p-6 ring-1', statusTone)}>
          <CaptureSectionHeader
            icon={<Target size={16} />}
            title="1. The Idea"
            toneClass="text-blue-400"
          />

          <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Symbol</label>
                <input
                value={formData.symbol}
                onChange={(event) => updateField('symbol', event.target.value)}
                placeholder="e.g. BTC/USDT"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-blue-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Thesis</label>
                <textarea
                value={formData.thesis}
                onChange={(event) => updateField('thesis', event.target.value)}
                placeholder="Why is this setup worth tracking?"
                rows={3}
                  className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-blue-500/50 focus:outline-none"
                />
              </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Setup Tags</label>
                <input
                  value={formData.setupTags.join(', ')}
                  onChange={(event) => updateTags(event.target.value)}
                  placeholder="breakout, retest, trend"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-blue-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">TradingView Snapshot</label>
                <input
                  value={formData.tradingViewSnapshot ?? ''}
                  onChange={(event) => updateField('tradingViewSnapshot', event.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-blue-500/50 focus:outline-none"
                />
                <p className="text-xs text-zinc-400">Paste an image URL or snapshot link so the chart context stays attached to this idea.</p>
              </div>
            </div>

            {formData.tradingViewSnapshot ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Snapshot Preview</p>
                    <p className="mt-1 text-xs text-zinc-300">Click the preview to view it larger, or open the source link in a new tab.</p>
                  </div>
                  <a
                    href={formData.tradingViewSnapshot}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-zinc-700 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
                  >
                    Open Link
                  </a>
                </div>

                {!snapshotPreviewFailed ? (
                  <button
                    type="button"
                    onClick={() => setIsSnapshotOpen(true)}
                    className="block w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 text-left transition-colors hover:border-zinc-700"
                  >
                    <img
                      src={formData.tradingViewSnapshot}
                      alt="TradingView snapshot preview"
                      onError={() => setSnapshotPreviewFailed(true)}
                      className="h-72 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-zinc-800 px-4 py-3 text-xs text-zinc-400">
                      <span>Click to view larger</span>
                      <span className="rounded-full border border-zinc-700 px-3 py-1 uppercase tracking-[0.18em] text-zinc-300">
                        Expand
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-sm text-zinc-500">
                    Preview unavailable for this link. You can still inspect it from <span className="text-zinc-300">Open Link</span>.
                  </div>
                )}
              </div>
            ) : null}

            <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Context</label>
              <textarea
                value={formData.context ?? ''}
                onChange={(event) => updateField('context', event.target.value)}
                placeholder="Anything relevant about market context, timing, or invalidation clues."
                rows={2}
                className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-blue-500/50 focus:outline-none"
              />
            </div>
          </div>

          {status === 'idea' && (
            <CaptureHint className="border border-blue-500/20 bg-blue-500/5 text-blue-100/80">
              Save the thought first. You can tighten setup tags, context, and planning details later from Journal.
            </CaptureHint>
          )}
        </section>

        {status !== 'idea' && (
          <section
            ref={planSectionRef}
            className={cn(
              'scroll-mt-24 rounded-2xl border border-orange-500/30 bg-zinc-900/50 p-6 ring-1 ring-orange-500/10 transition-all duration-500',
              highlightedSection === 'plan' && 'border-orange-400/80 shadow-2xl shadow-orange-500/25 ring-orange-400/40',
            )}
          >
            <CaptureSectionHeader
              icon={<Target size={16} />}
              title="2. The Plan"
              toneClass="text-orange-400"
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Capital</label>
                <input
                  type="number"
                  value={formData.capital ?? ''}
                  onChange={(event) => updateField('capital', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Direction</label>
                <div className="flex rounded-xl border border-zinc-700 bg-zinc-900 p-1">
                  {(['long', 'short'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => updateField('side', side)}
                      className={cn(
                        'flex-1 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest transition-colors',
                        formData.side === side
                          ? side === 'long'
                            ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                            : 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40'
                          : side === 'long'
                            ? 'text-zinc-300 hover:bg-emerald-500/10 hover:text-emerald-200'
                            : 'text-zinc-300 hover:bg-red-500/10 hover:text-red-200',
                      )}
                    >
                      {side}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-zinc-300">
                  Choose whether this setup profits from price moving up or down.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Sizing Mode</label>
                <div className="flex rounded-xl border border-zinc-700 bg-zinc-900 p-1">
                  {(['size', 'risk'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField('positionSizingMode', mode)}
                      className={cn(
                        'flex-1 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest transition-colors',
                        formData.positionSizingMode === mode
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-300 hover:text-white',
                      )}
                    >
                      {mode === 'size' ? 'Amount' : 'Capital %'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-zinc-300">
                  <b>Amount</b> means the dollar size of the position. <b>Capital %</b> means the percentage of capital you want to allocate to this trade.
                </p>
              </div>
            </div>

            <CaptureHint className="border border-orange-500/20 bg-orange-500/5 text-orange-100/80">
              You cannot move to <span className="font-semibold">active</span> until the plan is complete. This is intentional.
            </CaptureHint>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {formData.positionSizingMode === 'risk' ? (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Capital %</label>
                  <input
                    type="number"
                    value={formData.inputRiskPercentage ?? ''}
                    onChange={(event) =>
                      updateField('inputRiskPercentage', event.target.value === '' ? undefined : Number(event.target.value))
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                  />
                  <p className="text-xs text-zinc-300">System will convert this percentage of your capital into a dollar position amount.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Position Amount ($)</label>
                  <input
                    type="number"
                    value={formData.size ?? ''}
                    onChange={(event) => updateField('size', event.target.value === '' ? undefined : Number(event.target.value))}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                  />
                  <p className="text-xs text-zinc-300">Use the dollar amount you actually want to allocate to this trade.</p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Entry Plan</label>
                <input
                  type="number"
                  value={formData.entryPlan ?? ''}
                  onChange={(event) => updateField('entryPlan', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
                <p className="text-xs text-zinc-300">
                  {formData.side === 'short'
                    ? 'For a short, you profit if price moves below this entry.'
                    : 'For a long, you profit if price moves above this entry.'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Stop Loss</label>
                <input
                  type="number"
                  value={formData.stopLoss ?? ''}
                  onChange={(event) => updateField('stopLoss', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
                <div className="rounded-xl border border-red-500/15 bg-red-500/5 px-3 py-2 text-xs text-red-200/90">
                  Potential loss:{' '}
                  {typeof amountAtRisk === 'number'
                    ? `$${amountAtRisk}`
                    : formData.side === 'short'
                      ? 'For short, stop must be above entry'
                      : 'For long, stop must be below entry'}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Target</label>
                <input
                  type="number"
                  value={formData.target ?? ''}
                  onChange={(event) => updateField('target', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
                <div className="rounded-xl border border-green-500/15 bg-green-500/5 px-3 py-2 text-xs text-green-200/90">
                  Potential gain:{' '}
                  {typeof amountAtTarget === 'number'
                    ? `$${amountAtTarget}`
                    : formData.side === 'short'
                      ? 'For short, target should be below entry'
                      : 'For long, target should be above entry'}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Leverage</label>
                <input
                  type="number"
                  value={formData.leverage ?? ''}
                  onChange={(event) => updateField('leverage', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
                <p className="text-xs text-zinc-300">
                  Optional journal field only. Leverage is recorded for review, but it does not change the current MVP calculations.
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Invalidation (Optional)</label>
                <textarea
                  value={formData.invalidation ?? ''}
                  onChange={(event) => updateField('invalidation', event.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-orange-500/50 focus:outline-none"
                />
                <p className="text-xs text-zinc-300">Only write the condition that proves your thesis is wrong. Leave blank if it does not help you.</p>
              </div>

              <div className="rounded-2xl border border-zinc-700 bg-zinc-950 p-4 text-sm text-zinc-200">
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Auto-compute Preview</p>
                <div className="mt-3 space-y-2">
                  <p>Risk amount: {computedDraft.riskAmount ? `$${computedDraft.riskAmount}` : 'Waiting for plan inputs'}</p>
                  <p>Actual risk %: {computedDraft.computedRiskPercentage ? `${computedDraft.computedRiskPercentage}%` : 'Waiting for plan inputs'}</p>
                  {formData.positionSizingMode === 'risk' && typeof computedDraft.size === 'number' ? (
                    <p>Position amount: ${computedDraft.size}</p>
                  ) : null}
                  <p>Reward / Risk: {typeof rewardRiskRatio === 'number' ? `${rewardRiskRatio}:1` : 'Waiting for stop and target'}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {(status === 'active' || status === 'closed') && (
          <section
            ref={executionSectionRef}
            className={cn(
              'scroll-mt-24 rounded-2xl border border-yellow-500/30 bg-zinc-900/50 p-6 ring-1 ring-yellow-500/10 transition-all duration-500',
              highlightedSection === 'execution' && 'border-yellow-400/80 shadow-2xl shadow-yellow-500/20 ring-yellow-400/40',
            )}
          >
            <CaptureSectionHeader
              icon={<TrendingUp size={16} />}
              title="3. Execution"
              toneClass="text-yellow-400"
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Actual Entry</label>
                <input
                  type="number"
                  value={formData.actualEntry ?? ''}
                  onChange={(event) => updateField('actualEntry', event.target.value === '' ? undefined : Number(event.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-yellow-500/50 focus:outline-none"
                />
                <p className="text-xs text-zinc-300">
                  If execution matched the plan, choose <span className="font-semibold text-zinc-100">Correct Plan</span> and the app will use your planned entry automatically.
                </p>
              </div>

              <TimeModeField
                label="Entry Time"
                mode={entryTimeMode}
                onNow={() => {
                  setEntryTimeMode('now')
                  updateField('actualEntryTime', Date.now())
                }}
                onManual={() => setEntryTimeMode('manual')}
                value={toDatetimeLocal(formData.actualEntryTime)}
                onChange={(value) => updateField('actualEntryTime', fromDatetimeLocal(value))}
                accentClass="focus:border-yellow-500/50"
              />
            </div>

            <div className="mt-4 rounded-2xl border border-zinc-700 bg-zinc-950 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-zinc-400">Plan Check</p>
              <div className="flex gap-2">
                {[true, false].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    onClick={() => updateField('isCorrectPlan', value)}
                    className={cn(
                      'rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-widest',
                      formData.isCorrectPlan === value ? 'bg-zinc-800 text-white' : 'text-zinc-300',
                    )}
                  >
                    {value ? 'Correct Plan' : 'Broke Plan'}
                  </button>
                ))}
              </div>
            </div>

            {status === 'active' && (
              <CaptureHint className="border border-yellow-500/20 bg-yellow-500/5 text-yellow-100/80">
                Marking a trade active means it really happened. From here, the valid outcome is to close it and review it honestly.
              </CaptureHint>
            )}

            {status === 'closed' && (
              <>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Actual Exit</label>
                    <input
                      type="number"
                      value={formData.actualExit ?? ''}
                      onChange={(event) => updateField('actualExit', event.target.value === '' ? undefined : Number(event.target.value))}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-green-500/50 focus:outline-none"
                    />
                  </div>

                  <TimeModeField
                    label="Exit Time"
                    mode={exitTimeMode}
                    onNow={() => {
                      setExitTimeMode('now')
                      updateField('actualExitTime', Date.now())
                    }}
                    onManual={() => setExitTimeMode('manual')}
                    value={toDatetimeLocal(formData.actualExitTime)}
                    onChange={(value) => updateField('actualExitTime', fromDatetimeLocal(value))}
                    accentClass="focus:border-green-500/50"
                  />
                </div>

                <div className="mt-4 rounded-2xl border border-zinc-700 bg-zinc-950 p-4 text-sm text-zinc-200">
                  <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Outcome Preview</p>
                  <div className="mt-3 grid gap-2 md:grid-cols-3">
                    <p>PnL: {typeof computedDraft.pnl === 'number' ? `$${computedDraft.pnl}` : 'Waiting for exit'}</p>
                    <p>PnL %: {typeof computedDraft.pnlPercentage === 'number' ? `${computedDraft.pnlPercentage}%` : 'Waiting for exit'}</p>
                    <p>R multiple: {typeof computedDraft.rMultiple === 'number' ? `${computedDraft.rMultiple}R` : 'Waiting for exit'}</p>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {(status === 'closed' || status === 'missed') && (
          <section
            ref={reflectionSectionRef}
            className={cn(
              'scroll-mt-24 rounded-2xl border border-zinc-700 bg-zinc-900/50 p-6 transition-all duration-500',
              highlightedSection === 'reflection' && 'border-orange-400/70 shadow-2xl shadow-orange-500/20 ring-1 ring-orange-400/30',
            )}
          >
            <CaptureSectionHeader
              icon={<Heart size={16} />}
              title="4. Reflection"
              toneClass="text-zinc-300"
            />

            {status === 'missed' && (
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Missed Reason</label>
                <textarea
                  value={formData.missedReason ?? ''}
                  onChange={(event) => updateField('missedReason', event.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors focus:border-zinc-500/50 focus:outline-none"
                />
              </div>
            )}

            {status === 'missed' && (
              <CaptureHint className="border border-zinc-700/60 bg-zinc-950/60 text-zinc-300">
                A missed trade is still valuable data. Focus on the behavioral reason, not on defending the outcome.
              </CaptureHint>
            )}

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Primary Emotion</label>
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
                        : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600',
                    )}
                  >
                    {emotion}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Emotion Intensity</label>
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
                        : 'border-zinc-700 bg-zinc-950 text-zinc-300',
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Reflection</label>
              <textarea
                value={formData.reflection ?? ''}
                onChange={(event) => updateField('reflection', event.target.value)}
                placeholder="What happened in this trade? What did you do well or poorly?"
                rows={3}
                className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-orange-500/50 focus:outline-none"
              />
              <p className="text-xs text-zinc-300">Reflection is about this trade. Keep it concrete and honest.</p>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">Lessons</label>
              <textarea
                value={formData.lessons ?? ''}
                onChange={(event) => updateField('lessons', event.target.value)}
                placeholder="What rule or lesson should carry into the next trade?"
                rows={2}
                className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 transition-colors placeholder:text-zinc-500 focus:border-orange-500/50 focus:outline-none"
              />
              <p className="text-xs text-zinc-300">Lessons should be reusable. Write the takeaway you want future-you to remember.</p>
            </div>
          </section>
        )}

        <div className="fixed right-[max(1rem,calc((100vw-16rem-64rem)/4))] top-1/2 z-40 -translate-y-1/2">
          <button
            type="button"
            onClick={attemptCloseEditor}
            aria-label="Close editor"
            title="Close editor"
            className="rounded-2xl border border-zinc-700 bg-zinc-950/95 p-4 text-zinc-200 shadow-2xl shadow-black/30 backdrop-blur transition-colors hover:bg-zinc-900 hover:text-white"
          >
            <X size={36} />
          </button>
        </div>

        <div className="sticky bottom-8 z-40 pt-4">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950/95 p-3 shadow-2xl shadow-black/30 backdrop-blur">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-3">
                <div className="px-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-zinc-500">Change Status</p>
                  <p className="mt-1 text-xs text-zinc-400">{actionBarHint}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {status === 'idea' && (
                    <button
                      type="button"
                      onClick={() => updateStatusDraft('planned', 'plan')}
                      className="rounded-2xl bg-orange-500 px-5 py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-orange-400"
                    >
                      <span className="flex items-center gap-2">
                        Move to Planned <ChevronRight size={14} />
                      </span>
                    </button>
                  )}

                  {status === 'planned' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateStatusDraft('active', 'execution')}
                        className="rounded-2xl bg-yellow-500 px-5 py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-yellow-400"
                      >
                        Mark Active
                      </button>
                      {initialEntry?.status === 'planned' ? (
                        <button
                          type="button"
                          onClick={() => updateStatusDraft('missed', 'reflection')}
                          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-xs font-bold uppercase tracking-widest text-red-200 transition-colors hover:bg-red-500/15"
                        >
                          Mark Missed
                        </button>
                      ) : null}
                    </>
                  )}

                  {status === 'active' && (
                    <>
                      {initialEntry?.status === 'planned' ? (
                        <button
                          type="button"
                          onClick={() => updateStatusDraft('planned', 'plan')}
                          className="rounded-2xl border border-zinc-700 px-5 py-4 text-xs font-bold uppercase tracking-widest text-zinc-200 transition-colors hover:bg-zinc-900"
                        >
                          Back To Plan
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => updateStatusDraft('closed', 'reflection')}
                        className="rounded-2xl bg-green-500 px-5 py-4 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-green-400"
                      >
                        Close Trade
                      </button>
                    </>
                  )}

                  {status === 'closed' && initialEntry?.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => updateStatusDraft('active', 'execution')}
                      className="rounded-2xl border border-zinc-700 px-5 py-4 text-xs font-bold uppercase tracking-widest text-zinc-200 transition-colors hover:bg-zinc-900"
                    >
                      Back To Active
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-2 lg:min-w-[260px]">
                <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.24em] text-zinc-500">Save</p>
                <p className="px-3 pb-3 text-xs text-zinc-400">{saveActionHint}</p>
                <button
                  type="submit"
                  className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-4 font-bold text-white transition-colors hover:bg-zinc-800"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Save size={16} />
                    {saveActionLabel}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {isSnapshotOpen && formData.tradingViewSnapshot && !snapshotPreviewFailed ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
            onClick={() => setIsSnapshotOpen(false)}
          >
            <div className="flex h-full w-full max-w-6xl flex-col gap-4" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.24em] text-zinc-300">TradingView Snapshot</p>
                  <p className="mt-1 text-sm text-zinc-500">Review the chart here, or open the original link in a separate tab.</p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={formData.tradingViewSnapshot}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
                  >
                    Open Link
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsSnapshotOpen(false)}
                    className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                <img
                  src={formData.tradingViewSnapshot}
                  alt="TradingView snapshot full size"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </div>
        ) : null}

        {confirmAction ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" onClick={closeConfirm}>
            <div
              className="w-full max-w-lg rounded-3xl border border-zinc-700 bg-zinc-950 p-6 shadow-2xl shadow-black/40"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-zinc-400">Confirm Action</p>
                  <h3 className="mt-2 text-2xl font-semibold text-zinc-50">{confirmAction.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">{confirmAction.description}</p>
                </div>
                <button
                  type="button"
                  onClick={closeConfirm}
                  className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-200"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                className={cn(
                  'mt-5 rounded-2xl border px-4 py-3 text-sm',
                  confirmAction.tone === 'danger'
                    ? 'border-red-500/25 bg-red-500/10 text-red-100'
                    : 'border-yellow-500/25 bg-yellow-500/10 text-yellow-100',
                )}
              >
                This step is treated as intentional and is not designed for one-click undo.
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={closeConfirm}
                  className="rounded-2xl border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-200 transition-colors hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={runConfirmedAction}
                  className={cn(
                    'rounded-2xl px-5 py-3 text-sm font-bold transition-colors',
                    confirmAction.tone === 'danger'
                      ? 'bg-red-500 text-black hover:bg-red-400'
                      : 'bg-yellow-500 text-black hover:bg-yellow-400',
                  )}
                >
                  {confirmAction.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </form>
    </div>
  )
}

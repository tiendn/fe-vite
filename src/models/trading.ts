export const ENTRY_STATUSES = ['idea', 'planned', 'active', 'closed', 'missed'] as const
export const EMOTIONS = [
  'calm',
  'anxious',
  'fearful',
  'greedy',
  'FOMO',
  'overconfident',
  'frustrated',
  'tilted',
  'bored',
] as const
export const EMOTION_INTENSITIES = [1, 2, 3, 4, 5] as const
export const PERIOD_FILTERS = ['week', 'month', 'all'] as const

export type EntryStatus = (typeof ENTRY_STATUSES)[number]
export type Emotion = (typeof EMOTIONS)[number]
export type EmotionIntensity = (typeof EMOTION_INTENSITIES)[number]
export type PeriodFilter = (typeof PERIOD_FILTERS)[number]
export type PositionSizingMode = 'size' | 'risk'

export interface TradingEntry {
  id: string
  createdAt: number
  updatedAt: number
  status: EntryStatus
  symbol: string
  thesis: string
  context?: string
  tradingViewSnapshot?: string
  setupTags: string[]
  invalidation?: string
  entryPlan?: number
  stopLoss?: number
  target?: number
  capital?: number
  positionSizingMode?: PositionSizingMode
  size?: number
  inputRiskPercentage?: number
  leverage?: number
  actualEntry?: number
  actualEntryTime?: number
  actualExit?: number
  actualExitTime?: number
  riskAmount?: number
  computedRiskPercentage?: number
  pnl?: number
  pnlPercentage?: number
  rMultiple?: number
  isCorrectPlan?: boolean
  missedReason?: string
  emotion?: Emotion
  emotionIntensity?: EmotionIntensity
  reflection?: string
  lessons?: string
}

export type TradingEntryDraft = Omit<TradingEntry, 'id' | 'createdAt' | 'updatedAt'>

export interface ValidationResult {
  success: boolean
  errors: string[]
}

export interface TradingState {
  entries: TradingEntry[]
}

export interface TradingActions {
  addEntry: (entry: TradingEntryDraft) => ValidationResult
  updateEntry: (id: string, data: Partial<TradingEntryDraft>) => ValidationResult
  deleteEntry: (id: string) => void
  getEntry: (id: string) => TradingEntry | undefined
}

export type TradingStore = TradingState & TradingActions

const trimToUndefined = (value?: string) => {
  if (typeof value !== 'string') return undefined

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

const sanitizeNumber = (value?: number) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined)

export function normalizeTradingEntry(entry: TradingEntryDraft): TradingEntryDraft {
  const positionSizingMode =
    entry.positionSizingMode ??
    (sanitizeNumber(entry.inputRiskPercentage) ? 'risk' : sanitizeNumber(entry.size) ? 'size' : undefined)

  return {
    ...entry,
    symbol: entry.symbol.trim(),
    thesis: entry.thesis.trim(),
    context: trimToUndefined(entry.context),
    tradingViewSnapshot: trimToUndefined(entry.tradingViewSnapshot),
    setupTags: (entry.setupTags ?? []).map((tag) => tag.trim()).filter(Boolean),
    invalidation: trimToUndefined(entry.invalidation),
    positionSizingMode,
    entryPlan: sanitizeNumber(entry.entryPlan),
    stopLoss: sanitizeNumber(entry.stopLoss),
    target: sanitizeNumber(entry.target),
    capital: sanitizeNumber(entry.capital),
    size: positionSizingMode === 'size' ? sanitizeNumber(entry.size) : undefined,
    inputRiskPercentage: positionSizingMode === 'risk' ? sanitizeNumber(entry.inputRiskPercentage) : undefined,
    leverage: sanitizeNumber(entry.leverage),
    actualEntry: sanitizeNumber(entry.actualEntry),
    actualEntryTime: sanitizeNumber(entry.actualEntryTime),
    actualExit: sanitizeNumber(entry.actualExit),
    actualExitTime: sanitizeNumber(entry.actualExitTime),
    isCorrectPlan: typeof entry.isCorrectPlan === 'boolean' ? entry.isCorrectPlan : undefined,
    missedReason: trimToUndefined(entry.missedReason),
    emotion: entry.emotion,
    emotionIntensity: sanitizeNumber(entry.emotionIntensity) as EmotionIntensity | undefined,
    reflection: trimToUndefined(entry.reflection),
    lessons: trimToUndefined(entry.lessons),
    riskAmount: undefined,
    computedRiskPercentage: undefined,
    pnl: undefined,
    pnlPercentage: undefined,
    rMultiple: undefined,
  }
}

export function computeTradingEntry(entry: TradingEntryDraft): TradingEntryDraft {
  const normalized = normalizeTradingEntry(entry)
  const nextEntry: TradingEntryDraft = { ...normalized }

  const entryReference = normalized.actualEntry ?? normalized.entryPlan
  const riskPerUnit =
    typeof entryReference === 'number' && typeof normalized.stopLoss === 'number'
      ? Math.abs(entryReference - normalized.stopLoss)
      : undefined

  if (riskPerUnit && riskPerUnit > 0) {
    if (normalized.positionSizingMode === 'size' && typeof normalized.size === 'number') {
      nextEntry.riskAmount = Number((riskPerUnit * normalized.size).toFixed(2))

      if (typeof normalized.capital === 'number' && normalized.capital > 0) {
        nextEntry.computedRiskPercentage = Number(((nextEntry.riskAmount / normalized.capital) * 100).toFixed(2))
      }
    }

    if (
      normalized.positionSizingMode === 'risk' &&
      typeof normalized.inputRiskPercentage === 'number' &&
      typeof normalized.capital === 'number' &&
      normalized.capital > 0
    ) {
      nextEntry.riskAmount = Number(((normalized.capital * normalized.inputRiskPercentage) / 100).toFixed(2))
      nextEntry.size = Number((nextEntry.riskAmount / riskPerUnit).toFixed(4))
      nextEntry.computedRiskPercentage = normalized.inputRiskPercentage
    }
  }

  if (
    typeof normalized.actualEntry === 'number' &&
    normalized.actualEntry > 0 &&
    typeof normalized.actualExit === 'number'
  ) {
    const pnlPercentage = ((normalized.actualExit - normalized.actualEntry) / normalized.actualEntry) * 100
    nextEntry.pnlPercentage = Number(pnlPercentage.toFixed(2))

    if (typeof normalized.capital === 'number') {
      nextEntry.pnl = Number(((normalized.capital * pnlPercentage) / 100).toFixed(2))
    }

    if (typeof normalized.stopLoss === 'number' && normalized.stopLoss !== normalized.actualEntry) {
      const actualRiskPerUnit = Math.abs(normalized.actualEntry - normalized.stopLoss)

      if (actualRiskPerUnit > 0) {
        nextEntry.rMultiple = Number(((normalized.actualExit - normalized.actualEntry) / actualRiskPerUnit).toFixed(2))
      }
    }
  }

  return nextEntry
}

export function formatHoldTime(entryTime?: number, exitTime?: number): string | undefined {
  if (!entryTime || !exitTime || exitTime <= entryTime) return undefined

  const diff = exitTime - entryTime
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function hasReflection(entry: Pick<TradingEntry, 'reflection' | 'lessons'>) {
  return Boolean(entry.reflection?.trim() && entry.lessons?.trim())
}

export function isOutcomeStatus(status: EntryStatus) {
  return status === 'closed' || status === 'missed'
}

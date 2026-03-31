// ===== CONSTANTS =====
export const ENTRY_STATUSES = ['idea', 'planned', 'active', 'closed', 'missed'] as const
export const EMOTIONS = ['calm', 'anxious', 'fearful', 'greedy', 'FOMO', 'overconfident', 'frustrated', 'tilted', 'bored'] as const
export const ASSET_TYPES = ['Crypto', 'Forex', 'Stocks', 'Commodities'] as const
export const EMOTION_INTENSITIES = [1, 2, 3, 4, 5] as const

// ===== TYPES =====
export type EntryStatus = (typeof ENTRY_STATUSES)[number]
export type Emotion = (typeof EMOTIONS)[number]
export type AssetType = (typeof ASSET_TYPES)[number]
export type EmotionIntensity = (typeof EMOTION_INTENSITIES)[number]

export interface TradingEntry {
  id: string
  createdAt: number // timestamp ms
  updatedAt: number // timestamp ms
  status: EntryStatus

  // ===== USER INPUT: Basic Info =====
  asset: string
  symbol: string
  context?: string
  tradingViewSnapshot?: string // TradingView chart snapshot link

  // ===== USER INPUT: Thesis =====
  thesis: string
  setupTags: string[]
  invalidation?: string

  // ===== USER INPUT: Plan =====
  entryPlan?: number
  stopLoss?: number
  target?: number
  capital?: number

  // ===== USER INPUT: Position Sizing (chọn 1 trong 2) =====
  size?: number // Option A: Position size trực tiếp
  inputRiskPercentage?: number // Option B: % risk trên capital

  // ===== USER INPUT: Leverage (1-125) =====
  leverage?: number // 1-125

  // ===== USER INPUT: Execution =====
  actualEntry?: number
  actualEntryTime?: number // timestamp ms
  actualExit?: number
  actualExitTime?: number // timestamp ms

  // ===== AUTO-COMPUTED (by DB trigger hoặc FE) =====
  // Risk metrics
  riskAmount?: number // Auto: ABS(entryPlan - stopLoss) * size
  computedRiskPercentage?: number // Auto: (riskAmount / capital) * 100

  // PnL metrics
  pnl?: number // Auto: capital * pnlPercentage / 100
  pnlPercentage?: number // Auto: ((actualExit - actualEntry) / actualEntry) * 100
  rMultiple?: number // Auto: (actualExit - actualEntry) / |actualEntry - stopLoss|

  // ===== USER INPUT: Other =====
  isCorrectPlan: boolean
  missedReason?: string

  // ===== USER INPUT: Reflection =====
  emotion: Emotion
  emotionIntensity?: EmotionIntensity // 1-5 scale
  reflection: string
  lessons: string
}

// ===== HELPER: Computed holdTime (FE only) =====
// holdTime không lưu trong DB, FE tính từ actualEntryTime và actualExitTime
export function formatHoldTime(entryTime?: number, exitTime?: number): string | undefined {
  if (!entryTime || !exitTime) return undefined

  const diff = exitTime - entryTime // milliseconds
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

// Store types
export interface TradingState {
  entries: TradingEntry[]
}

export interface TradingActions {
  addEntry: (entry: Omit<TradingEntry, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateEntry: (id: string, data: Partial<TradingEntry>) => void
  deleteEntry: (id: string) => void
  getEntry: (id: string) => TradingEntry | undefined
}

export type TradingStore = TradingState & TradingActions

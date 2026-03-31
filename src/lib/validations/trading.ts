import { z } from 'zod'

export const entryStatusSchema = z.enum(['idea', 'planned', 'active', 'closed', 'missed'])
export const emotionSchema = z.enum(['calm', 'anxious', 'fearful', 'greedy', 'FOMO', 'overconfident', 'frustrated', 'tilted', 'bored'])
export const emotionIntensitySchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
export const assetTypeSchema = z.enum(['Crypto', 'Forex', 'Stocks', 'Commodities'])

export const tradingEntrySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.number(),
  updatedAt: z.number(),
  status: entryStatusSchema,
  asset: z.string().min(1),
  symbol: z.string().min(1, 'Symbol is required'),
  context: z.string().optional(),
  tradingViewSnapshot: z.string().url().optional().or(z.literal('')),
  thesis: z.string(),
  setupTags: z.array(z.string()),
  invalidation: z.string().optional(),
  // Plan
  entryPlan: z.number().optional(),
  stopLoss: z.number().optional(),
  target: z.number().optional(),
  capital: z.number().optional(),
  // Position sizing (chọn 1 trong 2)
  size: z.number().optional(),
  inputRiskPercentage: z.number().min(0).max(100).optional(),
  // Leverage
  leverage: z.number().int().min(1).max(125).optional(),
  // Execution
  actualEntry: z.number().optional(),
  actualEntryTime: z.number().optional(),
  actualExit: z.number().optional(),
  actualExitTime: z.number().optional(),
  // Auto-computed
  riskAmount: z.number().optional(),
  computedRiskPercentage: z.number().optional(),
  pnl: z.number().optional(),
  pnlPercentage: z.number().optional(),
  rMultiple: z.number().optional(),
  // Other
  isCorrectPlan: z.boolean(),
  missedReason: z.string().optional(),
  emotion: emotionSchema,
  emotionIntensity: emotionIntensitySchema.optional(),
  reflection: z.string(),
  lessons: z.string(),
})

// Constraint: chỉ 1 trong size hoặc inputRiskPercentage
export const positionSizingSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('size'), size: z.number().positive() }),
  z.object({ mode: z.literal('risk'), inputRiskPercentage: z.number().positive().max(100) }),
  z.object({ mode: z.literal('none') }), // Idea stage
])

// Schema cho tạo mới (không cần id, createdAt, updatedAt)
export const createTradingEntrySchema = tradingEntrySchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})

// Schema cho search params route /capture
export const captureSearchSchema = z.object({
  entryId: z.string().optional(),
})

// Inferred types
export type TradingEntryZ = z.infer<typeof tradingEntrySchema>
export type CreateTradingEntry = z.infer<typeof createTradingEntrySchema>

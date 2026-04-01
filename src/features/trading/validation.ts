import { z } from 'zod'
import { computeTradingEntry, type TradingEntryDraft } from '@/features/trading/model'

export const entryStatusSchema = z.enum(['idea', 'planned', 'active', 'closed', 'missed'])
export const emotionSchema = z.enum([
  'calm',
  'anxious',
  'fearful',
  'greedy',
  'FOMO',
  'overconfident',
  'frustrated',
  'tilted',
  'bored',
])
export const emotionIntensitySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
])
export const positionSizingModeSchema = z.enum(['size', 'risk'])
export const tradeSideSchema = z.enum(['long', 'short'])
export const captureIntentSchema = z.enum(['plan', 'activate', 'close', 'review', 'miss'])

const positiveNumber = z
  .number({ error: 'Must be a number' })
  .positive('Must be greater than 0')

export const tradingEntryBaseSchema = z.object({
  id: z.string().uuid().optional(),
  createdAt: z.number().optional(),
  updatedAt: z.number().optional(),
  status: entryStatusSchema,
  symbol: z.string().trim().min(1, 'Symbol is required'),
  thesis: z.string().trim().min(1, 'Thesis is required'),
  context: z.string().trim().optional(),
  tradingViewSnapshot: z.string().trim().url('Snapshot must be a valid URL').optional().or(z.literal('')),
  setupTags: z.array(z.string().trim()).default([]),
  side: tradeSideSchema.optional(),
  invalidation: z.string().trim().optional(),
  entryPlan: positiveNumber.optional(),
  stopLoss: positiveNumber.optional(),
  target: positiveNumber.optional(),
  capital: positiveNumber.optional(),
  positionSizingMode: positionSizingModeSchema.optional(),
  size: positiveNumber.optional(),
  inputRiskPercentage: z
    .number({ error: 'Allocation % must be a number' })
    .positive('Allocation % must be greater than 0')
    .max(100, 'Allocation % must be at most 100')
    .optional(),
  leverage: z.number().int().min(1, 'Min leverage is 1').max(125, 'Max leverage is 125').optional(),
  actualEntry: positiveNumber.optional(),
  actualEntryTime: z.number().positive('Entry time is required').optional(),
  actualExit: positiveNumber.optional(),
  actualExitTime: z.number().positive('Exit time is required').optional(),
  riskAmount: z.number().optional(),
  computedRiskPercentage: z.number().optional(),
  pnl: z.number().optional(),
  pnlPercentage: z.number().optional(),
  rMultiple: z.number().optional(),
  isCorrectPlan: z.boolean().optional(),
  missedReason: z.string().trim().optional(),
  emotion: emotionSchema.optional(),
  emotionIntensity: emotionIntensitySchema.optional(),
  reflection: z.string().trim().optional(),
  lessons: z.string().trim().optional(),
})

function requireFields<T extends Record<string, unknown>>(
  data: T,
  ctx: z.RefinementCtx,
  fields: Array<[keyof T, string]>,
) {
  fields.forEach(([field, message]) => {
    const value = data[field]

    if (value === undefined || value === null || value === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field as string],
        message,
      })
    }
  })
}

function refinePlanFields(entry: TradingEntryDraft, ctx: z.RefinementCtx) {
  requireFields(entry, ctx, [
    ['entryPlan', 'Entry plan is required'],
    ['stopLoss', 'Stop loss is required'],
    ['target', 'Target is required'],
    ['capital', 'Capital is required'],
    ['side', 'Select trade direction'],
    ['positionSizingMode', 'Select a position sizing mode'],
  ])

  if (entry.positionSizingMode === 'size' && typeof entry.size !== 'number') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['size'],
      message: 'Size is required when sizing by amount',
    })
  }

  if (entry.positionSizingMode === 'risk' && typeof entry.inputRiskPercentage !== 'number') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['inputRiskPercentage'],
      message: 'Allocation % is required when sizing by capital percentage',
    })
  }
}

export const ideaEntrySchema = tradingEntryBaseSchema.extend({
  status: z.literal('idea'),
})

export const plannedEntrySchema = tradingEntryBaseSchema
  .extend({
    status: z.literal('planned'),
  })
  .superRefine((entry, ctx) => {
    refinePlanFields(entry, ctx)
  })

export const activeEntrySchema = tradingEntryBaseSchema
  .extend({
    status: z.literal('active'),
  })
  .superRefine((entry, ctx) => {
    refinePlanFields(entry, ctx)
    requireFields(entry, ctx, [
      ['actualEntry', 'Actual entry is required'],
      ['actualEntryTime', 'Entry time is required'],
      ['isCorrectPlan', 'Mark whether execution followed the plan'],
    ])
  })

export const closedEntrySchema = tradingEntryBaseSchema
  .extend({
    status: z.literal('closed'),
  })
  .superRefine((entry, ctx) => {
    refinePlanFields(entry, ctx)
    requireFields(entry, ctx, [
      ['actualEntry', 'Actual entry is required'],
      ['actualEntryTime', 'Entry time is required'],
      ['actualExit', 'Actual exit is required'],
      ['actualExitTime', 'Exit time is required'],
      ['isCorrectPlan', 'Mark whether execution followed the plan'],
      ['emotion', 'Emotion is required'],
      ['emotionIntensity', 'Emotion intensity is required'],
      ['reflection', 'Reflection is required'],
      ['lessons', 'Lessons are required'],
    ])
  })

export const missedEntrySchema = tradingEntryBaseSchema
  .extend({
    status: z.literal('missed'),
  })
  .superRefine((entry, ctx) => {
    requireFields(entry, ctx, [
      ['missedReason', 'Missed reason is required'],
      ['reflection', 'Reflection is required'],
      ['lessons', 'Lessons are required'],
    ])
  })

export const createTradingEntrySchema = z.discriminatedUnion('status', [
  ideaEntrySchema,
  plannedEntrySchema,
  activeEntrySchema,
  closedEntrySchema,
  missedEntrySchema,
])

export const persistedTradingEntrySchema = tradingEntryBaseSchema.extend({
  id: z.string().uuid(),
  createdAt: z.number(),
  updatedAt: z.number(),
})

export const tradingEntrySchema = persistedTradingEntrySchema.superRefine((entry, ctx) => {
  const result = createTradingEntrySchema.safeParse(entry)

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: issue.path,
        message: issue.message,
      })
    })
  }
})

export const captureSearchSchema = z.object({
  entryId: z.string().optional(),
  intent: captureIntentSchema.optional(),
})

export function validateTradingEntry(entry: TradingEntryDraft) {
  return createTradingEntrySchema.safeParse(computeTradingEntry(entry))
}

export type TradingEntryZ = z.infer<typeof tradingEntrySchema>
export type CreateTradingEntry = z.infer<typeof createTradingEntrySchema>

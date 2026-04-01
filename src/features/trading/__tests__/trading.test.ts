import { describe, expect, it } from 'vitest'
import { computeTradingEntry, type TradingEntryDraft } from '@/features/trading/model'
import { validateTradingEntry } from '@/features/trading/validation'

const ideaDraft: TradingEntryDraft = {
  status: 'idea',
  symbol: 'BTC/USDT',
  thesis: 'Watching a breakout retest after reclaim.',
  setupTags: [],
  positionSizingMode: 'size',
}

describe('trading domain', () => {
  it('allows a minimal idea with only symbol and thesis', () => {
    const result = validateTradingEntry(ideaDraft)
    expect(result.success).toBe(true)
  })

  it('blocks planned entries that are missing strict plan fields', () => {
    const result = validateTradingEntry({
      ...ideaDraft,
      status: 'planned',
    })

    expect(result.success).toBe(false)
  })

  it('requires reflection and lessons for closed trades', () => {
    const result = validateTradingEntry({
      ...ideaDraft,
      status: 'closed',
      entryPlan: 64000,
      stopLoss: 63000,
      target: 67000,
      capital: 10000,
      positionSizingMode: 'size',
      size: 0.25,
      actualEntry: 64100,
      actualEntryTime: Date.now() - 1000,
      actualExit: 66500,
      actualExitTime: Date.now(),
      isCorrectPlan: true,
      emotion: 'calm',
      emotionIntensity: 3,
    })

    expect(result.success).toBe(false)
  })

  it('requires missed reason, reflection, and lessons for missed trades', () => {
    const result = validateTradingEntry({
      ...ideaDraft,
      status: 'missed',
    })

    expect(result.success).toBe(false)
  })

  it('computes risk and pnl metrics from plan and execution inputs', () => {
    const computed = computeTradingEntry({
      ...ideaDraft,
      status: 'closed',
      entryPlan: 64000,
      stopLoss: 63000,
      target: 67000,
      capital: 10000,
      positionSizingMode: 'risk',
      inputRiskPercentage: 1,
      actualEntry: 64100,
      actualEntryTime: Date.now() - 1000 * 60 * 60,
      actualExit: 66500,
      actualExitTime: Date.now(),
      isCorrectPlan: true,
      emotion: 'calm',
      emotionIntensity: 3,
      reflection: 'Execution stayed close to the original plan.',
      lessons: 'Wait for confirmation before sending size.',
    })

    expect(computed.size).toBe(100)
    expect(computed.riskAmount).toBe(1.56)
    expect(computed.computedRiskPercentage).toBe(0.02)
    expect(computed.pnlPercentage).toBeCloseTo(3.74, 2)
    expect(computed.rMultiple).toBeCloseTo(2.18, 2)
  })

  it('computes short trades correctly', () => {
    const computed = computeTradingEntry({
      ...ideaDraft,
      status: 'closed',
      side: 'short',
      entryPlan: 100,
      stopLoss: 105,
      target: 90,
      capital: 1000,
      positionSizingMode: 'size',
      size: 100,
      actualEntry: 100,
      actualEntryTime: Date.now() - 1000 * 60 * 60,
      actualExit: 92,
      actualExitTime: Date.now(),
      isCorrectPlan: true,
      emotion: 'calm',
      emotionIntensity: 2,
      reflection: 'Held the short according to plan.',
      lessons: 'Respect breakdown structure and avoid early covers.',
    })

    expect(computed.riskAmount).toBe(5)
    expect(computed.pnlPercentage).toBe(8)
    expect(computed.pnl).toBe(8)
    expect(computed.rMultiple).toBe(1.6)
  })
})

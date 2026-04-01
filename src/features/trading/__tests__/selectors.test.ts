import { describe, expect, it } from 'vitest'
import {
  buildJournalEntryViewModel,
  filterJournalEntries,
  getEmotionPerformance,
  getScopedEntries,
  getStatsSummary,
} from '@/features/trading/selectors'
import type { TradingEntry } from '@/features/trading/model'

const now = Date.now()

const entries: TradingEntry[] = [
  {
    id: '1',
    createdAt: now - 1000 * 60 * 60 * 24 * 2,
    updatedAt: now - 1000 * 60 * 60 * 24,
    status: 'closed',
    symbol: 'BTC/USDT',
    thesis: 'Breakout retest',
    setupTags: ['breakout'],
    entryPlan: 100,
    stopLoss: 90,
    target: 130,
    capital: 1000,
    positionSizingMode: 'size',
    size: 10,
    actualEntry: 101,
    actualEntryTime: now - 1000 * 60 * 60 * 36,
    actualExit: 121,
    actualExitTime: now - 1000 * 60 * 60 * 24,
    pnlPercentage: 19.8,
    rMultiple: 1.82,
    isCorrectPlan: true,
    emotion: 'calm',
    emotionIntensity: 3,
    reflection: 'Stayed with the plan.',
    lessons: 'Trust the retest instead of front-running.',
  },
  {
    id: '2',
    createdAt: now - 1000 * 60 * 60 * 12,
    updatedAt: now - 1000 * 60 * 60 * 4,
    status: 'planned',
    symbol: 'ETH/USDT',
    thesis: 'Pullback continuation',
    setupTags: ['pullback'],
    entryPlan: 50,
    stopLoss: 45,
    target: 60,
    capital: 1000,
    positionSizingMode: 'risk',
    inputRiskPercentage: 1,
  },
  {
    id: '3',
    createdAt: now - 1000 * 60 * 60 * 2,
    updatedAt: now - 1000 * 60 * 60,
    status: 'missed',
    symbol: 'SOL/USDT',
    thesis: 'Range break',
    setupTags: ['range'],
    missedReason: 'Hesitated too long.',
    reflection: 'Felt late and negotiated with the trigger.',
    lessons: 'If the trigger is valid, execute without bargaining.',
    emotion: 'anxious',
    emotionIntensity: 4,
  },
]

describe('trading selectors', () => {
  it('sorts journal entries by newest updatedAt first and filters by search', () => {
    const result = filterJournalEntries(entries, 'all', 'sol')
    expect(result).toHaveLength(1)
    expect(result[0]?.symbol).toBe('SOL/USDT')

    const sorted = filterJournalEntries(entries, 'all', '')
    expect(sorted.map((entry) => entry.id)).toEqual(['3', '2', '1'])
  })

  it('builds journal view model with workflow cues', () => {
    const viewModel = buildJournalEntryViewModel(entries[2]!)
    expect(viewModel.nextActionLabel).toBe('Review missed trade')
    expect(viewModel.needsAttention).toBe(false)
    expect(viewModel.latestLearning).toContain('execute without bargaining')
  })

  it('computes stats summary from scoped entries', () => {
    const summary = getStatsSummary(entries)
    expect(summary.closed).toBe(1)
    expect(summary.missed).toBe(1)
    expect(summary.planned).toBe(1)
    expect(summary.correctPlanCount).toBe(1)
    expect(summary.reflectionCount).toBe(2)
  })

  it('scopes week/all periods consistently', () => {
    expect(getScopedEntries(entries, 'all')).toHaveLength(3)
    expect(getScopedEntries(entries, 'week')).toHaveLength(3)
  })

  it('aggregates emotion-linked performance from closed trades only', () => {
    const result = getEmotionPerformance(entries)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ name: 'calm', avgR: 1.82, count: 1 })
  })
})

import dayjs from 'dayjs'
import { formatHoldTime, hasReflection, type EntryStatus, type PeriodFilter, type TradingEntry } from '@/features/trading/model'

export interface JournalEntryViewModel {
  entry: TradingEntry
  nextActionLabel: string
  needsAttention: boolean
  latestLearning: string
  holdTime?: string
}

export interface StatsSummary {
  ideas: number
  planned: number
  active: number
  closed: number
  missed: number
  winCount: number
  lossCount: number
  totalR: number
  expectancy: number
  correctPlanCount: number
  correctPlanBase: number
  reflectionCount: number
  reflectionBase: number
}

export function getNextActionLabel(entry: TradingEntry) {
  switch (entry.status) {
    case 'idea':
      return 'Continue planning'
    case 'planned':
      return 'Mark active'
    case 'active':
      return 'Close trade'
    case 'closed':
      return 'Review reflection'
    case 'missed':
      return 'Review missed trade'
  }
}

export function getEntryNeedsAttention(entry: TradingEntry) {
  if (entry.status === 'closed' || entry.status === 'missed') {
    return !hasReflection(entry)
  }

  return false
}

export function getLatestLearning(entry: TradingEntry) {
  return entry.lessons ?? entry.reflection ?? 'No review captured yet.'
}

export function buildJournalEntryViewModel(entry: TradingEntry): JournalEntryViewModel {
  return {
    entry,
    nextActionLabel: getNextActionLabel(entry),
    needsAttention: getEntryNeedsAttention(entry),
    latestLearning: getLatestLearning(entry),
    holdTime: formatHoldTime(entry.actualEntryTime, entry.actualExitTime),
  }
}

export function filterJournalEntries(entries: TradingEntry[], filter: EntryStatus | 'all', search: string) {
  const needle = search.trim().toLowerCase()

  return entries
    .filter((entry) => {
      const matchesStatus = filter === 'all' || entry.status === filter
      if (!needle) return matchesStatus

      const haystack = [entry.symbol, entry.thesis, entry.setupTags.join(' '), entry.lessons ?? '', entry.reflection ?? '']
        .join(' ')
        .toLowerCase()

      return matchesStatus && haystack.includes(needle)
    })
    .sort((left, right) => right.updatedAt - left.updatedAt)
}

export function getPeriodStart(period: PeriodFilter) {
  if (period === 'all') return 0

  const now = dayjs()
  return period === 'week' ? now.startOf('week').valueOf() : now.startOf('month').valueOf()
}

export function isEntryInPeriod(entry: TradingEntry, period: PeriodFilter) {
  const start = getPeriodStart(period)
  if (period === 'all') return true

  if (entry.status === 'closed') {
    return (entry.actualExitTime ?? entry.updatedAt) >= start
  }

  if (entry.status === 'active') {
    return (entry.actualEntryTime ?? entry.updatedAt) >= start
  }

  return entry.createdAt >= start
}

export function getScopedEntries(entries: TradingEntry[], period: PeriodFilter) {
  return entries.filter((entry) => isEntryInPeriod(entry, period))
}

export function getStatsSummary(entries: TradingEntry[]): StatsSummary {
  const ideas = entries.filter((entry) => entry.status === 'idea')
  const planned = entries.filter((entry) => entry.status === 'planned')
  const active = entries.filter((entry) => entry.status === 'active')
  const closed = entries.filter((entry) => entry.status === 'closed')
  const missed = entries.filter((entry) => entry.status === 'missed')
  const outcomes = [...closed, ...missed]

  const winCount = closed.filter((entry) => (entry.pnlPercentage ?? 0) > 0).length
  const lossCount = closed.length - winCount
  const correctPlanCount = [...active, ...closed].filter((entry) => entry.isCorrectPlan === true).length
  const correctPlanBase = [...active, ...closed].filter((entry) => typeof entry.isCorrectPlan === 'boolean').length
  const reflectionCount = outcomes.filter((entry) => hasReflection(entry)).length
  const reflectionBase = outcomes.length

  const winningEntries = closed.filter((entry) => (entry.rMultiple ?? 0) > 0)
  const losingEntries = closed.filter((entry) => (entry.rMultiple ?? 0) <= 0)
  const avgRWin =
    winningEntries.length > 0
      ? winningEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / winningEntries.length
      : 0
  const avgRLoss =
    losingEntries.length > 0
      ? Math.abs(losingEntries.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0) / losingEntries.length)
      : 0
  const totalR = closed.reduce((sum, entry) => sum + (entry.rMultiple ?? 0), 0)
  const expectancy =
    closed.length > 0 ? (winCount / closed.length) * avgRWin - (lossCount / closed.length) * avgRLoss : 0

  return {
    ideas: ideas.length,
    planned: planned.length,
    active: active.length,
    closed: closed.length,
    missed: missed.length,
    winCount,
    lossCount,
    totalR,
    expectancy,
    correctPlanCount,
    correctPlanBase,
    reflectionCount,
    reflectionBase,
  }
}

export function getEmotionPerformance(entries: TradingEntry[]) {
  const groups = new Map<string, { name: string; avgR: number; count: number }>()

  entries
    .filter((entry) => entry.status === 'closed')
    .forEach((entry) => {
      if (!entry.emotion) return

      const current = groups.get(entry.emotion) ?? { name: entry.emotion, avgR: 0, count: 0 }
      current.avgR += entry.rMultiple ?? 0
      current.count += 1
      groups.set(entry.emotion, current)
    })

  return [...groups.values()].map((item) => ({
    name: item.name,
    avgR: Number((item.avgR / item.count).toFixed(2)),
    count: item.count,
  }))
}

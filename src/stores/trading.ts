import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MOCK_ENTRIES } from '@/lib/constants'
import { computeTradingEntry, type TradingEntry, type TradingEntryDraft, type TradingStore } from '@/features/trading/model'
import { validateTradingEntry } from '@/features/trading/validation'

function toValidationResult(result: ReturnType<typeof validateTradingEntry>) {
  if (result.success) {
    return { success: true as const, errors: [] }
  }

  return {
    success: false as const,
    errors: result.error.issues.map((issue) => issue.message),
  }
}

function prepareEntry(entry: TradingEntryDraft) {
  return computeTradingEntry(entry)
}

export const useTradingStore = create<TradingStore>()(
  persist(
    (set, get) => ({
      entries: MOCK_ENTRIES,

      addEntry: (entryData) => {
        const prepared = prepareEntry(entryData)
        const result = validateTradingEntry(prepared)

        if (!result.success) {
          return toValidationResult(result)
        }

        const newEntry: TradingEntry = {
          ...result.data,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }

        set((state) => ({
          entries: [newEntry, ...state.entries],
        }))

        return { success: true, errors: [] }
      },

      updateEntry: (id, data) => {
        const currentEntry = get().entries.find((entry) => entry.id === id)

        if (!currentEntry) {
          return { success: false, errors: ['Entry not found'] }
        }

        const prepared = prepareEntry({
          ...currentEntry,
          ...data,
        })
        const result = validateTradingEntry(prepared)

        if (!result.success) {
          return toValidationResult(result)
        }

        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  ...result.data,
                  updatedAt: Date.now(),
                }
              : entry,
          ),
        }))

        return { success: true, errors: [] }
      },

      deleteEntry: (id) => {
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
        }))
      },

      getEntry: (id) => get().entries.find((entry) => entry.id === id),
    }),
    {
      name: 'trading-memo-entries',
    },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TradingStore } from '@/models/trading'
import { MOCK_ENTRIES } from '@/lib/constants'

export const useTradingStore = create<TradingStore>()(
  persist(
    (set, get) => ({
      // State
      entries: MOCK_ENTRIES,

      // Actions
      addEntry: (entryData) => {
        const newEntry = {
          ...entryData,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        set((state) => ({
          entries: [newEntry, ...state.entries],
        }))
      },

      updateEntry: (id, data) => {
        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.id === id ? { ...entry, ...data, updatedAt: Date.now() } : entry,
          ),
        }))
      },

      deleteEntry: (id) => {
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
        }))
      },

      getEntry: (id) => {
        return get().entries.find((entry) => entry.id === id)
      },
    }),
    {
      name: 'trading-memo-entries', // key trong localStorage
    },
  ),
)

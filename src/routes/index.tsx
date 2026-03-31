import { createFileRoute } from '@tanstack/react-router'
import { JournalScreen } from '@/components/trading/JournalScreen'

export const Route = createFileRoute('/')({
  component: JournalScreen,
})

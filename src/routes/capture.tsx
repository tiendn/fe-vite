import { createFileRoute } from '@tanstack/react-router'
import { CaptureScreen } from '@/components/trading/CaptureScreen'
import { captureSearchSchema } from '@/features/trading/validation'
import { useTradingStore } from '@/stores/trading'

export const Route = createFileRoute('/capture')({
  validateSearch: captureSearchSchema,
  component: CaptureRouteComponent,
})

function CaptureRouteComponent() {
  const search = Route.useSearch()
  const entryId = search.entryId
  const getEntry = useTradingStore((s) => s.getEntry)
  const initialEntry = entryId ? getEntry(entryId) : undefined

  return <CaptureScreen initialEntry={initialEntry || null} initialIntent={search.intent} />
}

import { createFileRoute } from '@tanstack/react-router'
import { CaptureScreen } from '@/components/trading/CaptureScreen'
import { useTradingStore } from '@/stores/trading'

export const Route = createFileRoute('/capture')({
  component: CaptureRouteComponent,
})

function CaptureRouteComponent() {
  const search = Route.useSearch() as any
  const entryId = search?.entryId
  const getEntry = useTradingStore((s) => s.getEntry)
  const initialEntry = entryId ? getEntry(entryId) : undefined

  return <CaptureScreen initialEntry={initialEntry || null} />
}

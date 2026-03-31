import { createFileRoute } from '@tanstack/react-router'
import { StatsScreen } from '@/components/trading/StatsScreen'

export const Route = createFileRoute('/stats')({
  component: StatsRouteComponent,
})

function StatsRouteComponent() {
  return <StatsScreen />
}

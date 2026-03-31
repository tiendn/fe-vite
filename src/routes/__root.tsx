import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Sidebar } from '@/components/layout/Sidebar'

const RootLayout = () => (
  <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-orange-500/30">
    <Sidebar />
    <main className="flex-1 overflow-y-auto bg-zinc-950">
      <div className="max-w-5xl mx-auto p-8">
        <Outlet />
      </div>
    </main>
    <TanStackRouterDevtools />
  </div>
)

export const Route = createRootRoute({ component: RootLayout })

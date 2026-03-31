import { Link, useLocation } from '@tanstack/react-router'
import { LayoutDashboard, BookOpen, PlusCircle, Settings, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarItemProps {
  icon: React.ReactNode
  label: string
  to: string
}

const SidebarItem = ({ icon, label, to }: SidebarItemProps) => {
  const location = useLocation()
  const isActive = location.pathname === to

  return (
    <Link
      to={to}
      className={cn(
        'flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-all duration-200',
        'hover:bg-zinc-800 text-zinc-400 hover:text-white',
        isActive ? 'bg-zinc-800 text-white font-medium shadow-lg shadow-black/20' : ''
      )}
    >
      {icon}
      <span className="text-sm">{label}</span>
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-zinc-900 flex flex-col p-4 bg-zinc-950/50 backdrop-blur-xl">
      <div className="flex items-center gap-2 px-2 mb-10">
        <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center font-bold text-black italic">
          TM
        </div>
        <h1 className="text-xl font-bold tracking-tight italic">trading-memo</h1>
      </div>

      <nav className="flex-1 space-y-1">
        <SidebarItem icon={<PlusCircle size={20} />} label="Capture" to="/capture" />
        <SidebarItem icon={<BookOpen size={20} />} label="Journal" to="/" />
        <SidebarItem icon={<LayoutDashboard size={20} />} label="Stats" to="/stats" />
      </nav>

      <div className="pt-4 border-t border-zinc-900 space-y-1">
        <SidebarItem icon={<Settings size={20} />} label="Settings" to="/settings" />
        <SidebarItem icon={<LogOut size={20} />} label="Sign Out" to="/logout" />
      </div>
    </aside>
  )
}

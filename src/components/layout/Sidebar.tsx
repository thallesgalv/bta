import { CalendarDays, Crosshair, LayoutList, LogIn, LogOut, Scale } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cloudEnabled, signIn, signOut, useRecordsStore } from '@/lib/recordsStore'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Hunts', icon: Crosshair, end: true },
  { to: '/tierlist', label: 'Tierlist', icon: LayoutList, end: false },
  { to: '/daily', label: 'Daily Log', icon: CalendarDays, end: false },
  { to: '/compare', label: 'Compare', icon: Scale, end: false },
]

export function Sidebar() {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex items-center gap-2.5 px-5 py-6">
        <img
          src={`${import.meta.env.BASE_URL}nazg-outfit.gif`}
          alt=""
          className="size-10 object-contain [image-rendering:pixelated]"
        />
        <div>
          <div className="text-lg font-semibold leading-tight text-sidebar-foreground">Nazg BTA</div>
          <div className="text-xs leading-tight text-muted-foreground">Bounty Task Analyzer</div>
        </div>
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                isActive && 'bg-sidebar-accent text-sidebar-accent-foreground',
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      {cloudEnabled && <AccountSection />}
    </aside>
  )
}

function AccountSection() {
  const { user, canEdit, syncError } = useRecordsStore()

  return (
    <div className="mt-auto flex flex-col gap-2 border-t border-sidebar-border p-3">
      {syncError && <p className="text-xs text-destructive">{syncError}</p>}
      {user ? (
        <div className="flex items-center gap-2">
          {user.photoUrl && (
            <img
              src={user.photoUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="size-7 rounded-full"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-sidebar-foreground">{user.name ?? user.email}</div>
            <div className="text-xs text-muted-foreground">{canEdit ? 'Owner' : 'Read-only'}</div>
          </div>
          <Button variant="ghost" size="icon-sm" title="Sign out" onClick={() => void signOut()}>
            <LogOut className="size-4" />
          </Button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="justify-start"
          title="For Nazg only"
          onClick={() => void signIn()}
        >
          <LogIn /> Sign in
        </Button>
      )}
    </div>
  )
}

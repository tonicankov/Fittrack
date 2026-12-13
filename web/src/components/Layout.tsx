import type { ComponentType, ReactNode } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { FeedHubProvider } from '../lib/feedHub'
import Avatar from './Avatar'
import { ChartIcon, FeedIcon, PeopleIcon, PlusCircleIcon } from './Icons'

const links: { to: string; label: string; end: boolean; Icon: ComponentType<{ size?: number }> }[] = [
  { to: '/', label: 'Feed', end: true, Icon: FeedIcon },
  { to: '/log', label: 'Log', end: false, Icon: PlusCircleIcon },
  { to: '/progress', label: 'Progress', end: false, Icon: ChartIcon },
  { to: '/friends', label: 'Friends', end: false, Icon: PeopleIcon },
]

/** The frame around every page once you are logged in: top bar on wide screens, tab bar on phones. */
export default function Layout() {
  const { user, token } = useAuth()
  if (!user) return <Navigate to="/login" replace />

  const me = (size: number) => <Avatar name={user.displayName} url={user.avatarUrl} size={size} />

  return (
    <FeedHubProvider token={token}>
      <div className="shell">
        <header className="topbar">
          <NavLink to="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            FitTrack
          </NavLink>
          <nav className="nav" aria-label="Main">
            {links.map(({ to, label, end, Icon }) => (
              <NavLink key={to} to={to} end={end}>
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          <NavLink to="/settings" className="topbar-me" aria-label="Me">
            {me(34)}
          </NavLink>
        </header>
        <Outlet />
        <nav className="tabbar" aria-label="Main">
          {links.map(({ to, label, end, Icon }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={22} />
              <span>{label}</span>
            </NavLink>
          ))}
          <NavLink to="/settings">
            {me(24)}
            <span>Me</span>
          </NavLink>
        </nav>
      </div>
    </FeedHubProvider>
  )
}

/** Tabs within a section, e.g. Workouts / Food / Body under Log. */
export function SubNav({ links }: { links: { to: string; label: string; end?: boolean; icon?: ReactNode }[] }) {
  return (
    <nav className="subnav" aria-label="Section">
      {links.map((link) => (
        <NavLink key={link.to} to={link.to} end={link.end ?? false}>
          {link.icon}
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}

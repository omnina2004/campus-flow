import { Link, NavLink } from 'react-router-dom'
import { useApp } from '../Components.jsx'
import { initials } from '../api.js'

const NAV = [
  { to: '/overview', label: 'Dashboard' },
  { to: '/courses', label: 'Courses' },
  { to: '/tasks', label: 'Tasks' },
  { to: '/profile', label: 'Profile' },
]

export default function Sidebar() {
  const { profile, theme, toggleTheme } = useApp()
  const isDark = theme === 'dark'

  return (
    <aside className="sidebar">
      <div className="sidebar-inner">
        <div className="brand"><span aria-hidden="true">✨</span> Campus Planner</div>

        <nav className="tabs" aria-label="Main navigation">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button" className="btn theme-toggle" aria-pressed={isDark} onClick={toggleTheme}>
            <span aria-hidden="true">{isDark ? '☀️' : '🌙'}</span> <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <Link className="avatar-link" to="/profile" aria-label="Open profile and settings" title="Profile & settings">
            <span className="avatar">{profile ? initials(profile.name) : '?'}</span>
            <span className="avatar-name">{profile ? profile.name : 'Profile'}</span>
          </Link>
        </div>
      </div>
    </aside>
  )
}

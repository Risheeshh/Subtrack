import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navigationLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/subscriptions', label: 'Subscriptions' },
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="app-nav sticky top-0 z-30 border-b border-white/70">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-2 px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <NavLink className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900" to="/">
          <span aria-hidden="true" className="brand-mark">S</span>
          <span>SubTrack</span>
        </NavLink>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {navigationLinks.map(({ to, label }) => (
            <NavLink
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                    : 'text-slate-600 hover:bg-white/80 hover:text-indigo-700'
                }`
              }
              key={to}
              to={to}
            >
              {label}
            </NavLink>
          ))}
          {user ? (
            <button
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 hover:text-slate-900"
              onClick={logout}
              type="button"
            >
              Sign out
            </button>
          ) : (
            <>
              <NavLink
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 hover:text-slate-900"
                to="/login"
              >
                Log in
              </NavLink>
              <NavLink
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 hover:text-slate-900"
                to="/register"
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

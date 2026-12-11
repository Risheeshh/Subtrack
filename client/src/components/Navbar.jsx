import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navigationLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/subscriptions', label: 'Subscriptions' },
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-2 px-4 py-4 sm:px-6 lg:px-8"
      >
        <NavLink className="text-xl font-bold tracking-tight text-indigo-700" to="/">
          SubTrack
        </NavLink>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-6">
          {navigationLinks.map(({ to, label }) => (
            <NavLink
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              onClick={logout}
              type="button"
            >
              Sign out
            </button>
          ) : (
            <>
              <NavLink
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                to="/login"
              >
                Log in
              </NavLink>
              <NavLink
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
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

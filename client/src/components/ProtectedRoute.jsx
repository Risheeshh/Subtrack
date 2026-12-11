import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

export default function ProtectedRoute() {
  const {
    user,
    isLoading,
    sessionError,
    retrySession,
    logout,
  } = useAuth();

  if (isLoading) {
    return <Spinner label="Restoring your session" />;
  }

  if (sessionError) {
    return (
      <section
        aria-labelledby="session-error-title"
        className="mx-auto max-w-lg rounded-xl border border-rose-200 bg-white p-6"
      >
        <h1 className="text-lg font-semibold" id="session-error-title">
          Could not restore your session
        </h1>
        <p className="mt-2 text-sm text-rose-700" role="alert">
          {sessionError.response?.data?.error?.message ?? sessionError.message}
        </p>
        <div className="mt-4 flex gap-3">
          <button
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            onClick={retrySession}
            type="button"
          >
            Retry
          </button>
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            onClick={logout}
            type="button"
          >
            Sign out
          </button>
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  return <Outlet />;
}

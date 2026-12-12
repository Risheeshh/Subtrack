import { render, screen } from '@testing-library/react';
import { Route, Routes, MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import { mockUser } from './fixtures/mockData.js';

// ProtectedRoute reads auth state via useAuth() from AuthContext. Mock that
// module so each test controls { user, isLoading, sessionError } directly,
// without mounting the real provider (which would call the auth API).
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../context/AuthContext.jsx';

function renderGuarded() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<h1>Dashboard home</h1>} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /login', () => {
    useAuth.mockReturnValue({
      user: null,
      isLoading: false,
      sessionError: null,
      retrySession: vi.fn(),
      logout: vi.fn(),
    });

    renderGuarded();

    expect(
      screen.getByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Dashboard home')).not.toBeInTheDocument();
  });

  it('renders protected child content for an authenticated user', () => {
    useAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      sessionError: null,
      retrySession: vi.fn(),
      logout: vi.fn(),
    });

    renderGuarded();

    expect(screen.getByText('Dashboard home')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Log in' }),
    ).not.toBeInTheDocument();
  });

  it('shows a restoring-session spinner while loading (no redirect, no content)', () => {
    useAuth.mockReturnValue({
      user: null,
      isLoading: true,
      sessionError: null,
      retrySession: vi.fn(),
      logout: vi.fn(),
    });

    renderGuarded();

    expect(
      screen.getByRole('status', { name: 'Restoring your session' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Dashboard home')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Log in' }),
    ).not.toBeInTheDocument();
  });

  it('shows the session-error panel with retry instead of redirecting', () => {
    useAuth.mockReturnValue({
      user: null,
      isLoading: false,
      sessionError: {
        message: 'Network Error',
        response: {
          data: { error: { message: 'Session service unavailable' } },
        },
      },
      retrySession: vi.fn(),
      logout: vi.fn(),
    });

    renderGuarded();

    expect(
      screen.getByRole('heading', { name: 'Could not restore your session' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Session service unavailable',
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.queryByText('Dashboard home')).not.toBeInTheDocument();
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';

const googleResponse = vi.hoisted(() => ({
  credentialResponse: { credential: 'google-id-token' },
}));

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }) => (
    <button
      onClick={() => onSuccess(googleResponse.credentialResponse)}
      type="button"
    >
      Continue with Google
    </button>
  ),
  GoogleOAuthProvider: ({ children }) => children,
}));

describe('GoogleSignInButton', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    googleResponse.credentialResponse = { credential: 'google-id-token' };
  });

  it('passes the verified credential to the sign-in handler', () => {
    const onCredential = vi.fn();
    const onError = vi.fn();

    render(
      <GoogleSignInButton
        disabled={false}
        onCredential={onCredential}
        onError={onError}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));

    expect(onCredential).toHaveBeenCalledWith('google-id-token');
    expect(onError).not.toHaveBeenCalled();
  });

  it('does not render a broken button without a configured client ID', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');

    render(
      <GoogleSignInButton
        disabled={false}
        onCredential={vi.fn()}
        onError={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'Continue with Google' }),
    ).not.toBeInTheDocument();
  });

  it('reports a missing credential from the Google callback', () => {
    const onCredential = vi.fn();
    const onError = vi.fn();

    googleResponse.credentialResponse = {};

    render(
      <GoogleSignInButton
        disabled={false}
        onCredential={onCredential}
        onError={onError}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));

    expect(onCredential).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledOnce();
  });
});

import { useEffect, useRef, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';

export default function GoogleSignInButton({
  disabled,
  onCredential,
  onError,
}) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const containerRef = useRef(null);
  const [buttonWidth, setButtonWidth] = useState(320);

  useEffect(() => {
    if (!clientId || !containerRef.current) {
      return undefined;
    }

    const container = containerRef.current;
    const updateWidth = () => {
      setButtonWidth(Math.min(400, Math.max(120, container.clientWidth)));
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth);
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, [clientId]);

  if (!clientId) {
    return null;
  }

  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or continue with
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="flex justify-center" ref={containerRef}>
        {disabled ? (
          <p className="py-2 text-sm text-slate-500" role="status">
            Signing in with Google...
          </p>
        ) : (
          <GoogleOAuthProvider
            clientId={clientId}
            onScriptLoadError={onError}
          >
            <GoogleLogin
              onError={onError}
              onSuccess={(response) => {
                if (!response.credential) {
                  onError();
                  return;
                }
                void onCredential(response.credential);
              }}
              shape="rectangular"
              size="large"
              text="continue_with"
              theme="outline"
              width={buttonWidth}
            />
          </GoogleOAuthProvider>
        )}
      </div>
    </div>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as authApi from '../api/auth.js';
import {
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
} from '../utils/constants.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),
  );
  const [sessionError, setSessionError] = useState(null);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setSessionError(null);
  }, []);

  const establishSession = useCallback((session) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    setSessionError(null);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const session = await authApi.login(credentials);
      establishSession(session);
      return session.user;
    },
    [establishSession],
  );

  const register = useCallback(
    async (details) => {
      const session = await authApi.register(details);
      establishSession(session);
      return session.user;
    },
    [establishSession],
  );

  const googleSignIn = useCallback(
    async (credential) => {
      const session = await authApi.googleSignIn(credential);
      establishSession(session);
      return session.user;
    },
    [establishSession],
  );

  const restoreSession = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      return;
    }

    try {
      const currentUser = await authApi.getCurrentUser();
      setToken(storedToken);
      setUser(currentUser);
      setSessionError(null);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setSessionError(error);
      }
    }
  }, [logout]);

  const retrySession = useCallback(async () => {
    setIsLoading(true);
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) {
      logout();
      setIsLoading(false);
      return;
    }

    await restoreSession();
    setIsLoading(false);
  }, [logout, restoreSession]);

  useEffect(() => {
    let active = true;

    const handleUnauthorized = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (storedToken) {
      authApi
        .getCurrentUser()
        .then((currentUser) => {
          if (active) {
            setToken(storedToken);
            setUser(currentUser);
            setSessionError(null);
          }
        })
        .catch((error) => {
          if (active) {
            if (error.response?.status === 401) {
              logout();
            } else {
              setSessionError(error);
            }
          }
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
          }
        });
    }

    return () => {
      active = false;
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [logout]);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      sessionError,
      login,
      register,
      googleSignIn,
      logout,
      retrySession,
    }),
    [
      user,
      token,
      isLoading,
      sessionError,
      login,
      register,
      googleSignIn,
      logout,
      retrySession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { AnalysisRecord, UserProfile, UserSettings } from '../types';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  user: UserProfile | null;
  token: string | null;
  settings: UserSettings;
  guestSessionId: string;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  loginSuccess: (token: string, user: UserProfile, settings?: UserSettings) => void;
  logout: () => void;
  updateUser: (user: UserProfile) => void;
  updateSettings: (settings: UserSettings) => void;
  toasts: ToastItem[];
  notify: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
  latestGuestAnalyses: AnalysisRecord[];
  rememberGuestAnalysis: (analysis: AnalysisRecord) => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  notification_preferences: {
    high_risk_alerts: true,
    awareness_digest: true,
    report_updates: true,
  },
};

const AppContext = createContext<AppContextValue | null>(null);

function generateGuestId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [guestSessionId] = useState<string>(() => generateGuestId());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [latestGuestAnalyses, setLatestGuestAnalyses] = useState<AnalysisRecord[]>([]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const navigate = useCallback((path: string) => {
    const [pathname, hash] = path.split('#');
    const targetPath = pathname || '/';
    if (window.location.pathname !== targetPath || hash) {
      window.history.pushState({}, '', path);
      setCurrentPath(targetPath);
    }
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const notify = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      headers.set('X-Guest-Session', guestSessionId);
      return fetch(url, { ...options, headers });
    },
    [token, guestSessionId]
  );

  const setTheme = useCallback(
    (nextTheme: 'light' | 'dark') => {
      setThemeState(nextTheme);
      setSettings((prev) => ({ ...prev, theme: nextTheme }));
      if (token) {
        fetch('/api/auth/settings', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ theme: nextTheme }),
        }).catch(() => {});
      }
    },
    [token]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }, [theme, setTheme]);

  const loginSuccess = useCallback(
    (newToken: string, newUser: UserProfile, newSettings?: UserSettings) => {
      setToken(newToken);
      setUser(newUser);
      if (newSettings) {
        setSettings(newSettings);
        setThemeState(newSettings.theme);
      }
    },
    []
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setSettings(DEFAULT_SETTINGS);
    navigate('/');
    notify('info', 'You have been signed out.');
  }, [navigate, notify]);

  const updateUser = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  const updateSettings = useCallback((updated: UserSettings) => {
    setSettings(updated);
    setThemeState(updated.theme);
  }, []);

  const rememberGuestAnalysis = useCallback((analysis: AnalysisRecord) => {
    setLatestGuestAnalyses((prev) => [analysis, ...prev.filter((a) => a.id !== analysis.id)].slice(0, 10));
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigate,
        user,
        token,
        settings,
        guestSessionId,
        theme,
        toggleTheme,
        setTheme,
        loginSuccess,
        logout,
        updateUser,
        updateSettings,
        toasts,
        notify,
        dismissToast,
        latestGuestAnalyses,
        rememberGuestAnalysis,
        apiFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

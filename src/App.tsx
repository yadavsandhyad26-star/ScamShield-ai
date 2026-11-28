import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { ResultsPage } from './pages/ResultsPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LearnPage } from './pages/LearnPage';
import { ReportPage } from './pages/ReportPage';
import { LoginPage, SignUpPage, SettingsPage } from './pages/AuthPages';
import { AboutPage, ContactPage, PrivacyPolicyPage, TermsPage } from './pages/InfoPages';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => {
        const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
        const accent =
          t.type === 'success'
            ? 'border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
            : t.type === 'error'
              ? 'border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              : 'border-slate-200 dark:border-slate-700 text-[#101B32] dark:text-slate-100';

        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto bg-white dark:bg-[#132038] border rounded-lg shadow-lg px-4 py-3 text-xs font-medium flex items-start gap-2.5 ${accent}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="opacity-60 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

const RouterView: React.FC = () => {
  const { currentPath } = useApp();
  const path = currentPath.replace(/\/+$/, '') || '/';

  if (path === '/') return <LandingPage />;
  if (path === '/analyze') return <AnalyzerPage />;
  if (path.startsWith('/results/')) {
    const id = path.slice('/results/'.length);
    return <ResultsPage reportId={id} />;
  }
  if (path.startsWith('/shared/')) {
    const shareId = path.slice('/shared/'.length);
    return <ResultsPage shareId={shareId} />;
  }
  if (path === '/dashboard') return <DashboardPage />;
  if (path === '/history') return <HistoryPage />;
  if (path === '/learn') return <LearnPage />;
  if (path === '/report') return <ReportPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/signup') return <SignUpPage />;
  if (path === '/settings') return <SettingsPage />;
  if (path === '/privacy') return <PrivacyPolicyPage />;
  if (path === '/terms') return <TermsPage />;

  return <LandingPage />;
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-slate-100 transition-colors">
        <Navbar />
        <main className="flex-1">
          <RouterView />
        </main>
        <Footer />
        <ToastStack />
      </div>
    </AppProvider>
  );
}

import React, { useState } from 'react';
import { Shield, Sun, Moon, Menu, X, LogOut, Settings, LayoutDashboard, History } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { currentPath, navigate, user, theme, toggleTheme, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user
    ? [
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Analyzer', path: '/analyze' },
        { label: 'History', path: '/history' },
        { label: 'Learn', path: '/learn' },
        { label: 'Report Scam', path: '/report' },
      ]
    : [
        { label: 'Home', path: '/' },
        { label: 'How It Works', path: '/#how-it-works' },
        { label: 'Features', path: '/#features' },
        { label: 'Learn', path: '/learn' },
        { label: 'About', path: '/about' },
      ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#0E1729]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single line, no subtitle or badge) */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="inline-flex items-center gap-2.5 text-lg font-bold font-display tracking-tight text-[#101B32] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#4263EB] rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-[#101B32] dark:bg-[#4263EB] text-white inline-flex items-center justify-center">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>ScamShield AI</span>
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-[#4263EB] dark:text-blue-400 border-[#4263EB] dark:border-blue-400'
                    : 'text-[#697586] dark:text-slate-300 border-transparent hover:text-[#101B32] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + compact utility controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-[#697586] dark:text-slate-300 hover:text-[#101B32] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/settings')}
                className="px-3 py-2 text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Settings className="w-4 h-4 text-[#697586] dark:text-slate-400" />
                <span className="max-w-[110px] truncate">{user.full_name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="px-3 py-2 text-sm font-medium text-[#697586] dark:text-slate-300 hover:text-[#E5484D] dark:hover:text-rose-400 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/login')}
                className="text-sm font-medium text-[#101B32] dark:text-slate-200 hover:text-[#4263EB] dark:hover:text-blue-400 px-2 py-2 whitespace-nowrap shrink-0 transition-colors"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleNav('/analyze')}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C7] rounded-lg whitespace-nowrap shrink-0 transition-colors"
              >
                Get Started
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-[#101B32] dark:text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1729] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNav(item.path)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 block"
            >
              {item.label}
            </button>
          ))}
          {!user && (
            <>
              <button
                type="button"
                onClick={() => handleNav('/report')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 block"
              >
                Report Scam
              </button>
              <button
                type="button"
                onClick={() => handleNav('/contact')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 block"
              >
                Contact
              </button>
              <div className="pt-2 flex gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="flex-1 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-[#101B32] dark:text-white"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/signup')}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold bg-[#4263EB] text-white rounded-lg"
                >
                  Sign Up
                </button>
              </div>
            </>
          )}
          {user && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <button
                type="button"
                onClick={() => handleNav('/dashboard')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav('/history')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <History className="w-4 h-4" /> Analysis History
              </button>
              <button
                type="button"
                onClick={() => handleNav('/settings')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#101B32] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <Settings className="w-4 h-4" /> Profile & Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#E5484D] hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

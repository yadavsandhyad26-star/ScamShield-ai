import React from 'react';
import { Shield, Sun, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { navigate, theme, toggleTheme } = useApp();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] text-[#697586] dark:text-slate-400">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="md:col-span-2 space-y-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 text-base font-bold font-display text-[#101B32] dark:text-white"
            >
              <Shield className="w-4 h-4 text-[#4263EB]" />
              <span>ScamShield AI</span>
            </button>
            <p className="text-sm leading-relaxed max-w-md">
              Your Career Deserves a Safe Start. Helping students, fresh graduates, and job seekers recognize
              recruitment fraud before losing money, personal documents, or career momentum.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[#101B32] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>{theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#101B32] dark:text-white">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => navigate('/analyze')} className="hover:text-[#4263EB] transition-colors">
                  AI Scam Analyzer
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/learn')} className="hover:text-[#4263EB] transition-colors">
                  Scam Awareness Hub
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/report')} className="hover:text-[#4263EB] transition-colors">
                  Report a Scam
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/learn#faq')} className="hover:text-[#4263EB] transition-colors">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#101B32] dark:text-white">Company & Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-[#4263EB] transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#4263EB] transition-colors">
                  Contact & Help Center
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/privacy')} className="hover:text-[#4263EB] transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms')} className="hover:text-[#4263EB] transition-colors">
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} ScamShield AI. Built for safer career decisions.</p>
          <p className="text-[#697586] dark:text-slate-500">
            AI risk scores are informational indicators and should always be paired with independent verification.
          </p>
        </div>
      </div>
    </footer>
  );
};

import React, { useState } from 'react';
import { Shield, AlertCircle, CheckCircle2, Lock, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { navigate, loginSuccess, notify } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      loginSuccess(data.token, data.user, data.settings);
      notify('success', `Welcome back, ${data.user.full_name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      setForgotMsg(data.message || data.error);
    } catch {
      setForgotMsg('Unable to submit password reset request.');
    }
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="w-10 h-10 rounded-lg bg-[#101B32] dark:bg-[#4263EB] text-white inline-flex items-center justify-center mb-2">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">Sign in to ScamShield AI</h1>
          <p className="text-sm text-[#697586] dark:text-slate-300">
            Access your saved offer analyses, risk trends, and private history.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-[#E5484D] dark:text-rose-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!showForgot ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-xs font-medium text-[#4263EB] dark:text-blue-400 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#4263EB] hover:bg-[#3651C7] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                Account Email for Password Reset
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
              />
            </div>
            {forgotMsg && (
              <p className="text-xs text-[#16A36A] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-lg">
                {forgotMsg}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg"
              >
                Request Reset
              </button>
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-lg text-[#101B32] dark:text-white"
              >
                Back
              </button>
            </div>
          </form>
        )}

        <p className="text-xs text-center text-[#697586] dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          New to ScamShield AI?{' '}
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="font-semibold text-[#4263EB] dark:text-blue-400 hover:underline"
          >
            Create a free account
          </button>
        </p>
      </div>
    </div>
  );
};

export const SignUpPage: React.FC = () => {
  const { navigate, loginSuccess, notify } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      loginSuccess(data.token, data.user, data.settings);
      notify('success', 'Account created! Welcome to ScamShield AI.');
      navigate('/dashboard');
    } catch {
      setError('Network error while creating account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="w-10 h-10 rounded-lg bg-[#4263EB] text-white inline-flex items-center justify-center mb-2">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">Create Your Account</h1>
          <p className="text-sm text-[#697586] dark:text-slate-300">
            Save offer risk reports, track scam patterns, and export verified PDFs.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-[#E5484D] dark:text-rose-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Rao"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#4263EB] hover:bg-[#3651C7] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {loading ? 'Creating account...' : 'Create Free Account'}
          </button>
        </form>

        <p className="text-xs text-center text-[#697586] dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#4263EB] dark:text-blue-400 hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { user, settings, theme, setTheme, apiFetch, updateUser, updateSettings, logout, navigate, notify } = useApp();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [prefs, setPrefs] = useState(settings.notification_preferences);
  const [savingProfile, setSavingProfile] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!user) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <Lock className="w-10 h-10 text-[#4263EB] mx-auto" />
        <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
          Sign in to manage Profile & Settings
        </h1>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-5 py-2.5 bg-[#4263EB] text-white text-sm font-semibold rounded-lg"
        >
          Login
        </button>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          current_password: currentPassword || undefined,
          new_password: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not update profile.');
        return;
      }
      updateUser(data.user);
      setCurrentPassword('');
      setNewPassword('');
      notify('success', 'Profile updated.');
    } catch {
      notify('error', 'Network error updating profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePrefsSave = async (nextPrefs: typeof prefs) => {
    setPrefs(nextPrefs);
    try {
      const res = await apiFetch('/api/auth/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, notification_preferences: nextPrefs }),
      });
      if (res.ok) {
        const data = await res.json();
        updateSettings(data.settings);
        notify('success', 'Preferences saved.');
      }
    } catch {
      notify('error', 'Unable to save preferences.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await apiFetch('/api/auth/account', { method: 'DELETE' });
      if (res.ok) {
        notify('info', 'Your account and all saved analyses have been deleted.');
        logout();
      } else {
        notify('error', 'Unable to delete account.');
      }
    } catch {
      notify('error', 'Network error while deleting account.');
    }
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
          Profile & Settings
        </h1>
        <p className="text-sm text-[#697586] dark:text-slate-300 mt-1">
          Manage your account profile, security credentials, theme, and privacy preferences.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleProfileSave}
        className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Account Profile</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Email Address
            </label>
            <div className="flex items-center gap-2">
              <input
                id="prof-email"
                type="email"
                disabled
                value={user.email}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0B1220]/60 px-3.5 py-2.5 text-sm text-[#697586] dark:text-slate-400"
              />
              {user.email_verified && (
                <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" aria-label="Email verified" />
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-cur-pass" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              Current Password (to change password)
            </label>
            <input
              id="prof-cur-pass"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-new-pass" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
              New Password (8+ characters)
            </label>
            <input
              id="prof-new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Theme & Notification Settings */}
      <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Appearance & Preferences</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#101B32] dark:text-white">Interface Theme</p>
            <p className="text-xs text-[#697586] dark:text-slate-400">Choose between Light Mode and Dark Mode.</p>
          </div>
          <div className="inline-flex p-1 bg-[#F7F9FC] dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                theme === 'light' ? 'bg-white text-[#101B32] shadow-sm' : 'text-[#697586] dark:text-slate-400'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                theme === 'dark' ? 'bg-[#15223B] text-white shadow-sm' : 'text-[#697586] dark:text-slate-400'
              }`}
            >
              Dark
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-sm font-semibold text-[#101B32] dark:text-white">Notification Preferences</p>
          {[
            { key: 'high_risk_alerts' as const, label: 'Highlight Critical & High-Risk guidance banners' },
            { key: 'awareness_digest' as const, label: 'Show new Scam Awareness Hub updates in dashboard' },
            { key: 'report_updates' as const, label: 'Track moderation status on submitted scam reports' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2.5 text-sm text-[#101B32] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => handlePrefsSave({ ...prefs, [item.key]: e.target.checked })}
                className="rounded border-slate-300 text-[#4263EB]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Account Deletion */}
      <div className="bg-white dark:bg-[#132038] border border-rose-200 dark:border-rose-900/60 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold font-display text-[#E5484D]">Delete Account & Data</h2>
          <p className="text-xs text-[#697586] dark:text-slate-300 mt-0.5">
            Permanently remove your profile and all saved analysis history records.
          </p>
        </div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 text-[#E5484D] hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0"
          >
            Delete Account
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#E5484D] text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Confirm Permanent Delete</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-[#101B32] dark:text-white"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

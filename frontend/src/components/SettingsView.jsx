import { useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { auth } from '../firebase.js';

export const ADMIN_PASS_KEY = 'frendzo_admin_password_override';

function getStrength(pwd) {
  if (!pwd) return { label: '', pct: 0, color: 'bg-slate-600' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { label: 'Weak', pct: 25, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', pct: 50, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', pct: 75, color: 'bg-sky-400' };
  return { label: 'Strong', pct: 100, color: 'bg-emerald-400' };
}

export default function SettingsView({ admin, theme, onToggleTheme }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const strength = getStrength(newPassword);

  async function handleChangePassword(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    const fbUser = auth?.currentUser;
    if (!fbUser || !fbUser.email) {
      setError('No active Firebase Auth session found. Please sign out and sign in again.');
      return;
    }

    setSaving(true);
    try {
      const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
      await reauthenticateWithCredential(fbUser, cred);
      await updatePassword(fbUser, newPassword);
      localStorage.setItem(ADMIN_PASS_KEY, newPassword);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully in Firebase Authentication!');
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Current password is incorrect.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Use at least 6 characters.');
      } else if (err.code === 'auth/requires-recent-login') {
        setError('Session expired. Please sign out, log in again, and retry.');
      } else {
        setError(err.message || 'Failed to update password.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-sm fz-text-muted mt-1">
          Manage admin security, password, and dashboard preferences.
        </p>
      </div>

      {/* Admin Profile Card */}
      <div className="fz-card rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src="/frendzo-logo.jpg"
            alt="Frendzo Admin"
            className="w-14 h-14 rounded-2xl object-cover ring-2 ring-purple-500/30 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold truncate">Frendzo Admin</h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-200 border border-purple-400/25">
                <ShieldCheck size={11} /> Super Admin
              </span>
            </div>
            <div className="text-xs fz-text-muted mt-0.5 truncate font-mono">
              {admin?.email || 'admin@frndzo.com'}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Firebase Auth Connected
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
        {/* Change Password Card */}
        <div className="fz-card rounded-2xl border p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f43fa5] to-[#6366f1] flex items-center justify-center text-white shadow-lg shrink-0">
              <KeyRound size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold">Change Admin Password</h3>
              <p className="text-xs fz-text-muted">
                Updates your real password in Firebase Authentication
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              {success}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider fz-text-muted mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-xl border border-white/10 bg-[#080514]/80 pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 fz-text-muted hover:text-white cursor-pointer"
                  aria-label="Toggle current password"
                >
                  {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider fz-text-muted mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-[#080514]/80 pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 fz-text-muted hover:text-white cursor-pointer"
                  aria-label="Toggle new password"
                >
                  {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                      style={{ width: `${strength.pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] fz-text-muted">
                    Strength: <span className="font-semibold text-slate-200">{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider fz-text-muted mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-white/10 bg-[#080514]/80 pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 fz-text-muted hover:text-white cursor-pointer"
                  aria-label="Toggle confirm password"
                >
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f43fa5] via-[#c026d3] to-[#6366f1] py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/25 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
            >
              {saving && (
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              )}
              {saving ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Appearance Card */}
        <div className="fz-card rounded-2xl border p-6 space-y-5 h-fit">
          <div>
            <h3 className="text-base font-bold">Appearance</h3>
            <p className="text-xs fz-text-muted mt-0.5">
              Choose your preferred Command Center theme
            </p>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon size={18} className="text-purple-300" />
              ) : (
                <Sun size={18} className="text-amber-400" />
              )}
              <div>
                <div className="text-sm font-bold capitalize">{theme} Mode</div>
                <div className="text-[11px] fz-text-muted">Click to switch theme</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded-full border border-purple-400/25 bg-purple-500/15 hover:bg-purple-500/25 px-3.5 py-1.5 text-xs font-bold text-purple-200 transition cursor-pointer"
            >
              Switch
            </button>
          </div>

          <div className="rounded-2xl border border-cyan-400/15 bg-cyan-500/[0.05] p-4 text-xs text-slate-300 leading-relaxed">
            <div className="font-bold text-cyan-300 mb-1">Security Tip</div>
            When you change your password here, it updates directly in{' '}
            <span className="font-mono text-white">frendzo-c8eaa</span> Firebase Authentication.
          </div>
        </div>
      </div>
    </div>
  );
}

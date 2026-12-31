import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase.js';

export const ADMIN_EMAIL = 'admin@frndzo.com';
export const ADMIN_PASSWORD = 'frndzo1234';
const ADMIN_PASS_KEY = 'frendzo_admin_password_override';

export function getActiveAdminPassword() {
  return localStorage.getItem(ADMIN_PASS_KEY) || ADMIN_PASSWORD;
}

export default function LoginView({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'checking' | 'success'

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    const expectedPassword = getActiveAdminPassword();

    if (normalizedEmail !== ADMIN_EMAIL) {
      setError('Invalid email or password. Please enter the correct admin credentials.');
      return;
    }

    setStatus('checking');

    // Verify directly against Firebase Auth if available (works even if password was changed on another device).
    let firebaseAuthenticated = false;
    if (auth) {
      try {
        await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
        firebaseAuthenticated = true;
        localStorage.setItem(ADMIN_PASS_KEY, password);
      } catch {
        // Fall back to local password check if Firebase Auth is unreachable
      }
    }

    if (!firebaseAuthenticated && password !== expectedPassword) {
      setStatus('idle');
      setError('Invalid email or password. Please enter the correct admin credentials.');
      return;
    }

    setStatus('success');

    setTimeout(() => {
      onSuccess({
        id: 'frendzo-admin',
        email: ADMIN_EMAIL,
        fullName: 'Frendzo Admin',
        role: 'Super Admin',
      });
    }, 650);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-5 relative overflow-hidden bg-[#050a18]">
      {/* Frendzo Ocean-Blue & Cyan ambient glows */}
      <div className="pointer-events-none absolute -top-36 -left-24 w-[460px] h-[460px] rounded-full bg-blue-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -right-24 w-[460px] h-[460px] rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative w-full max-w-[430px] rounded-3xl border border-sky-400/20 bg-[#0b1429]/90 backdrop-blur-2xl p-8 shadow-[0_30px_90px_rgba(0,0,0,0.65)] fz-fade-in">
        {/* Top brand */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="relative mb-4">
            <div className="absolute -inset-2.5 rounded-3xl bg-gradient-to-tr from-[#2563eb] via-[#0ea5e9] to-[#00d2ff] opacity-35 blur-xl" />
            <img
              src="/frendzo-logo.jpg"
              alt="Frendzo"
              className="relative w-20 h-20 rounded-2xl object-cover ring-2 ring-cyan-400/30 shadow-2xl"
            />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Frend<span className="bg-gradient-to-r from-[#38bdf8] to-[#00d2ff] bg-clip-text text-transparent">zo</span> Admin
          </h1>
          <p className="text-xs font-medium text-slate-400 mt-1.5 flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-cyan-400" />
            Admin Workspace • Connect • Chat • Call
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-200">
            {error}
          </div>
        )}

        {/* Success Alert */}
        {status === 'success' && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            Login successful! Opening Frendzo Workspace...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="admin@frndzo.com"
                disabled={status !== 'idle'}
                className="w-full rounded-xl border border-sky-400/15 bg-[#060c1d]/90 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter password"
                disabled={status !== 'idle'}
                className="w-full rounded-xl border border-sky-400/15 bg-[#060c1d]/90 pl-10 pr-11 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={status !== 'idle'}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#06b6d4] py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-[0.99] transition disabled:opacity-75 cursor-pointer"
          >
            {status === 'checking' ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Verifying...
              </>
            ) : status === 'success' ? (
              <>
                <CheckCircle2 size={16} />
                Login Successful
              </>
            ) : (
              <>
                Sign In to Admin Panel
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-[11px] text-slate-500">
          Frendzo Admin Workspace • Secured Access
        </div>
      </div>
    </div>
  );
}

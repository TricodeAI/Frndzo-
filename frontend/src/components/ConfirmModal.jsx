import { useEffect } from 'react';
import { AlertTriangle, Ban, ShieldCheck, Trash2, X } from 'lucide-react';
import UserAvatar from './UserAvatar.jsx';

const VARIANT_CONFIG = {
  danger: {
    icon: Trash2,
    ringBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
    glow: 'from-rose-500/25 via-transparent to-transparent',
    button:
      'bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-110 shadow-lg shadow-rose-600/25 text-white',
    badge: 'bg-rose-500/10 border-rose-500/25 text-rose-300',
  },
  warning: {
    icon: Ban,
    ringBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    glow: 'from-amber-500/20 via-transparent to-transparent',
    button:
      'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 shadow-lg shadow-amber-500/25 text-white',
    badge: 'bg-amber-500/10 border-amber-500/25 text-amber-300',
  },
  success: {
    icon: ShieldCheck,
    ringBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    glow: 'from-emerald-500/20 via-transparent to-transparent',
    button:
      'bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 shadow-lg shadow-emerald-500/25 text-white',
    badge: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300',
  },
};

export default function ConfirmModal({
  open,
  variant = 'danger',
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  warningNote = null,
  target = null, // { name, subtitle, photo }
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open || loading) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') onCancel?.();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.danger;
  const Icon = cfg.icon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#100b24] shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top ambient glow */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${cfg.glow}`}
        />

        {/* Close button */}
        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 bg-white/[0.05] hover:bg-white/[0.12] text-slate-400 hover:text-white transition cursor-pointer disabled:opacity-40"
        >
          <X size={16} />
        </button>

        <div className="relative p-6 text-center">
          {/* Icon ring */}
          <div className="flex justify-center mb-4">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center shadow-xl ${cfg.ringBg}`}
            >
              <Icon size={26} />
            </div>
          </div>

          <h3 className="text-lg font-extrabold text-white tracking-tight">{title}</h3>
          <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{message}</p>

          {/* Target preview card */}
          {target && (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left">
              {target.photo !== undefined ? (
                <UserAvatar src={target.photo} name={target.name} size="sm" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-400/20 flex items-center justify-center text-xs font-bold text-purple-300 shrink-0">
                  {String(target.name || '?').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">{target.name}</div>
                {target.subtitle && (
                  <div className="text-xs text-slate-400 truncate font-mono">
                    {target.subtitle}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Optional warning note */}
          {warningNote && (
            <div
              className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold ${cfg.badge}`}
            >
              <AlertTriangle size={12} className="shrink-0" />
              <span>{warningNote}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              className="rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] py-2.5 text-sm font-semibold text-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition cursor-pointer disabled:opacity-65 ${cfg.button}`}
            >
              {loading && (
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              )}
              {loading ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

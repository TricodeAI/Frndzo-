import { useState } from 'react';
import { Image as ImageIcon, Mail, Phone, Save, Trash2, User, X } from 'lucide-react';
import UserAvatar from './UserAvatar.jsx';

export default function EditUserModal({
  user,
  privateAccount = {},
  details = {},
  hiddenPhotoUrl = null,
  onClose,
  onSave,
}) {
  const initialPhoto = user.photoUrl || user.photoURL || user.avatar || hiddenPhotoUrl || '';
  const [form, setForm] = useState({
    name: user.name || user.fullName || '',
    username: user.username || '',
    email: user.email || privateAccount.email || details.email || '',
    photoUrl: initialPhoto,
    phone: user.phone || user.phoneNumber || privateAccount.phone || details.phone || '',
    country: user.country || user.countryCode || '',
    gender: (user.gender || details.gender || 'male').toLowerCase(),
    role: user.role || 'Member',
    status: user.blocked ? 'Blocked' : 'Active',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Full Name is required.');
      return;
    }
    setSaving(true);
    try {
      const cleanName = form.name.trim();
      const cleanUsername = form.username.trim().toLowerCase();
      const updates = {
        name: cleanName,
        nameLower: cleanName.toLowerCase(),
        username: cleanUsername || user.username || '',
        usernameLower: cleanUsername || user.usernameLower || '',
        email: form.email.trim() || null,
        photoUrl: form.photoUrl.trim() || null,
        phone: form.phone.trim() || null,
        country: form.country.trim() || null,
        gender: form.gender,
        role: form.role,
        blocked: form.status === 'Blocked',
      };
      // Keep countryCode in sync if user entered a 2-letter code
      if (form.country.trim().length === 2) {
        updates.countryCode = form.country.trim().toUpperCase();
      }
      await onSave(user.id, updates);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update user profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-purple-400/20 bg-[#0d0820] shadow-[0_32px_90px_rgba(0,0,0,0.7)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#f43fa5]/15 via-[#7c3aed]/15 to-[#00c8ff]/15 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f43fa5] to-[#6366f1] flex items-center justify-center text-white shadow-lg">
              <User size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white leading-tight">
                Edit User Profile
              </h3>
              <p className="text-[11px] text-purple-300 font-mono">
                @{user.username || user.id.slice(0, 12)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          {/* Full Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                placeholder="Full name"
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Username
              </label>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="username"
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="user@example.com"
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
              />
            </div>
          </div>

          {/* Profile Avatar URL */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <ImageIcon size={13} className="text-purple-400" />
                Profile Avatar URL
              </label>
              {form.photoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, photoUrl: '' })}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 size={12} /> Clear Avatar
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <UserAvatar src={form.photoUrl} name={form.name || 'U'} size="md" />
              <input
                value={form.photoUrl}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                placeholder="https://..."
                className="flex-1 rounded-xl border border-white/10 bg-[#150f2e] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
              />
            </div>
          </div>

          {/* Mobile Phone & Country */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Mobile Phone
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400/80 pointer-events-none"
                />
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+92 300 0000000"
                  className="w-full rounded-xl border border-white/10 bg-[#150f2e] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Country
              </label>
              <input
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="Pakistan"
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
              />
            </div>
          </div>

          {/* Gender, Role, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Gender
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
              >
                <option value="Member">Member</option>
                <option value="Moderator">Moderator</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#150f2e] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
              >
                <option value="Active">Active</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] py-2.5 text-sm font-semibold text-slate-200 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a855f7] via-[#ec4899] to-[#38bdf8] py-2.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
            >
              <Save size={15} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

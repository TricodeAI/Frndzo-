import { useMemo, useState } from 'react';
import { Clock, Eye, Search, UserCheck, Users, Wifi, WifiOff } from 'lucide-react';
import { formatDateTime, resolveUserPhoto } from '../services/adminFirestore.js';
import UserAvatar from './UserAvatar.jsx';
import Pagination from './Pagination.jsx';

export default function PresenceView({ presence = [], usersById = {}, onInspectUser }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'online' | 'offline'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

  const rows = useMemo(() => {
    return presence
      .map((p) => {
        const user = usersById[p.id] || null;
        const isOnline =
          p.online === true || p.state === 'online' || p.status === 'online';
        return {
          id: p.id,
          user,
          name: user?.name || user?.fullName || user?.username || p.id,
          username: user?.username || null,
          photo: resolveUserPhoto(user),
          isOnline,
          lastSeen: p.lastSeen || p.updatedAt || user?.updatedAt || null,
          seenBy: p.seenBy || user?.whoSeesLastSeen || 'everyone',
        };
      })
      .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));
  }, [presence, usersById]);

  const onlineCount = useMemo(() => rows.filter((r) => r.isOnline).length, [rows]);
  const offlineCount = rows.length - onlineCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'online' && !r.isOnline) return false;
      if (filter === 'offline' && r.isOnline) return false;
      if (!q) return true;
      return [r.name, r.username, r.id].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [rows, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  return (
    <div className="space-y-5">
      {/* Header + Filter Pills */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Presence</h1>
          <p className="text-sm fz-text-muted mt-1">
            Real-time online status and last seen activity.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-purple-400/20 bg-purple-500/[0.08] p-1 text-xs font-semibold">
          {[
            { id: 'all', label: `All (${rows.length})` },
            { id: 'online', label: `Online (${onlineCount})` },
            { id: 'offline', label: `Offline (${offlineCount})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${
                filter === f.id
                  ? 'bg-gradient-to-r from-[#f43fa5] to-[#8b5cf6] text-white'
                  : 'fz-text-muted hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mini Live Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">
              Online Now
            </div>
            <div className="text-2xl font-extrabold mt-1 text-emerald-400 tabular-nums">
              {onlineCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
            <Wifi size={18} />
          </div>
        </div>

        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">
              Offline
            </div>
            <div className="text-2xl font-extrabold mt-1 text-slate-300 tabular-nums">
              {offlineCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-500/15 border border-white/10 flex items-center justify-center text-slate-300">
            <WifiOff size={18} />
          </div>
        </div>

        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">
              Total Tracked
            </div>
            <div className="text-2xl font-extrabold mt-1 text-purple-300 tabular-nums">
              {rows.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center text-purple-300">
            <Users size={18} />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user by name or username..."
          className="fz-card w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
        />
      </div>

      {/* Presence Table */}
      <div className="fz-card rounded-2xl border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-purple-500/15 bg-purple-500/[0.04]">
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  User
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Status
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Last Seen
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Visibility
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm fz-text-muted">
                    No users match this filter.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <UserAvatar
                          src={r.photo}
                          name={r.name}
                          size="md"
                          online={r.isOnline}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{r.name}</div>
                          <div className="text-xs text-purple-300 truncate">
                            {r.username ? `@${r.username}` : 'Frendzo member'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          r.isOnline
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                            : 'bg-slate-500/15 text-slate-300 border-white/10'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            r.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        {r.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap text-xs fz-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={12} className="opacity-75" />
                        {r.isOnline ? 'Active now' : formatDateTime(r.lastSeen)}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-purple-500/15 text-purple-200 border border-purple-400/20">
                        <UserCheck size={11} />
                        {r.seenBy}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      {r.user ? (
                        <button
                          onClick={() => onInspectUser(r.user)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 hover:bg-cyan-500/15 hover:border-cyan-400/30 hover:text-cyan-200 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : (
                        <span className="text-xs fz-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={safePage}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import {
  Activity,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Eye,
  UserPlus,
  UserX,
  Users,
  UsersRound,
} from 'lucide-react';
import { toDateObj } from '../services/adminFirestore.js';
import DonutChart from './DonutChart.jsx';
import UserAvatar from './UserAvatar.jsx';

function shortId(id) {
  if (!id || typeof id !== 'string') return '—';
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

function formatShortDate(val) {
  const d = toDateObj(val);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function DashboardView({
  data,
  userDetailsMap = {},
  loading,
  onlineCount,
  onNavigate,
  onInspect,
}) {
  const users = data.users || [];
  const groups = data.groups || [];
  const presence = data.presence || [];
  const reports = data.reports || [];

  const presenceMap = useMemo(() => {
    const map = {};
    presence.forEach((p) => {
      map[p.id] = p.online === true || p.state === 'online' || p.status === 'online';
    });
    return map;
  }, [presence]);

  const newThisMonth = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return users.filter((u) => {
      const d = toDateObj(u.createdAt || u.joinedAt);
      return d && d.getFullYear() === y && d.getMonth() === m;
    }).length;
  }, [users]);

  const blockedCount = useMemo(
    () => users.filter((u) => Boolean(u.blocked)).length,
    [users]
  );

  const genderStats = useMemo(() => {
    let male = 0;
    let female = 0;
    let other = 0;
    users.forEach((u) => {
      const raw = String(u.gender || userDetailsMap[u.id]?.gender || '').trim().toLowerCase();
      if (raw === 'male') male += 1;
      else if (raw === 'female') female += 1;
      else other += 1;
    });
    return { male, female, other };
  }, [users, userDetailsMap]);

  const recentMembers = useMemo(() => {
    return [...users]
      .sort((a, b) => {
        const ta = toDateObj(a.createdAt)?.getTime() || 0;
        const tb = toDateObj(b.createdAt)?.getTime() || 0;
        return tb - ta;
      })
      .slice(0, 5);
  }, [users]);

  const kpis = [
    {
      label: 'TOTAL USERS',
      value: loading ? '—' : users.length,
      sub: `${users.length - blockedCount} active accounts`,
      icon: Users,
      accentBar: 'from-blue-500 via-sky-400 to-cyan-400',
      boxClass: 'bg-blue-500/15 text-sky-300 border-sky-400/25',
      onClick: () => onNavigate('users'),
    },
    {
      label: 'BLOCKED USERS',
      value: loading ? '—' : blockedCount,
      sub: blockedCount === 0 ? 'All accounts healthy' : 'Requires attention',
      icon: UserX,
      accentBar: 'from-rose-500 via-orange-400 to-amber-400',
      boxClass: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
      onClick: () => onNavigate('users'),
    },
    {
      label: 'TOTAL GROUPS',
      value: loading ? '—' : groups.length,
      sub: `${onlineCount} user(s) online now`,
      icon: UsersRound,
      accentBar: 'from-cyan-400 via-teal-400 to-emerald-400',
      boxClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25',
      onClick: () => onNavigate('groups'),
    },
    {
      label: 'NEW THIS MONTH',
      value: loading ? '—' : newThisMonth,
      sub: users.length > 0 ? `${Math.round((newThisMonth / users.length) * 100)}% of total users` : 'No signups yet',
      icon: UserPlus,
      accentBar: 'from-indigo-400 via-blue-500 to-violet-500',
      boxClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25',
      onClick: () => onNavigate('users'),
    },
  ];

  const donutSegments = [
    { label: 'Male', value: genderStats.male, color: '#06b6d4' },
    { label: 'Female', value: genderStats.female, color: '#6366f1' },
    ...(genderStats.other > 0
      ? [{ label: 'Other / Unset', value: genderStats.other, color: '#94a3b8' }]
      : []),
  ];

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-5 fz-fade-in">
      {/* Clean Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, <span className="bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] bg-clip-text text-transparent">Admin</span>
          </h1>
          <p className="text-xs sm:text-sm fz-text-muted mt-1 inline-flex items-center gap-2">
            <Calendar size={13} className="text-cyan-400" />
            {todayLabel} • {onlineCount} online now • {reports.length} pending report(s)
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('users')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#06b6d4] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 transition cursor-pointer"
          >
            Manage Users <ArrowUpRight size={14} />
          </button>
          <button
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/20 bg-sky-500/[0.06] hover:bg-sky-500/[0.14] px-3.5 py-2 text-xs font-semibold text-slate-100 transition cursor-pointer"
          >
            <Activity size={14} className="text-cyan-300" /> Analytics
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={kpi.onClick}
              className="fz-card group relative overflow-hidden rounded-2xl border p-5 text-left hover:-translate-y-0.5 cursor-pointer"
            >
              {/* Top glowing accent strip */}
              <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${kpi.accentBar} opacity-85 group-hover:opacity-100 transition`} />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.09em] fz-text-muted">
                    {kpi.label}
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 tabular-nums">
                    {kpi.value}
                  </div>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${kpi.boxClass}`}
                >
                  <Icon size={20} />
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] fz-text-muted">
                <span>{kpi.sub}</span>
                <ChevronRight size={13} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Row (Gender Donut + Recent Members) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.35fr] gap-5">
        {/* Left Card: Gender Distribution */}
        <div className="fz-card rounded-2xl border p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold">Gender Distribution</h3>
              <p className="text-xs fz-text-muted mt-0.5">
                Male vs Female user breakdown
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full border border-purple-400/20 bg-purple-500/10 text-purple-200">
              {users.length} Total Users
            </span>
          </div>

          <DonutChart
            total={users.length}
            totalLabel="USERS"
            segments={donutSegments}
          />

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs">
            <span className="fz-text-muted font-medium">
              Ratio: {genderStats.male} : {genderStats.female}
              {genderStats.other > 0 ? ` (${genderStats.other} unset)` : ''}
            </span>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 font-semibold text-purple-300 hover:text-pink-300 transition cursor-pointer"
            >
              Detailed analytics <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* Right Card: Recent Members */}
        <div className="fz-card rounded-2xl border p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold">Recent Members</h3>
              <p className="text-xs fz-text-muted mt-0.5">
                Last {recentMembers.length || 0} registrations
              </p>
            </div>
            <button
              onClick={() => onNavigate('users')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-pink-300 transition cursor-pointer shrink-0"
            >
              View all ({users.length}) <ChevronRight size={14} />
            </button>
          </div>

          {recentMembers.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm fz-text-muted py-12">
              No users found in Firestore yet.
            </div>
          ) : (
            <div className="space-y-2">
              {recentMembers.map((u) => {
                const name = u.name || u.fullName || u.displayName || u.username || shortId(u.id);
                const photo = u.photoUrl || u.photoURL || u.avatar;
                const isOnline = Boolean(presenceMap[u.id]);
                const isBlocked = Boolean(u.blocked);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 p-2.5 -mx-2 rounded-xl hover:bg-white/[0.04] transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar src={photo} name={name} size="md" online={isOnline} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm truncate">{name}</span>
                          {u.countryCode && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/20 shrink-0">
                              {u.countryCode}
                            </span>
                          )}
                        </div>
                        <div className="text-xs fz-text-muted truncate">
                          {u.username ? `@${u.username}` : u.email || shortId(u.id)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="hidden sm:inline text-[11px] fz-text-muted">
                        {formatShortDate(u.createdAt)}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isBlocked
                            ? 'bg-rose-500/15 text-rose-300 border-rose-400/25'
                            : isOnline
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                            : 'bg-purple-500/10 text-purple-200 border-purple-400/20'
                        }`}
                      >
                        {isBlocked ? 'Blocked' : isOnline ? 'Online' : 'Active'}
                      </span>
                      <button
                        onClick={() => onInspect('users', u)}
                        className="p-1.5 rounded-lg fz-text-muted hover:text-cyan-300 hover:bg-cyan-500/10 transition cursor-pointer"
                        aria-label="Inspect user"
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

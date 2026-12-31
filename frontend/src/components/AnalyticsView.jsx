import { useMemo } from 'react';
import { Globe2, ShieldCheck, UserCheck, Users, UsersRound } from 'lucide-react';
import DonutChart from './DonutChart.jsx';

export default function AnalyticsView({ data, userDetailsMap = {}, onlineCount = 0 }) {
  const users = data.users || [];
  const groups = data.groups || [];
  const presence = data.presence || [];
  const reports = data.reports || [];

  const blockedCount = useMemo(
    () => users.filter((u) => Boolean(u.blocked)).length,
    [users]
  );
  const offlineCount = Math.max(0, presence.length - onlineCount);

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

  const countryBreakdown = useMemo(() => {
    const counts = {};
    users.forEach((u) => {
      const code = String(u.countryCode || u.country || 'Unknown').trim().toUpperCase();
      counts[code] = (counts[code] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([country, count]) => ({ country, count }));
  }, [users]);

  const maxCountry = Math.max(1, ...countryBreakdown.map((c) => c.count));

  const volumeItems = [
    { label: 'Total Users', value: users.length, color: 'from-purple-500 to-indigo-500' },
    { label: 'Active Users', value: users.length - blockedCount, color: 'from-emerald-400 to-teal-400' },
    { label: 'Groups', value: groups.length, color: 'from-sky-500 to-cyan-400' },
    { label: 'Online Presence', value: onlineCount, color: 'from-pink-500 to-rose-400' },
    { label: 'Reports', value: reports.length, color: 'from-amber-400 to-orange-400' },
  ];
  const maxVolume = Math.max(1, ...volumeItems.map((i) => i.value));

  return (
    <div className="space-y-6 fz-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Analytics</h1>
        <p className="text-sm fz-text-muted mt-1">
          Live demographic, presence, and platform metrics from Firestore.
        </p>
      </div>

      {/* Top Mini KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">Total Users</div>
            <div className="text-2xl font-extrabold mt-1 tabular-nums">{users.length}</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center text-purple-300">
            <Users size={18} />
          </span>
        </div>

        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">Online Rate</div>
            <div className="text-2xl font-extrabold mt-1 text-emerald-400 tabular-nums">
              {presence.length > 0 ? `${Math.round((onlineCount / presence.length) * 100)}%` : '0%'}
            </div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
            <UserCheck size={18} />
          </span>
        </div>

        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">Groups</div>
            <div className="text-2xl font-extrabold mt-1 text-cyan-300 tabular-nums">{groups.length}</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center text-cyan-300">
            <UsersRound size={18} />
          </span>
        </div>

        <div className="fz-card rounded-2xl border p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider fz-text-muted">Safety Health</div>
            <div className="text-2xl font-extrabold mt-1 text-pink-300 tabular-nums">
              {users.length > 0 ? `${Math.round(((users.length - blockedCount) / users.length) * 100)}%` : '100%'}
            </div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-pink-500/15 border border-pink-400/25 flex items-center justify-center text-pink-300">
            <ShieldCheck size={18} />
          </span>
        </div>
      </div>

      {/* Ring Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="fz-card rounded-2xl border p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold">Gender Distribution</h3>
            <p className="text-xs fz-text-muted mt-0.5">Male vs Female registered accounts</p>
          </div>
          <DonutChart
            total={users.length}
            totalLabel="USERS"
            segments={[
              { label: 'Male', value: genderStats.male, color: '#06b6d4' },
              { label: 'Female', value: genderStats.female, color: '#6366f1' },
              ...(genderStats.other > 0
                ? [{ label: 'Other / Unset', value: genderStats.other, color: '#94a3b8' }]
                : []),
            ]}
          />
        </div>

        <div className="fz-card rounded-2xl border p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold">Live Presence Breakdown</h3>
            <p className="text-xs fz-text-muted mt-0.5">Currently online vs offline users</p>
          </div>
          <DonutChart
            total={presence.length}
            totalLabel="TRACKED"
            segments={[
              { label: 'Online', value: onlineCount, color: '#10b981' },
              { label: 'Offline', value: offlineCount, color: '#3b82f6' },
            ]}
          />
        </div>
      </div>

      {/* Bar Breakdowns Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="fz-card rounded-2xl border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">Users by Country</h3>
              <p className="text-xs fz-text-muted mt-0.5">Top regions across your network</p>
            </div>
            <Globe2 size={18} className="text-cyan-400" />
          </div>
          {countryBreakdown.length === 0 ? (
            <div className="text-sm fz-text-muted py-6 text-center">No country data yet.</div>
          ) : (
            <div className="space-y-3.5">
              {countryBreakdown.map((item) => {
                const pct = users.length ? Math.round((item.count / users.length) * 100) : 0;
                const barWidth = Math.round((item.count / maxCountry) * 100);
                return (
                  <div key={item.country} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="font-mono">{item.country}</span>
                      <span className="tabular-nums">
                        {item.count}{' '}
                        <span className="fz-text-muted font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] to-[#a855f7] transition-all duration-500"
                        style={{ width: `${Math.max(4, barWidth)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fz-card rounded-2xl border p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold">Platform Activity Volume</h3>
            <p className="text-xs fz-text-muted mt-0.5">Live counts across active collections</p>
          </div>
          <div className="space-y-3.5">
            {volumeItems.map((item) => {
              const pct = Math.round((item.value / maxVolume) * 100);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{item.label}</span>
                    <span className="tabular-nums">{item.value}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-500`}
                      style={{ width: `${Math.max(item.value > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

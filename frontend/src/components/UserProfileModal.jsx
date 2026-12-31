import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  Clock,
  Copy,
  Globe,
  Heart,
  Layers,
  Mail,
  Phone,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  fetchUserDetails,
  fetchUserHiddenPhoto,
  formatDateTime,
  resolveUserPhoto,
  subscribeUserBlocked,
  subscribeUserPrivateAccount,
} from '../services/adminFirestore.js';
import UserAvatar from './UserAvatar.jsx';

export default function UserProfileModal({
  user,
  usersById = {},
  friendships = [],
  groups = [],
  presence = [],
  hiddenPhotos = {},
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'friends' | 'groups' | 'blocked'
  const [copiedKey, setCopiedKey] = useState('');
  const [privateAcc, setPrivateAcc] = useState({});
  const [details, setDetails] = useState({});
  const [blockedDocs, setBlockedDocs] = useState([]);
  const [hiddenPhotoUrl, setHiddenPhotoUrl] = useState(null);

  useEffect(() => {
    if (!user?.id) return undefined;
    const unsubPriv = subscribeUserPrivateAccount(user.id, setPrivateAcc);
    const unsubBlocked = subscribeUserBlocked(user.id, setBlockedDocs);
    fetchUserDetails(user.id).then(setDetails).catch(() => {});
    if (!user.photoUrl && !user.photoURL && !user.avatar) {
      fetchUserHiddenPhoto(user.id).then(setHiddenPhotoUrl).catch(() => {});
    }
    return () => {
      unsubPriv();
      unsubBlocked();
    };
  }, [user]);

  const presenceDoc = useMemo(
    () => (presence || []).find((p) => p.id === user?.id) || null,
    [presence, user]
  );

  const isOnline = Boolean(
    presenceDoc &&
      (presenceDoc.online === true ||
        presenceDoc.state === 'online' ||
        presenceDoc.status === 'online')
  );

  const friendsList = useMemo(() => {
    if (!user?.id) return [];
    return (friendships || [])
      .filter((f) => {
        const members = Array.isArray(f.memberIds)
          ? f.memberIds
          : String(f.id || '').split('_');
        return f.status === 'accepted' && members.includes(user.id);
      })
      .map((f) => {
        const members = Array.isArray(f.memberIds)
          ? f.memberIds
          : String(f.id || '').split('_');
        const otherId = members.find((id) => id !== user.id) || user.id;
        return {
          friendshipId: f.id,
          otherId,
          acceptedAt: f.acceptedAt || f.createdAt,
          profile: usersById[otherId] || null,
        };
      });
  }, [friendships, user, usersById]);

  const joinedGroups = useMemo(() => {
    if (!user?.id) return [];
    return (groups || []).filter(
      (g) => Array.isArray(g.memberIds) && g.memberIds.includes(user.id)
    );
  }, [groups, user]);

  if (!user) return null;

  const name = user.name || user.fullName || user.displayName || user.username || 'Unnamed User';
  const photo = resolveUserPhoto(user, hiddenPhotos) || hiddenPhotoUrl;
  const email = user.email || privateAcc.email || details.email || '—';
  const phone = user.phone || user.phoneNumber || privateAcc.phone || details.phone || '—';
  const country = user.country || user.countryCode || details.city || '—';
  const gender = user.gender || details.gender || '—';
  const role = user.role || 'Member';
  const isBlocked = Boolean(user.blocked);
  const quote = user.tagline || user.bio;
  const lastSeenVal = presenceDoc?.lastSeen || user.updatedAt || user.lastSeen;

  async function copyText(key, value) {
    if (!value || value === '—') return;
    await navigator.clipboard.writeText(String(value));
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  }

  const tabs = [
    { id: 'details', label: 'Profile', icon: UserCheck, count: null },
    { id: 'friends', label: 'Friends', icon: Heart, count: friendsList.length },
    { id: 'groups', label: 'Groups', icon: Layers, count: joinedGroups.length },
    { id: 'blocked', label: 'Blocked', icon: UserX, count: blockedDocs.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border border-purple-400/20 bg-[#0d0820] shadow-[0_32px_90px_rgba(0,0,0,0.7)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Frendzo Gradient Banner Header */}
        <div className="relative px-6 pt-5 pb-6 bg-gradient-to-br from-[#f43fa5]/20 via-[#7c3aed]/20 to-[#00c8ff]/15 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-300">
              <Users size={13} />
              Frendzo Profile & Social Graph
            </span>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <UserAvatar
              src={photo}
              name={name}
              size="xl"
              rounded="2xl"
              online={isOnline}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-white truncate">{name}</h2>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-200">
                  {role}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isBlocked
                      ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  }`}
                >
                  {isBlocked ? 'Blocked' : 'Active'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isOnline
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                      : 'bg-slate-500/15 text-slate-300 border-white/10'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOnline ? 'bg-cyan-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="text-sm text-purple-300 font-medium mt-1">
                {user.username ? `@${user.username}` : user.id}
              </div>
              {quote && (
                <p className="mt-1.5 inline-block text-xs italic text-slate-300 bg-black/25 border border-white/10 rounded-lg px-2.5 py-1">
                  “{quote}”
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Underline / Pill Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/[0.08] overflow-x-auto bg-[#110c26]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#f43fa5] to-[#6366f1] text-white shadow-md shadow-pink-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon size={14} />
                {tab.label}
                {tab.count !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'details' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Email */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <Mail size={12} className="text-pink-400" /> Email Address
                    </div>
                    <div className="text-sm font-semibold text-white mt-1.5 truncate">
                      {email}
                    </div>
                  </div>
                  {email !== '—' && (
                    <button
                      onClick={() => copyText('email', email)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/10 transition cursor-pointer shrink-0"
                      title="Copy email"
                    >
                      {copiedKey === 'email' ? (
                        <Check size={14} className="text-emerald-400" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  )}
                </div>

                {/* Phone */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Phone size={12} className="text-emerald-400" /> Mobile Phone
                  </div>
                  <div className="text-sm font-semibold text-white mt-1.5">{phone}</div>
                </div>

                {/* Country */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Globe size={12} className="text-cyan-400" /> Country / Location
                  </div>
                  <div className="text-sm font-semibold text-white mt-1.5">{country}</div>
                </div>

                {/* Gender */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Users size={12} className="text-purple-400" /> Gender
                  </div>
                  <div className="mt-1.5">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-sky-500/15 text-sky-300 border border-sky-400/20">
                      {gender}
                    </span>
                  </div>
                </div>

                {/* Registered On */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Calendar size={12} className="text-amber-400" /> Registered On
                  </div>
                  <div className="text-sm font-semibold text-white mt-1.5">
                    {formatDateTime(user.createdAt)}
                  </div>
                </div>

                {/* Last Updated / Seen */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Clock size={12} className="text-violet-400" /> Last Updated / Seen
                  </div>
                  <div className="text-sm font-semibold text-white mt-1.5">
                    {formatDateTime(lastSeenVal)}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'friends' && (
            <div className="space-y-2.5">
              {friendsList.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  No accepted friends yet.
                </div>
              ) : (
                friendsList.map((f) => {
                  const friendName = f.profile?.name || f.profile?.username || f.otherId;
                  return (
                    <div
                      key={f.friendshipId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          src={resolveUserPhoto(f.profile, hiddenPhotos)}
                          name={friendName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {friendName}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {f.profile?.username ? `@${f.profile.username}` : f.otherId}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatDateTime(f.acceptedAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'groups' && (
            <div className="space-y-2.5">
              {joinedGroups.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  Not a member of any groups yet.
                </div>
              ) : (
                joinedGroups.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        src={g.photoUrl}
                        name={g.name || 'G'}
                        size="sm"
                        rounded="2xl"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {g.name || g.id}
                        </div>
                        <div className="text-xs text-slate-400">
                          {(g.memberIds || []).length} members
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-400/20">
                      {(g.adminIds || []).includes(user.id) ? 'Admin' : 'Member'}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'blocked' && (
            <div className="space-y-2.5">
              {blockedDocs.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  No blocked users.
                </div>
              ) : (
                blockedDocs.map((b) => {
                  const target = usersById[b.id];
                  const tName = target?.name || target?.username || b.id;
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          src={resolveUserPhoto(target, hiddenPhotos)}
                          name={tName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {tName}
                          </div>
                          <div className="text-xs text-rose-300/80 truncate">
                            Blocked {formatDateTime(b.blockedAt)}
                          </div>
                        </div>
                      </div>
                      <Ban size={15} className="text-rose-400 shrink-0" />
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-white/[0.08] bg-[#110c26]">
          <button
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-5 py-2 text-xs font-bold text-white transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

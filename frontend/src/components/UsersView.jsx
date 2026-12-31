import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Eye,
  Mail,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteUserCompletely,
  fetchUserDetails,
  fetchUserHiddenPhoto,
  fetchUserPrivateAccount,
  resolveUserPhoto,
  setUserBlocked,
  updateUser,
} from '../services/adminFirestore.js';
import EditUserModal from './EditUserModal.jsx';
import UserAvatar from './UserAvatar.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import Pagination from './Pagination.jsx';

export default function UsersView({
  users,
  presence,
  onInspect,
  onDelete,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'blocked'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmState, setConfirmState] = useState(null); // { action: 'block'|'unblock'|'delete', user }
  const [busyId, setBusyId] = useState(null);
  const [privateAccounts, setPrivateAccounts] = useState({});
  const [userDetailsMap, setUserDetailsMap] = useState({});
  const [hiddenPhotos, setHiddenPhotos] = useState({});
  const [actionMsg, setActionMsg] = useState(null);

  const presenceMap = useMemo(() => {
    const map = {};
    (presence || []).forEach((p) => {
      map[p.id] = p.online === true || p.state === 'online' || p.status === 'online';
    });
    return map;
  }, [presence]);

  // Fetch users/{uid}/private/account for email & phone display (allowed by isAdmin()).
  useEffect(() => {
    let cancelled = false;
    const missing = users.filter((u) => !(u.id in privateAccounts));
    if (missing.length === 0) return undefined;

    Promise.all(
      missing.map(async (u) => {
        const info = await fetchUserPrivateAccount(u.id);
        return [u.id, info || {}];
      })
    ).then((entries) => {
      if (cancelled) return;
      setPrivateAccounts((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });

    return () => {
      cancelled = true;
    };
  }, [users, privateAccounts]);

  // Also fetch hidden photos (users/{uid}/photo/{friends|me}) and details (gender/phone/email)
  useEffect(() => {
    let cancelled = false;
    const needPhoto = users.filter(
      (u) => !u.photoUrl && !u.photoURL && !u.avatar && !(u.id in hiddenPhotos)
    );
    const needDetails = users.filter((u) => !(u.id in userDetailsMap));
    if (needPhoto.length === 0 && needDetails.length === 0) return undefined;

    if (needPhoto.length > 0) {
      Promise.all(
        needPhoto.map(async (u) => [u.id, await fetchUserHiddenPhoto(u.id)])
      ).then((entries) => {
        if (!cancelled) {
          setHiddenPhotos((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
        }
      });
    }
    if (needDetails.length > 0) {
      Promise.all(
        needDetails.map(async (u) => [u.id, await fetchUserDetails(u.id)])
      ).then((entries) => {
        if (!cancelled) {
          setUserDetailsMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [users, hiddenPhotos, userDetailsMap]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const isBlocked = Boolean(u.blocked);
      if (statusFilter === 'active' && isBlocked) return false;
      if (statusFilter === 'blocked' && !isBlocked) return false;
      if (!q) return true;
      const priv = privateAccounts[u.id] || {};
      const haystack = [
        u.id,
        u.name,
        u.fullName,
        u.username,
        u.bio,
        u.tagline,
        u.countryCode,
        u.email,
        u.phone,
        priv.email,
        priv.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [users, search, statusFilter, privateAccounts]);

  const blockedCount = useMemo(
    () => users.filter((u) => Boolean(u.blocked)).length,
    [users]
  );

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(
    () => filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredUsers, safePage, pageSize]
  );

  function notify(type, text) {
    setActionMsg({ type, text });
    setTimeout(() => setActionMsg(null), 3200);
  }

  function handleToggleBlock(u) {
    const nextBlocked = !Boolean(u.blocked);
    setConfirmState({ action: nextBlocked ? 'block' : 'unblock', user: u });
  }

  async function handleSaveEdit(uid, updates) {
    await updateUser(uid, updates);
    notify('success', 'User profile updated successfully.');
  }

  function handleDelete(u) {
    setConfirmState({ action: 'delete', user: u });
  }

  async function executeConfirmAction() {
    if (!confirmState) return;
    const { action, user: u } = confirmState;
    const name = u.name || u.username || u.id;
    setBusyId(u.id);
    try {
      if (action === 'delete') {
        const result = await deleteUserCompletely(u);
        notify('success', result.authDeleted ? 'User deleted' : 'User deleted from Firestore');
      } else {
        const nextBlocked = action === 'block';
        await setUserBlocked(u.id, nextBlocked);
        notify('success', nextBlocked ? 'User blocked' : 'User unblocked');
      }
      setConfirmState(null);
    } catch (err) {
      notify('error', `Action failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Users</h1>
          <p className="text-sm fz-text-muted mt-1">
            Manage platform accounts, status, and profiles.
          </p>
        </div>
        <div className="inline-flex items-center rounded-full border border-sky-400/20 bg-sky-500/[0.08] p-1 text-xs font-semibold">
          {[
            { id: 'all', label: `All (${users.length})` },
            { id: 'active', label: `Active (${users.length - blockedCount})` },
            { id: 'blocked', label: `Blocked (${blockedCount})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-gradient-to-r from-[#2563eb] to-[#06b6d4] text-white shadow-md shadow-cyan-500/20'
                  : 'fz-text-muted hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, username, email, country, phone..."
          className="fz-card w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
        />
      </div>

      {/* Users Table */}
      <div className="fz-card rounded-2xl border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-purple-500/15 bg-purple-500/[0.04]">
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  User Member
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Contact
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Country
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Role
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Status
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm fz-text-muted">
                    No users match your filter.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const name = u.name || u.fullName || u.displayName || u.username || 'Unnamed';
                  const photo = resolveUserPhoto(u, hiddenPhotos);
                  const priv = privateAccounts[u.id] || {};
                  const det = userDetailsMap[u.id] || {};
                  const email = u.email || priv.email || det.email;
                  const phone = u.phone || u.phoneNumber || priv.phone || det.phone;
                  const isOnline = Boolean(presenceMap[u.id]);
                  const isBlocked = Boolean(u.blocked);
                  const quote = u.tagline || u.bio;

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-white/[0.025] transition-colors"
                    >
                      {/* User Member */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <UserAvatar
                            src={photo}
                            name={name}
                            size="md"
                            online={isOnline}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{name}</div>
                            <div className="text-xs fz-text-muted truncate max-w-[240px]">
                              <span className="text-purple-300">
                                {u.username ? `@${u.username}` : u.id.slice(0, 10)}
                              </span>
                              {quote && (
                                <span className="italic opacity-75"> • “{quote}”</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="space-y-0.5 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-200">
                            <Mail size={12} className="fz-text-muted shrink-0" />
                            <span>{email || '—'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-emerald-300/90">
                            <Phone size={12} className="shrink-0 opacity-80" />
                            <span>{phone || '—'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Country */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/20">
                          {u.countryCode || '—'}
                        </span>
                      </td>

                      {/* Role */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-200 border border-purple-400/20">
                          {u.role || 'Member'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            isBlocked
                              ? 'bg-rose-500/15 text-rose-300 border-rose-400/25'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isBlocked ? 'bg-rose-400' : 'bg-emerald-400'
                            }`}
                          />
                          {isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>

                      {/* Actions: View, Edit, Block/Unblock, Delete */}
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onInspect(u)}
                            title="View full profile"
                            className="p-2 rounded-lg fz-text-muted hover:text-cyan-300 hover:bg-cyan-500/10 transition cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => setEditingUser(u)}
                            title="Edit user"
                            className="p-2 rounded-lg fz-text-muted hover:text-purple-300 hover:bg-purple-500/10 transition cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleToggleBlock(u)}
                            disabled={busyId === u.id}
                            title={isBlocked ? 'Unblock user' : 'Block user'}
                            className={`p-2 rounded-lg transition cursor-pointer disabled:opacity-50 ${
                              isBlocked
                                ? 'text-emerald-300 hover:bg-emerald-500/15'
                                : 'fz-text-muted hover:text-amber-300 hover:bg-amber-500/10'
                            }`}
                          >
                            {isBlocked ? <ShieldCheck size={15} /> : <Ban size={15} />}
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            disabled={busyId === u.id}
                            title="Delete user"
                            className="p-2 rounded-lg fz-text-muted hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={safePage}
          totalItems={filteredUsers.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          privateAccount={privateAccounts[editingUser.id] || {}}
          details={userDetailsMap[editingUser.id] || {}}
          hiddenPhotoUrl={hiddenPhotos[editingUser.id] || null}
          onClose={() => setEditingUser(null)}
          onSave={handleSaveEdit}
        />
      )}

      {/* Short Confirmation Popup (Block / Unblock / Delete) */}
      {confirmState && (() => {
        const u = confirmState.user;
        const name = u.name || u.fullName || u.username || u.id;
        const subtitle = u.username ? `@${u.username}` : u.id;
        const photo = resolveUserPhoto(u, hiddenPhotos);
        const isDelete = confirmState.action === 'delete';
        const isBlock = confirmState.action === 'block';
        return (
          <ConfirmModal
            open
            variant={isDelete ? 'danger' : isBlock ? 'warning' : 'success'}
            title={
              isDelete
                ? 'Delete User?'
                : isBlock
                ? 'Block User?'
                : 'Unblock User?'
            }
            message={
              isDelete
                ? 'This cannot be undone.'
                : isBlock
                ? 'Mark this account as blocked?'
                : 'Restore this account to active?'
            }
            confirmLabel={
              isDelete ? 'Delete' : isBlock ? 'Block' : 'Unblock'
            }
            target={{ name, subtitle, photo }}
            loading={busyId === u.id}
            onConfirm={executeConfirmAction}
            onCancel={() => setConfirmState(null)}
          />
        );
      })()}

      {/* Minimal Floating Toast (only errors, bottom-right, never pushes layout) */}
      {actionMsg && actionMsg.type === 'error' && (
        <div className="fixed bottom-5 right-5 z-[80] rounded-xl border border-rose-500/40 bg-[#1a0b1e]/95 backdrop-blur-xl px-4 py-2.5 text-xs font-semibold text-rose-200 shadow-2xl">
          {actionMsg.text}
        </div>
      )}
    </div>
  );
}

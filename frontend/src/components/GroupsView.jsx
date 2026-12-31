import { useMemo, useState } from 'react';
import {
  Eye,
  Lock,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatDateTime, resolveUserPhoto } from '../services/adminFirestore.js';
import UserAvatar from './UserAvatar.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import Pagination from './Pagination.jsx';

function GroupDetailModal({ group, usersById, onClose }) {
  if (!group) return null;

  const memberIds = Array.isArray(group.memberIds) ? group.memberIds : [];
  const adminIds = Array.isArray(group.adminIds) ? group.adminIds : [];
  const coAdminIds = Array.isArray(group.coAdminIds) ? group.coAdminIds : [];
  const creator = usersById[group.createdBy];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border border-purple-400/20 bg-[#0d0820] shadow-[0_32px_90px_rgba(0,0,0,0.7)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient Banner Header */}
        <div className="px-6 pt-5 pb-6 bg-gradient-to-br from-[#f43fa5]/20 via-[#7c3aed]/20 to-[#00c8ff]/15 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-300">
              <Users size={13} />
              Frendzo Group Details
            </span>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <UserAvatar
              src={group.photoUrl}
              name={group.name || 'G'}
              size="xl"
              rounded="2xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-white truncate">
                  {group.name || 'Unnamed Group'}
                </h2>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    group.adminsOnly
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  }`}
                >
                  {group.adminsOnly ? 'Admins Only' : 'Open Chat'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {group.description || 'No description added.'}
              </p>
              <div className="text-[11px] text-purple-300 mt-1.5">
                Created by{' '}
                <span className="font-semibold text-white">
                  {creator?.name || creator?.username || group.createdBy || '—'}
                </span>{' '}
                • {formatDateTime(group.createdAt)}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Group Rules */}
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Group Rules
            </div>
            <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
              {group.rules || 'No rules set.'}
            </div>
          </div>

          {/* Members List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Members ({memberIds.length})
              </h4>
              <span className="text-[11px] text-purple-300 font-semibold">
                {adminIds.length} Admin(s)
              </span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {memberIds.map((uid) => {
                const m = usersById[uid];
                const mName = m?.name || m?.fullName || m?.username || uid;
                const roleLabel = adminIds.includes(uid)
                  ? 'Admin'
                  : coAdminIds.includes(uid)
                  ? 'Co-Admin'
                  : 'Member';
                return (
                  <div
                    key={uid}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar src={resolveUserPhoto(m)} name={mName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{mName}</div>
                        <div className="text-[11px] text-slate-400 truncate font-mono">
                          {m?.username ? `@${m.username}` : uid}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        roleLabel === 'Admin'
                          ? 'bg-pink-500/15 text-pink-300 border-pink-400/25'
                          : roleLabel === 'Co-Admin'
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25'
                          : 'bg-white/5 text-slate-300 border-white/10'
                      }`}
                    >
                      {roleLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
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

export default function GroupsView({ groups, usersById, onDelete }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      const creator = usersById[g.createdBy];
      return [g.id, g.name, g.description, g.rules, creator?.name, creator?.username]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [groups, search, usersById]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedGroups = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete('groups', deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Groups</h1>
          <p className="text-sm fz-text-muted mt-1">
            Manage group chats, members, and invite settings.
          </p>
        </div>
        <div className="text-xs fz-text-muted font-medium">
          Showing <span className="font-bold text-purple-300">{filtered.length}</span> of{' '}
          <span className="font-bold">{groups.length}</span> groups
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by group name, description, creator..."
          className="fz-card w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
        />
      </div>

      {/* Groups Table */}
      <div className="fz-card rounded-2xl border overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-purple-500/15 bg-purple-500/[0.04]">
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Group
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Created By
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Members
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Mode
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted">
                  Last Updated
                </th>
                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider fz-text-muted text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm fz-text-muted">
                    No groups found.
                  </td>
                </tr>
              ) : (
                paginatedGroups.map((g) => {
                  const memberIds = Array.isArray(g.memberIds) ? g.memberIds : [];
                  const creator = usersById[g.createdBy];
                  const creatorName = creator?.name || creator?.username || g.createdBy || '—';
                  const lastText = g.lastMessage?.text;

                  return (
                    <tr key={g.id} className="hover:bg-white/[0.025] transition-colors">
                      {/* Group */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <UserAvatar
                            src={g.photoUrl}
                            name={g.name || 'G'}
                            size="md"
                            rounded="2xl"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {g.name || 'Unnamed Group'}
                            </div>
                            <div className="text-xs fz-text-muted truncate max-w-[240px]">
                              {g.description || lastText || g.id.slice(0, 14)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Created By */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="text-xs font-semibold text-white">{creatorName}</div>
                        <div className="text-[11px] fz-text-muted">
                          {(g.adminIds || []).length} admin(s)
                        </div>
                      </td>

                      {/* Members with mini stacked avatars */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {memberIds.slice(0, 3).map((uid) => {
                              const m = usersById[uid];
                              return (
                                <UserAvatar
                                  key={uid}
                                  src={resolveUserPhoto(m)}
                                  name={m?.name || m?.username || 'U'}
                                  size="sm"
                                  className="w-7 h-7 text-[10px]"
                                />
                              );
                            })}
                          </div>
                          <span className="text-xs font-bold text-slate-200 tabular-nums">
                            {memberIds.length}
                          </span>
                        </div>
                      </td>

                      {/* Mode */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            g.adminsOnly
                              ? 'bg-amber-500/15 text-amber-300 border-amber-400/25'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                          }`}
                        >
                          {g.adminsOnly ? <Lock size={11} /> : <Shield size={11} />}
                          {g.adminsOnly ? 'Admins Only' : 'Open'}
                        </span>
                      </td>

                      {/* Updated */}
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs fz-text-muted">
                        {formatDateTime(g.updatedAt || g.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelectedGroup(g)}
                            title="View group details & members"
                            className="p-2 rounded-lg fz-text-muted hover:text-cyan-300 hover:bg-cyan-500/10 transition cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(g)}
                            title="Delete group"
                            className="p-2 rounded-lg fz-text-muted hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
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
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>

      {/* Group Detail Modal */}
      {selectedGroup && (
        <GroupDetailModal
          group={selectedGroup}
          usersById={usersById}
          onClose={() => setSelectedGroup(null)}
        />
      )}

      {/* Delete Confirmation Popup */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        title="Delete Group?"
        message="This will permanently delete this group from Firestore."
        warningNote="This action cannot be undone"
        confirmLabel="Yes, Delete"
        target={
          deleteTarget
            ? {
                name: deleteTarget.name || 'Unnamed Group',
                subtitle: `${(deleteTarget.memberIds || []).length} members • ${deleteTarget.id}`,
                photo: deleteTarget.photoUrl || null,
              }
            : null
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

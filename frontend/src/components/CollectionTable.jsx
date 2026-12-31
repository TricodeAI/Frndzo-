import { useState } from 'react';
import { Eye, Phone, Trash2, Video } from 'lucide-react';
import {
  formatCellValue,
  formatDateTime,
  formatDuration,
} from '../services/adminFirestore.js';
import ConfirmModal from './ConfirmModal.jsx';
import Pagination from './Pagination.jsx';

function shortId(id) {
  if (!id || typeof id !== 'string') return '—';
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

function StatusBadge({ status }) {
  const s = String(status || 'unknown').toLowerCase();
  const styles =
    s === 'ended' || s === 'completed' || s === 'accepted' || s === 'online'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
      : s === 'ringing' || s === 'pending' || s === 'calling'
      ? 'bg-amber-500/15 text-amber-300 border-amber-400/25'
      : s === 'missed' || s === 'declined' || s === 'rejected' || s === 'offline'
      ? 'bg-rose-500/15 text-rose-300 border-rose-400/25'
      : 'bg-slate-500/15 text-slate-300 border-white/10';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${styles}`}>
      {status || '—'}
    </span>
  );
}

function getColumns(collectionName, rows, usersById) {
  if (collectionName === 'calls') {
    return [
      { key: 'id', label: 'Call ID', render: (r) => <span className="font-mono text-xs text-slate-300">{shortId(r.id)}</span> },
      {
        key: 'video',
        label: 'Type',
        render: (r) => (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${r.video ? 'bg-purple-500/15 text-purple-300 border-purple-400/25' : 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25'}`}>
            {r.video ? <Video size={12} /> : <Phone size={12} />}
            {r.video ? 'Video' : 'Audio'}
          </span>
        ),
      },
      {
        key: 'callerUid',
        label: 'Caller',
        render: (r) => {
          const u = usersById[r.callerUid];
          return (
            <div>
              <div className="font-medium text-white text-xs">{u?.fullName || u?.displayName || u?.name || shortId(r.callerUid)}</div>
              <div className="font-mono text-[11px] text-slate-500">{shortId(r.callerUid)}</div>
            </div>
          );
        },
      },
      {
        key: 'calleeUid',
        label: 'Callee',
        render: (r) => {
          const u = usersById[r.calleeUid];
          return (
            <div>
              <div className="font-medium text-white text-xs">{u?.fullName || u?.displayName || u?.name || shortId(r.calleeUid)}</div>
              <div className="font-mono text-[11px] text-slate-500">{shortId(r.calleeUid)}</div>
            </div>
          );
        },
      },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      { key: 'duration', label: 'Duration', render: (r) => <span className="text-xs text-slate-200 font-mono">{formatDuration(r.answeredAt || r.createdAt, r.endedAt)}</span> },
      { key: 'createdAt', label: 'Created At', render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span> },
    ];
  }

  if (collectionName === 'users') {
    return [
      {
        key: 'user',
        label: 'User',
        render: (r) => {
          const name = r.fullName || r.displayName || r.name || r.username || 'Unnamed User';
          const photo = r.photoURL || r.photoUrl || r.avatar || r.profilePic;
          return (
            <div className="flex items-center gap-3">
              {photo ? (
                <img src={photo} alt={name} className="w-9 h-9 rounded-full object-cover ring-1 ring-white/15 bg-white/5" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white">
                  {String(name).slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-white text-sm truncate">{name}</div>
                <div className="text-xs text-slate-400 truncate">
                  {r.username ? `@${r.username}` : shortId(r.id)}
                </div>
              </div>
            </div>
          );
        },
      },
      { key: 'email', label: 'Email', render: (r) => <span className="text-xs text-slate-300">{r.email || '—'}</span> },
      { key: 'phone', label: 'Phone / Country', render: (r) => <span className="text-xs text-slate-300">{r.phone || r.phoneNumber || r.country || '—'}</span> },
      { key: 'createdAt', label: 'Joined', render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.createdAt || r.joinedAt)}</span> },
    ];
  }

  if (collectionName === 'presence') {
    return [
      {
        key: 'user',
        label: 'User',
        render: (r) => {
          const u = usersById[r.id] || usersById[r.uid];
          return (
            <div>
              <div className="font-medium text-white text-xs">{u?.fullName || u?.displayName || u?.name || shortId(r.id)}</div>
              <div className="font-mono text-[11px] text-slate-500">{shortId(r.id)}</div>
            </div>
          );
        },
      },
      {
        key: 'online',
        label: 'Status',
        render: (r) => {
          const isOnline = r.online === true || r.state === 'online' || r.status === 'online';
          return <StatusBadge status={isOnline ? 'online' : 'offline'} />;
        },
      },
      { key: 'lastSeen', label: 'Last Seen', render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.lastSeen || r.updatedAt || r.lastChanged)}</span> },
    ];
  }

  // Dynamic fallback columns for chats, groups, groupInvites, friendships, usernames
  const keySet = new Set();
  rows.slice(0, 15).forEach((row) => {
    Object.keys(row).forEach((k) => {
      if (k !== 'id') keySet.add(k);
    });
  });
  const dynamicKeys = Array.from(keySet).slice(0, 5);

  return [
    { key: 'id', label: 'Doc ID', render: (r) => <span className="font-mono text-xs text-cyan-300">{shortId(r.id)}</span> },
    ...dynamicKeys.map((k) => ({
      key: k,
      label: k,
      render: (r) => {
        const val = r[k];
        if (k.toLowerCase().includes('status') || k.toLowerCase().includes('state')) {
          return <StatusBadge status={val} />;
        }
        return (
          <span className="text-xs text-slate-300 max-w-[200px] block truncate" title={formatCellValue(val)}>
            {formatCellValue(val)}
          </span>
        );
      },
    })),
  ];
}

export default function CollectionTable({
  collectionName,
  rows,
  usersById,
  onInspect,
  onDelete,
}) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const columns = getColumns(collectionName, rows, usersById);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(collectionName, deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center">
        <p className="text-sm font-medium text-slate-300">No documents found in <code className="text-cyan-300">{collectionName}</code></p>
        <p className="text-xs text-slate-500 mt-1">Try clearing your search or check Firestore data / rules.</p>
      </div>
    );
  }

  return (
    <div className="fz-card rounded-2xl border overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-purple-500/15 bg-purple-500/[0.04]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))}
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {paginatedRows.map((row) => (
              <tr key={row.id} className="hover:bg-white/[0.035] transition-colors">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 whitespace-nowrap">
                    {col.render(row)}
                  </td>
                ))}
                <td className="px-4 py-3 whitespace-nowrap text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => onInspect(row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 hover:bg-cyan-500/15 hover:border-cyan-400/30 hover:text-cyan-200 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
                    >
                      <Eye size={13} /> View
                    </button>
                    <button
                      onClick={() => setDeleteTarget(row)}
                      className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-rose-500/15 hover:border-rose-400/30 hover:text-rose-300 p-1.5 text-slate-400 transition cursor-pointer"
                      aria-label="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={rows.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        title={`Delete from ${collectionName}?`}
        message="This will permanently delete the selected Firestore document."
        warningNote="This action cannot be undone"
        confirmLabel="Yes, Delete"
        target={
          deleteTarget
            ? {
                name: deleteTarget.name || deleteTarget.title || deleteTarget.id,
                subtitle: `ID: ${deleteTarget.id}`,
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

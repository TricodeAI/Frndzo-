import { useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import { formatCellValue, isTimestampLike, serializeValue } from '../services/adminFirestore.js';
import ConfirmModal from './ConfirmModal.jsx';

export default function DocInspectorModal({ collectionName, document, onClose, onDelete }) {
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (!document) return null;

  const { id, ...fields } = document;
  const rawJson = JSON.stringify(serializeValue(document), null, 2);

  async function handleCopy() {
    await navigator.clipboard.writeText(rawJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleConfirmDelete() {
    setDeleteError('');
    setDeleting(true);
    try {
      await onDelete(collectionName, id);
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed');
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-white/10 bg-[#100d28] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-cyan-300 bg-cyan-500/10 border border-cyan-400/20 rounded-full px-2 py-0.5 mb-1">
              {collectionName}
            </span>
            <h3 className="text-base font-bold text-white truncate font-mono">{id}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy JSON'}
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Fields */}
        <div className="overflow-y-auto p-5 space-y-4">
          {deleteError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
              Delete failed: {deleteError}
            </div>
          )}
          <div className="rounded-xl border border-white/10 divide-y divide-white/5 overflow-hidden">
            {Object.entries(fields).length === 0 ? (
              <div className="p-4 text-sm text-slate-400">No fields in this document.</div>
            ) : (
              Object.entries(fields).map(([key, val]) => (
                <div
                  key={key}
                  className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-4 px-4 py-2.5 text-sm bg-white/[0.01] hover:bg-white/[0.03]"
                >
                  <div className="font-mono text-xs text-purple-300 font-semibold pt-0.5 break-all">
                    {key}
                  </div>
                  <div className="text-slate-200 break-all">
                    {typeof val === 'boolean' ? (
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                          val
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/20'
                            : 'bg-slate-500/15 text-slate-300 border border-white/10'
                        }`}
                      >
                        {String(val)}
                      </span>
                    ) : isTimestampLike(val) ? (
                      <span className="text-cyan-200">{formatCellValue(val)}</span>
                    ) : typeof val === 'object' && val !== null ? (
                      <pre className="text-xs font-mono bg-black/40 border border-white/5 rounded-lg p-2.5 overflow-x-auto text-slate-300">
                        {JSON.stringify(serializeValue(val), null, 2)}
                      </pre>
                    ) : (
                      <span>{formatCellValue(val)}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Raw JSON
            </div>
            <pre className="text-xs font-mono bg-[#070517] border border-white/10 rounded-xl p-4 overflow-x-auto text-sky-200/90 max-h-56">
              {rawJson}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-white/10 bg-white/[0.02]">
          <button
            onClick={() => setConfirmOpen(true)}
            disabled={deleting}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-300 transition disabled:opacity-50 cursor-pointer"
          >
            <Trash2 size={14} />
            Delete Document
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/15 px-4 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        variant="danger"
        title="Delete Document?"
        message={`Remove this document permanently from "${collectionName}".`}
        warningNote="This action cannot be undone"
        confirmLabel="Yes, Delete"
        target={{ name: id, subtitle: `Collection: ${collectionName}` }}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

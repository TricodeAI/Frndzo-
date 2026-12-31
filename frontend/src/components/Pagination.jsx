import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [25, 50, 100, 200],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = [];
  const maxVisible = 5;
  let from = Math.max(1, safePage - Math.floor(maxVisible / 2));
  let to = Math.min(totalPages, from + maxVisible - 1);
  if (to - from + 1 < maxVisible) {
    from = Math.max(1, to - maxVisible + 1);
  }
  for (let i = from; i <= to; i += 1) pageNumbers.push(i);

  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-purple-500/15 bg-purple-500/[0.02]">
      {/* Left: Range + Page Size */}
      <div className="flex flex-wrap items-center gap-3 text-xs fz-text-muted">
        <span>
          Showing{' '}
          <span className="font-bold text-slate-200 tabular-nums">
            {start}–{end}
          </span>{' '}
          of <span className="font-bold text-slate-200 tabular-nums">{totalItems}</span>
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-white/10 bg-[#0d0820] px-2 py-1 text-xs font-semibold text-white outline-none focus:border-pink-400 cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Right: Prev / Pages / Next */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-purple-500/15 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft size={14} />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums transition cursor-pointer ${
              num === safePage
                ? 'bg-gradient-to-r from-[#f43fa5] to-[#8b5cf6] text-white shadow-md shadow-pink-500/20'
                : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-purple-500/15 hover:text-white'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-purple-500/15 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

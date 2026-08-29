import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, total, limit, onPageChange }) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between">
      <p className="text-xs text-zinc-600">
        Showing <span className="text-zinc-400 font-medium">{start}–{end}</span> of{' '}
        <span className="text-zinc-400 font-medium">{total.toLocaleString()}</span> results
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="btn-ghost !py-1.5 !px-2 disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </button>

        {/* Page numbers */}
        {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
          let pageNum;
          if (totalPages <= 7) {
            pageNum = i + 1;
          } else if (page <= 4) {
            pageNum = i < 6 ? i + 1 : totalPages;
          } else if (page >= totalPages - 3) {
            pageNum = i === 0 ? 1 : totalPages - 6 + i;
          } else {
            const offsets = [-3, -2, -1, 0, 1, 2, 3];
            pageNum = i === 0 ? 1 : i === 6 ? totalPages : page + offsets[i];
          }
          const isEllipsis =
            totalPages > 7 && (
              (i === 1 && pageNum > 2) ||
              (i === 5 && pageNum < totalPages - 1)
            );
          if (isEllipsis) {
            return (
              <span key={i} className="px-2 text-zinc-600 text-xs">…</span>
            );
          }
          return (
            <button
              key={i}
              onClick={() => onPageChange(pageNum)}
              className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${
                page === pageNum
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
              }`}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="btn-ghost !py-1.5 !px-2 disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

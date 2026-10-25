export default function Pagination({ page, totalPages, disabled, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const btn =
    "rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100";
  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
      <button className={btn} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        ← Previous
      </button>
      <span className="text-sm text-slate-600">
        Page {page} / {totalPages}
      </span>
      <button className={btn} disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
        Next →
      </button>
    </nav>
  );
}

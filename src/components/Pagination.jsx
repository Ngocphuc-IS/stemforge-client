export default function Pagination({ page, totalPages, disabled, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const btn =
    "rounded-sm border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent disabled:hover:text-graphite/60";
  return (
    <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Pagination">
      <button className={btn} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="tnum text-sm text-graphite">
        Page {page} of {totalPages}
      </span>
      <button className={btn} disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

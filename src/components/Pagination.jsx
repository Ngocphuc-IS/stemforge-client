export default function Pagination({ page, totalPages, disabled, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const btn =
    "min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-sm font-medium text-ink hover:border-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent disabled:hover:text-graphite/60";
  return (
    <nav className="mx-auto mt-8 grid max-w-md grid-cols-[1fr_auto_1fr] items-center gap-3" aria-label="Pagination">
      <button className={btn} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="tnum text-center text-xs text-graphite sm:text-sm">
        Page {page} of {totalPages}
      </span>
      <button className={btn} disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

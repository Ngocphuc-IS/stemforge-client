// Readiness measures decoded stems, not elapsed time or an estimated download size.
export function stemPreparation(state) {
  const rows = state.loadingStems ?? [];
  const total = rows.length;
  const ready = rows.filter(row => row.phase === 'ready').length;
  const failed = rows.filter(row => row.phase === 'error').length;
  const complete = total > 0 && state.status === 'ready' && ready === total;
  return {
    total, ready, failed, complete,
    loading: state.status === 'loading',
    percent: complete ? 100 : Math.min(99, Math.floor(ready / Math.max(1, total) * 100)),
  };
}

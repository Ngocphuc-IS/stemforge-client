// Coalesce focus/visibility events and pause background polling in hidden tabs.
export function subscribeInsightRefresh(refresh, {
  win = window, doc = document, now = () => Date.now(),
  repeat = setInterval, cancel = clearInterval,
} = {}) {
  let active = true, last = -Infinity;
  function update() {
    if (!active || doc.hidden || now() - last < 3000) return;
    last = now();
    refresh();
  }
  win.addEventListener('focus', update);
  doc.addEventListener('visibilitychange', update);
  const timer = repeat(update, 30000);
  return () => {
    active = false;
    cancel(timer);
    win.removeEventListener('focus', update);
    doc.removeEventListener('visibilitychange', update);
  };
}

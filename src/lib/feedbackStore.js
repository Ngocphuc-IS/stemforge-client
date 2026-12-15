// Lucian UX/UI Prompt #435 - MIT (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#435
export function createFeedbackStore() {
  let items = [], scope = null, next = 0;
  const listeners = new Set(), protectedIds = new Set();
  const emit = () => listeners.forEach(fn => fn());
  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    getSnapshot: () => items,
    setScope(value) { if (value !== scope) { scope = value; items = []; protectedIds.clear(); emit(); } },
    push(feedback) {
      if (!feedback?.message) return null;
      const duplicate = items.find(item => item.message === feedback.message && item.copyLink === feedback.copyLink);
      if (duplicate) return duplicate.id;
      // Never discard a manual-copy action to make room for a transient success.
      if (items.length >= 3) {
        const removable = items.find(item => !item.copyLink && !protectedIds.has(item.id));
        if (!removable) return null;
        items = items.filter(item => item.id !== removable.id);
      }
      const id = ++next;
      items = [...items, { ...feedback, id }]; emit(); return id;
    },
    protect(id, held) { if (held) protectedIds.add(id); else protectedIds.delete(id); },
    dismiss(id) { protectedIds.delete(id); items = items.filter(item => item.id !== id); emit(); },
  };
  return api;
}
export const feedbackStore = createFeedbackStore();

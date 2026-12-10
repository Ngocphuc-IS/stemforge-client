const id = value => typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
const volume = value => Number.isFinite(value) && value >= 0 && value <= 1;
export function snapshotFromMixer(state) {
  if (!state || state.status !== "ready" || !state.duration || !Array.isArray(state.stems) || !state.stems.length || state.stems.length > 4 ||
      !volume(state.masterVolume) || !state.loop || state.stems.some(s => s.error || !id(s.id) || !volume(s.volume))) return null;
  const snapshot = { version: 1, masterVolume: state.masterVolume,
    stems: state.stems.map(s => ({ stemId: s.id.toLowerCase(), volume: s.volume, muted: s.muted, solo: s.solo })),
    loop: { start: state.loop.start, end: state.loop.end, enabled: state.loop.enabled } };
  return savedSnapshotToMix(snapshot) ? snapshot : null;
}
export function savedSnapshotToMix(snapshot) {
  if (!snapshot || snapshot.version !== 1 || !volume(snapshot.masterVolume) || !Array.isArray(snapshot.stems) ||
      !snapshot.stems.length || snapshot.stems.length > 4) return null;
  const stems = new Map();
  for (const s of snapshot.stems) {
    if (!s || typeof s !== "object" || !id(s.stemId) || stems.has(s.stemId.toLowerCase()) || !volume(s.volume) ||
        typeof s.muted !== "boolean" || typeof s.solo !== "boolean") return null;
    stems.set(s.stemId.toLowerCase(), { volume: s.volume, muted: s.muted, solo: s.solo });
  }
  const loop = snapshot.loop;
  const time = value => Number.isFinite(value) && value >= 0;
  if (!loop || typeof loop.enabled !== "boolean" ||
      (loop.start === null ? loop.end !== null || loop.enabled :
        !time(loop.start) || (loop.end === null ? loop.enabled : !time(loop.end) || loop.end <= loop.start))) return null;
  return { masterVolume: snapshot.masterVolume, stems, loop: loop.start === null ? null : { ...loop } };
}
export function sameSettings(a, b) {
  const canonical = value => JSON.stringify({ version: value.version, masterVolume: value.masterVolume, loop: { start: value.loop.start, end: value.loop.end, enabled: value.loop.enabled },
    stems: value.stems.map(s => ({ stemId: s.stemId.toLowerCase(), volume: s.volume, muted: s.muted, solo: s.solo }))
      .sort((a, b) => a.stemId.localeCompare(b.stemId)) });
  return Boolean(savedSnapshotToMix(a) && savedSnapshotToMix(b) && canonical(a) === canonical(b));
}
export function createMixIntentStore() {
  let scope = 0;
  const intents = new Map();
  return {
    setScope(next) { if (next !== scope) { scope = next; intents.clear(); } },
    read(ownerScope, trackId) { return ownerScope === scope ? intents.get(trackId) ?? null : null; },
    keep(ownerScope, trackId, intent) {
      if (ownerScope !== scope) return null;
      if (!intents.has(trackId)) intents.set(trackId, JSON.parse(JSON.stringify(intent)));
      return intents.get(trackId);
    },
    clear(ownerScope, trackId) { if (ownerScope === scope) intents.delete(trackId); },
  };
}
export const mixIntents = createMixIntentStore();

export function confirmsMixWrite(mix, attempt, trackId) {
  return Boolean(mix && mix.trackId === trackId && mix.title === attempt.body.title &&
    (attempt.kind !== "update" || (mix._id === attempt.mixId && mix.revision > attempt.body.revision)) &&
    sameSettings(mix.snapshot, attempt.body.snapshot));
}

// UI-only comparison: decode sample rounding is not an unsaved edit.
// Request hashing/reconciliation continue to use exact canonical settings.
export function hasMixChanges(current, saved) {
  if (!current) return false;
  if (!saved) return current.masterVolume !== 1 || current.stems.some(s => s.volume !== 1 || s.muted || s.solo) ||
    current.loop.start !== null || current.loop.end !== null || current.loop.enabled;
  const rounded = value => ({ ...value, loop: { ...value.loop,
    start: value.loop.start === null ? null : Math.round(value.loop.start * 1000) / 1000,
    end: value.loop.end === null ? null : Math.round(value.loop.end * 1000) / 1000 } });
  return !sameSettings(rounded(current), rounded(saved));
}

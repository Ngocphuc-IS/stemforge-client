export const MAX_MIX_TOKEN_LENGTH = 512;
const TRACK_OR_STEM_ID = /^[0-9a-f]{24}$/;

const isVolume = (value) => Number.isFinite(value) && value >= 0 && value <= 1;
const isTime = (value) => Number.isFinite(value) && value >= 0;

export function encodeSharedMix({ masterVolume, stems, loop }) {
  if (stems.some(({ id }) => typeof id !== "string" || !TRACK_OR_STEM_ID.test(id))) return null;
  const range = loop.start === null ? null : [loop.start, loop.end, loop.enabled];
  const channels = stems.map(({ id, volume, muted, solo }) => [id, volume, muted, solo]);
  const token = btoa(JSON.stringify([1, masterVolume, range, channels]))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return decodeSharedMix(token) ? token : null;
}

export function decodeSharedMix(token) {
  if (typeof token !== "string" || token.length > MAX_MIX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(token)) {
    return null;
  }

  try {
    const data = JSON.parse(atob(token.replaceAll("-", "+").replaceAll("_", "/")));
    if (!Array.isArray(data) || data.length !== 4) return null;
    const [version, masterVolume, range, channels] = data;
    if (version !== 1 || !isVolume(masterVolume) || !Array.isArray(channels) ||
      channels.length === 0 || channels.length > 4) return null;

    const stems = new Map();
    for (const channel of channels) {
      if (!Array.isArray(channel) || channel.length !== 4) return null;
      const [id, volume, muted, solo] = channel;
      if (typeof id !== "string" || !TRACK_OR_STEM_ID.test(id) || stems.has(id) ||
        !isVolume(volume) || typeof muted !== "boolean" || typeof solo !== "boolean") return null;
      stems.set(id, { volume, muted, solo });
    }

    if (range === null) return { masterVolume, stems, loop: null };
    if (!Array.isArray(range) || range.length !== 3) return null;
    const [start, end, enabled] = range;
    if (!isTime(start) || typeof enabled !== "boolean") return null;
    if (end === null && enabled) return null;
    if (end !== null && (!isTime(end) || end <= start)) return null;
    return { masterVolume, stems, loop: { start, end, enabled } };
  } catch {
    return null;
  }
}

export function sharedMixHash(trackId, snapshot) {
  if (typeof trackId !== "string" || !TRACK_OR_STEM_ID.test(trackId)) return null;
  const token = encodeSharedMix(snapshot);
  return token ? `#/tracks/${trackId}?mix=${token}` : null;
}

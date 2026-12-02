export const MIXER_DEMO_TRACK_ID = "6b0705deb3ca3fedabe175e1";

const demoStemLabels = {
  "den x mono bs6stem mt 0 drums": "Drums",
  "den x mono bs6stem mt 0 vocals": "Vocals",
  "den x mono bs6stem mt 0 other": "Other",
  "den x mono bs6stem mt 0 piano": "Piano",
};

export function withDemoStemLabels(track) {
  if (track._id !== MIXER_DEMO_TRACK_ID) return track;
  return {
    ...track,
    stems: track.stems.map((stem) => ({
      ...stem,
      name: Object.hasOwn(demoStemLabels, stem.name) ? demoStemLabels[stem.name] : stem.name,
    })),
  };
}

// Invalidate cached public metadata after a successful profile edit.
let tracks;
export const getExploreTracks = () => tracks;
export const setExploreTracks = value => { tracks = value; };
export const invalidateExploreTracks = () => { tracks = undefined; };

# Community and listening UI prototype

Release candidate, December 15, 2026. Base: `b389373b9083b8ce3e0149dd9557c8a1fe0d6333` (`origin/dev`). Branch: `ui/community-player-preview`.

## Run

```powershell
npm.cmd ci
node tools/community-preview/run.cjs
```

Open `http://localhost:5173/#/my-tracks`. The launcher binds the in-memory provider to `127.0.0.1:5192` and Vite to localhost:5173, and explicitly sets the local API base and `VITE_COMMUNITY_PREVIEW=1`. Stop with Ctrl+C. No environment file, external database, Cloudinary, uploads or real credentials are needed. Use any local username and an 8+ character test password on the local login form. The provider is a development fixture, not an authentication/security implementation. All changes disappear when it stops.

Local review links:
- My Tracks: `http://localhost:5173/#/my-tracks`
- Four-stem mixer: `http://localhost:5173/#/tracks/507f1f77bcf86cd799439020`
- Creator: `http://localhost:5173/#/users/507f1f77bcf86cd799439012`
- All Tracks and Following: `http://localhost:5173/#/catalog`

## Implemented UI behavior

- Shared outcome toasts replace mixer/profile, Track-edit/delete, Track-link and chart-link notices. A maximum of three messages can stack. Hover/focus pauses the lifetime and fans the stack out. Escape, dismiss and horizontal swipe dismiss; manual-copy links stay until dismissed. Focused/manual-copy messages survive stack pressure. Account changes clear previous notices. Form validation, session expiry, upload recovery/429, uncertain writes and unsaved mix state stay actionable inline. Existing deferred Undo remains separate; no success is fabricated after deletion.
- My Tracks reuses the All Tracks container, list/grid preference, card dimensions and duration layout. Owner Edit/Delete, visibility badges, pagination and stale-page protections are retained.
- One retained Track Detail owns the existing MixerEngine across internal route changes. The mini player has actual play/pause, seek, title, close and return-to-mixer controls. It preserves Solo, volumes, A-B loop and position. No audio is serialized into storage. Account changes/removing the player destroy the old route-owned engine; old detach callbacks cannot clear a newer player. A not-yet-ready mixer is cancelled on navigation. Background audio and Explore previews yield while this session exists, including when paused. Closing it releases audio priority. A full browser reload does not continue playback automatically.
- Google Sign-in keeps the actual GIS SDK and real backend confirmation. It uses the official filled-black/outline variant for dark/light surfaces; changing appearance does not cancel an in-flight credential check. Error guidance points to username/password. It is hidden when no Google Client ID is configured; real OAuth was not exercised in this isolated preview.
- Community interactions: Follow/Unfollow with counts and lists; public-only Following feed; four reactions per comment (one selected per account); one-level comment reply quote, touch swipe-to-reply and keyboard Reply. Timestamp seek does not start paused audio. Requests use the existing session-staleness guards. No private chat, fake verification, presence or recommendations.

## Persistent backend integration

The initial local prototype used a DEV-only provider. The release candidate now calls the real `/api/users/:id/social`, `/followers`, `/following`, `/follow`, `/api/tracks/following`, and Track comment/reaction endpoints. The provider is only a reproducible test fixture; it is never deployed as the backend. Follow counts/list/feed, reactions and replies persist in the new backend implementation. Its handoff is `stemforge-server/docs/COMMUNITY_API.md`; deploy that backend first. The overall Draft contract approval is unchanged.

Profile Tracks now use the same compact list/grid card layout and preference as All Tracks/My Tracks. The reaction trigger is a compact smile-plus icon, with an accessible name and keyboard support instead of visible "React +" copy. One-level replies quote the parent; deleted quote text is redacted by the server. Current comment reactions are supplied with the list to avoid per-row read queries.

## Verification

- Automated frontend suite: 281 passed (271 existing + 10 new feedback/player tests), run with `node --test --test-reporter=spec tests/*.test.js`.
- `npm.cmd run test:community-ui`: the 10 focused tests only; do not add this count to 281 again.
- `npm.cmd run lint`: passes with the three existing warnings in useMixer, ListeningColumns and TrackDetailPage.
- `npm.cmd run build`: passes. No dependency versions were changed. npm ci reports the same four high dependency warnings; no audit fix was applied.
- Separate Chrome/local-provider checks: compact card geometry and owner actions; retained playback and no background overlap; reaction change/removal and quoted reply; Follow/count/list/feed/self-follow; toast hover/Escape/session clearing; late Follow response after logout; light/dark/seasonal at 360 and 1440px with keyboard/no horizontal overflow. Extra checks cover off-page A-B loop, account switch cleanup, list preference, edit feedback and manual-copy lifetime. These are browser probes, not additional automated-suite tests.
- Synthetic WAVs verify WebAudio state/timing; no claim of listening by ear. Google OAuth, browser-specific background suspension, production and shared-data checks remain separate. Real social persistence is verified by the backend isolated MongoDB proof.

The existing UploadPage, upload API and MixerEngine implementation are unchanged. Persistent backend community integration is implemented in its separate feature worktree; existing production data/assets are preserved. Production release verification is recorded separately from this local checkpoint. Raw local screenshots/logs/results stay outside the repository.

Final integration checkpoint: 974 backend automated tests passed. Separate MongoDB/HTTP proof has 11 groups, and a combined local real-MongoDB/Chrome run rechecked those groups plus four UI integration groups (15 in that run; not added to automated totals). Profile compact cards, icon-only reaction persistence with batch list context, reply, continuous mini player and logout cleanup passed against the actual application/backend code.

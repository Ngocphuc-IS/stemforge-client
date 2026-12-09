# StemForge client

## Night Studio (approved concept 04)

Night Studio is the default everyday appearance: charcoal surfaces, mint actions,
four stem accents, a live-metadata featured Track and deterministic ribbon cover
fallbacks. Owner-supplied cover URLs remain authoritative; no Track or asset is
rewritten. Light, Christmas and explicit Seasonal choices remain available and
saved preferences are respected. Christmas artwork is not redesigned here.
A small visual-only bootstrap resolves the appearance before paint without
reading authentication/session data.

Detail artwork and the mixer transport have decorative playback feedback. It
follows the existing playing/mute/solo/master-volume state, pauses in hidden tabs,
and becomes static with reduced motion. It is not an FFT, beat detector or real
audio-level meter. Sixteen small CSS transform bars create no extra AudioContext,
audio node, JavaScript animation loop or timer. Leaving Detail removes the
visibility listeners along with the existing mixer cleanup. Playback, share-mix,
Loop A-B, comments, download expiry and REST/session rules remain in their existing
implementations.

The implementation adapts the accepted board using native SVG/CSS and the
[Vibe motion restraint](https://github.com/teddiesloco/vibe-design-harness) and
[Impeccable color-role guidance](https://github.com/pbakaus/impeccable) as references;
no third-party design runtime or animation dependency is installed. The build
measurement script now counts inline executable bootstrap scripts as well as
the static import graph. Earlier byte checkpoints below retain their historical
scope and values.

## Progressive loading and compact mobile Explore

Explore stays immediately available. Detail/mixer, Upload, My Tracks, Collection
and account pages load on demand using React lazy routes. The shell stays usable
while a page loads; a failed chunk offers explicit Reload / Back to Explore
actions. Existing page/session keys are retained, including stable list parents
across pagination, so late Like callbacks and account guards keep their scope.

Below 640px, metadata filters start folded behind a keyboard-operable Filters
button. Applied chips and validation errors stay visible, and collapsing never
clears draft/applied conditions. Desktop fields stay expanded. Resizing or
removing a chip cannot leave focus inside hidden controls. Four compact mobile
navigation items and shorter heroes bring the Track list closer to the top;
Standard and Christmas remain selectable.

Build-size checkpoint against `bcf5d6a` (Node 24.15.0, same API build setting):
initial static JavaScript **403,674 → 274,276 bytes**; locally calculated gzip
**120,598 → 86,162 bytes** (about 32% / 29% smaller). This includes shared static
imports. All-route JavaScript is slightly larger due to split-module overhead;
the gain is deferred loading, not deletion of features. This is a byte comparison,
not a production latency/Lighthouse claim. In isolated built Chrome at 360px with
the same fixtures, first-card Y moved from 1,224 to 809px (Standard) and 1,118 to
810px (Christmas). Device, fonts, viewport and content affect these positions.

Reproduce the byte report with the same `VITE_API_BASE_URL` setting:

```powershell
npm run build -- --manifest
node scripts/measure-build.mjs
```

## UI consistency pass

The library uses clearer heading weights, a readable 16px base, 44px primary
navigation/Like/filter controls, visible card focus, and consistent rounded
surfaces. Standard appearance includes a static four-channel signal above the
live featured Track; Christmas keeps its own artwork. Search validation, session
guards, Collection invalidation, upload, playback and realtime logic are retained.
The pass uses guidance from [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
via its local Python CLI, adapted to the existing React/Tailwind brand. No design
tool, dependency or external artwork is shipped with the application.

## Brand mark

The header and favicon share `public/stemforge-mark.svg`: a high-contrast S
monogram with four channel-color accents. The compact StemForge wordmark keeps
the full product name readable on mobile. The decorative header image has empty
alt text because the home link supplies its accessible name; standalone
`LogoMark` retains an accessible image label. No raster assets, fonts or
dependencies are added. December's hat is positioned above the mark.

## Christmas sessions (December)

December uses a forest-green, cream, cranberry and gold music-room theme:
header fairy lights, a decorative Santa hat, an illustrated tree/vinyl/gifts
scene, a seasonal Explore headline and a small holly footer. The featured Track
still uses live metadata and the same mixer route. Search, filters, chips and
audio controls retain their normal behavior and readable surfaces.

Artwork is inline SVG and static CSS: no external seasonal assets, extra
dependencies, falling-snow layers or continuous animation. Decorative elements
are hidden from assistive technology and cannot intercept pointer events.
The theme selector in the top account strip offers **Standard**, which shows the
ordinary compact layout, **Christmas** always shows the festive layout, and
**Seasonal (auto)** (the default) uses Christmas in December. The choice is saved
locally under `stemforge.appearance`, persists across routes/reloads and syncs
between tabs. With storage blocked it still works for the current page. Changing
theme updates both the header and Explore hero without reloading or remounting
the mixer. Reduced-motion handling and keyboard focus are preserved.

## Compact Explore and applied filters

Explore uses a compact introduction and dynamic featured Track card so the
search/list start earlier on mobile. Browse tracks still scrolls to the list;
reduced-motion preference is respected. December uses the Christmas sessions
theme described above in place of the neutral hero.

Applied-filter chips show title, genre, key, BPM range, tag and most-liked sort.
Each chip removes only its own condition; removing BPM clears both bounds.
Chips reflect the last **applied** filters while invalid BPM input is held back.
Removal moves keyboard focus to the relevant field; Clear filters moves it to
title search. Detailed help is available under the keyboard-operable Filter tips
disclosure; validation and suggestion errors remain visible when tips are closed.
Existing API, debounce, pagination, permissions, upload and mixer behavior are
unchanged. Use `npm run test:filters` for filter-state/chip regressions.

## Explore genre/key filters and BPM validation

Explore loads keyboard-accessible genre/key combobox suggestions from
`GET /api/tracks/filters` across all public Tracks. Choose a suggestion or type a
full genre/key; suggestions failing to load do not block the list, and a retry
button is available. Genre components such as `Pop` include `Pop, R&B`. Key
spellings such as `Am`, `A min` and `A minor` are equivalent on the backend.
Suggestions are public-only; no owner/private metadata is requested.

BPM inputs accept positive plain decimals, including fractional bounds. Invalid
numbers, zero, negative values and inverted ranges show an error immediately and
keep the last valid applied range and URL until corrected or explicitly cleared.
Changing other filters still works while a BPM draft is invalid. A 350 ms
debounce applies filters and resets to page 1 atomically. Request cancellation
and keyed responses prevent an old result from overriding the current choice.

Deploy the matching backend discovery update first. No upload, mixer, Auth or
Track payload changes are needed. The overall contract remains Draft.

```powershell
npm.cmd run test:filters
npm.cmd run lint
npm.cmd run build
```

The filter suite exercises draft validation, last-valid-range preservation,
clearing and atomic pagination. Separate real-Mongo/local browser probes are not
included in its automated-test count.

## Track realtime MVP

Track Detail now consumes the existing backend Socket.IO protocol. Room counts
measure **connections**, including separate tabs, not people playing audio.
`likesCount` updates live; the current account's heart remains REST-owned.
Socket failures leave REST and mixer controls usable.

Use Node.js 24 and the lockfile:

```powershell
npm.cmd ci
$env:VITE_API_BASE_URL = "https://stemforge-server.onrender.com"
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Open `http://localhost:5173/#/tracks/6adce3bb3952132ce5a50f15` in two tabs.
Both tabs should show the same room connection count; leaving Detail removes
that tab's connection. Play/Pause does not change presence. Close the tabs and
press Ctrl+C in the terminal when done. Localhost:5173 is already an allowed
backend origin; a future Vercel preview must be explicitly allowed for both REST
and Socket.IO before its live check. Do not add tokens to URLs or source files.

```powershell
npm.cmd run test:realtime
npm.cmd run lint
npm.cmd run build
```

The 28 `node:test` cases use fake socket events/timers and real Socket.IO over
loopback with isolated fixture auth/state. They require no `.env`, database,
Cloudinary credentials or production data. Separate browser mock/live probes
are not included in that automated test count.

See [Track realtime integration (Draft)](docs/TRACK_REALTIME_UI.md) for events,
recovery, authorization, test evidence and remaining limits. Backend event and
Track/Stem contracts remain Draft; implementing their current wire behavior
does not approve the overall group contract. Upload and mixer engine behavior
are unchanged.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

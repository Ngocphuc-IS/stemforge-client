# StemForge client

## Public author names

Track credits, related Tracks, saved-mix source credits and comments use the current
profile `displayName`, falling back to `username` for unset names and older API
responses. Sign-in usernames are unchanged. Saving a profile invalidates the
Explore metadata cache; the next visit fetches updated names. Run
`npm run test:public-names` for presentation/fallback and cache checks.

## Explore entrance

Explore starts with an empty center and the first record dimmed one slot to the
right. Its preview starts as it enters the central 12% of a slot, so no extra leftward
scroll is needed at center. Long titles use balanced wrapping, up to three lines,
with responsive type and line spacing that keeps accents readable.
Background music continues through the entrance. Returning from a mixer restores
the original Track, and arrow-key browsing can move between the intro and Tracks.

## Theme background music

The header has one accessible on/off music icon and no background-volume slider.
Dark, Light and Seasonal each use the corresponding user-supplied MP3 in
`src/assets/background`. Fixed levels are 0.18, 0.18 and 0.25 respectively.
Only the selected source is requested; native media looping is independent of
animation frames and document visibility. Each new document defaults on and
starts the selected song at zero, ignoring previously stored off preferences. Turning it off is respected across ordinary
page changes in that document; reloading or revisiting defaults on again.

Ordinary page changes preserve playback position. While a visible Track is
selected in Explore, its preview reserves audio continuously, including the
180ms selection debounce, loading, fast Track switches and playback failures.
Background music cannot briefly restart between previews. Leaving the selected
reel for Home/the empty intro releases that reservation and resumes background
music at its paused position. Track Detail and the test mixer still suppress
background audio; leaving either restarts the current theme from zero. Theme
changes start the matching song from zero and defer downloads inside a mixer.

Browser autoplay policies still apply. A blocked first play displays an honest
start icon and can recover on a user gesture; there is no muted-autoplay workaround.
See [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay/).
Operating-system suspension or browser media restrictions cannot be overridden.

Run `npm run test:background-music`, `npm run test:preview`, `npm run test:mixer`,
`npm run test:share-mix` and `npm run test:realtime`. Tests cover audio priority,
route/theme changes, off preferences, stale play promises and teardown without
external services. This feature does not change backend APIs, mixer processing,
Track data or Cloudinary assets.


## Profiles and mixer usability (December 10, 2026 checkpoint)

Creator links open #/users/:id with avatar, display name, bio and visible Tracks. Only owners get Edit profile, Account settings and private Tracks. Public profile edits keep sign-in usernames unchanged. Requires the matching backend /api/users endpoints; no new env/dependency/index.

Mixers show a stable unsaved-settings indicator and actual download/decode progress per stem. Retry pauses playback, reloads only the failed stem and preserves successful buffers/settings; Play resynchronizes channels. My Mixes adds cover/fallback, updated date and saved-setting summaries. Existing Share Mix, loop and private/session protections remain.

Local verification: 123 explicit automated tests; lint/build passed with 3 existing warnings. Separate Chrome local real-API/isolated-DB checks passed 6 groups, including three-theme mobile layouts and old-response/session races. Backend handoff: docs/PROFILES_AND_MIXER.md in stemforge-server; global contract stays Draft. Production acceptance pending at this checkpoint.


## Mixer feedback layout (December 10, 2026)

Save/Share Mix use one dismissible, theme-aware floating notification so feedback
and manual clipboard fallback never resize the action row or workbench. Success
feedback closes after six seconds unless focused; manual-copy feedback stays.
Late clipboard callbacks are ignored after navigation/session changes.
Artwork retains its rotating cover but has no duplicate playback bars. One
centered decorative signal remains beside the time readout; stem waveforms stay.

Local lint/build passed with the same three warnings. Focused Share Mix (4),
Saved Mix (20), mixer (10) and realtime (28) tests passed. Separate mocked Chrome
geometry checks passed 18 theme/width/stem combinations and three short-desktop
cases, including clipboard fallback, Save feedback and a stale clipboard result
after Sign out. These probes are separate from automated test counts.


## Save Mix and My Mixes (private MVP; local only)

Sign in, open a Track and wait for all stems. Adjust master/channel volume,
mute, solo and A-B loop, then choose **Save mix** and a name. **My mixes** in
the account header opens your saved configurations with the source audio,
paused at zero or loop A. Rename/Delete are available on the list. Reopen a
saved mix to replace its settings, or uncheck "Update this saved mix" to save
another version. The original Track/audio are not modified.

This feature requires the matching backend /api/mixes implementation and its
three provisioned SavedMix indexes before deployment. It uses the existing
VITE_API_BASE_URL; no new frontend dependency/environment variable is needed.
My Mixes is account-private, with 12 entries per page. Missing/inaccessible
sources remain manageable but cannot be opened; another account cannot read
the configuration. Existing Share this mix, Continue listening, Upload,
Download and mixer engine behavior are preserved.

Unconfirmed saves keep their original name/settings/request UUID for a retry
inside the current tab. After reload/closing the browser, check My mixes before
manually saving an uncertain result again. Updates/deletes use revision checks
and stale responses are ignored after navigation or a session change.
Configurations save settings rather than exported audio or playback position.

Tests: npm run test:saved-mixes (20 tests); the explicit full frontend run
passed 113 tests, with lint/build passing and 3 preexisting lint warnings.
Separate Chrome local HTTP/DB checks passed 6 groups, with 2 further focused
reconciliation checks. Audio responses were generated fixtures, not live CDN
assets; Render/Vercel acceptance is pending. Backend verification/release
instructions are in stemforge-server/docs/SAVED_MIXES.md; the overall contract
remains Draft.


## Explore previews and paused mixer recovery

Only the centered record rotates while the Explore reel is in view. Other
records, the Home-only viewport and hidden tabs keep their records paused.
After a short scroll-settling delay, the visible public Track automatically
loops the first 20 seconds while it stays visible (or the whole Track if shorter).
Scrolling away releases its streams; returning starts again from zero. The loop
reuses the same media elements and sources. No audio is prefetched for neighboring
records, and no preview button or status caption is shown.

Previews stream the existing original stems anonymously through media elements,
with a shared readiness barrier and drift correction. They do not download and
decode every complete stem into the full mixer. Streaming alignment is
approximate; the full mixer retains its sample-aligned Web Audio engine. This
adds no preview asset, API endpoint, upload, or Cloudinary mutation.

Browsers retain control over audible autoplay. In a fresh Chrome profile, a wheel
scroll without prior user activation is rejected; the preview stays silent.
A subsequent normal click/key interaction can retry automatically. There is no
enable-preview step or autoplay-policy bypass. See the
[official Chrome autoplay policy](https://developer.chrome.com/blog/autoplay/).
Media/network errors remain local to previews; Open mixer and the rest of the
site continue to work.

After leaving a ready Track, Continue listening restores its position, master
and stem volumes, Mute/Solo and A-B loop in a paused state. The record is held
only in memory in this tab, disappears on reload, and is cleared on account
change/sign-out. Old account cleanups cannot overwrite the new scope. The link
always fetches current Track detail again; it does not grant access to a private
or deleted Track. Explicit Share Mix links take precedence over resume settings.

Seasonal retains falling snow, without the former white frost strip. Explore's
garland now fits inside its frame. Dark/Light receive no Christmas decoration.

Reproduce isolated preview/session tests with npm run test:preview. The added
suite uses fake media/timers and has no external service dependency. Chrome
probes are separate evidence, not additional automated test cases. Local
verification on Windows also used public Render metadata/CDN audio read-only:
mixer restore, actual preview advancement/looping, autoplay rejection, route
changes, mobile widths and Seasonal clipping. Sound was verified through browser
playback state/timing, not a human listening test.

## Studio themes and motion

Dark is the default everyday appearance. Near-black surfaces use mint and teal
for actions and playback. Light shares the same layouts and uses cool neutral
surfaces with deep teal controls. Both retain owner-supplied covers, plus ribbon
fallbacks and four waveform colors. Seasonal selects the Christmas appearance
in December and Light otherwise. Existing preferences map to Dark, Light or
Seasonal, and the initial document color follows that preference before paint.

The [Goodmotion toolbar](https://goodmotion.vercel.app/section/interactive-macos-toolbar-effect)
inspired the mixer dock. Its visible faces grow with pointer proximity using
fixed hit areas. Keyboard focus gets the same feedback, touch gets a press
effect, and reduced motion disables the movement. Quick controls target the first
playable stem for Mute and the second for Solo. The channel controls remain
available for every stem.

Routes, track cards and audio loading have short reveals and skeletons. They
follow the real load state and add no delay. Playback adds a decorative orbit and
signal bars driven by Play, Mute, Solo, master volume and document visibility.
The bars do not measure levels or beats. The effects use CSS transforms and the
existing mixer state. There are no new audio nodes, animation dependencies or
per-frame JavaScript loops. The build measurement includes the inline theme
bootstrap.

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
navigation items and shorter heroes bring the Track list closer to the top.

Build-size checkpoint against `bcf5d6a` (Node 24.15.0, same API build setting):
initial static JavaScript **403,674 â†’ 274,276 bytes**; locally calculated gzip
**120,598 â†’ 86,162 bytes** (about 32% / 29% smaller). This includes shared static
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
surfaces. The everyday appearances share a featured Track layout and Seasonal
uses the existing Christmas artwork in December. Search validation, session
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
Choose **Seasonal** in the top account strip to use Christmas in December. The
choice is saved locally under `stemforge.appearance`, persists across routes/reloads and syncs
between tabs. With storage blocked it still works for the current page. Changing
theme updates both the header and Explore hero without reloading or remounting
the mixer. Reduced-motion handling and keyboard focus are preserved.

## Compact Explore and applied filters

Explore uses a compact introduction and dynamic featured Track card so the
search/list start earlier on mobile. Browse tracks still scrolls to the list;
reduced-motion preference is respected. Choosing Seasonal in December shows
the Christmas sessions hero.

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

## Google sign-in and password recovery

Ordinary Register and Log in use only username/password and do not require an email. The Auth forms validate username/password limits, map backend errors to fields, retain username when switching to Log in, and honor Retry-After. Set VITE_GOOGLE_CLIENT_ID to enable the Google popup button after deploying the matching backend endpoints. Selecting the signed-in name opens Account settings for explicit Google linking. Username-only accounts confirm their password before adding Google as a sign-in/recovery method. Recovery by mail requires a linked email. The matching backend requires the reviewed partial-email/username index migration before enabling new registration. Forgot/reset-password routes require the backend SMTP configuration. Google-only accounts use Continue with Google. Real Google and email delivery acceptance is pending. Run npm run test:auth for form rules. See the backend docs/AUTH_GOOGLE_RECOVERY.md for setup, index requirements, API behavior and release order.


## Listening insights (local acceptance, not deployed)

`#/dashboard` is a private Creator Dashboard with current catalogue/Like totals,
qualified listening over 7/30 UTC days, daily values and top own Tracks. `#/charts`
is a public seven-day ranking, with direct Like and links to the existing mixer.
Both use real backend `/api/insights` endpoints; no production statistics are
invented. Dark, Light and Seasonal share existing tokens and accessible controls.

Only the authenticated Track Detail mixer attaches the best-effort reporter.
Explore previews, ambience and guests do not contribute. Own public Track playback
can qualify under the same one-account/Track/UTC-day rule. Audible
elapsed AudioContext time excludes pause/mute and seek jumps. Session starts and
heartbeats retain their exact intent after an unknown response; account/route
changes abort old telemetry. Analytics never starts, retries or stops audio.

Run `npm run test:insights` for the reporter/state/geometry helpers, then the other
existing suites as appropriate. The matching backend `docs/LISTENING_INSIGHTS.md`
contains rules, APIs, the isolated review runner, raw-data retention, six-index
provisioning requirement and release limits. Do not point this new UI at Render
before the backend has been reviewed, provisioned and deployed. Local review is
started by the backend proof runner with a loopback API URL; use only fixture
accounts in its temporary Chrome contexts. No commit/push/deployment is included.

The local Insights follow-up adds numeric, keyboard/touch-accessible daily charts,
prior-period comparison, distinct listeners, per-Track analysis, performance sorting,
public sharing links and daily CSV export. Charts support Most listened/Rising,
literal title search, genre filtering and rank movement. These use the new local
backend aggregates; there is no fabricated production history or skip/completion
metric. Local acceptance only; no deploy. Current checks: 179 frontend automated
tests, lint/build with the same 3 pre-existing warnings; controlled Chrome API
probes and native-window layout checks are separate evidence.


## Navigation and compact catalogue preview (December 14, 2026)

Prepared on `ui/navigation-catalog-refresh`, based on `f2ce1ff`, and accepted
locally for release. This change requires no backend/API change or new application
dependency. Initial local acceptance and production deployment are separate checkpoints.

- Lucian #417 replaces the horizontal navigation in AppShell with a 224px sidebar,
  collapsible to a 64px icon rail. Original width/highlight/label timing and curves
  are retained; real destinations, account guards and active routes replace demo
  content. Rows have 44px targets, auto height and scrolling at short viewport heights.
  Immersive Home/Explore/mixer routes initially use the rail; an explicit user
  choice is remembered. Mobile uses a focus-contained drawer with Escape/return focus.
- Both desktop sidebar states overlay a full-width scene. Home's ticker, transition
  and Explore background reach both viewport edges; no page-wide rail gutter remains.
  Only the hero copy, Explore heading and bounded app pages retain safe content
  insets for the collapsed rail. Expansion never shifts or narrows the scene.
  Mobile retains its modal drawer and focus handling.
- Lucian #219 maps onto the existing Dark/Light/Seasonal preference. Native View
  Transitions snapshots reveal from the theme control with the original 700ms curve;
  the application, audio engine and socket tree are never duplicated. The narrowly
  opt-in `html.u219-transition` pseudo-element rules are necessary for document
  snapshots; all other new navigation styles stay under `.u417`/`.u417-shell`.
  Reduced motion or unsupported browsers apply the final theme immediately.
- All Tracks defaults to compact rows with 48/56px covers, title/artist, metadata,
  duration and existing Like control. Optional compact grid adapts to available
  content width (up to six columns). The view preference is local; filters, URL,
  pagination, TrackCard callbacks and other Track lists retain their behavior.

Sources: [Lucian gallery](https://lucianlabs.dev/en/uxui-prompt/introducing/),
[sidebar #417](https://lucianlabs.dev/uxui-prompt/#417),
[theme reveal #219](https://lucianlabs.dev/uxui-prompt/#219),
[Spotify layout reference](https://community.spotify.com/forum/en/discussion/5571384/desktop-new-your-library-sidebar).
The one-line MIT attribution is retained in adapted component/helper files.

```powershell
npm.cmd ci
npm.cmd run test:navigation
npm.cmd run lint
npm.cmd run build
npm.cmd run test:mixer
npm.cmd run test:share-mix
npm.cmd run test:realtime
$env:VITE_API_BASE_URL = "https://stemforge-server.onrender.com"
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Use `http://localhost:5173`, whose origin is already allowed by Render. `127.0.0.1`
and other ports are distinct origins. Local viewing with the real API is read-only;
use controlled API responses and synthetic audio for account, Like and playback
regressions instead of modifying production data.


### Hero backgrounds and mixer preparation

- Adapted Lucian [grid beams #226](https://lucianlabs.dev/uxui-prompt/#226)
  use the existing 48px lattice across routes, with theme-specific colors and a
  pointer spotlight. Rendering is capped at 30 FPS and DPR 2 (four beams on small
  screens, nine on desktop). Hidden tabs pause this canvas, without affecting
  background music or mixer playback. Reduced motion retains only the static grid.
  Seasonal Explore uses dark green text on the shared cream canvas and a contrasting
  red mixer action; it no longer inherits white text from the old burgundy panel.
- Adapted [preloader #256](https://lucianlabs.dev/uxui-prompt/#256) is confined to
  the mixer. The overall percentage is the fraction of decoded, ready stems:
  2/4 means 50%. Each row retains real download bytes/percentage and decoding state;
  unknown Content-Length is not replaced by simulated progress. 100% requires
  all stems and the engine to be ready. A split curtain reveals the workspace;
  playback controls are usable as soon as the engine is ready. The curtain covers
  the first loading frame; reduced motion uses inline progress. Failed stems retain
  existing retry controls; retrying one stem never hides or resets the successful channels.
- No dependency, API, engine, audio routing or persisted mix settings change.
  Source attribution is retained in adapted component/helper files.

```powershell
npm.cmd run test:hero
npm.cmd run lint
npm.cmd run build
npm.cmd run test:mixer
npm.cmd run test:share-mix
npm.cmd run test:realtime
```


Release follow-up: new visitors start in Light; saved Dark/Light/Seasonal preferences
remain intact. Track detail aligns the workbench into view on entry, and the title
and actions use separate rows so the left mixer can stay pinned while notes scroll.
The preloader has no native per-stem bars to flash before its first frame. Chart
navigation remains available on the guest/checking Creator dashboard screen.


### Listening and Charts follow-up

Public Track owner playback is eligible under the existing audible threshold and
one listen per account/Track/UTC day. Past excluded self-plays are not backfilled.
Charts and Creator Dashboard refresh on tab focus/return and every 30 seconds
while visible, keeping the current data during refresh and rejecting stale answers.
Chart counts use singular/plural units and separate distinct-listener counts from
weekly movement. Primary actions retain their theme contrast. The shared grid now
moves with its beams; hidden tabs pause both and reduced motion keeps a static grid.


Local verification for this follow-up: 216 automated tests passed, with lint/build
and seven separate controlled Chrome groups for count/CTA contrast, refresh and
error recovery, stale search/account responses, moving-grid lifecycle, and mobile
layouts. The backend's separate real-Mongo/HTTP/Chrome owner-playback proof is
recorded in its listening handoff; these layers are not added to the test total.


### Buttons prototype (local only)

A review worktree adds Back to top, deferred Undo for My mixes, liquid Save/Share,
and original-download preparation motion. Follow is a labelled, development-only
UI simulation, not a backend feature. See [Buttons preview](docs/BUTTONS_PREVIEW.md)
for insertion points, lifecycle rules and isolated preview commands.
Run `npm run test:buttons` for the countdown/mutation regressions.


### Buttons and monthly Charts release preparation (December 15, 2026)

Four functional button patterns are ready for release: Back to top, five-second
Undo for My mixes, liquid Save/Share and original-download preparation. The
Follow prototype remains development-only; it does not appear in Production.
Charts default to **Last 30 days** (rolling UTC dates), with Last 7 days still
available. Both views and filters use the selected period and reset to page one
when it changes. An unreadable/mismatched response period is rejected instead of
labelling weekly data as monthly. Creator Dashboard keeps its existing default.

Actual local source checks: **228 automated tests passed**, including 10 Undo
regressions and two monthly-query/response regressions. Lint/build passed with
three existing warnings. The ten Buttons Chrome groups above retain their
isolated mock scope; monthly Charts browser acceptance is reported separately.
No backend Follow, Support chat, file-transfer percent/ETA, dependency update or
mixer-engine change is included. Release Production smoke follows deployment.


## Forms and input preview (December 15, 2026; local only)

Shared fields now show accessible focus, local format feedback and existing server
errors. Profile Bio/Display name and mix/Track names have counters using existing
limits; overflow is retained for correction and blocks saving. Error summaries
focus real fields without changing the hash route. Upload/Edit Track expose a
keyboard-operated Public/Private lock that saves only with Create/Save; downloads
remain independent. Registration keeps username/password and existing Google auth.

Run `npm run test:forms` (14 unit tests). All explicit frontend test files passed
242 tests; 12 separate Chrome/localhost provider groups passed. Lint has the same
three baseline warnings; production verification is pending. The optional email
helper is development-only, enabled with `VITE_FORMS_PREVIEW=1` at
`#/forms-preview`; it does not send email, verify an address or register accounts.
See [Forms input preview](docs/FORMS_INPUT_PREVIEW.md) for scope and reproduction.


## Input and menu interactions (December 15, 2026 checkpoint)

Upload accepts drag-and-drop through the existing four-stem/two-request queue.
Per-stem activity is indeterminate until the server confirms upload; no simulated
percentage is shown. Upload/Edit Track use colored, keyboard-accessible tag chips
and the existing tags payload/limits. All Tracks keeps Like/Unlike inside its menu, without
a separate overlapping heart; My Tracks/Collection keep their direct buttons.
The account avatar opens Profile, Settings,
My mixes and Sign out. Shared Track cards expose a context/ellipsis menu that
reuses Like and owner edit/delete flows. Charts/Dashboard have animated 7/30-day
radio controls, response-backed number transitions and a 750ms SVG chart morph,
retaining request/session guards and exact final data.

Run `npm run test:input-menus`, `npm run test:forms`, lint/build and the explicit
frontend tests. See [Input and menu prototype](docs/INPUT_MENUS_PREVIEW.md) for
verification, limitations and the local-only provider handoff. Production verification is pending release at this source checkpoint. No new dependency, API or schema is introduced.

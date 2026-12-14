# Input and menu prototype

Status: user-approved release candidate. Production verification is pending
at this source checkpoint. Overall integration contract remains Draft.

## Revision and scope

Branch: `ui/input-menus-preview`. Base: `origin/dev`
`1114d7d48dd71ada98427b441bd79b7a1a0bc28f` after fetch.
React/Vite/Tailwind and existing Light/Dark/Seasonal tokens are retained.
Adapted from user-supplied Lucian UX/UI Prompts #032, #029, #408, #038 and #047;
MIT attribution is retained in the corresponding components and stylesheet.

| Element | Real integration | Intentional adaptations |
| --- | --- | --- |
| Drag-and-drop upload #032 | UploadPage, existing useUploadQueue | MP3/WAV/FLAC, 20 MiB/file, 1-4 stems, two simultaneous uploads. Existing order, naming, Retry and 429 cooldown stay authoritative. Activity is indeterminate because the current fetch transport has no upload-byte callbacks. Completion is shown only after a valid response. No fake progress, sample PDFs or storage transport changes. |
| Colored tag input #029 | Upload and Edit Track | Up to ten tags under existing validation. Enter/comma and suggestions commit; Backspace selects then removes the last chip. Pending text is included in parent state so Save cannot silently lose it. Comma paste removes case-insensitive duplicates, preserving first spelling/order; excess tags remain visible and block submission rather than being truncated. React renders text safely; composition Enter cannot submit. Existing backend tags array and minimal PATCH remain unchanged. |
| Account menu #408 | Authenticated AppShell | Real avatar/fallback, display name and username; Profile, Account settings, My mixes, Sign out. Keyboard wrap, Home/End, Esc, Tab, outside click and route/session dismissal. No fabricated online state or Help destination. |
| Track actions #038 | Shared TrackCard, owner callbacks from My Tracks | Ellipsis, card right-click, Shift+F10/ContextMenu. Open mixer, copy link, existing Like controller (menu-only on All Tracks); owner Edit/Delete only where callbacks exist. Fixed portal avoids card clipping; viewport fitting uses untransformed dimensions. Native Enter on the Track link is preserved. Shift-right-click leaves the native menu available. Touch uses the visible ellipsis, not a new long-press gesture. |
| Period control #047 | Charts and Dashboard | Existing rolling 7/30-day API and defaults, elastic selected pill, radio keyboard behavior, actual response-backed metric animation and a 750ms SVG morph between accepted datasets. No Day/Year endpoint, revenue values or sample chart data is added. Old requests remain guarded. Counts, dates, table and CSV use the accepted response. Only decorative geometry interpolates; the final line matches every actual point exactly. |

## Preservation and lifecycle

- No changes to uploadApi, useUploadQueue, backend, mixer engine, Auth provider,
  Like API, delete service or index/dependency configuration.
- Track Delete opens the existing confirmation and handles real 204 through the
  existing flow. It remains permanent; there is no pretend Undo after deletion.
- Menu copy feedback is guarded by mount and session epoch. Menus dismiss on
  session change, route change, outside interaction, explicit wheel/touch scrolling or viewport resize. A visible
  anchor is followed during programmatic focus/error scrolling; popup content
  resizing is observed to keep late error feedback inside the viewport.
  Listeners and requestAnimationFrame callbacks are cleaned up.
- Summary focus now prefers an input/select/textarea over earlier chip-removal
  buttons. Existing button-only fields keep their fallback.
- Metric animation history belongs to one Insights/session instance. Screen
  readers receive the exact current result; visual counting never changes API
  totals or exports. Reduced motion uses final states without animation.

## Reproduction

Node 24, using the existing lockfile:

```powershell
npm ci
npm run lint
npm run build
npm run test:input-menus
npm run test:forms
node --test --test-reporter=spec tests/*.test.js
```

The local browser/provider handoff is outside Git at
`D:\Temp\USER\stemforge-input-menus-20261215`. `node ..\preview.cjs`
from this worktree starts Vite at localhost:5173, a provider bound to 127.0.0.1:5192
and a separate Chrome session. It requires the existing local Playwright tooling
referenced by that launcher; those tools are not an application dependency.
Do not start a second runner while its ports are occupied. The runner's stop
sentinel is `preview.stop`; inspect/stop the owned process before removing it.
The toolbar clearly identifies simulated account/audio/API data. No real login
or credentials are needed. API writes go only to the disposable RAM provider;
external API writes are blocked in the preview browser context. Reset by stopping
and restarting the owned runner. It closes browser/Vite/provider in finally.

## Verification checkpoint

Windows, Node 24.15.0, Chrome 159.0.8154.58. `npm ci` passed; package-lock and
dependency versions remain unchanged (four existing npm high warnings were
reported, not remediated by this UI prototype).

- 271 automated frontend tests passed: the previous 242 plus 16 input/menu helper
  tests, one summary-focus regression and 12 chart-transition tests. Focused runs are included, not added
  again. This includes the existing mixer/share-mix/realtime suites.
- Lint/build passed with the same three baseline lint warnings in useMixer,
  TrackDetailPage and ListeningColumns; no new warning.
- 20 separate Chrome/HTTP-local probe groups passed. They cover drop/four-file ordering/concurrency,
  individual retry, invalid/oversized files, a 429 countdown, pending/duplicate/
  pasted/over-limit tags, controlled composition, correct create/PATCH payload,
  keyboard account and context menus, guest/owner actions, stale clipboard,
  delayed period requests, actual provider-data rendering, three themes,
  320/360/390px and desktop, reduced motion, and confirm/cancel/error/retry/204
  for Track deletion. Additional release probes cover catalog Like-only-in-menu,
  duplicate/pending Like requests, stale Like 401, retained SVG while loading,
  exact final geometry, interrupted morphs and old private responses after logout.
  Raw results stay outside Git. See browser-release.local.json for
  the final outcome and independently counted group total.

Limitations: local HTTP uses an in-memory provider, synthetic WAVs and synthetic
statistics; it is not evidence of a new backend/Cloudinary/Atlas integration or
Production acceptance. Browser probes are not repository automated tests.
No live service, fixture, seed/demo, asset, DNS or deployment configuration was
changed. Real IME devices and assistive technology were not separately evaluated.
Production verification remains pending release at this checkpoint.


## Final release adjustments

All Tracks removes the standalone heart entirely. Its menu renders the existing
Like controller rather than clicking a hidden button, preserving membership,
count, busy lock and error handling across menu closes. It remounts on session
epoch changes; Collection/My Tracks retain their visible Like controls and list
invalidation callbacks. Guest feedback includes a keyboard-accessible login link.

Dashboard retains its previous chart while an accepted request is pending and
labels it Updating chart. After the new result arrives, current/previous SVG lines
and area morph for 750ms using quartic easing. A union mesh handles 7/30-point
series without losing final knots. A second update starts at the currently
painted geometry, not an obsolete endpoint. Intermediate geometry is decorative;
the actual values/table/export stay response-backed. Reduced motion, focused chart
navigation and teardown skip/cancel animation. No new chart period or API exists.

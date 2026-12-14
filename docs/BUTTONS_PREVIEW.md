# Buttons prototype (local only)

Base: `cddad6b81db00fe223987ae29f5dc1e7e388a60d` (`origin/dev`).
Branch: `ui/buttons-preview`. This checkpoint does not describe a Production deployment.

The UI adapts Lucian UX/UI prompts #450, #470, #001, #004 and #006 under their MIT attribution comments. React, the existing Tailwind/global CSS stack and existing appearance tokens are retained. New styles are scoped to the `u-buttons`/element classes; no global palette, dependency or mixer-engine change is introduced.

| Element | Actual insertion | Behavior |
| --- | --- | --- |
| Back to top #450 | AppShell, every route | Real document scroll progress, smooth return, keyboard focus to main. Hidden near the top. No Support UI. |
| Undo #470 | My mixes Delete | Hide the card, wait five seconds before the existing revision-guarded DELETE. Hover/focus pause independently. Undo cancels without a request. One pending deletion at a time; other delete buttons are disabled. |
| Liquid glass #001 | Mixer Save mix, Save dialog submit, Share this mix | Real pending/save/clipboard results. The layout slot stays fixed while the inner glass shape morphs. Errors retain the existing recovery path. |
| Download #004 | Each original-stem download row | Indeterminate preparation, cancel preparation, ready link, expiry, fresh descriptor after use, and an honest Download started state. No simulated percent, ETA or claim that a file has been saved. |
| Follow #006 | Non-owner profile, development preview only | Local-only Follow/Following ripple and synthetic count, explicitly labelled. No API, database relationship, notification, feed or persistence. |

## Safety and lifecycle

- Undo does not restore a deleted server record. No DELETE is sent during the undo window. Leaving the route or changing session cancels a pending deletion. A DELETE already sent can have an uncertain result; errors ask for refresh instead of claiming restoration.
- Existing page validation corrects an invalid last page from the refreshed total. Completion does not navigate according to a captured old page.
- A captured account token is checked before delayed mutation and before handling its result. Unmount aborts owned requests and disposes the countdown. Old-session results are ignored.
- Download retains Track/stem ID checks, safe HTTPS link validation, the five-minute TTL cap and ten-second safety margin. Bearer auth remains on the backend request only. The browser handles file transfer; cancellation after handoff belongs in its download manager.
- Follow is gated by `import.meta.env.DEV && VITE_BUTTONS_PREVIEW === "1"`. It is excluded from a normal production build and resets with the profile/account lifecycle.
- Three appearances reuse the existing theme colors. Reduced motion preserves the same outcomes and the real five-second undo window.

## Reproduction and evidence

From the client checkout:

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run build
npm.cmd run test:buttons
node --test --test-reporter=spec tests/*.test.js
```

Local preview helpers are deliberately outside the repository at:
`D:\Temp\USER\stemforge-buttons-20261214`.
`fixture.cjs` provides a memory-only HTTP API on loopback port 5192 and synthetic four-stem WAVs. `preview.cjs` starts Vite on localhost:5173 and opens an isolated Chrome context with a visibly labelled simulated account. It enables only the development Follow prototype. No real credentials, Render requests, database, signed Cloudinary links or asset mutations are used. The disposable HTTPS download hostname is fulfilled only inside this Chrome context with a local attachment.

```powershell
Set-Location D:\Temp\USER\stemforge-buttons-20261214
node preview.cjs
# Separate terminal, while preview is running:
node browser.cjs
# Stop the owned preview processes and browser:
Set-Content -LiteralPath .\preview.stop -Value stop
```

The helpers use the already available Playwright Core tool at
`D:/Temp/USER/stemforge-pr7-pr8-review-20261121-d705e322/browser-tools/node_modules/playwright-core`
and installed Chrome; no application dependency was added. Inspect/remove the stop sentinel before restarting. Local fixture state resets when the helper restarts; the preview toolbar can also reset mixes.

Actual local automated evidence: **226 tests passed**, including **10** new deferred-delete tests, not 226 plus 10. Lint completed with the same three baseline warnings in useMixer, TrackDetailPage and ListeningColumns; build passed. Dependency versions and lockfile are unchanged. npm ci reported four existing high advisories; dependency triage is outside this UI prototype.

**10 controlled Chrome groups passed** (Chrome 159.0.8154.58). These probes are reported separately in `browser.local.json`, next to the helpers. They cover clipboard rejection, save retry intent, cancelled preparation, two actual local attachment saves with matching SHA-256, expiry/logout, Undo/focus/countdown, last-page correction, obsolete sessions, Follow, responsive layouts and reduced motion. This is simulated API/browser evidence, not Production or real Follow acceptance. The local WAV is a technical fixture; no claim of direct subjective listening is made.

Raw logs/screenshots/reports stay outside Git. There has been no commit, push, merge or deployment for this prototype. The overall Track/Stem contract remains Draft.


## Release preparation (December 15, 2026)

Nguyen approved applying the working button patterns to the web. Four patterns
are functional against the existing APIs; Follow remains gated out of Production.
The earlier 226-test prototype checkpoint above is historical. The release
source also adds monthly Charts UI selection, explicit days in every chart
request, pagination reset and period-response validation. Its actual automated
result is **228 tests**, with the same three lint warnings and a passing build.
No application dependencies or lockfile changed. Monthly backend verification is
separate and is documented in its Listening insights checkpoint. Raw prototype
and release probes stay outside Git; Production smoke is a later layer.

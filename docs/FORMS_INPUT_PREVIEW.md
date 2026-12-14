# Forms and input preview

Status: local prototype for review; not deployed. Overall integration contract
remains Draft. No backend API, schema, upload queue or mixer-engine changes.

## Evaluated revision and design

Branch `ui/forms-input-preview`, based on `origin/dev`
`b44251bbe565aa39935f339f98a0f47f147665b4`. React 19, Vite 8, Tailwind 4,
existing theme variables. Adapted from user-supplied Lucian UX/UI Prompts
#434, #467, #244, #264 and #350; inline MIT attribution is retained.

| Element | Integration | Behavior |
| --- | --- | --- |
| Input states #434 | Existing shared TextField; Register/Login/Profile/Track/Mix forms | Focus ring, blur/800ms idle format feedback after interaction, error hint, valid check; parent/server errors stay authoritative |
| Character limit #467 | Profile, mix names and Track metadata | Existing UTF-16/trim budgets; warning at 20% remaining, exact limit valid, overflow preserved and save blocked; multiline overflow highlighted |
| Error summary #244 | Register/Login, Profile, Upload, Edit Track | Invalid submit focuses first field; summary buttons scroll/focus without route navigation; correcting fields never auto-submits |
| Email assistance #264 | Explicitly enabled development preview only | Domain chips, optional known-typo suggestion; no automatic replacement, custom domains accepted, no email API |
| Public/Private lock #350 | Upload and Edit Track | Animated draft boolean, Space/Enter support, reduced-motion final pose; saved only by Create/Save, isDownloadable independent |

Bio is optional, max 280; display name optional, max 80; mix title required,
max 100. Track title max 100, description max 1000. Existing Upload stem-name
limit 40 and Edit Track limit 100 are retained, not silently harmonized here.
Counters follow each caller's existing trimming rules. Supplementary emoji use
two UTF-16 units; the overflow highlight never splits a surrogate pair.

Register still requires an ASCII username and a password under existing rules.
It does not add an email field or simulate Google verification. A green check
means local format validity, not username availability or server confirmation.
Existing session epochs, cancellation, upload idempotency recovery and mix
recovery remain in place. Other TextField callers inherit the visual treatment
without new local validators unless explicitly supplied.

## Reproduction

Use Node 24 and the lockfile:

```powershell
npm ci
npm run lint
npm run build
npm run test:forms
node --test --test-reporter=spec tests/*.test.js
```

Normal application startup uses the existing API setting. To inspect only the
reserved email component locally:

```powershell
$env:VITE_FORMS_PREVIEW = '1'
npm run dev -- --host localhost
# Open /#/forms-preview; no email is submitted anywhere.
```

The development preview route and component are excluded from a normal production
build. Temporary provider/browser tooling stays outside the repository; the
provided local handoff runner starts an in-memory HTTP provider and Chrome.
Its toolbar switches a dummy preview account, with no production credentials.
Registration, profile saves, Track publishing and mix saves in that runner are
simulations in RAM, not proof of backend or production behavior.

## Actual verification

Windows, Node 24.15.0, Chrome 159.0.8154.58. `npm ci` passed with unchanged
existing dependency warnings. 242 explicit automated frontend tests passed,
including 14 new form-feedback tests. Focused tests are included in that total,
not added to it. Lint passed with three existing warnings in useMixer,
TrackDetailPage and ListeningColumns. Build passed.

12 separate controlled Chrome groups passed: register summary/focus/no automatic
submit; duplicate username correction and single pending request; stale register
response after route change; Bio 224/280/281 and emoji/clear; display name and
HTTPS avatar errors; obsolete profile-save session; draft visibility and minimal
PATCH; metadata errors and title overflow; local upload/publish payload and
idempotency header; Save/Rename mix limits and mixer Play/Pause; email keyboard
suggestions/custom domains; light/dark/seasonal at 320/360/390/1440px and reduced
motion. No pageerror was observed in the probe page. These probes are separate
from repository automated-test counts.

Limitations: mock provider, synthetic audio, no real account registration,
Cloudinary/Atlas/Render/Vercel interaction or external service writes. No real
IME/assistive-technology assessment or overall accessibility certification.
Production verification and user approval remain pending. Existing worktrees,
lockfile/dependencies and staging are preserved.

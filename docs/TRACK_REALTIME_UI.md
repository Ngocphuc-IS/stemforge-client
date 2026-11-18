# Track realtime frontend integration (Draft)

This implements the current backend MVP protocol, not a new API or an approved
group contract. Authoritative backend reference:
[REALTIME_EVENTS.md](https://github.com/nguyenntkpvnm21/stemforge-server/blob/main/docs/REALTIME_EVENTS.md).
Track/Stem and event contracts remain Draft.

## Connection and UI

`useTrackRoom` uses the same `VITE_API_BASE_URL` as REST and the default
`/socket.io` path/transports. Each enabled Detail owns one Socket.IO connection.
Guest omits `auth.token`; a signed-in account sends its current access token in
Socket.IO auth, never in a URL or audio/CDN request. Public rooms allow guests;
private rooms allow only their owner. Invalid/expired auth is not silently
retried as a guest socket. REST remains responsible for ending the app session.

Detail displays connection status, room connection count and live `likesCount`.
Separate tabs count separately; Play/Pause does not change room membership.
`like:updated` cannot set a heart. Like/Unlike stay REST, and authenticated Detail
refreshes `likedByMe` from REST after snapshots/Like events. Refreshes are debounced,
abortable, account/operation-fenced and paused during the local Like mutation.
They do not reload audio or overwrite a newer realtime counter.

When sockets are unavailable, hide the live presence count and retain the last
known Like count while REST/mixer remain usable. Reconnect refreshes the snapshot.
Network/5xx failures do not manufacture membership or clear a valid REST session.

## Existing events consumed

| Direction/event | Payload or successful ACK data |
| --- | --- |
| Client `track:join` | Exactly `{ trackId }`; ACK `{ ok: true, data: { trackId, listenersCount, likesCount, epoch, listenersSeq, likesSeq } }` |
| Client `track:leave` | Exactly `{ trackId }` plus ACK callback; ACK includes `{ trackId, left }` |
| Server `listeners:count` | `{ trackId, count, epoch, seq }` |
| Server `like:updated` | `{ trackId, likesCount, epoch, seq }`; no `likedByMe` |
| Server `track:unavailable` | `{ trackId, code: "NOT_FOUND" }` |
| Server `auth:expired` | `{ code: "UNAUTHENTICATED" }` |

Failed ACKs use `{ ok: false, error: { code, message } }`. Join errors branch on
code. NOT_FOUND removes the protected view/audio; UNAUTHENTICATED ends that socket
and asks REST to reconcile the session. Other errors/ACK timeouts show an offline
or error state, with at most three join attempts per failed retry cycle (one-second
spacing); manual reconnect begins a new cycle. Socket.IO transport reconnect uses
one-to-ten-second backoff. No global REST retry or mixer reset is added.

## Ordering and lifecycle

- Every connect explicitly joins. A successful snapshot establishes epoch and
  independent sequence baselines. Events received before ACK are buffered (128
  maximum), filtered to the snapshot epoch, sorted and applied above its baselines.
- Duplicate/older sequence values and unrelated Tracks are ignored. Older
  same-epoch ACKs never regress counters. A gap, unexpected epoch or overflow
  requests a fresh snapshot instead of inventing missing data.
- Join generations, active/terminal flags and session/Track-specific controllers
  reject ACKs from obsolete requests, connections, routes and accounts. Account
  epoch changes remount personalized pages and dispose their old room/controllers.
- ACK timeout does not prove that join failed. Rejoin obtains the current snapshot;
  duplicate joins do not add another connection. Best-effort leave supplies the
  required ACK callback, then disconnect performs final cleanup.
- Cleanup cancels retry/debounce timers, removes handlers, aborts membership reads
  and invalidates pending callbacks. Errors while connecting/leaving stay inside
  realtime and cannot interrupt React cleanup or the REST/mixer flow.
- `track:unavailable` aborts pending Detail/membership reads and calls the existing
  `engine.load([])` to cancel downloads/stop playback, without modifying the engine.
  Private auth expiry hides the protected view immediately. Public auth expiry
  requests REST confirmation; rejected tokens follow the existing guest flow.

Epoch/seq are not durable delivery, replay or an exactly-once mechanism. The MVP
assumes one backend process/instance. It does not introduce new events, Redis,
playback heartbeats, background polling or mandatory 30-second resync.

## Verification scope

Base: frontend `dev` 5f23b90eadb99df6d97fad35476677a308b0439e (PR #6 merged).
Automated: `npm.cmd run test:realtime` contains 28 explicit cases: controller
ordering/recovery/teardown and real Socket.IO loopback with fixture auth/rooms.
No real MongoDB/Cloudinary is used by these tests. Run lint/build separately.

Independent browser verification uses local mock REST/Socket.IO fixtures for
account/route changes, stale 200/401/404 and Like responses, public/private expiry,
unavailable during pending audio and membership reads, and socket outage fallback.
Those probes are separate from the automated test count. On November 18, 2026
(Asia/Saigon), 7/7 isolated browser integration checks and 10/10 controlled React
race checks passed on Windows / Node 24.15.0 / Chrome 157.0.8103.51. Lint/build
passed; lint retains 10 existing warnings in useMixer/useTracks/TrackDetailPage.

Live two-tab smoke from `http://localhost:5173` to Render passed 7/7 groups using
public demo `6adce3bb3952132ce5a50f15`, Chrome default transports and no API mocks:
real REST/detail/four stems, presence 1 -> 2, mixer Play/Pause/Seek/mute/solo,
leave/rejoin, reload snapshot, tab-close decrement, and unchanged demo JSON.
No REST mutation, account/Track creation or Cloudinary write occurred. All browser
contexts/sockets were closed. StrictMode/route cleanup produced expected aborted
GETs; no uncaught page errors or other network failures were observed. An initial
probe assumed a background tab's animation frame would update after 1.2 seconds;
it was corrected to foreground the tab and wait for progress, without changing
mixer code. That initial probe is not counted as a passed smoke run.

Live scope is guest/public, presence, read-only Like state and audio. Auth expiry,
owner/private access, changed Like broadcasts, packet/ACK races and transport
reconnect remain isolated-test evidence, not production claims. No Vercel feature
deployment, Ubuntu/CI run, multi-instance or durable-delivery claim is made.

The original UploadPage/uploadApi/useUploadQueue, API helper, App routing and mixer
modules have no feature diff against the base. No Render configuration change is
included. A future feature preview needs its exact origin allowlisted by the user.

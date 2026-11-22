# StemForge client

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

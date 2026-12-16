# Checkpoint-2 apply report — mungil-web

Source ZIP: `Mungil-Ecosystem-Library-Merged-Updated-Dependency-Build-Checkpoint-2.zip`  
(~30 MB compressed, ~8845 files, ~111 MB uncompressed)

## Applied to this repo (lean web track)

| Path | Source | Notes |
|------|--------|-------|
| `server.mjs` | apps/web/server.mjs (adapted) | Path containment, kernel map, `/api/health` |
| `packages/shared-kernel/**` | packages/shared-kernel | Full contracts, event-bus, job-state, orchestrator |
| `docs/DEVICE-PROFILE.md` | docs/DEVICE-PROFILE.md | Itel A70 profile |
| Live shell (`index.html`, `app.js`, `game-gen.js`, PWA) | **kept** | Already maximized; not overwritten by older catalog shell |

## Explicitly excluded (by design)

| Path | Reason |
|------|--------|
| `packages/qengine/**` (~8551 files, Godot C++) | Server/dev only; never ship to client or this lean web repo |
| `packages/creative-studio/**` | Heavy React studio; belongs to MungilEngine host |
| `packages/open-generative-web/**` | Next.js routes; not mobile-first static shell |
| `packages/desktop-runtime/**` | Electron/desktop |
| `docs/library-reference/*.webp` | Binary screenshots; size |
| Checkpoint `apps/web/app.js` | Older module catalog without Game Generator live path |

## Client payload policy

- Browser shell continues to import **only** `./shared-kernel/index.mjs` → event-bus (thin).
- Full kernel under `packages/shared-kernel` is for Node tests, server tooling, and future progressive import.
- Pages deploy still ships static `_site` without packages/qengine.

## Live site

https://bowoheru37-crypto.github.io/mungil-web/

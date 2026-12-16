# Mungil Web

**Mobile-first game generator & interactive studio** optimized for low-entry Android devices (Itel A70 class and similar).

This repository is the focused **web development track** of the Mungil Engine vision. It prioritizes:

- Extremely small payload and fast first paint on weak hardware
- Quality tiers (Low default → Medium → High)
- Progressive enhancement (Canvas 2D → WebGL → future layers)
- PWA / offline-capable shell
- Zero unnecessary frameworks in the critical path
- Clear separation from the full Android + heavy engine surface

Related: [MungilEngine](https://github.com/bowoheru37-crypto/MungilEngine) (full multi-platform host).

## Principles

1. **Low-entry first** — must run well on devices with limited RAM/CPU/GPU.
2. **Measure everything** — load time, memory, FPS, thermal, battery.
3. **No bloat** — ruthlessly remove dead code, large assets, and unneeded deps.
4. **Progressive** — ship a usable Low-tier experience, then layer capability.
5. **Contracts over magic** — clear interfaces between shell, runtime, generator, and optional AI.

## Current focus

- Lightweight vanilla / minimal-dependency shell
- Canvas2D game generator prototype (`game-gen`)
- Quality-tier system and device profiling hooks
- PWA + service worker for offline shell
- Path toward integration with the broader Mungil / QEngine contracts

## Quick start (local)

```bash
# Serve the mobile shell
node server.mjs
# open http://localhost:4177
```

## GitHub Pages

Deploy otomatis via Actions (`.github/workflows/pages.yml`).

1. Aktifkan **Settings → Pages → Source = GitHub Actions**.
2. Lihat panduan secret & variable: [docs/GITHUB-PAGES-AND-SECRETS.md](docs/GITHUB-PAGES-AND-SECRETS.md).
3. Setelah workflow hijau, site: **https://bowoheru37-crypto.github.io/mungil-web/**

Secrets hanya nama yang dipasang di workflow; **value diisi oleh Anda** di Settings.

## Status

Early focused web track. Not a full production claim. Development continues iteratively with mobile constraints as the highest priority.

---
Mungil tetap *mungil*: kecil, cepat, stabil di perangkat lemah dulu.

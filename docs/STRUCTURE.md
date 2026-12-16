# Structure & Roadmap — mungil-web

## Goal
Focused web development repository for the Mungil Engine vision, optimized for **low-entry Android devices (Itel A70 class)**.

## Current layout

```
mungil-web/
├── README.md
├── package.json          # minimal, zero runtime deps for shell
├── index.html            # PWA shell entry
├── manifest.webmanifest
├── server.mjs            # static + security headers + /api/health
├── styles.css            # (to be pushed / expanded)
├── app.js                # shell logic (to be expanded)
├── game-gen.js           # Canvas2D generator (Low tier default)
├── sw.js                 # service worker
└── docs/
    └── STRUCTURE.md
```

## Principles (non-negotiable)

1. Mobile-first & extreme lightweight
2. Quality tiers: Low (default) / Medium / High
3. Progressive enhancement only
4. No Godot / heavy native sources in client payload
5. Measure before claiming performance

## Next development steps

1. Complete shell assets (styles.css, app.js, game-gen.js, icons, shared-kernel)
2. Integrate game-gen into Engine view (prompt → playable Canvas2D)
3. Device profile + automatic Low mode for ≤4 GB RAM / low concurrency
4. Code-splitting / lazy load for heavier panels
5. Contract alignment with MungilEngine (canonical fixtures)
6. CI for web matrix (lint, size budget, lighthouse-style checks)
7. Optional: Vercel / static deploy of the shell

## Relation to MungilEngine

- [MungilEngine](https://github.com/bowoheru37-crypto/MungilEngine) remains the full multi-platform host (Android + fuller web studio).
- This repo is the **lean web track** so low-end development and iteration stay fast and unblocked by heavy dependencies.

Keep the shell under ~100 KB initial payload whenever possible.

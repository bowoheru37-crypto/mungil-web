# Structure — mungil-web (maximized shell)

## Live capabilities (v0.1 shell)

| Area | Status |
|------|--------|
| PWA shell + offline SW | Live |
| Game Generator (Canvas2D) | **Live** — prompt → playable |
| Quality tiers low/medium/high | Live |
| Auto LITE mode (≤4GB / low cores) | Live |
| Theme dark/light | Live |
| Module catalog + search | Live |
| Settings | Live |
| Creative / Agents / Workflow / full QEngine UI | Roadmap (kontrak bertahap) |

## Files

```
index.html           PWA entry
styles.css           system fonts, safe-area, LITE, responsive
app.js               shell + Game Generator integration
game-gen.js          zero-dep Canvas2D runtime
sw.js                offline shell cache
manifest.webmanifest
icon.svg
shared-kernel/       event-bus only (bounded)
server.mjs           local static + security headers
.github/workflows/pages.yml
docs/
```

## Payload target

Initial text assets ≈ 50 KB (excluding optional PNG icons). No React/Three in critical path.

## Next

1. Enable Pages (Settings → Source = GitHub Actions)
2. Measure on Itel A70
3. Contract bridge to MungilEngine playables
4. Optional PNG icons if SVG insufficient on some WebViews

# Mobile and low-entry device profile

## Target

Primary constrained-device target: Android smartphone **itel A70**. Exact RAM variant, Android build, browser/WebView version, available storage, thermal state, and GPU capabilities must be captured on the physical device before device-specific performance claims are made.

## Implemented conservative defaults (mungil-web)

- Vanilla JS/CSS shell; no React, Three.js, Firebase, or AI SDK in the initial shell payload.
- No remote font imports or CDN dependencies in the shell.
- PWA metadata and service worker cache only the small static shell; API routes are network-only.
- Automatic low-power hint when `navigator.deviceMemory <= 4` or `navigator.hardwareConcurrency <= 4`, with a user override in Settings.
- Low-power mode disables nonessential transitions, animations, backdrop blur, and hover transforms.
- Responsive one-column module cards at narrow widths, safe-area padding, and touch-oriented controls.
- Quality tier **Low** default for Game Generator (30 FPS target, DPR 1.0).
- Godot / qengine source files are **not** shipped in this repository or the shell cache.

## Verification protocol (not yet measured on physical hardware)

1. Record exact device model/RAM/Android build, browser/WebView, battery state, and thermal state.
2. Measure cold/warm shell start, transfer bytes, JS execution, input-to-paint latency, scroll frame pacing, memory, and offline reload.
3. Run Game Generator soak; measure frame-time, thermal throttling.
4. Run a 30-minute soak and record crashes, ANRs, leaks, storage growth.
5. Compare baseline and changes on the same build and device. Keep unmeasured targets labelled `NEEDS VERIFICATION`.

No zero-lag, zero-OOM, battery-life, or itel A70 certification claim is made by this repository update.

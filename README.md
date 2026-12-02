# Fibonacci

**A study of emergent geometry.**

Independent interactive mathematical showcase by DEVIANCE DESIGN, built with the shared DEVIANCE / ATELIER Solo UI. Six procedural artifacts reveal how a simple recurrence becomes spatial structure.

## Try it

Open on [GitHub Pages](https://deviancevxxxxm.github.io/fibonacci/)

## Run locally

```sh
python setup_assets.py
python -m http.server 8000
```

Open <http://localhost:8000/>. No build step, backend or API key is required. The setup script downloads the original ATELIER resources and Three.js r170 into `assets/`. To reuse a local Prism checkout, pass `--prism /path/to/prism_template`. Internet access is required for uncached assets. CDN loading and a reduced Canvas fallback are also supported.

## Chapters

| Chapter | Field |
| --- | --- |
| 01 — Genesis | Discrete Fibonacci recurrence |
| 02 — Proportion | Fibonacci square tiling and quarter-circle arcs |
| 03 — Convergence | Golden logarithmic spiral |
| 04 — Emergence | Golden-angle phyllotaxis |
| 05 — Dimension | Fibonacci spherical lattice |
| 06 — Infinity | Recursive 5:8 toroidal paths (artistic interpretation) |

Continuum connects the fields through reversible, choreographed morphs. Mathematical endpoints are distinct from artistic intermediate states. The quarter-circle Fibonacci spiral is not the exact golden logarithmic spiral.

## Interaction

- Drag to deform; release to generate elastic waves. Right-drag or Shift-drag to orbit; scroll to zoom. Fit restores safe framing. Deliberate manual zoom above 1× can crop the artifact.
- **Form:** sampling, growth, angle, relief, perturbation, elastic interaction and mathematical X-ray.
- **Visual:** Points, Lattice, Signal, Veil and Constellation; topology, spectrum, glow and afterimage.
- **Field research:** Flow, Parastichy, Traces and Hybrid. Parastichy is available in Emergence and Dimension only. Hybrid retains other layers in the remaining chapters. Auto preserves the normal manual view and applies directed effects during cinematic playback.
- **Adaptive detail:** optional density tiers, up to 6,765 samples. Eco retains base density. Density changes briefly fade the field before rebuilding it.

### Keyboard

| Key | Action |
| --- | --- |
| 1–6 / ← → | Select chapter |
| Space | Pause / resume |
| H | Hide / restore UI |
| C | Cinematic sequence |
| X | Mathematical X-ray |
| P | Capture PNG |
| F | Fullscreen |
| R | Reset |

## Structure

```text
index.html          Application shell
assets/             Shared UI (after setup) and project-specific styles
src/math.js         Mathematical fields and construction guides
src/motion.js       Morphs and elastic interaction
src/artifact.js     Topology, visual modes and cinematic cues
src/research.js     Flow, spiral families, traces and detail tiers
src/camera.js       Camera controller state
src/render.js       Rendering and projection
src/layout.js       Scene-safe UI layout
src/main.js         Application state and controls
tests/              Node regression tests
setup_assets.py     Local asset preparation
```

## Design & deployment

The [Prism Studio template](https://github.com/DEViANCEVxXXxM/prism_template) supplies the reusable ATELIER Solo shell. Fibonacci retains its typography, panels, controls and branding with chapter-specific accents. Project-only overrides isolate chapter dock placement from upstream positioning. The shared CSS and JavaScript are not modified.

For GitHub Pages, publish this directory as the Pages source. Include the downloaded assets for reliable deployment. This is a standalone project, without a scene picker or project-to-project navigation.

## Verification

```sh
npm test
```

Node.js 18 or later. Tests cover mathematics, morph endpoints, elastic recovery, camera ownership, topology, layout calculations, research layers, camera fitting and density transitions. Release checks: 24/24 Node tests; Chromium Canvas smoke test, including five viewport sizes (1786, 1440, 1280, 1024 and 390 CSS px wide), simulated upstream inline positioning, camera controls and adaptive detail. Original ATELIER assets and WebGL rendering require a final check on the target browser. The offline Canvas renderer and baseline UI are not exact visual substitutes for WebGL and the upstream UI.

## Credits

DEVIANCE DESIGN / ATELIER Solo · [Prism Studio](https://github.com/DEViANCEVxXXxM/prism_template) · [Three.js](https://threejs.org/) (r170).

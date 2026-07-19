# Dogeometry — Low-poly Shiba Inu 3D Viewer

Interactive 3D viewer for a low-poly Shiba Inu model, built with Three.js. No build step — pure HTML + CSS + JS served as a static site.

**[View live](https://mirwox.github.io/dogeometry)** (coming soon)

## Features

- 🐕 Interactive 3D viewer with orbit controls (rotate, pan, zoom)
- 🔄 Auto-rotate when idle
- 📊 Model statistics overlay (triangles, vertices, materials, dimensions)
- 🌙 Dark theme with polished UI
- 📥 Download GLB button
- 📱 Responsive — works on desktop and mobile
- ♿ Keyboard accessible, respects `prefers-reduced-motion`

## Usage

Just serve the folder with any static file server:

```bash
# Python
python3 -m http.server -d ~/src/web/dogeometry 8000

# Node
npx serve ~/src/web/dogeometry
```

Then open `http://localhost:8000` in a browser.

## Model stats

| Metric | Value |
|---|---|
| Triangles | 3,098 |
| Vertices | 9,294 |
| Materials | 8 |
| Dimensions | 0.72 × 1.75 × 1.98 m |
| Format | glTF Binary (GLB) |
| Validity | ✅ Zero errors, zero warnings (Khronos validator) |

## Tech

- [Three.js](https://threejs.org/) (CDN, r166)
- OrbitControls, GLTFLoader
- No bundler, no build step

## Credits

Model generated procedurally by Codex CLI. Viewer built by Codex CLI.

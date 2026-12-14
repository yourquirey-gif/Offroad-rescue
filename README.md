# OFFROAD RESCUE

A realistic 3D off-road driving and rescue simulator for desktop and mobile browsers.

## Project status

- Planning: complete
- Phase 1 — 3D Foundation: scaffold started
- Gameplay systems: not started

## Technology

- Babylon.js
- JavaScript ES modules
- Vite
- HTML5 and CSS
- WebGL 2 baseline, with optional WebGPU support where available

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`. Upload the complete contents of that folder to CrazyGames; do not upload only `index.html`.

## Phase 1 scope

- Responsive Babylon.js canvas
- Initial 3D environment
- Lighting and PBR materials
- Third-person orbit/follow camera foundation
- Placeholder 4x4 vehicle model
- Loading and initialization states

No vehicle physics, rescue missions, or CrazyGames monetization are implemented yet.


## Deployment

Production builds are deployed to GitHub Pages through the `Deploy OFFROAD RESCUE to GitHub Pages` workflow.

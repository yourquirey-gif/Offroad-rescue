# Phase 1 — 3D Foundation Checklist

**Status:** Gate passed — user confirmed the 3D valley and placeholder 4x4 render on desktop and mobile without a blank/crashed scene  
**Implementation branch:** main  
**Current scope:** Browser shell, Babylon.js scene, procedural Pinewood Valley blockout and placeholder Trail Scout vehicle.

## Implemented in repository

- [x] HTML5 entry point at `index.html`
- [x] Vite project configuration and production output directory
- [x] Babylon.js dependency
- [x] Responsive full-screen game canvas
- [x] Initial scene and camera controls
- [x] Procedural valley ground mesh with a flatter central road corridor
- [x] Dirt road blockout
- [x] PBR material definitions for soil, road, rock, foliage, vehicle paint, rubber, metal and glass
- [x] Hemispheric fill light and directional sunlight
- [x] Initial shadow generator
- [x] Atmospheric fog
- [x] Procedural tree and rock blockout meshes
- [x] Placeholder 4x4 rescue vehicle assembled from primitive meshes
- [x] Loading status UI and initialization error panel
- [x] GitHub Actions production-build workflow definition
- [x] Babylon.js v8 WebGL capability check (removed unsupported `Engine.IsSupported()` call)
- [x] Latest production build workflow completed successfully
- [x] GitHub Pages deployment workflow completed successfully

## Not implemented yet

- [ ] Drivable vehicle controller
- [ ] Havok physics initialization and wheel/suspension simulation
- [ ] Terrain surface grip and wheel-ground contact
- [ ] First-person cockpit camera
- [ ] Real vehicle, terrain, vegetation and character GLB assets
- [ ] Rescue interaction or mission objectives
- [ ] Audio
- [ ] Save/progression systems
- [ ] CrazyGames SDK

## Acceptance tests — must be performed before Phase 1 is marked complete

### Desktop
- [x] Chrome: scene loads and displays valley + 4x4 (user-confirmed; full console sweep remains)
- [ ] Camera orbit and zoom work
- [ ] Canvas resizes correctly
- [ ] No visible missing assets or shader failures
- [ ] Production build completes
- [ ] Production preview loads from the generated `dist/` folder

### Mobile
- [x] Mobile: scene loads and displays valley + 4x4 (user-confirmed; touch/performance checks remain)
- [ ] Landscape viewport fills the screen
- [ ] Touch camera interaction works
- [ ] No horizontal/vertical page scrolling
- [ ] Frame rate and device heat are acceptable on a representative mid-range device

### Quality
- [ ] At least one independent tester reviews the scene
- [ ] Visual issues and performance issues are recorded
- [x] No blank/crashed scene reported on desktop or mobile

## Current verification status

Latest Build verification run completed successfully and latest GitHub Pages deployment run completed successfully after the WebGL compatibility fix. The deployed page URL is https://yourquirey-gif.github.io/Offroad-rescue/. Automated build/deploy success does not prove the 3D scene renders correctly on the user's device. Desktop and mobile browser runtime tests still need to be performed.

**Phase 1 gate passed for the 3D foundation scope.** Remaining camera, performance and independent-review items are tracked for later QA.

## Asset strategy

The current scene uses procedural primitive meshes only as a temporary blockout. Before the visual-quality milestone, replace or supplement them with:
- A properly licensed, optimized 4x4 rescue vehicle model in GLB format.
- A coherent Pinewood Valley environment kit.
- PBR texture sets with appropriate resolution and compression.
- Realistic foliage and rock assets with LOD variants.
- A cockpit/interior asset for first-person camera work.

Record the source, author, license, attribution requirements and modifications for every external asset.

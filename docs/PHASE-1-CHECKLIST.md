# Phase 1 — 3D Foundation Checklist

**Status:** In progress  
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
- [ ] Chrome: scene loads without console errors
- [ ] Camera orbit and zoom work
- [ ] Canvas resizes correctly
- [ ] No visible missing assets or shader failures
- [ ] Production build completes
- [ ] Production preview loads from the generated `dist/` folder

### Mobile
- [ ] Mobile Chrome: scene loads without console errors
- [ ] Landscape viewport fills the screen
- [ ] Touch camera interaction works
- [ ] No horizontal/vertical page scrolling
- [ ] Frame rate and device heat are acceptable on a representative mid-range device

### Quality
- [ ] At least one independent tester reviews the scene
- [ ] Visual issues and performance issues are recorded
- [ ] All major bugs are fixed and retested

## Current verification status

The repository files have been committed. The GitHub Actions workflow file has been added, but no workflow run has been observed yet. Desktop and mobile browser tests have not been performed from this development session.

**Do not mark Phase 1 complete until the acceptance tests above are actually performed.**

## Asset strategy

The current scene uses procedural primitive meshes only as a temporary blockout. Before the visual-quality milestone, replace or supplement them with:
- A properly licensed, optimized 4x4 rescue vehicle model in GLB format.
- A coherent Pinewood Valley environment kit.
- PBR texture sets with appropriate resolution and compression.
- Realistic foliage and rock assets with LOD variants.
- A cockpit/interior asset for first-person camera work.

Record the source, author, license, attribution requirements and modifications for every external asset.

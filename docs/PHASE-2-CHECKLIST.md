# Phase 2 — Vehicle Controller

**Status:** Initial driving input prototype committed; not complete and not QA-approved.

## Current implementation
- Keyboard input: W / Up = throttle, S / Down / Space = brake and reverse, A / Left = steer left, D / Right = steer right.
- Mobile touch controls: left, right, brake and gas buttons.
- Speed readout in km/h and Drive / Reverse / Neutral indicator.
- Basic acceleration, braking, steering response, coasting and wheel spin.
- Vehicle follows the procedural terrain height.
- Controller is isolated in `src/vehicle-controller.js`.

## Important limitation
This is an early arcade/kinematic movement prototype. It is **not** the final realistic vehicle simulation: it does not yet use Havok rigid-body chassis dynamics, suspension raycasts, tire friction, wheel-ground contact, terrain grip, or obstacle collision response. Do not describe it as realistic physics or mark Phase 2 complete.

## Remaining implementation
- [ ] Integrate Babylon Physics V2 with locally bundled Havok WASM; provide a safe fallback for unsupported browsers.
- [ ] Add chassis rigid body and stable ground/obstacle collision shapes.
- [ ] Implement four-wheel suspension and ground contact.
- [ ] Add tire traction, steering geometry, braking, reverse and handbrake tuning.
- [ ] Add terrain-dependent grip and vehicle body roll/pitch.
- [ ] Add first-person cockpit camera after third-person driving is stable.
- [ ] Verify keyboard controls on desktop and touch controls on mobile.
- [ ] Fix all major issues and verify production build/deployment.

## Acceptance gate
Do not pass Phase 2 until the driving feature is implemented, tested on desktop and mobile, and has no major bugs.

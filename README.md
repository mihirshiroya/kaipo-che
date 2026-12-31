# પેંચ • Pench

A single-player Uttarayan kite fighting game for WebGL 2 browsers. Gujarati is the default. Choose EN on the home screen to switch. Coins, equipment, stars and settings are stored locally for each browser and origin.

## Run

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For offline play, run `npm run build` and serve the contents of dist at the site root over HTTPS or use `npm run preview` locally. Complete one online load before disconnecting. Tilt and speech support vary by browser. The cheer uses a system Gujarati voice when available.

## Play

Select a level and launch in landscape. Use the arrows, drag or enable tilt. C or ◎ recentres. In Classic mode release to spin, then tighten to follow your heading. Hold Space or swipe down to pull, D to pay out. Touch controls support simultaneous steering and reel input. Watch tension and avoid sustained pulls. When strings touch, reel to abrade the other line. Level 3 requires a release finish. The coin shop trades weight, sharpness and durability.

## Validation

- `npm test` runs fixed-step flight, wear, depth, cut and campaign simulations. The campaign tests use an automated controller with immediate reactions and exercise physics conditions independently from the UI.
- `npm run build` checks types and generates a versioned service worker.
- With the production preview running on port 4173, `node check.mjs` uses /usr/bin/chromium to check launch and offline restart.

The simulation uses tuned gameplay coefficients, a 120 Hz timestep, 32 line segments and a 1.2 world-unit contact tolerance. Physical phone sensor latency, frame rate, native language review and human difficulty testing remain open. Art is procedural and levels share a skyline. There are no recorded festival voices or multiplayer services.

Hold Q / E or the two curved arrows to spin counterclockwise / clockwise. A turn trades lift for rotation. Assisted steering finds the nearest upright heading after release. The wind gauge reports current conditions. Watch for a bird warning before its predicted crossing on level 7.

Press V or tap the camera magnification to cycle from the rooftop to a chase camera and a continuous 360° orbit around the kite. Escape pauses. The rotating view is intended for watching your kite, so switch to the rooftop for lining up a duel.

## Arcade

Choose the sky (day, sunset or lantern night) and wind (gentle, crosswind or gusts) separately. Arcade results do not unlock campaign stages.

- Free flight has no timer. Pause and finish to see your peak altitude and completed spins.
- Ring rush lasts 60 seconds. Aim the kite at each gold ring and use the distance indicator to judge depth. Start near 36 m of line. Each ring earns five coins up to 100 per run.
- Quick duel ends on the first cut. A win earns 25 coins.

Run `node arcade-check.mjs` with the production preview running to exercise the arcade modes.

[Expanded game design and physics specification](docs/Pench_Ultimate_Expanded_Game_Features_and_Physics_Spec.pdf) · 27 sections. This document describes the roadmap, including future scope.

Choose Play → Flight school for eight individual guided drills. Training uses assisted steering, includes touch controls and saves checkmarks separately. Choose Arcade → Quick duel to pick a rival. All eight opponents operate the same virtual control inputs as the player.

Tap Replay after a match to review the last eight seconds. Drag the scrubber or toggle half speed. The replay uses local in-memory snapshots and never awards coins. Expand Match details to inspect peak tension, remaining line, timing, technique and recent contact events. The arcade screen also shows career results.

Settings include a mirrored reel layout, tap-to-toggle versus hold, vibration, reduced camera motion, steering sensitivity, tilt dead zone, smoothing and stabilised response. Reduced motion disables orbit and automatic cut zoom. A standard gamepad can steer with the left stick, pull/release with RT/LT and spin with RB/LB. Browser input permissions vary.

Flags and the +2 s cue anticipate changing air. Rooftop shelter, thermals and lee turbulence modify wind locally. Rubbing depends on crossing angle and relative sliding. Parallel lines moving together do not cut. A simultaneous wear cut reflies the point. Skip advances past the cut camera.

Arcade also offers Survival (keep the same kite, spool and accumulated wear across waves), Time attack (three cuts in 45 seconds with relaunches) and Daily (a 60-second ring goal with fixed equipment, wind, route and daylight based on UTC date). Personal records are stored only on this device.

Use `node arenas-check.mjs` with the production preview running for a graphics smoke test. This uses a clean, isolated Chromium context seeded with a completed older save so the test can reach the bridge, sailing boats, gardens, lanterns and boss court directly.

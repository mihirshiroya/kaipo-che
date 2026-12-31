# પેંચ • Pench

A single-player Uttarayan kite fighting game for WebGL 2 browsers. Gujarati is the default. Choose EN on the home screen to switch. Coins, equipment, stars and settings are stored locally for each browser and origin.

## Run

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For offline play, run `npm run build` and serve the contents of dist at the site root over HTTPS or use `npm run preview` locally. Complete one online load before disconnecting. Tilt and speech support vary by browser. The cheer uses a system Gujarati voice when available.

## Controls

| Action            | Desktop              | Touch                   |
| ----------------- | -------------------- | ----------------------- |
| Steer             | Left / Right or drag | Drag or calibrated tilt |
| Pull (kheench)    | Space                | Pull or downward swipe  |
| Pay out (dheel)   | D                    | Release                 |
| Spin left / right | Q / E                | Curved arrows           |
| Recenter          | C                    | ◎                       |
| Change camera     | V                    | 1× / 2× / 360°          |
| Pause or resume   | Escape               | Pause then Resume       |

Fly in landscape. A turn trades altitude for rotation. Assisted mode recovers upright when you release a spin. Classic mode spins on slack line and follows the nose when tightened. Stabilised steering softens small movements. A standard gamepad uses the left stick, RT/LT to reel and RB/LB to spin. Settings include left-handed layout, tap-to-toggle reeling, vibration, tilt dead zone, smoothing and reduced camera motion.

The wind gauge shows current speed and direction. Flags and the +2 s cue anticipate gusts. Shelter, thermals and downdrafts affect local airflow. Watch the tension meter during pulls. At contact, use bursts of pull or steady release to wear through the rival line. Level 3 requires a release finish. When both lines wear through together, the point restarts.

## Modes

- **Play → Flight school** offers eight guided drills with individual completion marks.
- **Play** opens ten campaign levels. Earn stars and coins, dodge obstacles and birds, then face Ustad.
- **Shop** previews six designs and offers kites and lines with different characteristics.
- **Arcade** lets you choose light and wind separately. Scores stay separate from the campaign.

| Arcade mode | Objective                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------- |
| Free flight | Practise without a timer. Pause and choose Finish to see your altitude and turns.             |
| Ring rush   | Collect gold rings in 60 seconds. Start with about 36 m of line.                              |
| Quick duel  | Choose one of eight opponents. The first cut wins.                                            |
| Survival    | Keep your kite, spool and line wear across successive waves.                                  |
| Time attack | Make three cuts in 45 seconds with relaunches.                                                |
| Daily       | Reach a ring target in 60 seconds. Equipment, weather, route and lighting depend on UTC date. |

Tap Replay after a match to review up to eight seconds from memory. Drag the scrubber or toggle half speed. Match details show peak tension, deployed line, techniques, contact events and timing.

## Validation

Use Node 24. Run `npm test` for deterministic physics and controller tests. Run `npm run build` for the type check, bundle and offline cache. Start `npm run preview` on port 4173 and run the following separately with Chromium at `/usr/bin/chromium`.

| Command                 | Coverage                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `node check.mjs`        | Gujarati home, English flight, offline restart                                     |
| `node flight-check.mjs` | Guided launch, keyboard spin, pause, replay and offline lesson persistence         |
| `node arcade-check.mjs` | Shop selection, control settings, six mode launches, camera and progress isolation |
| `node arenas-check.mjs` | Five late-game arenas with a completed legacy save in an isolated context          |

Flight uses a 120 Hz timestep, 32 line segments and a tuned 1.2 world-unit contact tolerance. Campaign simulations use a fast automated controller. Physical phone performance, tilt latency, gamepad hardware, human difficulty and native language review are outstanding. The game uses procedural art, synthesized effects and device speech. Online multiplayer is outside this build.

[Download the expanded specification](docs/Pench_Ultimate_Expanded_Game_Features_and_Physics_Spec.pdf) · 13 pages covering current mechanics and the longer-term roadmap.

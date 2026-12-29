# MP04 · Bhopal Auto Wala

The playable slice covers one curving 120 m market in Old Bhopal. The
player picks up a waving passenger, reads the meter, delivers them to
Moti Chowk and turns back for a second fare to Chai Bazaar. Cash, fuel
and time carry over between fares. The project lives in **lishav123/m04**.

[Run and drive](../README.md) · [Comparison viewer](../docs/qa/index.html) ·
[Pass 1 vs 5](../docs/qa/compare.jpg) · [Unpaused ride](../docs/qa/motion.mp4) ·
[Credits and licenses](../LICENSES.md)

## Five visual passes

| View | Image | Counts on the captured frame |
| --- | --- | ---: |
| Rear three-quarter at pickup | [Chase](../docs/qa/final/hero.png) | 98 draws · 565,222 triangles |
| Driver’s seat, two street mirrors and ₹21 meter | [Cockpit](../docs/qa/final/cockpit.png) | 101 draws · 660,909 triangles |
| Market and minaret | [Vista](../docs/qa/final/vista.png) | 95 draws · 574,194 triangles |
| Passenger beside the tea stall | [Wave](../docs/qa/final/wave.png) | 77 draws · 344,291 triangles |
| 29 km/h through the bend | [Corner](../docs/qa/final/turn.png) | 97 draws · 570,794 triangles |
| Additional 390 × 844 touch layout | [Mobile](../docs/qa/final/mobile.png) | 60 draws · 104,621 triangles |

The five 1280 × 720 frames use High in WebGL2. The touch frame uses
Performance. The [capture log](../docs/qa/final/run.json) and
[manifest](evidence.json) identify the last fixed set as `mp04-pass-5`.
The fifth set is from `b85a2ae`. Later testing uncovered a foot-lock
problem. The correction in `fb05570` changes some background strides and
turns. I kept the original fifth set within the five-pass limit. The
video, collision audits and release checks below include the correction.

### Visual scorecard out of 3

| Category | First | Final | Category | First | Final |
| --- | ---: | ---: | --- | ---: | ---: |
| Art direction | 2.5 | 2.9 | Materials / textures | 2.1 | 2.7 |
| Hero / player | 2.2 | 2.8 | Lighting / render | 2.1 | 2.6 |
| Obstacles / enemies | 2.2 | 2.4 | VFX / motion | 1.6 | 2.4 |
| Rewards / interactables | 1.8 | 2.7 | UI / HUD | 2.2 | 2.8 |
| World / environment | 2.4 | 2.8 | Performance evidence | 1.7 | 2.7 |

**Mean 2.08 → 2.68.** The graphics are stylized. The close-up hands, a
shared facial structure and hard shadow edges in Performance are the main
visual limits. Obstacles and motion remained under 2.5. The
[full five-pass scorecard](../docs/qa/README.md) gives the per-category
reasons, fixes, pixel metrics and resource budgets. The scores are an
artistic assessment. They do not certify console fidelity or device speed.

## Animated people and contact

Inspect the [Blender walk](../docs/proofs/walk.jpg),
[wave](../docs/proofs/wave.jpg) and [turntable](../docs/proofs/turntable.jpg).
The two character proofs show a bent knee and raised arm with continuous
clothing across the joints. No visible T-pose or torn joint appeared in the
reviewed poses or ride. A single rig supports six independent walkers, the
waving passenger and the driver. Each walker receives a seeded starting
phase, height, wardrobe and separate mixer, skeleton and material.

- **Rig.** The [model tests](../docs/qa/tests.txt) decoded 15 bones,
  11 skinned layers and 13,053 weighted vertices. They checked normalized
  weights and compatible near and far bind poses. The three clips last
  3 s for Idle, 1 s for Walk and 1.8 s for Wave. Near and far outfits
  have 12,994 and 2,735 triangles before hiding optional accessories.
- **Sidewalk.** The [20-second audit](../docs/qa/street.json) evaluated
  every dressed vertex on six walkers and the waiting rider, including
  those off camera. Across 1,200 ticks, 8,400 actor states and 91,102,800
  vertex samples it found **zero wall or prop intersections**. Minimum
  clearances were 0.232 m to the wall envelope and 0.125 m to obstacle
  boxes. The lowest sole on each person stayed 0.3 mm above the curb.
  These are sampled tests against the authored navigation bounds.
- **Foot motion.** Uncorrected Walk moved the stance ankle by at most
  0.114 mm per 1/120 s sample along the direction of travel. Walk speed
  in the game follows ground speed divided by the scaled stride
  length (1.24 m × height factor). A [broader test before the fix](../docs/qa/street-before.json)
  caught 32.52 mm of drift over a slow stance and up to 65.29 mm in one
  transition frame. The updated solver anchors the support foot, lifts
  the free foot, and alternates short steps while pivoting. In 5,759
  steady stance intervals and 293 transition intervals the largest
  horizontal movement was below 0.001 mm per step. Those intervals use
  phase 0.02–0.48 of the supported foot and Walk weight above 0.1.
  The broader near-ground check includes toe-off and landing. Across
  7,319 pairs of frames where the same sole was within 2 mm of the curb,
  the maximum ankle displacement was **6.74 mm**. These checks cover
  the recorded 60 Hz route. They cannot rule out slip on every path or
  at low display rates.
- **Boarding and exit.** Separate from the drive-by test, 178 sampled
  transfer frames checked 1,911,008 posed rider vertices against the
  roof, front seat, post, armrest, floor and curtain envelopes. Zero
  intersections, with at least 17.7 mm of roof clearance. The entry is
  animated through duck, climb, pivot and seated poses.

## Drive and input tests

The [test log](../docs/qa/tests.txt) records 14 passing automated tests.
Two control-driven Rapier fares paid ₹85 over 46.77 simulated seconds.
Additional tests drove past a pickup without boarding, reversed back into
the ring and checked recovery both with fuel and on empty. Rapier runs at
60 Hz with a single dynamic chassis, three suspension rays, 200 colliders,
no sensors and one body with continuous collision detection. Chassis tilt
is constrained. Visible roll and pitch follow braking and yaw rate.

The [WebGL2 test](../docs/qa/browser.json) used browser keyboard input and
fixed ticks. It checked the wave, boarding, a seated ride, exit, payment,
turnaround and another waving rider. Cash reached ₹45 in 23.47 simulated
seconds. The test checked camera limits at both ends, found 31 yielding
samples, verified speed matching in 3,790 walking samples and measured
2,785 near-straight stance intervals. Web Audio ran after input. The
oscillator rose from 33.8 Hz at idle to 69.2 Hz while driving. Horn and
mute changes registered. These are signal checks, separate from listening.

The [HUD test](../docs/qa/hud.json) swept 1,560 marker positions across
13 viewport configurations. The [production smoke test](../docs/qa/production.json)
checked nine layouts, 44 px minimum touch targets, keyboard and multi-touch
controls, pointer cancellation, pause, recovery, sound, both cameras and
quality switching. On WebGL2 and on the CPU fallback the test switched
from Performance to High and back in each camera. Both WebGL2 cycles
retained the graphics context. All assets came from the production base. Test globals
were absent. No console, page or WebGL errors were observed. The pinned
Rapier compatibility package emits an initialization deprecation warning.

The first clean export exposed a timing issue in the touch test. On the
fifth [traced cancellation](../docs/qa/touch-events.json), the immediate
read found two held controls and zero delivered cancellation events.
Both controls cleared once Chromium delivered the events. The test now
observes each event after the button handler runs and checks that the
handler has already released the control. The game’s touch handlers
remain unchanged.

A separate [production drive](../docs/qa/fares.json) used only the visible
HUD to decide when to accelerate and brake. Playwright sent actual keyboard
presses on WebGL2 and multi-touch events to the CPU fallback. Each drive
completed both directions, saw the fare accrue before payment and reached
a third pickup with the meter reset and 91% fuel. The 1280 × 720
keyboard run earned ₹85 in 52.886 s and the 390 × 844 touch run earned
₹84 in 48.135 s. Stops vary slightly with input timing. The fare uses
distance travelled. The tests do not require the payouts to be identical.

The [unpaused movie](../docs/qa/motion.mp4) shows the CPU fallback at
960 × 540 with the moving scene scaled independently of the HUD. It uses
the running browser loop, W, a brake and a camera switch. The
[ride timestamps](../docs/qa/motion.json) record 453 rendered frames over
23.36 s of monitored wall time, **19.39 FPS**, 79 peak batches and 198,793
peak triangles. The rider gets in at about 3–6 s, the cockpit is visible
at 9–13 s and the ₹45 fare is paid near 21 s. The silent H.264 recording
uses 474 source frames over 23.55 s, including startup and the end of the
turn. FFmpeg places them on a 24 FPS timeline using their timestamps.
The video’s nominal frame rate differs from the measured game throughput.

## Driving performance

All measurements here came from Chromium 156.0.8078.79 on a CPU-only
cloud machine. Headless Playwright used ANGLE SwiftShader because the
cloud browser lacked usable WebGL2. For CPU tests WebGL was disabled.
A real desktop GPU and physical phone were unavailable.

The [benchmark](../scripts/bench.mjs) advances an occupied auto to 28 m
in the chase camera, discards two warm-up frames and samples eight High
frames or 32 lighter frames. WebGL timing includes synchronous pixel
readback. FPS is 1,000 divided by mean milliseconds. The software fallback
reports raster batches. The same machine and camera sequence were used
for the [earlier build](../docs/qa/pass-4-timings.json) at `169391b`
and the [release](../docs/qa/timings.json) at `fb05570`.

| Path | Baseline draws → release mean | Mean triangles before → after | Mean ms before → after | FPS before → after |
| --- | ---: | ---: | ---: | ---: |
| High WebGL2, 1280 × 720 output | 112.8 → 98.0 | 541,455 → 598,957 | 4,038.89 → 7,568.44 | 0.25 → 0.13 |
| Performance WebGL2, 623 × 350 | 82.3 → 68.2 | 146,721 → 128,480 | 253.18 → 180.18 | 3.95 → 5.55 |
| CPU fallback, 623 × 350 | 74.7 → 66.0 | 144,687 → 131,389 | 73.51 → 59.77 | 13.60 → 16.73 |

| Release path | Median ms | 95th percentile ms | Peak draws or batches | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| High | 7,695.35 | 9,623.30 | 98 | 612,264 |
| Performance | 163.00 | 281.90 | 82 | 175,776 |
| CPU | 55.75 | 91.50 | 66 | 141,001 |

Batching cut submissions in every path. High gained detail and now shades
1920 × 1080 internally at this output size. The extra pixel work dominates
in SwiftShader. **High is impractical for real-time driving on this VM.**
Use a hardware-accelerated browser for High or try `?renderer=cpu` here.
Hardware and physical-phone rates remain unmeasured.

Throughput fluctuates on the shared CPU. The [pass 5 benchmark](../docs/qa/pass-5-timings.json)
before the final foot correction measured 0.12, 4.78 and 20.11 FPS in the
same order. A [previous host run](../docs/qa/earlier-host-timings.json)
measured 0.07, 1.89 and 16.39 FPS. The short benchmark and the longer
movie cover different distances and viewport sizes. The measured rates
are observations for those runs.

The [route audit](../docs/qa/draws.json) measured 228 frames across
both fares, both camera views and both WebGL2 presets. It sampled once
per simulated second and at each stage change. High peaked at 99 draws
in chase and 102 in cockpit. Performance peaked at 84 and 83 respectively.
Every sample stayed below 120 draws with no WebGL errors. The 384 × 216
target kept the 16:9 view and shadow pipeline while reducing pixel work.
Use these samples for draw counts only.

## Rendering and asset strategy

The [art bible](../docs/art-bible.md) came before the first playable scene.
The [work log](game-progress.md) records the seven phases. The four Draco
models, 28 WebP maps and two WebAssembly rasterizers total **8,420,828
bytes**. No texture exceeds 1024 pixels per axis. The [production build
log](../docs/qa/build.txt) covers type checking and the Vite output. The
static site contains 50 files totalling 11,743,548 bytes, including
libraries, fonts and licenses. The QA images and video are separate.

| Asset | Source triangles | Use |
| --- | ---: | --- |
| [Auto](../public/assets/auto.glb) | 30,800 | Painted shell, stitched canopy, wheels, guard, bars, lamp and glass |
| [Bazaar](../public/assets/bazaar.glb) | 74,628 | Six facades, tea stand, fruit cart, grilles, utility poles and skyline |
| [Passenger](../public/assets/npc_rigged.glb) | 12,994 | Animated adult with optional scarf, cap and spectacles |
| [Reduced meshes](../public/assets/lod.glb) | 35,616 | Distant pedestrians and simplified scenery for lower-cost draws |

The chassis uses the RE-style dimensions as an art target. The roof reaches
about 1.716 m. The guard, plate, wheel arches, steps and mirrors project
beyond the nominal body. The lane varies from about 5.86 to 6.62 m wide.
Its 40 shops share six architectural kits. Three sign atlases supply 40
bilingual fascias and 27 small signs. The kerbs, market bays, buildings
and wheels receive soft contact shading. Repeated parts use instancing
and static batches. Each walker has its own armature and clock.

High renders sRGB output with ACES exposure 1.05, an 18° warm sun, a
45 m tracking shadow region, 2048² soft shadows and a capped display
pixel ratio of 2. A 720p viewport resolves from 1080p at the highest
budget. The upper hardware budget fits 1440p. Bloom, sun scattering,
local contrast and antialiasing run before presentation. Wide cockpit
mirrors render two simplified rear views of the static street.

Performance trades per-pixel material response and smooth shadow filtering
for lighter shaders, reduced meshes and a 1024² hardware or 768² software
shadow map refreshed every third frame. The CPU path uses a separate
rasterizer over the same Three.js scene graph. Its blockier image and
simpler reflections are visible in the recording.

## Reproduction and release

For one downloadable game file, run `npm run build:offline` and keep
`test-results/m04.html`. The 14,654,840-byte document includes the game,
maps, models, fonts, WebAssembly, decoder and runtime notices. The
[offline test](../docs/qa/offline.json) loaded the HTML contents in
Chromium with networking disabled. WebGL2 and the CPU fallback both
accelerated, stopped and switched to the cockpit without external requests.
Managed Chrome blocked direct file navigation on this machine, so opening
the file from a desktop file manager remains unverified. To repeat the
in-browser test use `npm run test:offline`.

I exported `8486588` from Git and used `npm ci --offline` with the
machine's npm cache. The Pages workflow’s local tests and build passed
in that directory without the optional asset cache. Its 50 production
files matched the working build byte for byte.

Use Node 24, a Chromium-family browser and the checked-in assets.
`npm ci`, `npm test`, `npm run verify:visual`, `npm run audit:street`,
`npm run verify`, `npm run test:hud`, `npm run build`, `npm run smoke` and
`npm run test:fare` cover the functional checks. Use `npm run bench` on
an otherwise idle machine and `npm run audit:draws` for the route.
`npm run motion` uses FFmpeg. The [review log](../docs/qa/README.md)
describes the camera harness. Logs are written to `test-results/`.

The first [GitHub build](https://github.com/lishav123/m04/actions/runs/52583629372)
passed all checks on `cf27953`. Its deploy step failed because Pages was
disabled. Publishing the tested files and a `.nojekyll` marker to the
new `gh-pages` branch enabled Pages. GitHub confirmed a
[successful deployment](https://github.com/lishav123/m04/actions/runs/52584249525)
of `7f66702` from the branch root. The deployment inherits the account’s
custom domain. Vite uses `/m04/` for both production and preview.
The [workflow](../.github/workflows/deploy.yml) now follows the active
publishing source and compares the public site with the tested build.

## Provenance

The two optional cache files were absent. Bounded fetches returned HTTP 403.
The release uses a locally authored centreline, procedural sky and warm
panels in Three.js RoomEnvironment for PMREM reflections. The OSM reader
was exercised with synthetic nodes and way geometry. This is an artistic
interpretation of the location, with no surveyed alignment or bundled HDR.
See [licenses](../LICENSES.md) for map attribution and runtime notices.

The requested skills were absent at the start. After the public sources
became accessible I used the [Three.js skill pack](https://github.com/majidmanzarpour/threejs-game-skills/tree/def2d5b2525bde4cfc1a4f4be33049f7a09c60c9)
for the late review. Resources included the game director and evidence
manifest, gameplay systems, graphics builder and visual scorecard with
its three anchors, game UI designer, debug profiler and QA release
guidance. The [local inspector](../scripts/canvas.mjs) adapts the MIT
pixel and budget functions to the fixed drive. The director's evidence
checker reads the reports in the declared manifest. The
[Blender pack](https://github.com/majidmanzarpour/blender-game-skills/tree/f5a1a73aad4a75911185df76dcafd60b1a506c6d)
supplied its image-to-3D model review guidance. The art itself is original
Blender geometry, procedural maps and rigged animation. No external
generation jobs or remote assets are pending.

## Three upgrades to prioritize

1. Profile on a discrete GPU, an integrated GPU and physical phones.
   Use the timing data to tune moving resolution and filter the harsh
   mobile shadows without obscuring road detail.
2. Reuse the skeleton with more facial and clothing silhouettes. Add
   finger articulation and weight shifts around the step and bench.
3. Check the alignment against a licensed local map extract and light
   the enamel with a sun-matched panorama. Repeat the clearance tests on
   the adjusted curve.

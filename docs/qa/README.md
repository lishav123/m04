# MP04 · Visual review

[Compare the same five views](index.html) · [Full comparison sheet](compare.jpg) ·
[Unpaused ride](motion.mp4) · [Test report](../../artifacts/final-evidence.md)

| Camera | 1280 × 720 PNG | What to check |
| --- | --- | --- |
| Low rear three-quarter | [Chase](final/hero.png) | Rear wheel, guard, lettering, near drain and pickup ring |
| Driver | [Cockpit](final/cockpit.png) | Moving hands, both mirrors and the ₹21 meter at 24 km/h |
| Long view | [Vista](final/vista.png) | Minaret outline, sagging cables, sari rails and storefront scale |
| Curb | [Wave](final/wave.png) | Raised elbow, shoes, curb lip, scarf and the tea stall |
| Driving | [Bend](final/turn.png) | Steer 0.174 at 29 km/h, shaded asphalt and green chevrons |

The [touch frame](final/mobile.png) shows the Performance preset at 390 × 844.
The [first four passes](passes-1-4.jpg) run from top to bottom. Columns show
chase, bend, cockpit, passenger and vista. The large sheet pairs passes 1 and 5
at the same route positions. Their camera offsets evolved during review.

## Scorecard

I used the [graphics skill’s published rubric](https://github.com/majidmanzarpour/threejs-game-skills/blob/def2d5b2525bde4cfc1a4f4be33049f7a09c60c9/skills/threejs-aaa-graphics-builder/references/visual-scorecard.md)
and its three calibration images. Hero means the auto and its cockpit. Obstacles
means the curbs, people and stalls that constrain driving. Interactions include
finding a rider, stopping, boarding and getting paid. Scores are judgments on a
0–3 scale. Zero indicates missing evidence, 1 basic styling, 2 premium stylized
work and 3 showcase work. Pixel measurements and browser tests are separate.

The skill files became available late. Passes 1–4 used the provisional review
questions in the [art bible](../art-bible.md). I rescored their archived desktop
frames against the published categories below. Only the last set includes a
fixed, scored mobile view. The final motion review also uses the unpaused ride.

| Category | 1 | 2 | 3 | 4 | Final | Evidence from first to last |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Art direction | 2.5 | 2.6 | 2.7 | 2.7 | 2.9 | The original painted hatch and fascias now share motifs with tea tins, hanging signs, sari borders and gauges. |
| Hero / player | 2.2 | 2.5 | 2.6 | 2.6 | 2.8 | A low bar hid the wheels and an empty handlebar filled the cockpit. Now the tyre touches the road, hands steer and mirrors show the market behind. |
| Obstacles / enemies | 2.2 | 2.3 | 2.3 | 2.4 | 2.4 | The curb lip no longer swallows a shoe. Shaded drains, carts and posts mark the limits. The shared faces and stance still repeat. |
| Rewards / interactables | 1.8 | 2.3 | 2.4 | 2.5 | 2.7 | Outlined rings survive direct sun. The passenger ducks, boards and exits before cash increases. |
| World / environment | 2.4 | 2.5 | 2.6 | 2.7 | 2.8 | Articulated stalls and balconies gained shop-specific displays. Wires leave space for the crown of the minaret. |
| Materials / textures | 2.1 | 2.4 | 2.5 | 2.6 | 2.7 | Plank-like paths became patched concrete. Cotton, enamel and aggregate read separately in shadow. |
| Lighting / render | 2.1 | 2.5 | 2.5 | 2.6 | 2.6 | Controlled glare, contact shading, sky variation and a sharper final resolve preserve signs. Mobile shadows are stepped. |
| VFX / motion | 1.6 | 1.9 | 2.3 | 2.4 | 2.4 | Staged entry, foot planting, steam and wheel response read in motion. Wrist bends and the last shift onto the bench still look stiff. |
| UI / HUD | 2.2 | 2.5 | 2.3 | 2.6 | 2.8 | Early narrow layouts crowded the marker. The final preset keeps the pin and fare clear of controls in the tested layouts. |
| Performance evidence | 1.7 | 1.7 | 2.0 | 2.3 | 2.7 | First came single frames, then measured driving, a paired baseline, live input and separate software paths. Physical device rates remain unknown. |
| **Mean** | **2.08** | **2.32** | **2.42** | **2.54** | **2.68** | |

All ten final scores are at least 2. No automatic failure was evident in the
tested views or controls. The result meets the rubric’s premium stylized
threshold. Obstacles and motion remain below the project’s 2.5 target. Five
passes exhausted the limit. A further character pass would vary silhouettes,
hands and anticipation before sitting. Hardware profiling is still needed.

## Review log

1. Initial high preset. All three clips and the 20 s navigation test passed.
   The planted right shoe met an overly high curb lip. Pavement resembled
   stretched wood. The low guard masked the wheels, glare obscured the stop
   zone, the roof had a solid chrome underside and branches seemed suspended.
   The five fixes were a reprofiled pavement with its own concrete maps,
   a lower chase view with wider rear track and a single exhaust, a rougher
   road and outlined markings, an open canopy with a lined ceiling, and
   denser foliage in supported planters. Added FXAA and retuned sky colour.
2. Wheels, both shoes and the stop marker now read against the street.
   All six tests passed again. Additional side views during boarding caught
   the rider intersecting the roof and the scarf flickering through the
   kurta. The driver needed a visible grip, the chase camera crowded the
   auto during the turnaround and the counters lacked variety.
   The five changes were staged transfer poses and a wider side opening,
   refitted drapes with optional accessories, wrist and elbow tracking,
   camera lift near walls, and patterned fabrics, dials and printed chai tins.
3. The two-fare physics run paid ₹85. Sampled 1,781,602 posed rider
   vertices through 178 boarding and alighting frames. No intersections with
   the tested cabin volumes. Minimum clearance to the canopy envelope was
   17.7 mm. The third set showed a misplaced advert under a closed shutter,
   fabric noise on skin and a horizontal shutter edge cutting the saris.
   Separate touch checks showed clipping at small widths. Profiling also
   confirmed that the full set of skin weights was expensive on software.
   Removed the misplaced advert, isolated the skin UVs, moved cloth in front
   of the shutter, reframed small viewports, and built a second, lighter
   skinned mesh for distant characters. Cached static shadows on the
   no-WebGL path. Added warmer reflections and screen-space sun scattering.
4. The minaret reads in the wider sky. The driver's fingers and waving
   elbow still look angular. Several wires cross the tower, and isolated
   painted details are too repetitive on the shops. The road loses texture
   in shadow. Retained the single rig and rebuilt the rolled sleeve and grip.
   Repositioned wires, matched 27 small signs to the shops, varied stock and
   increased shaded road detail. Revised the final image filter, added
   street-facing mirrors, batched repeated geometry and tested contact in
   the live renderer. A walk-to-idle transition could sink a sole by about
   16 mm. The corrected ground alignment is checked against the skinned mesh.
5. The final set shows a clearer tower, visible road grain, a readable route
   and a more natural bent sleeve. The 20-second mesh test and the boarding
   test found no intersections with the tested bounds. The phone has a much
   lower shadow budget. After this fifth capture, a broader
   locomotion test found a slip during a sidestep. I corrected how the foot
   stays planted during turns, transitions and restarts. The stills preserve
   the last visual pass at commit `b85a2ae`. Background walkers can be at a
   different point in their stride in the updated build. The linked video
   and [mesh checks](street.json) use the revised movement. There was no
   sixth visual pass.

## Camera and renderer measurements

Chromium 156.0.8078.79 ran headlessly with ANGLE SwiftShader on this CPU host.
The cloud browser could not supply a usable WebGL2 context. The capture
script advances fixed 1/60 s steps, brakes for the waving passenger and
follows the route. A state hook checks the trip and camera, acknowledges the
requested name, then freezes the simulation. Hero, cockpit, bend and phone
retain the live HUD. The long view and curb close-up use inspection cameras
with the HUD hidden. No scene was composited into a game frame.

The [run record](final/run.json) gives positions along the street and frame
costs. The GPU readback waits for completion. These are **individual** frame
times, sensitive to shader compilation and scene changes. The steady drive
is measured separately in the [performance report](../../artifacts/final-evidence.md#driving-performance).
Draws include the shadow and post passes. The cockpit includes both rear views.

| Report | Position, m | Speed, m/s | Draws | Triangles | ms | Geometries | Textures | Visible materials |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Chase](final/hero.json) | 6 | 0 | 98 | 565,222 | 12,285 | 63 | 53 | 61 |
| [Cockpit](final/cockpit.json) | 25.668 | 6.766 | 101 | 660,909 | 7,366 | 70 | 56 | 64 |
| [Vista](final/vista.json) | 65.131 | 8.200 | 95 | 574,194 | 8,583 | 72 | 57 | 63 |
| [Wave](final/wave.json) | 6 | 0 | 77 | 344,291 | 10,498 | 63 | 53 | 58 |
| [Bend](final/turn.json) | 44.242 | 8.135 | 97 | 570,794 | 7,860 | 71 | 57 | 63 |
| [Phone](final/mobile.json) | 29.070 | 7.724 | 60 | 104,621 | 960 | 63 | 27 | 62 |

The desktop High images resolve from 1920 × 1080 to 1280 × 720.
The touch image uses a 390 × 844 drawing buffer. The phone is an emulated
viewport on the same software renderer. It does not predict mobile GPU speed.

## Canvas inspection

Each linked JSON has the inspector’s `result.metrics` and
`result.renderBudget` blocks. Colour entropy is in bits, dominant share is
the fraction of pixels in the largest colour bucket, and contrast is the
95th minus 5th percentile luminance. Edge density counts sampled horizontal
or vertical luminance changes above 12. HUD pixels count where visible.

| View | Entropy | Dominant share | Edge density | Contrast | Budget |
| --- | ---: | ---: | ---: | ---: | --- |
| Chase | 7.24 | 0.069 | 0.631 | 178.6 | Within desktop |
| Cockpit | 5.98 | 0.168 | 0.505 | 152.2 | Within desktop |
| Vista | 7.35 | 0.052 | 0.691 | 189.3 | Within desktop |
| Wave | 6.42 | 0.099 | 0.529 | 149.7 | Within desktop |
| Bend | 6.97 | 0.067 | 0.623 | 163.3 | Within desktop |
| Phone | 7.02 | 0.058 | 0.559 | 177.0 | Within mobile |

In order of draws, triangles, geometries and textures, desktop budgets are
300, 750,000, 300 and 60. Mobile budgets are 150, 300,000, 200 and 40.
All six meet the stricter game target of fewer than 120 draws. Pixel metrics
show detail is present. They cannot establish how good the scene looks.

## Earlier desktop measurements

Each row spans five frames. Inspector statistics for these passes were
[recomputed from the saved original PNGs](pass-1-to-4-pixels.json) after
the skill became available. Historical per-frame timings come from the
linked logs. No console or WebGL errors were recorded in these four runs.

| Pass | Draws | Triangles | Single frame, ms | Entropy | Dominant share | Edge density | Contrast |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](pass-1.json) | 79–109 | 401,432–554,762 | 3,357–5,465 | 6.04–7.22 | .045–.115 | .467–.675 | 145.5–206.0 |
| [2](pass-2.json) | 80–110 | 406,133–562,501 | 3,307–6,821 | 5.76–7.19 | .043–.158 | .474–.668 | 143.9–192.0 |
| [3](pass-3.json) | 82–112 | 407,863–563,821 | 2,362–5,231 | 5.92–7.30 | .041–.158 | .480–.674 | 144.2–191.0 |
| [4](pass-4.json) | 82–113 | 399,935–555,144 | 2,742–4,339 | 6.02–7.37 | .042–.154 | .472–.679 | 143.7–183.7 |

## Recheck the record

- `npm run verify:visual` decodes the stored PNGs, recomputes their pixel
  measurements and checks each report against the [manifest](../../artifacts/evidence.json).
- To inspect a future revision, run `npm run inspect:canvas -- review` and
  `npm run verify:visual -- test-results/pass-review`. This writes an
  independent set. The committed originals stay intact.
- The HTML viewer uses the same full-resolution JPEG as the static
  comparison. With the dev server running, open `/docs/qa/`. The arrow
  keys change the split. Home and End show all of one version. The original
  Pass 1 PNGs are local test output. With those files and their run record,
  `node scripts/comparison.mjs test-results/pass-1 docs/qa/final` rebuilds
  the sheet using ImageMagick and Noto Sans Display.

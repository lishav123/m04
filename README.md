# MP04 · Bhopal Auto Wala

Drive a green-and-yellow auto through 120 metres of Old Bhopal at golden
hour. A passenger is waving outside the tea stall. Brake in the gold ring,
watch them board and follow the green arrows to Moti Chowk. Stop in the
green ring to get paid. After the assisted turn, pick up the next rider
and head back to Chai Bazaar.

![Rear chase view of the MP-04 auto approaching a passenger in the bazaar](docs/qa/final/hero.png)

[Driver’s view](docs/qa/final/cockpit.png) ·
[Street](docs/qa/final/vista.png) · [Passenger](docs/qa/final/wave.png) ·
[Corner](docs/qa/final/turn.png) · [Touch](docs/qa/final/mobile.png) ·
[Recorded ride](docs/qa/motion.mp4) · [Pass 1 vs 5](docs/qa/compare.jpg)

## Play from one file

If you have the standalone **m04.html**, save it and open it in a modern
browser that allows local HTML. It contains the models, maps, fonts,
decoders, game code and license notices. No server is needed for this
edition. For the sharpest image use a hardware-accelerated browser and
choose **Pause → Graphics → High**.

To make the file from this repository after installing dependencies, run
`npm run build:offline`. The output is `test-results/m04.html`. Run
`npm run test:offline` to exercise it in Chromium with networking disabled.
Where local files are restricted, use the served version below.

## Run locally

Use Node 24 and npm in the **m04** checkout. The game title uses the MP04
registration prefix. All game assets, the decoder, fonts and sound generation
are local once npm dependencies are installed.

```sh
npm ci
npm run dev
```

Open the development address Vite prints at `/`. The game starts on the
street. Sound starts on input. The comparison viewer is at `/docs/qa/`.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate or reverse | W / S or ↑ / ↓ | Up / down pedals |
| Steer | A / D or ← / → | Left / right arrows |
| Brake | Space | Brake pedal |
| Horn | H | Horn |
| Change camera | C | Camera |
| Mute or unmute | M | Speaker |
| Pause or resume | Esc or P | Pause, then Resume |
| Face the route again | R | Pause, then Realign |

**First fare.** The first stop is about 14 m ahead. Start braking about
5 m from the pin at full speed. Stay still in the ring, facing the arrow,
for a third of a second. The meter starts at ₹20 once the passenger sits.
A missed stop costs time and fuel. Reverse into the ring and try again.
Realigning refuels only when the tank is empty. The route repeats, with
cash accumulating until the page is reloaded.

## Graphics

Three.js uses WebGL2. Choose **Pause → Graphics** to change the preset.

- **High** defaults on supported hardware desktops. It uses physically based
  materials, a moving 2048² soft shadow, atmosphere, bloom, depth-based sun
  shafts and a filtered final image. A 720p window can render at 1080p
  internally. The highest budget fits 2560 × 1440. Wide cockpit views have
  two live mirrors showing static street scenery.
- **Performance** defaults on touch and software WebGL. It uses lighter
  materials, simplified distant meshes and a smaller shadow map. Hard
  shadow edges are most visible on phones. High requires a floating-point
  render target. Both hardware presets adapt resolution under sustained
  load. The CSS instruments remain at display resolution.
- **CPU fallback** uses WebAssembly and Canvas 2D when WebGL2 is unavailable.
  Append `?renderer=cpu` to try it on a software-only host. It rasterizes
  the same animated geometry with reduced lighting. It is faster here than
  emulated WebGL. On those hosts Performance reduces the moving picture to
  about 218,000 pixels and restores detail when stationary.

Use `?quality=high` or `?quality=performance` for an explicit initial
preset. A hardware-accelerated browser is recommended for High. See the
[measured rates and limitations](artifacts/final-evidence.md#driving-performance).

## Build and deploy to GitHub Pages

```sh
npm test
npm run build
npm run preview
```

Use the printed production address with **`/m04/`**. Serve the build over
HTTP. Opening the built HTML directly from disk will block module and asset
loads in many browsers. The build directory is `dist/`.

1. This repository publishes from **gh-pages → / (root)** in Settings →
   Pages. The [first successful deployment](https://github.com/lishav123/m04/actions/runs/52584249525)
   used that branch. The site inherits the account’s custom domain.
2. Push reviewed commits to `main`. The [deployment workflow](.github/workflows/deploy.yml)
   tests and builds the game, then copies the tested output to `gh-pages`
   when it changes and requests a Pages build. For a repository configured
   to use **GitHub Actions** as the source, it sends the same artifact
   directly to Pages instead. The workflow can also run manually on `main`.
3. Check **Actions → Deploy Bhopal Auto Wala to Pages → verify**. The final
   job checks the published HTML and every asset over HTTPS against that
   run’s build. Its summary links to the game. Use the address from
   **Settings → Pages** if the account’s custom domain changes.

## Verification

The [evidence report](artifacts/final-evidence.md) and
[visual scorecard](docs/qa/README.md) explain the measurements. Node checks
use the decoded GLBs. Browser checks use Playwright Core with a local
Chromium or Chrome executable. Set `CHROME_PATH` if automatic discovery
misses it. Each browser check starts its own server unless `GAME_URL` is set.

| Command | What it checks |
| --- | --- |
| `npm test` | Asset budget, skeleton, contact, boarding, Rapier, fares, recovery, resolution |
| `npm run audit:street` | Twenty seconds of skinned vertices against wall and obstacle bounds |
| `npm run verify` | WebGL2 keyboard fare, animation, audio and camera limits |
| `npm run test:hud` | Route marker placement across phone and desktop layouts |
| `npm run smoke` | Built site, base path, keyboard, simultaneous touch, pause and resize |
| `npm run test:fare` | Outbound and return fares on the built site using touch and keyboard |
| `npm run verify:visual` | Saved PNGs, inspector reports, declared states and resource budgets |
| `npm run audit:draws` | Submitted geometry in both cameras and both directions |
| `npm run bench` | Moving-frame throughput in all three render paths |
| `npm run motion` | Unpaused CPU ride, screen recording and timestamps with FFmpeg |

Run `npm run build` before `smoke` or `test:fare`. Fresh logs go to
`test-results/`. State and profiling hooks are development-only.

## Assets and place

Read the [art bible](docs/art-bible.md) and [credits](LICENSES.md).
The game ships with four Draco GLBs and 28 WebP textures up to 1024 px
per axis. The procedural assets are already built. For optional regeneration
use Blender 4.3, Python with Pillow, RAQM, WebP, NumPy and SciPy, Bash and the
Noto Display and Devanagari fonts. Set `NOTO_DIR` for an alternate font
directory. Run `npm run assets` to rebuild the models, maps and CPU rasterizers.
`npm run proofs` uses ImageMagick and low-sample Blender renders to make the
[turntable](docs/proofs/turntable.jpg), [walk](docs/proofs/walk.jpg) and
[wave](docs/proofs/wave.jpg). No texture baking or paid service is required.

The location is an interpretation of the bazaar near 23.2588 N, 77.4017 E.
Optional inputs are `.cloud-cache/osm/old_bhopal.json` (Overpass highway
ways with coordinates) and `.cloud-cache/hdri/golden_hour_1k.hdr`. Place them
before starting Vite or building. The tested release uses the authored curve,
procedural sky and a PMREM environment built from a lit room. Local caches
are untracked. A build with a different street should be driven and tested
again. Static assets do not fetch third-party map or lighting services.

Map attribution © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

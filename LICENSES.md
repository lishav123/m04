# Asset credits and third-party notices

## Original work

The auto, people, rig, animation clips, stalls, shop kits, tower, road,
lettering designs, wear maps, canopy, clothing, HUD icons, shaders and sound
effects were built for this project. Blender source is under
[`scripts/blender`](scripts/blender). The painted maps come from
[`paint.py`](scripts/paint.py), [`materials.py`](scripts/materials.py)
and [`market.py`](scripts/market.py). [Web Audio](src/audio.ts) synthesizes the
engine, horn, brake and street sounds. There are no music files, recordings,
stock character models, third-party game assets or external services required
to play. The registration and shop names are decorative. This document grants
no additional license to the project's original work.

## Distributed libraries and fonts

| Component | Use | Terms |
| --- | --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) r180 and addons | Scene graph, WebGL2, glTF, animation, post-processing, room environment | [MIT](public/licenses/three.txt) |
| [Rapier](https://github.com/dimforge/rapier.js) 0.19.3 compat | Rigid bodies, raycast vehicle and collision queries | [Apache 2.0](public/licenses/apache-2.0.txt) |
| [Draco](https://github.com/google/draco) glTF build bundled with Three | Local decoder wrapper and WebAssembly binary | [Apache 2.0](public/licenses/apache-2.0.txt) |
| [AssemblyScript](https://github.com/AssemblyScript/assemblyscript) | Compiles the original CPU rasterizer and its standard library operations | [Apache 2.0](public/licenses/apache-2.0.txt) |
| [DM Sans](https://github.com/googlefonts/dm-fonts) and [Barlow Condensed](https://github.com/jpt/barlow) | Fontsource Latin WOFF2 files served from this build | [DM Sans OFL 1.1](public/licenses/dm-sans.txt), [Barlow OFL 1.1](public/licenses/barlow-condensed.txt) |

Vite copies [runtime notices](public/licenses/NOTICE.txt) to the deployed
`licenses/` directory. [Noto Sans and Serif](https://github.com/notofonts)
Display and Devanagari fonts from Debian's `fonts-noto-core` were used to
rasterize the signs and plates. The build contains the resulting lettering.
See the [Noto package notice](docs/licenses/noto.txt) for the SIL OFL 1.1.

## Location and lighting

The captured street is an authored interpretation of Old Bhopal. The two
optional source files were unavailable for this build. Its environment map
was generated with Three.js RoomEnvironment and colored panels. Its sky and
road alignment are procedural. The repository distributes no OSM extract
or HDR panorama.

- Optional map input © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The pause menu includes the attribution. Preserve it with derived builds.
- The optional cloud cache can use [Kiara 4 Mid-morning](https://polyhaven.com/a/kiara_4_mid-morning)
  from [Poly Haven](https://polyhaven.com/license) under CC0. A replacement
  panorama remains subject to the terms of its own source. Check redistribution
  rights before building with other files in `.cloud-cache`.

## Development and QA

- [Blender](https://www.blender.org/about/license/) and its glTF exporter
  produced the geometry and the low-sample review renders. The authoring tools
  are separate from the browser build.
- The offline pipeline uses Pillow, NumPy, SciPy, glTF Transform,
  `draco3dgltf`, AssemblyScript and ImageMagick. Node, Vite, TypeScript,
  tsx, Prettier, Playwright Core, Chromium, pngjs and FFmpeg support builds and
  verification. See the [lockfile](package-lock.json) for npm versions and
  license identifiers.
- [`scripts/canvas.mjs`](scripts/canvas.mjs) adapts the canvas inspection
  helpers from [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills/tree/def2d5b2525bde4cfc1a4f4be33049f7a09c60c9)
  by Majid Manzarpour under the [MIT license](docs/licenses/threejs-game-skills-MIT.txt).
  The anchor images and the rest of the skill packs are outside the project.

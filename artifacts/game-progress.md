# MP04 progress

The project lives in `lishav123/m04`. The game title uses the Madhya Pradesh
vehicle registration code MP04. See the [art bible](../docs/art-bible.md).

## Design brief

Earn a late-afternoon fare on one Old Bhopal market street. Feel the three
wheels settle, brake just in time and watch a real passenger board. Read
distance, brake, pick up and drop off about every 20–30 seconds. Learn the
bends on the reverse trip. A missed stop costs time and fuel. Reverse back
or realign. An empty tank allows a refill on recovery. No other streets,
night, rain, recorded speech or network services.

## Loop and level

The player balances throttle and steering against a narrow curving road.
Slow to a sustained stop inside the gold pickup ellipse to begin the fare.
Follow the green chevrons and flag to collect cash after the rider exits.
Driving through a marker earns nothing. The player can retry without
restarting the browser. A guided turn shows the opposite direction.

Start at 6 m. The open side of the auto faces a passenger at 20 m with a
tea stall nearby. Keep left through the fruit carts and shallow bends.
The minaret marks the direction of the 99 m destination. Turn and collect
another rider at 77 m on the other curb, then return to 14.5 m. Interactive
targets alternate as long as the player drives. The cockpit shows the fare
and the chase view shows the full vehicle and contact points.

## Work log

| Phase | Outcome |
| --- | --- |
| 1 | Wrote the art bible. Set up TypeScript, Vite, WebGL2 and Rapier. |
| 2 | Drove two consecutive fares on a 60 Hz physics step. Protected the sidewalks and reserved access beside the two stops. |
| 3 | Built the auto and weighted adult rig. Checked the Blender turntable, walking stride and wave before integration. |
| 4 | Built six architectural modules, stalls and a skyline. Added weathered lettering, road maps, moving shadows and golden-hour lighting. |
| 5 | Integrated cloned actors, a driver, camera controls, working instruments, touch HUD, sound and a CPU fallback. |
| 6 | Reviewed [five visual passes](../docs/qa/README.md). Verified ride input and timing, then corrected a short planted-foot slip when yielding and pivoting. Rechecked the complete street and recorded a fresh ride. |
| 7 | Configured the production base and Pages workflow, checked inputs under that base and included [asset notices](../LICENSES.md). |

## Handoff

The selected repository is **m04**. All models, textures and sounds were
made locally. No generation service, paid key or pending asset job is
needed. The recorded version uses the authored street and procedural
environment because the optional source cache was empty. The
[final report](final-evidence.md) lists commands, test outputs, image
comparisons, timings, remaining visual weaknesses and next upgrades.

GitHub Pages published the tested game from the root of `gh-pages`.
The [deployment log](https://github.com/lishav123/m04/actions/runs/52584249525)
records the build and release. See
[deployment instructions](../README.md#build-and-deploy-to-github-pages).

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
tea seller nearby. Keep left through the fruit carts and shallow bends.
The minaret marks the direction of the 99 m destination. Turn and collect
another rider at 77 m on the other curb, then return to 14.5 m. Interactive
targets alternate as long as the player drives. The cockpit shows the fare
and the chase view shows the full vehicle and contact points.

## Work log

- Phases 1–5 are in local commits. All art, rigging, audio synthesis and
  simulation were built locally. No paid assets or external generation jobs.
- The first four rounds are in [the QA log](../docs/qa/README.md). The
  specified skill files were initially absent. During the final review the
  two public skill repositories named in the cloud setup became reachable.
  Their director, graphics, gameplay, UI and Blender guidance now inform
  review. Apply the published scorecard retrospectively to the saved images.
- Phase 6 in progress. Finish the rolled cuff, grip, market signs, sightline,
  road, mobile layout and CPU checks. Capture the fifth and last fixed set.
- Remaining delivery work includes the production build under `/m04/`,
  Pages workflow, asset notices, screenshots, timings and test report.

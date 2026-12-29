# MP04  /  Visual review and runtime audit

## Scoring method

These are human visual judgments from actual frames and checks of the running
game. The named scorecard skill was unavailable. This is a local replacement
using the ten categories defined in the [art bible](../art-bible.md) before
development. Scale from 0 for broken through 1 for weak and 2 for functional to
3 for strong. Sharpness, silhouette, internal consistency, contact, movement
and readability matter at driving speed. CPU frame time counts against runtime
integrity, even when correctness checks pass.

| Category | 1 | 2 |3|
|---|---:|---:|---:|
| Silhouette | 2.0 | 2.6 |2.6|
| Architectural specificity | 2.4 | 2.5 |2.6|
| Surface detail | 2.0 | 2.4 |2.4|
| Light | 2.1 | 2.5 |2.5|
| Grounding | 1.9 | 2.5 |2.6|
| Depth | 2.3 | 2.6 |2.6|
| Composition | 2.2 | 2.5 |2.6|
| People and motion | 1.9 | 2.0 |2.5|
| UI readability | 2.2 | 2.6 |2.4|
| Runtime integrity | 1.5 | 1.5 |1.5|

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

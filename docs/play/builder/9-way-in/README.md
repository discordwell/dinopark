# Round six: the way in, a lived-in park, rules seen before they refuse

Frames at 1440x900 from the built page (SwiftShader). `before` is trunk at ac17c7b; `after` is lane/builder. States: `s-seed0` (a new game), `s-mid` and `s-mid-t` (careful and thrill seeker, eight moves into Series A), `s-day1` (careful after day one, then Start day 2), `s-built` (careful at the end of Series A). Made by `.audit/drive/frames9.sh`.

| Frame | What changed |
|---|---|
| 01-first-frame | A new game opens on the gate, the forecourt, the visitor center and the lab together (target hall x + 9 m on the south edge, zoom step 3). The hall's name sits over its roof. Before, it opened on a wide lawn with the hall small at the edge. |
| 02-first-animal-in-hand | With the first animal in hand the view widens to the usual fit with room for the pen. |
| 03, 04, 05 series-a-middle | Mid, far and near zoom in the middle of Series A. Clumps of trees and flowers on open meadow with nothing built beside them. Guests stop at the fence beside each viewing point, looking in; one in three waves. |
| 06, 07, 08 day-two | The same at mid, far and near zoom on day two. |
| 10-guests-arrive-at-the-gate | While the park is open, guests step off the shuttle, walk through the gate and into the hall (art/arrival's `arrivals`). Before, the forecourt was empty. |
| 11-station-in-hand | A held security station washes the open cells beside the walk and the service roads where it fits, and the walk's coverage reads bright green instead of grey. |
| 12-unseen-pens-keep-their-numbers | "Velociraptor: unseen" stands at the pen's far corner, so it no longer covers the number printed on the pen's ground. |
| 13, 14 numbers | "All the numbers" and "Fewer" keep one width, so the link stays under the pointer. |
| 09-held-map-iso-and-north-up | The paper map with the verge and the way in. On the left is the default iso picture; on the right is the north-up option offered to the breach's held map (`parkPicture(..., { northUp: true })`). |

The walk drag (R85) is not shown here. It draws cells and sends them as `extendWalk`, but trunk's rules accept a drag only from the walk's end until economy's `joinedWalk` lands.

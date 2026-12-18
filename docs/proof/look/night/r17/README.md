# Look round seventeen: frames

Made by `tools/look/r17-states.ts` (states) and `tools/look/live.ts` (the built page at its own frame rate, 1280 x 720) on dinopark-w4.
The frame rate is the page's own, counted over a second before each frame (`live.ts`), with w4's load average 2 to 3.

## Step 1: what round sixteen left

| Frame | What | fps |
|---|---|---|
| `1-last-life.jpg` | exposed, every man spent (made-last): six crossed faces, then your own face ringed red; play goes on | 19.1 |
| `1-night-begun-again.jpg` | exposed, the same night begun again by the rules' `nightLost` (R131): the row whole (the cut's two crossed), your face plain, the first socket still filled, the rifle held | 15.3 |
| `1-last-life-to-again-live-05.jpg` | sprawling with 05's switches on, played live from 6 s before the night is lost: 0, 3, 6, 7.5, 9, 11 s. The big one over the last man, your face red; then "NOBODY LEFT. THE NIGHT BEGINS AGAIN", the row whole, three sockets filled, the rifle held with its first load | 10.1 |
| `1-brass-one-row-05.jpg` | exposed with 05's rifle at the door: the brass row is one row of 12 (`rifleHolds(level)`), 6 loaded | 9.0 |
| `1-brass-24-published.jpg` | exposed, switches off: 24, two rows, as published | 8.2 |

## Step 2: K's findings that are mine

| Frame | What | fps |
|---|---|---|
| `2-station-beam-removed.jpg` | sprawling, walking at a station from 250, 150, 90 and 45 m, with the beam I tried for K's "the station sits unlit" (`STATION_BEAM`, built at ffe06f80). Under 05 rule 10 every station is lit, so the beams stood over all of them, white spikes over the dark, three or four in a frame: things hanging in the air (R126 (a)). The beam is gone at d2082401; the V's growth (`LEAD_GROWS`) stays | 6.7, 8.5, 10.7, 11.4 |

Not framed: the V's growth (unit-tested in `marks.test.ts`), and the map's arrowhead drawn last (`mapFace.test.ts`, 'you over the ink').

## Step 3: the jobs on screen (gameplay's 530a6048 merged into lane/look)

States from `r17-states.ts` (firstTimer, published switches); `live.ts --hold e` holds E through the pull.

| Frame | What | fps |
|---|---|---|
| `3-first-pull-compact.jpg` | compact, the first job (the lead, no horn): 3 s before the pull completes (left: the pull's bar, both hands on the handle, the rifle out of the frame) and 0.5 s after (right): the corner door large, its first socket filled with the job's shape (the first-aid post) and ringed red, two red sockets to go and two grey slots for jobs it does not need; the arrow at the left points to the next job by the walkable way | 7.9, 11.4 |
| `3-first-pull-sprawling-before-bigheight.jpg` | sprawling, the same moment before ffe06f80: the large door at 2.5 times covered the frame's right edge top to bottom | 9.8 |
| `3-map-door-compact.jpg` | compact, 6.2 s after the first pull, the map up: the shelter is the corner's door, one socket white, drawn whole over the zoom circle's rim (fc74f540; before it the rim cut it in half) | 4.8 |
| `3-map-door-sprawling.jpg` | sprawling, the same: the shelter's door beside the circle, one socket white | 4.8 |
| `3-last-socket-compact.jpg` | compact, the last socket: 3 s before (left, three filled) and 0.5 s after (right): the fourth fills, the beacon on the door's top flashes with its rays, and the lead turns home (the arrow at the top: home's walk goes straight ahead) | 9.8 |
| `3-last-socket-sprawling.jpg` | sprawling, 0.5 s after the last socket, after ffe06f80: the door large but above the middle, the beacon lit, and the arrow home at the lower right, beating (home's walk goes back and to the right) | 13.7 |

w4's load average was 5 to 12 while these were taken (other lanes' batches).

# Frame comparison

[Review and photographs](review.md) · [Handoff](../../brochure.md#what-the-day-left-behind) · [Comparison tool](../../../../../tools/diff-look.ts)

**393 of 425 existing files matched exactly.** All 162 packet files matched, including all builders and split views. All 32 differences are below, including eight contact sheets. No additions, removals or resizes in the comparison. The sixteen new studies live separately on this page's [review](review.md).

## Method

* I took fresh controls from `c60d21e` and compared the revised assets on the same machine, one 960 × 540 software browser at a time. Before the work, the tracked photographs already differed from the fresh packet in 38 files, plus the generated 480 control. This agrees with the [previous comparison](../doors/frames.md). I used the fresh controls throughout.
* Run `node src/lookspage/<batch>/shots.ts` for buildings, world, pens, brochure, pack, herd, opening and fx. To the resulting `shots/look` add `shots/night/after` as `night` (153 files), `shots/doors` as `doors` (98) and the arrival output as `arrival` (12) from the corresponding three scripts. Compare the two trees with `node tools/diff-look.ts before/shots/look after/shots/look`. The later edits to `prop.left` only affect the new proof page.
* In **both temporary copies** I guarded the visitor and lab label translations in `src/lookspage/arrival/main.ts` with `if (visitor)` and `if (lab)`. The UI no longer supplies those elements and the first view otherwise throws before capture. The repository's arrival page is untouched.
* I also took 94 of the revised views with just `signals.ts` and `lookspage/night/signs.ts` restored to the control. This covered turn, lights, station, relay and detail at night, plus gate, station and dome at the doors. Only the staffed room and the sheets containing it differed in that run. This isolates the marks even where the view is named for a nearby foreground object. Distances for a mark run to its own lens.

## Changed pixels

| File | Pixels | Reason |
|---|---:|---|
| arrival/forecourt.png | 594 | Lit shuttle step well and aisle |
| arrival/stop.png | 25,758 | Door leaf, light, pole, seat and aisle at the kerb |
| doors/dome-after.png | 47 | Dome sheet |
| doors/dome-breached-10-after.png | 47 | Red arch at the command lens |
| doors/gate-after.png | 9 | Gate sheet |
| doors/gate-overlap-10-after.png | 9 | Offset fence alarm in the overlap |
| doors/station-after.png | 71,296 | Station sheet |
| doors/station-staffed-0.8-after.png | 35,373 | View through the open door |
| doors/station-staffed-10-after.png | 11,229 | Window, guard and spill |
| doors/station-staffed-4-after.png | 24,694 | Counter, window and doorway |
| night/command-10.png | 52 | Red arch behind the facade |
| night/detail.png | 63,223 | Counter and 5 m views on the detail sheet |
| night/fence-10.png | 2 | Outlying live fence lenses |
| night/fence-40.png | 18 | Offset lenses beyond the central 40 m lens |
| night/lights.png | 8,250 | Staffed window, command and fence on the lights sheet |
| night/live-feed.png | 3 | Lamps down the powered walk |
| night/live-hold.png | 4 | Same lights from the switch |
| night/relay.png | 7 | Relay sheet |
| night/staffed-10.png | 8,178 | Guard, divider and lit threshold |
| night/staffed-30.png | 156 | Staffed shell and fractional window mark, 141 with old mark |
| night/staffed-5.png | 20,625 | Service window and doorway |
| night/staffed-counter.png | 42,598 | Guard and divider seen from the room |
| night/staffed-door.png | 41,907 | Rack and desk from the sill |
| night/staffed-inside.png | 49,218 | Lamp, hooks, radio and board |
| night/station.png | 91,281 | Staffed half of the station sheet |
| night/turn-0.png | 35 | Distant marks on the first bearing |
| night/turn-1.png | 112 | Distant marks at 45° |
| night/turn-2.png | 86 | Distant marks at 90° |
| night/turn-3.png | 35 | Distant marks at 135° |
| night/turn-4.png | 34 | Distant marks at 180° |
| night/turn-7.png | 19 | Distant marks at 315° |
| night/turn.png | 321 | Turn sheet |

## Limits and checks

The six belongings peak at 410 day and 420 night triangles, with at most 12 day stencil triangles. The shuttle uses 912 and 936, the station 1,234 and 855. Each uses one visible stock draw. I kept the station's three lights and used spare space in the existing night atlas for six 30 px portraits. The shuttle lamp is painted into the mesh. No new light slots or textures.

`pnpm typecheck` and `pnpm vitest run src/assets src/contract tools` passed, 266 tests in 23 files. [Placement tests](../../../../../src/assets/looks/brochure/left.test.ts) check the day and night pairs, limits, clear doorway, portrait choice and three 15 m sightlines through handoff. [Signal tests](../../../../../src/assets/looks/brochure/signals.test.ts) cover growth and the old cutoffs. I checked the proof page's click, arrow keys, single exposures and wraparound against the saved sheets.

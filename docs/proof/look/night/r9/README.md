# Look, round nine: the first minute outside the door, and reading the night

Before is main 9024cbd6 (`/tmp` worktree, the same tools copied in). After is lane/look at the commit that adds this page. Both build the three reference parks as the test page does (`?park=<name>&attack=door`), take the map as the opening's bot does, then:

- `node tools/look/door-minute.ts <out> --every 10`: eight looks from the door (N, NE, ... NW), then the man of the rules walked along the map's line, a frame every 10 s to 60 s. Near-black is Astra's measure (bytes under 35 of the 3 x 3 mean at 320 x 180). "Lit" is pixels at 70 or more that are not the night's red, in the frame's top 60%.
- `node tools/look/route-frames.ts door-<park>.json <out>`: a frame every 20 m along the map's line.

## The first minute, in numbers

| park | door, 8 ways, near-black | walk 0 to 60 s, near-black | first walk frame something lit and nameable, by eye |
|---|---:|---:|---|
| compact, before | 49.3% | 79.8% | 30 s: two banners, dim, the paving under them black |
| compact, after | 48.2% | 77.7% | 10 s: two lit banners on the bunker's road and their pools |
| sprawling, before | 44.5% | 76.6% | 10 s: a banner and the parasol, dim, ground black |
| sprawling, after | 42.6% | 73.5% | 0 s: a lit banner on the road at the door; 10 s its pool lights the parasol and the bins |
| exposed, before | 43.2% | 75.4% | 30 s (the relay at the walk's bend) |
| exposed, after | 42.3% | 74.8% | 10 s: a lit banner on the road west of the door; then one in view every 10 s |

The "lit" count the tool prints is not used above for after: the white bolt beside a relay's diamond (below) is itself 150 to 2000 lit pixels, so it says "lit at 0 s" in every park. The seconds above are read off the frames (`01` to `03`).

Route frames with under 200 lit pixels (`route-frames.ts`, its old count of "under 40 lit and under 2000 shape" finds none in any park: the mist's banded edge alone passes the shape count):

| park | before | after |
|---|---:|---:|
| compact | 4 of 25 | 0 of 25 |
| sprawling | 3 of 31 | 0 of 31 |
| exposed | 5 of 22 | 3 of 22 |

Compact's four frames turn over the 200 line by the bolt alone (each gains 153 pixels: `04`, left column). Its frame 005 and on gain the banner's larger pool.

Astra's photographs run 60 to 72% near-black. The walk is still 74 to 79%. Her packet keeps "the black above the trees and below the mist"; her photographs carry the held flare's pool and a lit lantern in most frames, and the game's walk lamps are dead until their relay is on. What is left between that and her pictures is not a number in this lane's rows.

## What changed, each for a stranger's line

1. The banner survey takes in the service road from the bunker's door to the walk (`dressing.ts` doorRoad). Compact's first 30 s and exposed's whole first leg were walked on that road, which the survey skipped as not the guests' walk: 8 more posts in compact, 12 in exposed, 3 in sprawling, none within 5.4 m of another.
2. A banner's torch lights about 6.5 m round its foot at any height (`src/assets/looks/brochure/lights.ts`, the `torch` row). Its pool now shows from the next post.
3. A fence lamp's far mark shows only within 30 m (`MARK_REACH.fenceMetres`). The row of red dashes on the horizon that both strangers read as eyes is gone (`04`, top left against top right).
4. A white bolt beside every dead or held relay's diamond, and a white lintel joining a staffed station's two panes (`MARK_GLYPHS`). Stranger A read the diamond as a goal, an animal and a person, and the panes as eyes.
5. The lead goes on after the station to the nearest relay still dead, then the way out. When its mark cannot show (off the frame, behind you, past 120 m) a chevron at the frame's edge points to it (`LEAD_POINTER`). Stranger B lost the diamond for minutes between switches. In `01` to `03` the chevron points back to the relay at the door that the measuring walk passes without throwing.
6. The map's "you" is an arrow with a point; each rim mark is a blue arrowhead on the circle pointing out to its stop, with the stop's mark just inside (`05`). Stranger B read the mark backwards three times and the rim rings as places.
7. A relay being held shows on its box and beacon (the case windows fill with the hold, `relayHold.ts`) and on the HUD's hold bar, now 240 x 10 px with a border. Both strangers let go of E thinking the hold broken.
8. A loose pen's broken bay carries its pen's number. A banner the survey put beside a lit kiosk comes down and the kiosk stays (52 to 48 banners in compact, 87 to 84 sprawling, 50 to 47 exposed).

## Not done

- Exposed's route frames 003 and 004 (the road's bend south-west of the door) stay under 200 lit pixels (015 is the eye inside a wall, below): the new posts stand on the road's verge just outside those frames. Open meadow between walks has nothing of R102 to light it.
- The supplied things of a park cut early are not marked in blue ink on the map: the rules' view does not say which were supplied (asked of gameplay and builder, 07:58Z).
- The map's relay numbers wait for gameplay's board numbers (`MapMarker.board`, on lane/gameplay, not yet on main).
- South of exposed's glass tunnel (the only reference park with one) the route frames 016 to 021 all carry the strongpoint's deck lamps and H at the end of the walk; frame 015 there is the tool's eye standing in the station's wall, not a dark field. The ground between the walk's edge lamps stays black.

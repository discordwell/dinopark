# Round twelve: the one lead made true (lane/look)

The brief asked for one lead that does what it promises: wherever the V stands, E or a door does something there. It also asked for fewer words. Unless a step says otherwise, the frames are from the built page at 960x540, headless, with no GPU.

## 1. The V stands only where something can be done

`01-*`: the V now stands over the place itself. That is a relay's box (Hold E within reach), a station's cell (its door opens as you step in), or the strongpoint's doorway. The V shows only while that place is a straight walk away and in the frame. On the way there, the lead is an arrow on the frame's border, pointing along the rules' own path (`src/core/view/way.ts`). Round eleven drew the V over the next bend of the walk, and over the strongpoint's middle, 10 m inside its walls.

`node tools/look/follow.ts compact exposed sprawling cut --minutes 20` follows only the lead, with the view level and the animals removed:

| night | before: under / stuck / flips / end | after: under / stuck / flips / end |
|---|---|---|
| compact | 0 / 0 / - / 468 s | 0 / 0 / 1 / 461 s |
| exposed | 0 / 0 / - / 665 s | 0 / 0 / 1 / 647 s |
| sprawling | 4 / 0 / - / 773 s | 0 / 0 / 1 / 433 s |
| cut | 2 / 0 / 17 / 457 s | 0 / 0 / 0 / 313 s |

"Under" counts the times the follower stood under the V with no prompt and no door. "Flips" counts the times the edge arrow jumped across the frame with the same place named. The one flip left on each park is a real bend at a change of place. `tools/look/follow.test.ts` checks every lead place on the four nights: something must happen within 1 m of the nearest point you can stand on, and the follower must end with under 0 and stuck 0.

## 2. A relay answers from all four sides

`02-*`: both on H's build (af147f5c) and on this branch, the walk from 6 m out to each face of exposed's relay 1 stops about 1 m short, with "Hold E" up on all four faces. The difference from round eleven's check lies elsewhere. The words were small and white over the box's and its beacon's white leaflets. The beacon's fork cabinets have no collider. The case's circle collider also slides you round the box: 44 of 60 approaches ended with the prompt. The help line now sits on a dark plate. `src/core/view/help.test.ts` walks up to each face of a relay and each side of a station. I asked gameplay for the case as a rectangle.

## 3. The jobs stay on screen; the map's knot

- The numbered dots stay up all night and small. A job done gets a dim lamp with an X across it and no word (`03b-*`).
- On the held map, an errand still to do that the zoom circle covers is drawn on the circle's rim with its number (`03-*`, top before, bottom after).
- `node tools/look/knot.ts` lists what is drawn within the circle's radius of you at the door: compact 9 -> 7 items, exposed 14 -> 12, sprawling 14 -> 12. Those removed are the faint "still off" notes on relays that the plan already marks with a blot.

## 4. Nothing else in the air

`04-*`, before left and after right; `node tools/look/air.ts` lists the marks each frame draws.

- The red diamonds over the relays were the kit's `fault` mark on the beacon's mast top, 11 m up, with round ten's mast dots under it. At night that mark is now gone (`ONE_LEAD.unmarked`). The V names the relay to wake.
- The white bar over two squares was round nine's lintel glyph over a staffed station's two panes. It is now one lit window, drawn where the panes are.
- Behind you, the lead's arrow runs down its own side of the frame. It used to sit at the bottom's middle pointing down, where it looked like a V. It keeps its side while the place is roughly behind you, and it stays clear of the faces and the job dots.

## 5. Waking

`05-*` shows a door death (`node tools/look/wake.ts death-compact.json <out> --fps 60` and `--fps 4`). The kept last sight lasts 2.0 s at both rates, then the red beat lasts 0.6 s. R119's line, "You wake at the door", appears only during the red, and it is the only text. Where you wake facing is the rules' save yaw, measured by the follower's `wakes:` line:

- At the door, the bunker door is at 180° on all four nights.
- At a station, its lit window is at 9°, 19°, -48°, -21° and -5°, seen 12-17 m out, and from the station's back twice on exposed.

I asked gameplay to turn you to face what you woke at.

## 6. The site's edge

`06-*`: the site's edge is the night's guest rail, one bay per cell wherever the cell inside it is land. The rail is lit by the torch. `node tools/look/blocks.ts` counts the stand points with nothing drawn within reach (`06-blocks-before.txt`, `06-blocks-after.txt`):

| park | before | after | site points with nothing drawn |
|---|---|---|---|
| compact | 70.2% | 13.9% | 1544 -> 0 |
| exposed | 60.5% | 13.0% | 1524 -> 0 |
| sprawling | 62.6% | 13.6% | 1564 -> 0 |

The check now also casts its rays at 1.3 m, the height of a rail's top bar. What is left is gameplay's: the visitor center's, lab's, strongpoint's and bunker's colliders stand 1.4-8.7 m outside their drawn walls. The `waitingOnLook` list in drawn.test is empty on all four nights.

## 7. Large animals against the dark

I tried a rim of fog-band light at the edge of the hide, in `coatGLSL`. Measured with `tools/actors/edge.ts` on 9 states at 16, 22 and 28 m, the outline shows 63% of the time without the rim and 66% with it, and the change is mixed from state to state. I could not see it in the frames, so it is not in. The numbers are in asks/actors.md.

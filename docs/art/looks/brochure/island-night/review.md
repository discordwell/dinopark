# The island in the dark

[Live proof](../../../../../look-island-night.html) · [Placement and handoff](../../brochure.md#the-island-in-the-dark) · [First costs](first/costs.csv) · [Final costs](final/costs.csv)

I checked both sets of 78 prints with the captions covered. Use the arrows or the list to move, B to compare the archived first print with the live revision. Every PNG is 1280 × 800. The eye is 1.65 m above the surface. The ordinary 52° breach camera draws 288 × 180, enlarged with nearest sampling. Distances are horizontal to the pivot, or to the pen gate. The job views put the physical E on the grip. I left the hands and HUD off to judge the world cues alone.

1. **Plane.** At [150 m](final/overrun-150.png) two empty red bolts still ask for work. The [whole reference](final/whole-150.png) has all four fitted because it has never gone down. The first [socket](first/overrun-socket.png) was behind the nose. I gave [the face](final/overrun-socket.png) a clear approach on the outboard brace and removed a misleading extra bolt on the [boarding bar](final/overrun-door.png). The [repaired stairs](final/air-ready.png) lead straight into the light. The [wreck](final/wrecked-40.png) and [overrun plane](final/overrun-40.png) share a silhouette. At 150 m I can tell readiness but cannot distinguish those two. [Egg beds and ribs](final/air-nest.png) come into view near the wing. The game places the pack.
2. **Pen.** The [first closed gate](first/held-20.png) hid the resident. Open bars keep [pacing](final/held-20.png) visible. [Earth and footprints](final/out-20.png) lead out. [Ribs and a feeding pair](final/den-20.png) pull the eye in. I raised the largest header and cleared the swing of the leaves [in](final/gate-in.png) and [out](final/gate-out.png). At [5 m](final/held-5-120.png) the largest resident still fills the frame and loses its head above it.
3. **Parts.** I added the walk back into the 30 m approaches to check what competed with the job lamp. Follow the bolt down to [wheel drawers](final/shed-job.png), [pump hoses](final/fuel-job.png), [saddles](final/stable-job.png) or the [open crate](final/cargo-job.png). The grip now carries its signal through hold and release. The [spent bench](final/shed-taken.png) has lost the gold unit. The matching bright handles dominate close up, so the [spill](final/cargo-30.png) is easier to identify on approach.
4. **Through the park.** White high [posts](final/track.png) follow tyre prints and low gold [lamps](final/roam.png) follow paving. Splitting the road at turns saved drawing distant tread. I lit the empty stands and varied the faces and raised a hand at the [shut dome](final/shelter-faces.png). The [station](final/station-30.png) keeps the cross, the [armoury](final/armoury-30.png) shows three rounds and the [hotel](final/resort-30.png) has power by its pool. Behind the field or moat the fence is hard to follow away from a lamp.
5. **Town.** The [first distant windows](first/town-2500.png) almost vanished. I held a minimum angle and gave the wild road a centre line. At [2.5 km](final/town-2500.png) I see a short warm row. The houses and tower separate by [500 m](final/town-500.png). It is a horizon card, 128 triangles in one call with no lamps. The level still needs the local ending at the gate.
6. **Land.** I cleared the eye out of [solid rock](first/land-high.png), separated the [pale caps](final/land-high.png) and [forest crowns](final/land-forest.png) from the sky and put a palm against the [waterline](final/land-beach.png). [Grass](final/land-grass.png) opens the view, [scrub](final/land-scrub.png) catches the eye light. Wild ground needs the actual paths and spawn reserved, especially among rocks.

## Cost from the eye

| Final view | Triangles | Draw calls | Lamps selected |
|---|---:|---:|---:|
| Overrun strip, 150 m with two verge palms | 2,532 | 9 | 6 |
| Same strip, 40 m | 4,330 | 8 | 12 |
| Same strip, at a socket | 4,330 | 8 | 16 |
| [Built Tours zone](final/tour-zone.png) | 13,478 | 35 | 14 |
| [Largest den, 20 m](final/den-20-120.png) | 23,069 | 27 | 9 |
| Forest | 14,404 | 12 | 0 |

Tours loads a grass zone, track, active shed, station, breached pen, ripe field, fence, moat and two separate raptors. The first view cost 22,890 triangles in 35 calls. Segment culling and cheaper seams cut the triangles. Counts use WebGL renderer statistics including sky and final print. They measure these views only. Run `node src/lookspage/island-night/shots.ts test` to photograph sequentially into `/tmp/island-night`.

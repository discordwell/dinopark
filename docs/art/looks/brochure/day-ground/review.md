# The island in daylight

[Compare the prints](../../../../../look-day-ground.html) through Vite. B flips a pair. Drag the split or step with the arrows. [Game calls](../../brochure.md#the-island) · [Camera](../../../../../src/lookspage/day-ground/photo.ts) · [Tests](../../../../../src/assets/looks/brochure/land.test.ts)

## Five changes

* **Soil.** The wash and light spots hid the scale of the park. Meadow, seed grass, scrub, shell and ochre now meet at cut edges. A 12 m spacing lets an edge turn twice within a cell. Folded blades, leaves and shell chips repeat every 24 m so the surface stays quiet around the guests. A few three-way joins still pinch into points.
* **[Grove](grove-after.jpg).** Flat pictures of equal-sized crowns gave way to solid spreading almonds, lime spires, copper crowns, palms and low beds. The oldest stem anchors the smaller trees. Whole neighbouring groups open up into clearings. Folded rosettes stay below a metre even at walk scale. The dark canopy shape still repeats in dense stands.
* **[Cliff](cliff-after.jpg).** Soft rock became dark footings, split amber faces and a sunlit lip. Sampling the same soil up top keeps the ridge part of its field. The repeated short columns still give the long ledge a rhythm.
* **[Beach](beach-after.jpg) and [bend](river-after.jpg).** Pale slabs now carry a wet foot and a foam collar below sand level. The continuous shelf removes the straight break in the bay. The channel broadens into pools, with sandy banks and tangent bends. The underlying grid is still apparent in the sequence of bends at the north end.
* **Places.** The uniform coastline now has a [stone arch](arch-after.jpg), [great almond](almond-after.jpg) and [spring](falls-after.jpg). The seeded river locates them beyond the survey so clearing a forest cannot move them. The cascade is frozen in mid-splash. Compare [seed 1](island-after.jpg) and [seed 9](island-9-after.jpg) or the widest game lens on [1](widest-after.jpg) and [9](seed-9-after.jpg).

## Second pass

**Were these drawn by one hand?** The [first study](together-study.jpg) led to smaller planes and folded flower cups in the [second](together-after.jpg). In [four unscaled crops](hand-study.jpg) at 23.43 m half-height the ground still swallowed the crest. I lightened the summit and shaded the bevel in the [final four](hand-after.jpg). The hall, trees and cliff now have similarly sharp lit edges. The stamps sit a step below them in contrast.

**Is any of this a blur?** In the [first quarter sheet](study-quarters.jpg) the woods scattered into dots. I grouped saplings around mature trees, strengthened the stamps and changed the river's green line to wet ochre. In the [final sheet](final-quarters.jpg) tree groups, clearings and shores read at 360 × 225. Individual leaves disappear at this scale.

## Measurements

I replayed the seven cameras on `ccb797ba` and on this branch using the same saved parks, 1440 × 900, SwiftShader and one exposure at 1.14 s. The second day stops at ticks 48, 161 and 300. These controls reproduce the screens without the shell audio button. Live animation phases can differ from the judge's JPEGs. Counts include projected shadows.

| Camera | Control calls / triangles | Final calls / triangles |
|---|---:|---:|
| Arrival | [58 / 207,933](01-before.jpg) | [57 / 172,688](01-after.jpg) |
| Three pens | [183 / 349,275](02-before.jpg) | [178 / 309,318](02-after.jpg) |
| Far | [295 / 387,721](03-before.jpg) | [283 / 334,377](03-after.jpg) |
| Near | [78 / 286,097](04-before.jpg) | [80 / 263,477](04-after.jpg) |
| Day two | [191 / 375,633](05-before.jpg) | [183 / 330,339](05-after.jpg) |
| Far | [300 / 418,031](06-before.jpg) | [287 / 364,115](06-after.jpg) |
| Near | [80 / 268,343](07-before.jpg) | [75 / 233,247](07-after.jpg) |
| Day two at 273 m | [314 / 420,585](widest-before.jpg) | [301 / 366,311](widest-after.jpg) |

The 273 m lens saves 13 calls and 54,274 triangles in this replay, below the builder's 313 / 420,000 ceiling. The separate whole-island fit uses 302 / 366,761 at 418.25 m. No additional texture storage. The old `day-loose` river proof fails its count assertion on both checkouts because its crop includes only 289 of 351 probes. Both had zero dry samples. This page checks nine points in each of the 39 cells at 273 m. All 351 were wet.

## Night

[Six lamp photographs](pools-after.png) exercise the new breach binding at native R102 resolution. The top row shows meadow, seed grass and scrub. The bottom shows shell, ochre and the shell edge. The first two greens come close in the dark. The night renderer still needs the [site binding](../../brochure.md#the-island).

I re-exposed Night Read (230), Night Light (20) and Night Life (182) on both checkouts. The starting checkout already differed from 17 archived Light prints and 134 Life prints. Against that checkout only the [river control](night-before.png) → [revised river](night-after.png) changed, in 6,062 pixels. The waterline and reflections move under the same lamps. Those existing studies have no site binding.

Run `node src/lookspage/day-ground/shots.ts --publish` for the day set, or append a view name such as `widest` or `pools`. For the control, overlay this proof directory and HTML on the starting checkout and run `node src/lookspage/day-ground/check-night.ts`. Set `NIGHT_CONTROL` to its absolute `shots/day-ground/night` directory for the revised run. The driver writes differences under `shots` and leaves all three archived series intact.

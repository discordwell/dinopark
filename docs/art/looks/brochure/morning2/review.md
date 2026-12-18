# First light

[Compare days](../../../../../look-morning2.html?days) · [All twelve gates](../../../../../look-morning2.html?view=morning-gate&days) · [Builder handoff](../../brochure.md#the-morning-after)

**Pair** puts the first pass on the left. **Compare days** puts the intact park on the left. Click a photograph to fill the window. I checked each print with the caption hidden. I also checked the opening, widest view and panel fit at the smaller 960 × 540 size of the builder references. The readings below are mine. The two-second count still needs an independent player.

| 1280 × 800 | Whole | After the night |
|---|---|---|
| Opening · 200 m | [Park](whole-final.jpg) | [Park](morning-final.jpg) |
| Widest · 273 m | [Island](whole-wide-final.jpg) | [Island](morning-wide-final.jpg) |
| Closest · 12 m | [Gates](whole-gate-final.jpg) | [Gates](morning-gate-final.jpg) |
| Basil · 12 m | [Rails](whole-rail-final.jpg) | [Waiting](morning-rail-final.jpg) |
| Bramble · 12 m | [Rails](whole-crew-final.jpg) | [Mending](morning-crew-final.jpg) |

**Pens.** The [old boards](control.jpg) nearly disappear. On the [first pass](morning-first.jpg) the larger badges covered animals and the [dark stars](morning-gate-first.jpg) looked filled. I reduced the maximum enlargement from 6× to 5.48×, cut hollow stars into a tilted red strip and kept the name, profile and need. I count seven red crosses (Juniper, Sorrel, Basil, Hazel, Quill, Nettle, Biscuit) and three gold hammers (Bramble, Moss, Fig). Rook and Marrow stay upright despite their pennants. Tracks now lead through the snapped fence. Only a crew sets out a striped barrier. Trees still hide some wire at Basil and a high board can hide part of the animal.

**Framing.** The [builder panels](panels-first.jpg) covered Fig and Rook on the left. [Opening one step wider and centring in the free space](panels-final.jpg) revealed all twelve without shrinking the palette. This extra pair compares framing with the finished art. It uses the builder's idle panels over the survey, including the new tile. The other park views leave the panels off to show the unshifted cameras. The game still needs the placements and framing in the handoff.

**Loss.** The [little flower flag](station-first.jpg) could be a second security badge. The [black mourning ribbon](station-final.jpg) has its own pale field above the left roof. [Marsh at station 14](station-near-final.jpg) has flowers and a name by the door. Station 18 on the right has neither. A closer look is still needed for the name. Long names retain the eight-position limit.

**Stake.** The [first square](palette-first.jpg) looked like an enclosure beside Shelter. A [striped pole](palette-final.jpg) now pierces the chalked earth. At 36 px the layout reads clearly. At 28 px the rear pegs almost merge with the line. No artwork forecasts the project or counts parts.

**Seals.** I left the [last card](../../../../play/builder/14-morning/r5-last.png) alone. I can distinguish the flask, heart, rising chart, columns, palm and quill at card size. The Ministry's strike and pale ink show the miss.

## Cost and repeatability

| Same camera, triangles / calls | [Original](control.csv) | [First](first.csv) | [Final](final.csv) |
|---|---:|---:|---:|
| Widest, ten broken | 465,142 / 905 | 390,448 / 287 | 391,704 / 287 |
| Widest, intact | 480,998 / 897 | 402,278 / 288 | 402,278 / 288 |
| Opening, ten broken | 448,966 / 862 | 375,098 / 264 | 376,354 / 264 |

Distant wire drops from 186 to 22 triangles per bay. Joining the static paths, rails, ground and repairs saves hundreds of submissions. The shifted view with panels uses 392,320 triangles and 288 calls. Both guests and stencil passes count against 420,000 and 313.

The [survey](../../../../../src/lookspage/morning2/photo.ts) uses the follower's seed 12 cut, identical placements and staged night reports. I funded two yard moves to leave seven pens unfed and turned and moved Rook to bring its gate into frame. The real builder camera and renderer show the park at 1.14 s. Gate and station sheets use unscaled crops, with peak costs per exposure. Run `node src/lookspage/morning2/shots.ts test` for fresh sequential pictures in `shots/morning2`. Use `COMPACT=1 node src/lookspage/morning2/shots.ts test panels` for the smaller window. The `final` pass checks the budget, gallery and image pairs.

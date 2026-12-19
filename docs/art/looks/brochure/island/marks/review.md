# The island’s small pictures

[Proof page](../../../../../../look-island-marks.html) · [Calls, sizes and cost](../../../brochure.md#small-pictures-on-the-day-screen) · [Previous map](map-before.png) · [First counts](first.csv) · [Final counts](final.csv)

I read both sets at 1280 × 800 with **Hide captions** on, then restored the labels to check my readings. This is my own second look. I know the game. The cold account came from the shared `play-island` worktree because this branch lacks `docs/play/island-x`.

| First → final | What I read and changed | Still uncertain |
|---|---|---|
| 1 · [Heads](heads-first.png) → [final](heads-final.png) | I could pick out the horns and crests, but natural gold looked painted. I opened the eyes, curved the jaws and gave the six tins a glint. The glint survives the gold 20 px rung. | At 20 px the plates can look like another crest. |
| 1 · [Map](map-first.png) → [final](map-final.png) | The tint swallowed the canopy. I broadened the backs, kept a dark edge and raised a swatch only over painted pens. A trial with empty signs covered part of the landing. | Moss on grass is hardest. At this distance I can match a colour more reliably than a species. The loose coats are staged because the current counts carry no paint. |
| 2 · [Speaker](visitors-first.png) → [final](visitors-final.png) | I saw a holiday guest with a stick. I brought the stock across his shirt, cleared the scope and kept the smile and broad brim. Now I see a sporting guest. | At 34 px the prices do most of the work of saying he pays. |
| 3 · [Request](visitors-first.png) → [final](visitors-final.png) | The thought dots made the head a wish. I enlarged the jaws to match the lot below. | The bubble gives no buying instructions. |
| 4 · [Ride](tools-first.png) → [final](tools-final.png) | At 21 px I saw a knot of reins. I dropped the thin lines and separated the red rider, bent leg and long neck. | Easier on the 36 px switch. |
| 5 · [Land](land-first.png) → [final](land-final.png) | I saw feeding, sight, shelter, shore and peaks. Two cover values tied. Six bars separate every terrain’s cover. I raised the hidden snout and added a location pin to the hotel. | The pin suggests proximity but gives no exact reach. Close view values can share a step. |
| 6 · [Wheel](tools-first.png) → [final](tools-final.png) | The old mouse just sat there. I separated the lenses and matched their heights to the two arrows. Now I read roll up to magnify, down to pull back. | The mouse alone cannot tell me where the camera centres. |
| 7 · [Build](tools-first.png) → [final](tools-final.png) | A post behind a rising shield and a white exit arrow over lane stripes read separately from the jeep. I kept both after the covered comparison. | The road could also mean directions. The green sign carries the exit cue. |
| 8 · [Seal](visitors-first.png) → [final](visitors-final.png) | The palm, sand and waves match the original screen crop. I kept the impression intact and moved the factory beside the other wax. | The palm alone could mean tourism. The Tourist Board has a blue seal. |

Run `node src/lookspage/island-marks/shots.ts test` for sequential photographs in `shots/island-marks`. Set `HIDE_CAPTIONS=1` for the covered reading. The first set is from `873308f9`. The old map column uses the animal cuts at `9efc0250`, reproducible with the `before` argument. All comparison plates stage the controls. Only the map draws live 3D. The old map file has eight live columns and the final file has seven plus the reference crop. Use the hundred-body test for equal populations.

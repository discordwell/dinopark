# The ice cream walk

[What the game must supply](../../brochure.md#the-ice-cream-walk) · [Changed frames and costs](frames.md) · [Proof scene](../../../../../src/lookspage/crowd/main.ts)

Forty guests on 216 m of public walk. Read left to right from the wire pen **01** through electric **03** to heavy **05**. The camera uses the game's 45° yaw and 30° pitch. The photographs keep all 1440 × 900 pixels, including the empty land around this small test park. Open the middle pair at actual size first.

| Camera | Original | Revision |
|---|---|---|
| Near, step 4, 60 m half-height | [Before](near-before.png) | [After](near-after.png) |
| Middle, step 7, 200 m | [Before](middle-before.png) | [After](middle-after.png) |
| Widest, step 8, 273 m | [Before](widest-before.png) | [After](widest-after.png) |
| After closing, eye height, 288 × 180 print | [Before](night-before.png) | [After](night-after.png) |
| From the first viewing point, step 0 | [Before](counter-before.png) | [After](counter-after.png) |
| Outfit study at scale 1 | [Four](hats-before.png) | [Twelve](hats-after.png) |
| The same clothes in the night print | [Four](late-before.png) | [Twelve](late-after.png) |

## Second reading

| Subject | Before | What changed after looking at the first photographs | What still gets lost |
|---|---|---|---|
| Guests | Dark packs and shorts, four outfits, 3.2× at both long distances. | I kept the native body and arm joints, broadened the sleeves, and gave the peaked cap, high knot, sun hat and bucket hat three shirt colours each. A hat fits the contract and needs no separate moving joint. On the second pass I raised the middle scale from 4.08× to 4.35×. | A facing pair can still merge behind the viewing stairs. The hat and feet carry the person at park distance. Individual expressions are out of reach. |
| Walk | Pale paving, benches, lamps and a red rail. | A single square bin vanished beside the kiosk. I paired the lids in cream and gold, enlarged the walk props on the map, and repeated the bright parasols and pennants more often than the counter. At middle size the bin is a squat block below the first canopy. Walkers have a separate coloured head, shirt and stride. | At the widest view the bin reads as furniture. Pip's arrows need the near view. |
| Pens | The wire boundary broke into dots. The cream disc sat square to the camera. | A continuous dark teal rail survives between the white stakes. The gold electric rail and red caps leave a band of open wire above a plinth. Heavy keeps its cream face. All three read differently in the middle pair. The first disc-free numbers still looked like labels, so I turned the lettering, brush marks and tracks together on the turf. | A tree or animal can cover the paint. The gate posts keep the same digits. Single-cell pens have half the lettering height of these 48 m squares. |
| Colour | The red viewing awnings already worked. The feeding deck and station disappeared into darker details. | I kept those stripes, put gold shade over the feed buckets and tipped the station shield against a turquoise roof. The kiosk and parasol repeat the red and teal between stops. | The station roof takes the most space. A foreground station can hide the far lane. |
| Night | The same walk was nearly bare. | The daylight positions survive. Flags hang still, one shade rib sags, a bin catches paper, Pip points askew, the flowers droop and the kiosk shutter stops halfway over a dark counter. I moved a lamp that hid the clothes in the night study. | The shutter edge and striped roof outlast the scoops in fog. The walk is empty after closing. The two outfit studies isolate the people. |

Customer side at scale 1, under the ordinary walk lamps at night. [Pip, ices and flowers by day](stand-day-after.png) and [after closing](stand-night-after.png). [Flags, twin bin and table by day](table-day-after.png) and [after closing](table-night-after.png).

## Repeat the photographs

Open `look-crowd.html`. Left and right change the view. B recalls the original exposure, or switches day and night in the two customer studies. Up and down step the live pose by 0.25 s. The page draws once per request.

Run `node src/lookspage/crowd/shots.ts --publish` for the revisions. Run `node src/lookspage/crowd/shots.ts controls` to compare the recalled middle view with the saved file and check navigation. The old exposures use the same scene, 1.14 s, seats, lamps, paths, trees and guest positions. They omit the six new walk pieces and use the original wardrobe, guest scale, pens, platforms and station.

To remake the controls use a temporary copy of `598ecee` with dependencies available. Copy in `look-crowd.html`, `src/lookspage/crowd/` and the brochure kit's `guests.ts`, `walk.ts` and `index.ts` for the page imports. Keep the old assets, contract, stock, plates and batches. Run `node src/lookspage/crowd/shots.ts --original` there and collect `shots/crowd/*-before.png`. The old registry has no kiosk. The script checks this before writing a control.

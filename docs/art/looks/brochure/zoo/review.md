# The zoo and the move

[Proof page](../../../../../look-zoo.html) · [Game handoff](../../brochure.md#the-zoo-and-the-move) · [First counts](first.csv) · [Final counts](final.csv)

Use **Pair** for both passes, **Buy both** for the change of ownership, or click a photograph for 1280 × 800. I read each frame without the caption. This is an artist's review. No player has tested the marks yet.

The [opening](opening-final.png) uses the builder's gate camera. The [whole park](sale-final.png) is at step 8, the [walk](walk-final.png) at step 5. At step 0 only one tower fits, so the eight close views pan along that same walk. Five pens and eight spots on a 26 × 16 survey let every mark sit beside its neighbour. These are staged examples of the art. The rules decide what five pens can earn.

| Subject | Reading and second pass | Still weak |
|---|---|---|
| [Platform](plain-final.png), [tower](hunter-final.png), [five](five-final.png) | The badge picks out the upgrade. The crown, two floors and gold roof pick out the best one. The [first coin](jurassic-first.png) looked like a clock. I put a dollar and falling arrow on a [teal tab](jurassic-final.png), moved the binoculars inside the footprint and reframed to show the lifts. | [Large](large-final.png) and [colossal](colossal-final.png) share a ruler. Fangs and a [leaf](grazer-final.png) suggest diet. I could tell the coil from the [flower](cretaceous-final.png) at a distance but could not infer their periods. Name both in inspection. |
| [Threat](strip-final.png) | A fanged shield and a steady gauge read as a park instrument. I strengthened the [first lettering](strip-first.png), added a bevel and rivets and kept the same calm face at 0, ¼, ½, ¾ and 1. | The needle survives at 75 × 28. The name is tiny there. Use 150 × 56 when space allows. |
| [Fields](field-final.png) and [purchases](bought-final.png) | I could pick out both sale plots from the long yellow strips and hanging boards. I broke up the [regular rows](field-first.png) with uneven tufts and pale seed heads. The pasture disappears under a crossed board. | The hedges are still quite straight. At a distance they do more work than the wire. |
| [Street](street-final.png) | The [first gardens](street-first.png) repeated along the fence. Vegetable beds, pools and gaps in the far row now break up the houses. The shelter and parked cars tie the shuttle loop to the street. Simpler distant windows and trees saved 12,798 triangles. | The outer houses are very plain on a close pan. I kept them quiet so they stay behind the attractions. |
| [Letters](letters-final.png) and [all months](calendar-final.png) | Cup, chained gate, order, paid representatives, chart and hotel read in sequence. The [first chart](letters-first.png) looked like a contour. I added a palm and lifted the speech bubble clear of the representatives. | The calendar could count days without the word “months” beside it. The separate pay icon needs its action label. |

## Widest day frame

Same guests, arrivals, far wire, joined ways, two stencil passes and 273 m half-height at 1.14 s. The proof omits the automatic coast in every case to isolate the cost of the suburb. The blue outside the control is the clear colour. Measurements are from the builder renderer. The strip and letters are inline SVG.

| Final exposure | Triangles | Draw calls |
|---|---:|---:|
| [Eight plain platforms](control-final.png) | 154,689 | 142 |
| [Same with suburb](edge-final.png) | 177,829 | 143 |
| [Seven upgrades and two sales with suburb](sale-final.png) | 171,554 | 154 |
| [Same after both purchases](bought-final.png) | 165,494 | 152 |

The suburb adds **23,140 triangles and one call**, down from 35,938 in the first pass. A tower uses at most 1,437 triangles at three or 2,207 at five in two calls plus 48 or 60 stencil triangles. Replacing seven detailed plain platforms saves enough triangles to cover the two 5 × 16 fields (3,066 each) and signs (60 for sale, 96 bought). Each field or sign takes one call. Every frame is within 420,000 triangles and 313 calls.

First photographs from `ad2ec835`, final art from `a8dd715e`. The second pass also joined the lane ends. Compare costs within the same pass. Run `node src/lookspage/zoo/shots.ts test` for fresh local copies or substitute `final` to replace the final photographs and check every pair. The page opens only by its own URL. The game has no import, preload or link to the move prints.

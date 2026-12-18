# After closing

[Open the contact sheet](../../../../../look-night-light.html) through the dev server at `/look-night-light.html`. Left and right change views. D, B and A expand one print. Space puts the three together. [Game changes and lamp table](../../brochure.md#night-light-r102).

I rebuilt the five situations from the stranger's frames. The JPEGs give no camera transforms or saved simulation. These are controlled kit photographs of those subjects, so the numbers below describe the PNGs here. The two nights have the same placements, player-height camera, 52° lens, half-second poses, 320 × 180 sight pass and signal marks. Day uses the builder camera over the same site. No HUD, rain, replay or extra photographic lights. The flare comes from the posed rig. The silhouette uses the unmodified idle animal as a scale check. The guard is part of the booth.

## Second reading

For each revision I asked whether I could name the thing, then whether I could tie it to the day view. I reshot after the first inspection. The flare initially went orange under the eye light, the paving disappeared under the large lawn, and the rear stencil read backwards. The next close pass caught two arrows pointing at one another and an empty panel between the rifles. Both now carry the day shield and a lock. The powered window needed its own test because it covers the original rear plate.

| Subject | Near-black before → after | What I could name and what tied it to day | What still gives me pause |
|---|---:|---|---|
| [04 Outside](outside-after.png) | 90.7 → 72.1% | Dashes became the pennant fence beyond the overturned pushchair. The white lantern picks up Pip, grass and the yellow brick walk. | The palm at right almost disappears. The pushchair can read as a bag. |
| [06 Ices](ices-after.png) | 79.3 → 65.9% | The dark stall now has a warm strip under the striped canopy. A hand has slipped down the shutter above the spilled drinks. | The roof cone reads later than the stripes. |
| [07 Wire](fence-after.png) | 85.4 → 60.2% | Folded stakes became the upright survey fence with its rail and discs. The flare stains the clamp, posts, brick, gun and air. | The red swallows the near cap's teal. |
| [09 Between pools](empty-after.png) | 79.8 → 65.7% | A white patch became red-lit courses leading to a second pool under a banner. Palms frame the same walk. | A turn away from that post still needs the next marker. |
| [10 Gate](gate-after.png) | 63.8 → 66.9% | Washed-out piers now have crooked 03 plates, a separate broken bay and a dark track through open leaves. | The mud merges with some joints. |
| [11 Rear plate](plate-after.png) | 65.9 → 75.1% | The bolted grey close-up matches the station's cladding. A locked teal plate now repeats its roof star and SECURITY. | At a grazing angle the next stamp crowds the first. |
| [03 Number](number-after.png) | 60.4 → 55.8% | A bright red mount became the day sign hung askew in its own trim. The separated latch and stripes show the gap. | From here the other leaf is off screen. |
| [Command](dome-after.png) | 74.6 → 79.0% | The red word now hangs off torn ribs against the teal crown. A pool picks out the doorway. | The crown is easier to lose than the word. |
| [08 Grille](grille-after.png) | 69.5 → 62.7% | The white disc became narrow caged glass behind slats. A palm print sits beside it. Cap, eyes, fingers and bars still identify Security. | The letters run out of frame up close. |
| [Counter](counter-after.png) | 64.1 → 59.8% | Glare gave way to a lit entrance and dispatch window under the same letters, star and sea-green trim. | The sentry is small at this distance. |
| [Powered rear](seal-after.png) | 8.3 → 36.3% | Featureless white glass now has wire, a gold rail and the locked Security plate. The usable opening is round the front. | The upper pane still catches hard light. |
| [Rack](woken-after.png) | 7.8 → 25.5% | The blank space behind the cradles now carries the station stamp between the steel bars. | At this distance I can identify the station more easily than the rack. |
| [Electric](feed-after.png) | 89.1 → 55.4% | A few pennants now hang over a violet conductor and its pool on the pen floor. Gold rail and red-capped cream posts match the plan. | The pulse is on here. A still cannot demonstrate the rhythm. |
| [Floodplain](pond-after.png) | 93.8 → 73.6% | The dark basin now has blue-green crests under the palms of the same exhibit. | Weakest match. Without a bank lamp I can name the water but cannot distinguish this pen from the river. |
| [Ticket hall](hall-after.png) | 71.3 → 75.1% | A bleached sign became the familiar cream letters under Pip, above separated roof wings and a damaged threshold. | The parasols at the sides read only in silhouette. |
| [Arch](arch-after.png) | 91.5 → 78.5% | The black entrance became a worn red and cream arch with the badge on its crown and the same lamp banner below. | The farther foot stays dark. |
| [Landing pad](pad-after.png) | 77.6 → 65.0% | The bright cabin now overlooks a weathered H, teal landing circle and gold rim. I shortened the runway pools to keep the hands legible. | The windsock is above the view. |
| [River](river-after.png) | 92.1 → 59.7% | A lone glint became a broken lantern reflection across shallow green water with a sand edge and planted bank. | The far verge reads as one clump. |
| [Silhouette](silhouette-after.png) | 84.9 → 79.6% | The flat line behind the tyrannosaur now separates its back and head from the palms across the same walk at 21 m. | The legs run into the ground. |
| [Switch](switch-after.png) | 66.1 → 61.8% | The grey box now shows yellow switchgear, a red handle and its dead mast's spill between viewing-platform supports. | The mast itself is overhead. |

Near-black means below 35/255 after averaging out the ordered threshold. I counted bytes below 35 in `convert frame.png -colorspace Gray -statistic Mean 3x3 -depth 8 gray:-` and divided by 57,600. The first five average **79.8% → 66.2%**. Mean grey rose from 21.6 to 27.9/255 in these reconstructions. The extra light falls mainly around the flare and kiosk. I kept the local pools strong enough to read the post and shutter. The zenith and unlit ground can still print zero.

## Cost and reproduction

One Chromium page on SwiftShader, one warm exposure then one timed still per view. Wall time spans scene, sight, marks and synchronous one-pixel readback. It excludes build, upload warm-up, PNG encoding and simulation. The shared host's load varies substantially. Each time represents one still. The packet specifies asset and draw ceilings and texture budgets but gives no numerical wall-time ceiling.

| Measure | Control triangles / calls / ms | Revised triangles / calls / ms |
|---|---:|---:|
| Slowest in each set, powered rear | 2,527 / 10 / 1,163.9 | 2,527 / 10 / 675.4 |
| Most triangles, flare at wire | 10,237 / 20 / 335.0 | 10,231 / 20 / 406.6 |
| Most calls, first step | 6,589 / 32 / 249.5 | 6,537 / 34 / 583.1 |
| Full 16 slots, landing pad | 4,202 / 9 / 1,101.2 | 2,854 / 9 / 470.4 |

The raised horizon exposes more distant signal strokes. Some outdoor samples cost more. The pad initially reached 1,646.8 ms. A camera over the solid inner slab now submits only the roof portion of the active shell and restores the full draw range after rendering. Rays entirely above the roof skip the seven vault lamps. There is still one stock draw per shell. The existing night sheets take 1,376,256 bytes. Tiles 46–51 reuse them. No new contract names, variants or clips.

I used the [same camera source](../../../../../src/lookspage/night-light/photo.ts) over the unchanged kit at `af56c87` with `node src/lookspage/night-light/shots.ts --before`, then ran `node src/lookspage/night-light/shots.ts --publish` here. Copy the control files ending in `-before.png` from the control's `shots/night-light/` alongside the new shots. The staffed rear was an additional control with the same method. All 20 day PNGs compared byte for byte. The gallery decoded all 60 at native size.

The map lens belongs to the game's replacement material. The packet gives the sampling change. The real route still depends on renderer hookup, lamp placement and the power state. These photographs cannot guarantee a focal object at every possible bearing.

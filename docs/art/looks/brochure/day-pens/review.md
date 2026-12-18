# Inside the fence

[Proof page](../../../../../look-day-pens.html) · [Game calls and scales](../../brochure.md#inside-the-fence) · [Control counts](before.csv) · [Revised counts](after.csv)

Start with the [scripted park before](survey-open-before.jpg) and [after](survey-open-after.jpg). The stegosaurus now shows plates, head and spike tips together. The blue raptor stands above the feeding rail. Use the arrows to step, B to flip, A to return and Space for a pair with the control on the left.

## Two passes

These are matched 1440 × 900 stills from the builder camera at 1.14 s. Single pens use 80 m half-height at opening and 22 m near. Each row gives **bare frame percentage / visible animal length in pixels**. I counted the exposed turf and earth, including tracks, mud and shadowed soil, in a second depth-tested colour pass. Plant faces, water, rocks, fixtures and ground outside the pen are excluded. Length is the longest straight line across the visible silhouette, so a turn affects it. The [first study](study.jpg) is in alphabetical order. The final column links to the corresponding close-up.

| Resident | Before | Study | Final | What changed on the second pass and what remains |
|---|---:|---:|---:|---|
| Gallimimus | 55.8 / 94 | 38.5 / 365 | [32.4 / 365](gallimimus-near-after.jpg) | The tiny runner on straw got a dark saddle and orange flanks. Aligned dry tufts replace scattered shards. Gold feet still blend into straw. |
| Stegosaurus | 78.9 / 106 | 27.6 / 486 | [25.7 / 486](stegosaurus-near-after.jpg) | A pink rear view became a purple flank above fern fans. The neck and tail open on the stride. They still overlap briefly in a turn. |
| Triceratops | 80.9 / 161 | 32.8 / 507 | [34.2 / 506](triceratops-near-after.jpg) | The scratched brown slab became a stepped clay bath on lime grass. I cleared the clover and turned green prints brown. The rim still looks regular. |
| Diplodocus | 86.7 / 466 | 32.3 / 679 | [38.8 / 679](diplodocus-near-after.jpg) | Flat mint became jade shallows with lilies and a tall rack. Quieter paired leaves give the blue neck room. The longest view still foreshortens the tail. |
| Dilophosaurus | 49.3 / 98 | 19.9 / 413 | [20.1 / 411](dilophosaurus-near-after.jpg) | A small orange shape gained a clear double crest against emerald sedges. I grouped the ferns. This is still the busiest bank. |
| Velociraptor | 52.0 / 57 | 27.9 / 351 | [25.3 / 349](velociraptor-near-after.jpg) | A tray-sized blue mark became a cobalt runner with a turquoise back. I separated the dry and wet plans. The forearms disappear first at distance. |
| Tyrannosaurus | 87.9 / 161 | 35.0 / 581 | [41.1 / 581](tyrannosaurus-near-after.jpg) | The rib cage gave way to a hill of dark rock and heavy prints. Clearing the tread cost coverage. This is the most open frame. |
| Compy | 56.0 / 11 | 25.3 / 167 | [25.0 / 248](compy-near-after.jpg) | A speck became a red hatchling among straw nests. Leading with the shoulder rescued the end-on study. The far profile remains the hardest to identify. |

**One recipe or two places?** In the [first pair](neighbours-study.jpg) the same orange scratches covered both runs. In the [final pair](neighbours-final.jpg) 04 opens around a palm pool and 05 follows a dry sandstone ridge with windblown grass. Two places, still related by the sand and hide colours. See the [six residents together](park-six-after.jpg) at 104 m between the [opening crop](park-open-after.jpg) and [far view](park-far-after.jpg). Three plans per species, reflected on alternate repeats, keep the low viewing side. The rectangular fences still repeat.

**Food and spectators.** The red lumps, comb and standing ribs went. A single joint with a pale bone now lies broadside on a block. Grazers get hay or high browse. I checked the length of each fallen trunk against the curved bank. The day crane became a [striped counter and front row](deck-after.jpg) with a [browse menu](browse-after.jpg). The awning shades some food and hats barely clear the rail close up.

**Signs.** The [gate](plaque-after.jpg) replaces system digits with the park's stroke lettering and an animal profile. The [unseen control](unseen-before.jpg) has the original floating alert. Its [replacement](unseen-after.jpg) hangs from the gate. The eye reads more clearly close up. Keep the card for the full explanation.

## Limits and checks

The [flock](flock-open-after.jpg) and [far flock](flock-far-after.jpg) stage two trios on separate phases of the normal walk. No extra animal enters play. I sampled each full rig at 144 points plus six phased residents in the smallest survey. The least measured clearance was .94 m. Turning can reduce scale visibly. Wide variant 81 combines each posed animal into one draw from 135 m. My first reduction shortened tails, so I kept the spines and pinned the ends of horns and toes. The distant body loses some stripes. Its tested bounds differ by under 4% of native length in 24 walking and idle samples.

| Widest frame at 273 m | Before, calls / triangles | After, calls / triangles |
|---|---:|---:|
| [Six staged pens](widest-after.jpg) | 300 / 289,931 | 264 / 271,419 |
| [Seed 1, careful build](survey-wide-after.jpg) | 327 / 430,399 | 303 / 419,600 |

The second fixture uses the scripted first operations park, original builder entities, guests, entrance staff, lab keepers, arrivals and both shadow passes. Its control exceeded the supplied 313 / 420,000 budget. Only 400 triangles remain in that revised frame. The [actual opening](survey-open-after.jpg) is 81.32 m and [two steps out](survey-far-after.jpg) is 181.27 m. The proof supplies the new renderer calls. The game still needs the [connections](../../brochure.md#inside-the-fence).

**R102.** The eight night pairs show the same surveys with the animals gone, one ordinary lamp and the 288 × 180 sight enlarged fivefold. The unlit bank is hard to read, especially in the tyrant pen. I compared PNG hashes for 432 existing night exposures against the live control. All 230 night-read, 182 night-life and 15 other night-light shots matched. The [five changed pairs](night-changes.png) show new ground or silhouettes behind the electric feed, flare fence, gate and number, then a new lily channel under the palms. Native scale, lights, fog, gates and the damaged night deck remain.

Run `node src/lookspage/day-pens/shots.ts --publish --before` then the same command without `--before`. The control reads the original cuts from `ccb797ba`. Use `node src/lookspage/day-pens/night.ts --before` then omit the flag to compare night prints. Run each separately. `node src/lookspage/day-pens/surveys.ts` checks all 2,016 unreserved layouts without a browser. The largest uses 8,967 triangles plus 324 in the stencil.

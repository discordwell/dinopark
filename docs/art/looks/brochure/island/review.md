# The island by day

[Proof page](../../../../../look-island.html) · [Screen handoff and sizes](../../brochure.md#the-island) · [First costs](first.csv) · [Final costs](final.csv)

I photographed the two maps first in the game's dimetric camera. Use **Pair** on any of the 26 views, then click a photograph to see its 1280 × 800 pixels. **Both maps** compares [arrival](arrival-final.png) and [twelve zones](settled-final.png). **Live** opens the moving study. The printed map is seed 2 from the rules lane. The staged numbers show the space needed by the screen. They do not predict a playthrough.

## Second reading

With the captions covered, the first place I would take is the open green zone one plot down and to the right of the landing. I can see room for a safari and a loop there. The solid outline picks out our plot among dotted fields. In the second map I count three red-roofed hotels along the left side of our land. I follow the gold jeep badges to the loops. In the top right sign sample I count six blue or red pack heads, three red, even though the pack arrow is rising. Five sits on the green middle of the rail. These are my own readings. The two strangers played the earlier grey prototype.

| Item | First reading and change | What still needs care |
|---|---|---|
| 1 · [First map](arrival-first.png) | Cell stripes distracted from the land. I shaded shared corners by world position, opened gaps in the grass, kept the dense canopy and added a palm fringe, reef and offshore keys. | The survey is still rectangular. The coast softens the outline most along the long sides. |
| 2 · [Edges and settings](settings-final.png) | Two differently phased dashes made some wild edges look owned. I started both runs at the same vertex and thickened our cream line. Hover, selection, refusal and the high-land glow stay flat. | A lit edge temporarily covers the line. Keep the hover words visible. |
| 3 · [Landing](landing-final.png) · [Opening](unpack-final.png) · [Upgrade](runway-final.png) | Stripe and window detail faded into the strip. I lifted the paint, picked out the control glazing and gave the hinged crate a clear name plate. The larger jet follows the longer strip. | At map scale the names need the animal bar. The opening photo enlarges the dropped crate to show the action. |
| 4 · [Town](town-final.png) | The first rooftops could pass for more hotels. I kept the square and market, added windows by the belfry and moored an outrigger to the jetty. | The church and stalls blend at range. Give the whole place one Town hover. |
| 5 · [Resorts](hotel-final.png) | The first pool and terrace hardly changed when full. Two gold flags, gold rails, more guests and bright parasols make the difference clearer. | I can count towers more readily than full ones. Give precise occupancy on inspection. |
| 6 · [Pens](bar-final.png) | Strengthened the soil and back planting on the kit pens, moved them off the track and tried a three-pen zoo beside one resort. | The largest exhibits need their own spacing. This layout fits two small pens and a medium one. |
| 7 · [First](settings-first.png) · [Switches](switches-final.png) · [Open](focus-final.png) | I joined the tyre marks at corners, strengthened the jeep and repeated the four silhouettes on the pins and switch. Selection zooms in to keep every price and monthly pay inside the diamond. | On a retained track the badge is the clearest sign of the current setting. The open switch hides some road. |
| 8 · [First](signs-first.png) · [Six signs](signs-final.png) | Ten small heads per row merged. Six leave two equal rows for a dozen. A disc behind each arrow, red heads first and a separate gold suggestion help distinguish forecast, shortage and Keep. | Four rows obscure part of the herd. Read **+N** as extra rows and show the exact counts on selection. |
| 9 · [Security](signs-final.png) | The first small scale was easy to miss. I strengthened the mint 3–7 band and kept cream at either end. The proposed number has a dashed rim. | At 56 px the number carries more than the rail. Keep the advisor's explanation. |
| 10 · [Map pieces](stock-final.png) · [Services](services-final.png) · [Stalls](stalls-final.png) · [Build bar](bar-final.png) | I separated touching buttons, cleared the plots for both crops, added stall windows and hay, and kept a saddled triceratops out front. Gold posts and a blue channel distinguish the built edge from ownership. | The station and armoury share a kit silhouette. Use the shield and store icons beside their names. |
| 11 · [Marks](settings-final.png) · [Close](safari-final.png) | Spread the groups, staggered the feet and turned more animals into profile. Gold runners, blue packs and turquoise frills lead to the kit animals up close. | Two small hunter species share the blue mark. Use the sign for species and numbers, especially in forest. |

Compare wild and built [grass](grass-final.png) / [Tours](grass-built-final.png), [forest](forest-final.png) / [Hunt](forest-built-final.png), [scrub](scrub-final.png) / [small zoo](scrub-built-final.png), [beach](beach-final.png) / [small zoo](beach-built-final.png) and [high land](high-final.png) / [Roam](high-built-final.png).

## Repeating the measurement

Run `node src/lookspage/island/shots.ts test` for a fresh sequential set under `shots/island`. Append a view key such as `settled` for one frame. The first photographs come from commit `86fa7eb5`. The current art produces the second pass.

The [first settled frame](settled-first.png) cost 194,841 triangles in 125 calls. The [revised frame](settled-final.png) costs **229,124 in 131** including both stencil passes, three zones of each setting, three resorts, seven pens, three tracks, herd marks and visitors. All twelve signs and chips are SVG overlays. Arrival costs **178,151 in 58**. A single mesh per ground, two instanced batches and lighter far animals and exhibits leave room under 420,000 triangles and 313 calls. Check again for larger populations.

The proof and its separate kit have no entry in the normal game. Keep them out of the eager asset list, the kit barrel and any tooltip or preload table. The earlier coast and the existing move letter prints are the other places to guard.

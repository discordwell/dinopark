# After closing

[Proof page](../../../../../look-night-core.html) · [Game handoff](../../brochure.md#the-nights-core) · [First costs](first.csv) · [Final costs](final.csv)

Choose **320 × 180** for the smallest print. At **1440 × 900** click a frame to see the game's 288 × 180 exposure enlarged five times. **B** changes passes. **Blind count** hides and shuffles the lamp count. These are staged views through the night renderer and my own review. There was no new player test.

| Piece | What changed after looking at the first prints | What still strains |
|---|---|---|
| [Lever](final/front-20-dark-up-2-320.png) | The [thrown grip](first/front-3-dark-down-3-320.png) still asked to be pulled. Dimmed the grip and arrows, left the white pilot steady and lowered the horn clear of the raised [E](final/grip-1.6-320.png). The red row records the call, so it stays comparable with the brass after the throw. | At 20 m the gaps are a pixel or two. Turn the case to the approach. The count is easier than the handle position. |
| [Rack](final/rack-20-16-320.png) and [brass](final/marks-320.png) | The [far mark](first/rack-20-16-320.png) ate the top row. Faded it earlier on approach. Four brass seats, a gap, four more, then repeat above. Copper points distinguish the live marks from hollow cases. | At 20 m a second row reads as plenty. The rounds are enlarged broadside silhouettes for the path. |
| [Shelter](final/door-5-2-320.png) | Kept [J's](../../../../play/breach-j/s05-h-door-lamps.jpg) tight black divisions and red-to-white change beside the bar. A [rail crossed the last hole](first/door-5-5-320.png). Stopped it at the box and trimmed the printed edges. | At [20 m](final/door-20-2-320.png) the jamb tells how many. The corner row carries the identity. |
| [Ink](final/ink-320.png) | The [first map](first/map-320.png) lost the flask. Shifted the crop to keep [seven](final/map-320.png) inside the folds. Reused each blue outline in the door and the corner. [Crosses](final/crossed-320.png) belong to individual jobs. | Gallimimus and velociraptor are the easiest pair to confuse at socket size. The long neck and raised claw need a second look. |
| [Heavy gun](final/heavy-idle-0.55-320.png) | The [cuff hid the shell](first/heavy-reload-0.85-320.png). Rolled the tray toward the hand so [one blunt red load](final/heavy-reload-0.85-320.png) shows. Repeated the flared muzzle and two bands [behind glass](final/armoury-10-140-320.png). | At 20 m the gun's bulk and the light behind the hooks carry more than the bands. |
| [Keys](final/keys-3-320.png) | After both passes on the four pieces, cut a taller centre and flat feet for the [small W](first/keys-3-320.png) and tightened Shift. | Shift needs the long plate. Keep it on a clear wall within 3 m. |

## Cost and reproduction

Same 22 m camera, road, path, plants, rifle, hands, marks and print. Neither frame has a mast. The [control](final/control-320.png) uses the retained breaker 0, staffed station 0 and closed mask 323. The [new frame](final/wide-320.png) uses 14 up, 116 staffed and five sockets with two filled. **7,829 triangles and 20 calls → 7,638 and 20** in both formats. Canvas HUD strokes add no WebGL draws.

Peak triangles / calls in the new variants are 238 / 2 for the lever, 716 / 1 for security, 856 / 1 for the armoury, 2,424 / 1 for six sockets open, 806 / 2 for the gun during reload and 56 / 1 for Shift. No additional sheet or light slot.

Run `pnpm dev` for the page. Run `node src/lookspage/night-core/shots.ts test` for one serial capture to `/tmp/core-shot` with costs on stdout. Append view prefixes to narrow it. Use `final` in place of `test` to replace the published prints. Each pass has 354 views at two sizes. The [camera](../../../../../src/lookspage/night-core/photo.ts) uses the R102 eye and fixtures. Torch adds one local torch pool on the box. At each of the five sites it checks the separate red runs in the native print, across both poses, three distances, five counts and both lights. All 600 final lever exposures passed. A second check counted the brass through both rows of the window in all 36 station prints. This checks separation at the photographed angles, including [two under torch at 20 m](final/station-20-torch-up-2-320.png).

The photographs kept here are a selection (every one this review links, and the counts a person would check first). The whole set of both passes, 1,416 frames, is on branch `art/night-core` at `553db6ff`.

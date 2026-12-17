# Caldera Reserve

In plan, the Giltjaw is the first thing to find. Follow its banded spine from the turquoise spring to the gold lintel of the west gate. From the guest deck, the cap rail sits below the sightline to its feet. After the breach, that same lintel frames a displaced fence bay. The sodium lamp on the threshold catches the underside of an open jaw.

## Colour from above

Keep the park in related greens. Paint the paddock spring green `#92ac60`, the meadow fern `#759758` and the deep pool turquoise `#328e90`. Reserve the strongest hot colour and widest contrasting pattern for the animal. Cream concrete, petrol steel and mint caps connect the buildings. Gold marks moving clearance. Give every body a visible hue through its midtones and shadows.

Follow the marks along the spine in plan. At the breach gate, use the outline as well as colour: the smallest scavenger spans only a few dozen pixels at twenty metres.

| Species | Field colour | Back and flank pattern | Accent visible from above | Silhouette |
| --- | --- | --- | --- | --- |
| Giltjaw apex | Vermilion `#e65236` | Wide oxblood bars edged in apricot | Turquoise brows at the front of the barred spine | Heavy barrel, deep jaw and short forearms |
| Velociraptor | Lagoon `#247f88` | Narrow sea-glass-edged teal bars that turn down the haunch | Two ivory forks at the tail tip | Low feathered runner with a sickle toe and long counterbalancing tail |
| Dilophosaurus | Dusty rose `#b85e72` | Rose ocelli edged in shell pink across the ribs | Two magenta rails from the twin nasal crests along the neck and spine | Long notched snout, high paired crests and a deep breast |
| Compsognathus | Violet-blue `#8077ed` over mulberry | Pearl chevrons edged in violet, descending the flank | Pale arrowheads on a narrow spine | One-metre scavenger with a fine tail, short arms and raised little head |
| Triceratops | Silver sage `#a4c4ae` | Deep eucalyptus scallops with pale margins | Broad citron fan, dark rolled rim and three pale horn tips | Low domed shield over the neck, forward horns and four load-bearing feet |
| Stegosaurus | Heather `#a36db2` | Wavy damson bands with orchid edges | Alternating rose-lilac plates and an ivory four-spike tail | Arched hip above a tiny low head, tall swept plates |
| Gallimimus | Saffron `#eda33b` | Ochre tail bars behind a scalloped cobalt shoulder saddle | One cream-edged blue saddle | High S-neck, small bill, muscular thighs and long lower legs |

## How to build an animal

1. Author in metres, facing +Z, with the root on the ground. Use `animalRig()` and its `joint()` method to place the pelvis, chest, throat, skull, rear jaw hinge and three tail pivots. Draw the side profile before placing details.
2. Use `trunk()` for the tail, pelvis, ribs and throat. Drop the breast below the elbows and tuck the belly toward the pelvis. Give `hindLimb()` a socket spanning the hip, joint positions, calf sections, toe scale and pigment. Use `trunk.arm()` for a shoulder or `hoofLeg()` for a load-bearing foreleg. Call `trunk.build()` after registering every socket: the ribs and limbs then share vertices and normals. The Giltjaw keeps its original loft profile in the same hind-limb builder.
3. Use `muzzle()` for both jaw profiles. The oral vault and outer hide share a lip contour. Seat each `tooth()` there and weight the folded mouth corners between skull and mandible. Keep the brow low and broad, with an inset eye and a tapered snout.
4. Paint a pale belly and saturated flank. Pass field, edge and marking pigments to the species finish. Use `coatPattern()` on the connected skin or `stripedHide()` for the Giltjaw. It samples bind-space coordinates so a stripe wraps from the back onto the moving thigh. A seeded 256² scale field breaks up the grazing highlight. Give tongue, palate and enamel a wetter finish. Call `bind()` to merge surfaces by finish across the skeleton.
5. Implement `setPose(clip, seconds)` and `clipLength(clip)`. Drive `plantLeg()` with toe targets in asset space. Add the definition to the shared registry. Release skeleton, geometry, materials and textures when the instance leaves the scene.

## Weight in one frame

| Clip | Seconds | Read at the midpoint |
| --- | ---: | --- |
| Idle | 3.80 | Both feet planted, lateral load through one hip |
| Walk | 1.46 | Pelvis over the stance foot, passing toes clear of the floor |
| Run | 0.74 | Trunk pitched forward, reaching foot loaded, trailing hock high, tail level |
| Attack | 1.25 | Hips drive forward, snout low, gape ahead of the snap |
| Roar | 2.80 | Chest rises into a curved throat, chin clears the spine, palate exposed |
| Death | 2.20 | Mass rolls onto the flank, head and tail settle, both feet reach the ground |

Walk spends 62% of its cycle in stance, run 43%. Attack and death hold their final pose. The other four repeat at their listed lengths.

## Park construction

Give security a pale communications dish and paired cooling banks, the gate twin chevrons on a gold lintel, and the viewing platform a striped canopy. Check each roof at builder scale with the labels covered. Heavy 8 m bays carry four box rails through diagonals into concrete shoes. Their 4.6 m posts rise above the hip. Guest barriers have slender uprights and a hand-sized cap. A visitor standing on the raised deck can see the floor inside the containment line.

Use `fixture()`, `block()`, `rod()` and `batch()` for rigid pieces. Fold leaves with `blade()` and build tree crowns from volumes. Group repeated plants into spatial cells and instance each species. Give rails a cross-section, clouds a sky dome and any future flame a volume visible from every approach.

## Light and budgets

Call `builderDay(scene)` for saturated sun, cool bounce and long caldera shadows. Call `breachNight(scene)` for the storm sky, rain, cold rim and blue-green distance fog. Pass absolute seconds to the returned `update(t)` and release the preset with `dispose()`. The night plate uses ACES filmic exposure 0.83. Set white lamp banks high and a sodium practical low enough to catch the jaw from below. Pass the same lamp positions and colours to the kit’s `practicals()` and `wetGround()` so the lamps and their reflections agree. At 25 m, preserve the jaw edge, belly value break and back bars against the treeline.

| Per asset | Triangle budget | Draw budget |
| --- | ---: | ---: |
| Apex | 20,000 | 8 |
| Small animal | 7,000 | 4 |
| Plant prototype | Below 1,500 | 1 |
| Fence bay | 1,500 | 1 |
| Signed structure | 4,000 | 8 |

At 960 × 540 the builder submits **187,092 triangles in 76 draws**. The apex costs **19,024 triangles and two draws**. The heavy bay costs 1,376 triangles and the light bay 136. The sea almond costs 1,188, the areca 1,068, the heliconia 1,056 and the rosette 104. Read the full animal and plant inventories and the visible scene pass on `window.__stats`.

Run `pnpm shots animal.apex` for the turntable, builder plan, twenty-metre breach view and clip midpoints. The miniature’s inset keeps the specimen beside the full 1.8 m keeper at one scale. Run `pnpm shots:lineup` for all seven profiles in a common orthographic projection. [Animal plates](animals/) · [Scale lineup](animals/lineup.png)

Run `pnpm shots:look` for the four park views and six Giltjaw studies. [Frame record](look/)

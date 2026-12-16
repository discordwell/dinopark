# Canopy · Caldera Reserve

A cinnabar Giltjaw patrols a turquoise spring, its gold orbital shelves catching sun above the heliconias. Sea almonds cast broad islands of shade across cream concrete and green enamel, with a striped awning marking the closest place a guest can stand. At dusk the same gold reappears on the open sluice, and the distance from its sill to those teeth becomes painfully short.

## Colour keys

| Role | Pigments, from base to accent |
| --- | --- |
| Soil, grass, spring | Outside fern meadow `#759758`, paddock `#92AC60`, sand `#DEC58E`, shallows `#68BBA7`, deep water `#328E90` |
| Foliage | Waxed leaf `#11745A`, midrib `#369E69`, new growth `#75AB48`, flower bract `#DD5F32` |
| Concrete, steel | Travertine `#E5D6AF`, footing `#ADAC93`, shaded enamel `#254D50` |
| Fence, hazard | Iron `#233E40`, top rail `#67BFA9`, moving clearance `#FFB63B`, alarm lens `#FF4620` |
| Large predator | Cinnabar flank `#E65325`, dorsal bars `#354345`, belly `#D9BB88`, orbital mask `#149E97`, horn `#FFBF45` |
| Pack hunters | Lagoon blue `#197F83`, throat `#EDBD77`, broken flank dashes `#263F46`. Keep the dashes readable where bodies overlap. |
| Large herbivores | Papaya ochre `#D69746`, broad saddle `#995C47`, dewlap `#E8CB88`. Give each herd member one large saddle. |
| Builder sky and fog | Zenith `#2BA6D4`, sea horizon `#C4E8D6`, fog `#A8D6CA` |
| Breach sky and fog | Storm ceiling `#40545C`, horizon `#FCBA52`, fog `#C5AD77` |
| HUD | Paper `#FFF3D7`, ink `#153D38`, brass rule `#ECB04C`, night plate `#243C36` |

## Construction

Start a theropod with transverse sections through the rib cage, pelvis, throat and tail. Skin their junctions continuously. Carry the belly below the chest, draw the waist inward before the neck, and keep the tail thick for the first third of its length. Widen the rear of the skull to house the jaw hinge. On the Giltjaw, a flattened snout, two swept orbital shelves and the long counterweight distinguish the animal at map distance.

Let the thigh penetrate the pelvis and the calf wrap the knee. Give toes separate loads and tapered claws. Seat eyes under bone, contour the mask over the skull, and span the moving mouth corners with pleated tissue. Avoid ball joints, billboard fins, detached facial discs and intersecting rows of identical teeth.

Use the roof to identify a building from above. The overlook has narrow alternating awning panels. Security has thick parapets, vent banks and a roof number. An 8 m heavy bay carries four beams into socketed, buttressed posts. A light bay has three slim rails and lets a guest see across it. Fold each leaf along its spine. Vary crown height and break leaf edges so light passes through in patches.

## Surface and light

Paint hides on seeded 1,024 × 512 canvases. Wrap the broad colour bands around the back before painting scale lips and sensory pits. A repeating 256² cellular height field breaks the grazing highlight. Use roughness 0.66 for skin and 0.52 for striated keratin. Allow eight materials on the apex, four on a small hunter, one on a fence or plant and five on a signed facility. Batch rigid details together within each joint. Use 512 × 128 emissive signs, a 1,024² paddock painting and a mirrored 512² meadow tile.

Use sRGB output. Aim directional lights from the following world coordinates toward the origin. Day sun is `#FFF0CF` at (28, 44, 23), intensity 2.30. Hemisphere sky/ground is `#DEF5FF` / `#8E9E91` at 1.18. A cool rim `#D0F4F2` at (−24, 16, −30) adds 0.68. Linear fog spans 52–146 m in plan and 13–122 m on the terrace.

At breach, lower the sun to (−23, 17, −53), `#FFD181` at 2.40. Use `#D6D7BC` / `#68615A` hemisphere at 1.12 and `#F2C799` fill from (5, 4, 6) at 1.02. Fog spans 8–95 m. The sluice has a `#FF5136` point source at 12 cd with 22 m reach. Both acts use a 2,048² shadow map over a 64 m square.

## Motion

Place the ground pivot under the hips. Solve knees toward the chest from ankle targets. Walk on a 1.42 s cycle with 0.34 m of foot clearance. Run on 0.72 s with 0.72 m clearance, lowering the hips and pitching the torso forward. Let three tail joints follow with increasing phase delay. At idle, expand the ribs about 1.3% and let the skull track independently of the throat. Open the jaw before the lunge reaches its full metre of travel. Lift the chin during the roar. For death, fold the legs as the flank lands and hold the final pose at 1.24 s.

## Budgets and frame counts

| Asset ceiling | Triangles | Draw calls |
| --- | ---: | ---: |
| Large animal | 20,000 | 26 |
| Small animal | 7,000 | 12 |
| Heavy or light fence bay | 1,500 | 1 |
| Building, gate or platform | 4,000 | 8 |

The complete Giltjaw costs **18,448 triangles and 23 calls**. The heavy bay costs 1,336 / 1 and the light bay 136 / 1. In the table below, scene totals are the renderer's colour-pass submissions at 960 × 540, including instanced plants. Animal counts on `window.__stats` cover the complete rig.

| Shot | Scene triangles | Scene draw calls |
| --- | ---: | ---: |
| Builder | 562,654 | 122 |
| Eye, daylight | 301,942 | 79 |
| Eye, breach | 357,580 | 92 |
| Chase | 248,544 | 77 |
| Each specimen plate | 18,930 | 26 |

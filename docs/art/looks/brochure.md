# Caldera Reserve · Wish you were here

[The cut](brochure/pair.png) · [Map](brochure/builder.png) · [Entrance](brochure/builder-near.png) · [Field](brochure/builder-far.png) · [Park](brochure/builder-park.png) · [Gate](brochure/breach-gate.png) · [Hall](brochure/breach-center.png) · [Walk](brochure/breach-path.png)

## What survives the cut

Pip still smiles over the ticket windows. The grin is shallower, the eye smaller and CALDERA stands upright, like a destination on a luggage label. Keep the smile exactly the same after closing. Give the eye a pin of reflected light. The two curved roofs reach farther sideways and the teal caps rise above them so a visitor looking up from the paving can recognise the whole building. At night the caps catch white light, the roofs red.

Give the map a clear hierarchy. The largest signs belong to attractions, the next to pens, the smallest to people following the walk. Repeat the gold, cream and red on parasols, lamp banners, flower beds and fence pennants. Pale uprights and sea-green rails keep the animal visible. Put the two-digit number on the floor and on both faces of both gate posts. The leaves can swing away without taking the number with them.

The 52 walkers in the close park wear four combinations of hat, hair, skin, pack and shirt. Draw them at 1.43× map scale, 1.9× at park distance and life size on foot. Separate walkers by lane, phase and direction. Mix slender arecas, tiered dark almonds, tall lime crowns and low copper crowns. Leave gaps between stands. Broad mowing stripes cross the field and disappear into a darker verge. The paddock's pool, stone bank and sand share a single painted tile so their edges stay stable at a distance.

Give the tyrant a short crest, wide dark bars, an ochre flank and a pale throat. Preserve the rust in the hide as the one exception to the monochrome and signal-red night palette. Keep the body's bulk behind the hanging leaf. The lit brow, quiet jaw texture, uneven teeth and one eye pin carry the threat. A red cap barely catches light at the right edge of the walk, about 24 m away. The dropped maps turn, fold and overlap at different sizes.

## Ink and light

Use navy `#123849`, sea `#136372`, glass `#107e96`, teal `#2ec4c7`, roof red `#ed4034`, gold `#ffb928`, paper `#fff5d5`, grass `#addb5b`, paving `#ffe2ad`, hide `#f27526` and bars `#3f293d`. Use paper, navy, gold selection and red alerts for interface work. Keep the pictures free of captions that might reveal the cut.

**Keep 320 × 180.** At 480 × 270 the small WELCOME lettering is crisper, but the eye, cracked doors and window bars resolve together. At 320 the eye hangs over a much less certain doorway. Both CALDERA and RESERVE remain readable. The comparison uses the same camera, lamps and second of the clip. The larger test stays in `shots/look/brochure/breach-center-480.png`.

## Using the look in a scene

Import `getAsset` from `src/assets/registry.ts` and `lookStock`, `batchCopies`, `shadowPass` and the `Light` type from `src/assets/looks/brochure/index.ts`. Call `getAsset(name, assetSpec(name).size, variant, look)`. Add the returned root or batch it. Place in metres, Y up, +Z forward. Call `setPose(clip, seconds)` at absolute time.

`lookStock(look)` returns one application-wide set of `maps`, opaque `stock`, optional `shadow`, texture `bytes` and lighting controls. Update it immediately before each camera render. Omitted fields retain their values. The ink shaders output display RGB directly. Use no tone mapping, extra colour conversion, Three fog or shadow maps for these materials.

**Builder.** Use a 45° azimuth, 30° elevation orthographic camera, clips 1–720 m. The page shows widths 46, 103, 184 and 320 m, split width 38 m. Render to the canvas at display size with MSAA, stencil and pixel ratio capped at 1.5. Call `lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71] })`. Sun points towards the light. Tops keep full colour, sides use two values.

Clear stencil to zero every frame. Add `shadowPass(stillRoots).mesh` once per static patch and keep a separate pass for moving roots. Call the moving pass's `update()` after posing and updating batches. Use world-space roots and add passes directly to the scene. The transparent material projects silhouettes onto Y 0.074, passes stencil equal to zero and increments on depth pass. Overlaps receive one 34% impression. Rebuild when membership changes.

**Breach.** Use perspective, Y 1.64 m, vertical FOV 52° (68° split), clips 0.09–34 m. Disable MSAA and stencil. Use pixel ratio 1 and 180 drawing-buffer rows, width rounded to match aspect (160 on the split side). Enlarge with nearest sampling or CSS `image-rendering: pixelated`. Clear black. Add `shop.atmosphere()` once for the low mist and black zenith.

```ts
const shop = lookStock('breach')
shop.setLights({ lamps, fog: [10, 34], eye: 0.72, time: seconds, viewport: [width, height] })
```

Pass physical buffer dimensions. Sort lamps nearest first. Each `Light` is `[worldX, worldY, worldZ, power]`. Sixteen slots stay compiled. Use +11 at the walk lantern's 6.07 m diffuser, +1.5 to +9 at doors and roof returns, −6 at gate beacons. Negative power pulses red. Omit dead lamps and pass `[]` to clear all. Lamp clips switch the visible bulb. The scene supplies the matching light. Direct light falls away by 9 m, eye light by 16 m. Reject objects or patches whose nearest world bounding-box point lies beyond 34 m before instancing. Update that set as the eye moves. The far plane and per-fragment radial fog finish the cut.

The night shader snaps distant detail to quarter pixels, mixes 32% affine label coordinates with perspective and quantises the lit result to RGB555 with a 4 × 4 Bayer threshold. The sky uses the same quantiser. No extra fullscreen filter is needed.

**Batching.** Pass detached `{ key, asset }` entries to `batchCopies`, add its `root` and call `update()` after changing source transforms. Use the exact key `person.guest` for all outfits. Other keys must distinguish asset, variant and visibility state. Rebuild on visibility changes. Keep the already-instanced apex separate. Dispose passes and batches, then their source instances. Leave shared stock alive.

## Grid conventions

Use the full 640 m meadow under the site. A default walk tile fills 24 m square and also stretches into strips. For 8 m walks, combine north 1, east 2, south 4 and west 8. Add 16 for scattered night maps. Pavers repeat every 6 m in world XZ. Put paths at Y 0.021 and pen ground at 0.017. Scale the listed 40 × 32 m paddock by `[width/40, 1, depth/32]`. Lay three 8 m electric bays per cell edge. Replace one bay with `gate.pen`, whose 8.12 m trim overlaps each neighbour by 6 cm. Give gate and ground the same positive variant from 1–99. Zero defaults to 07. The scene must supply distinct variants for distinct numbers.

The proof uses a two-cell-square hall footprint and a 48 m pen. The 12 × 8 park has a closed loop, three square pens of one, two and three cells per side, forty guests and thirty trees. The queue parasols belong to the hall, the pennants to bays and the maps to paving. They cannot be placed separately with current names.

## Making another attraction

1. Read the name, pivot, dimensions and clips in `src/contract/asset-names.ts`. Create `src/assets/looks/brochure/assets/<name>.ts`.
2. Import `define` from `../definition.ts`, and `Cut` and `instance` from `../ink.ts`. Default-export `define(name, (press, variant) => { … })` with the literal contract name. The helper supplies dimensions and stock. The eager glob registers the file over its predecessor.
3. Draw one recognisable footprint with `new Cut(press)`. Use `at` for local assemblies, `lathe` for returns, `panel` for flat details and `label` for sheet art. Branch on `press.night` for damage or light. Group fixed surfaces into one `finish()`. Supply a cheap `shadowShape` before finishing, or `finish(false)` for ground.
4. Return `instance(root, durations, pose)`. Match clip order and reset every moving joint from clip and seconds. Static assets need only `instance(root)`. Check both forms through the registry, extend the budget test and run typecheck, tests and photographs.

## Measured limits

The tests cap opaque triangles and draws per instance. Day silhouettes share scene draws. Every instance adds zero texture bytes.

| Asset | Triangles | Draws | Extra day stencil triangles |
|---|---:|---:|---:|
| Hall | 6,200 | 1 | 240 |
| Apex | 2,500 | 7 | 1,400 |
| 100 guests | 28,000 | 6 | 3,200 |
| Fence / gate | 270 / 600 | 2 / 3 | 16 / 600 |
| Lamp / plant | 350 / 500 | 2 / 1 | 24 / 500 |
| Meadow or pen / walk | 2 / 280 | 1 | 0 |

`pnpm shots:look:brochure` records one 960 × 540 frame at 1.14 s per view. Arrow keys step by 0.1 s. Counts include instances and passes. Pair sums both canvases. Shared RGBA8 textures including mip levels occupy 7,689,552 bytes by day and 1,376,256 at night, excluding framebuffers.

| View | Triangles | Calls |
|---|---:|---:|
| builder | 89,711 | 42 |
| builder-near | 86,955 | 32 |
| builder-far | 89,805 | 43 |
| builder-park | 92,799 | 65 |
| breach-gate | 17,793 | 25 |
| breach-center | 22,851 | 19 |
| breach-path | 21,131 | 32 |
| pair | 108,974 | 48 |

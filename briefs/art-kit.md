This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: your look won. Revise it from the panel's notes and turn the test's kit into the game's asset library

Goal: Dinopark is a browser game in two halves, and the cut between them is the whole point. For the first hour the player builds a dinosaur park as a disembodied mind in a bright isometric city builder. Then the animals break out and, as a complete surprise, the game cuts to first person inside that same park, at night, as horror. Three pairs of looks were judged blind. Yours, the brochure ("Caldera Reserve, wish you were here", Pip the smiling tyrant), was ranked first by all five judges. Every asset in the game will now be made in it, by you, in batches. This is the first batch: a second pass on the look from the judges' notes, and the step from one hand-placed composition to a library the game can place anywhere.

You are in a worktree on branch `art/kit`. Your look's kit is in `src/assets/looks/brochure/`, its page in `look-brochure.html` and `src/lookspage/brochure/`, its packet in `docs/art/looks/brochure.md`. You own those paths. Change nothing else, with the two exceptions named in part 2. Commit on your branch as you go; do not push.

## The owner's words, still the standard

The builder: "It should feel visually kind of like almost 2D isometric, like a Pharaoh or Zeus, the city builders. You can zoom in and zoom out but the city builder aspect should be bright ... not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors." "You can see people walking around the park but it's all isometric city-builder style."

The breach: "when the break happens the PoV switches to low-poly PS style visuals." "that is all fucked-up textures and kind of disturbing. When I say that I know that you're going to interpret fucked-up textures way too goddamn literally. The point is that you go from this sort of bright almost cartoony vision of what's going on to basically horror."

The games he names are a reference for the kind of picture only. Copy none of their buildings, sprites, interface or palettes. No film's creature designs.

## Part 1. What the judges want changed (a second pass from the photographs)

Your seven frames are in `docs/art/looks/brochure/`. The two losing candidates' frames are in `public/looks/gouache/` and `public/looks/enamel/`; the judges point at things in them worth taking. Look at the frames named before you change anything.

The breach:

1. **It is not dark enough.** In `breach-center` and `breach-path` the sky and fog are an even light grey and the hall is lit almost evenly, so it reads as an overcast afternoon. Darken the zenith and everything outside the lamps' reach to near black, so buildings come out of blackness and the far distance is swallowed. Keep red as the only colour. See `public/looks/enamel/breach-center.png` for the depth of dark (not for its neon).
2. **The animal is shown, not half seen.** In `breach-gate` it stands whole, centred and evenly lit. Hide most of the body behind a gate post or the hanging leaf, light only the head and teeth, and give it one pin of light in the eye. Keep its orange and dark bands from the day, grimy, so it is plainly the animal the player penned: in your frame it has gone brown-grey and its speckled jaw edges toward noise. See `public/looks/gouache/breach-gate.png` for the framing.
3. **The pen's number** must be on the gate posts at night exactly as by day. `breach-gate` lost the 07 that `builder` and `breach-path` show.
4. **The hall's whole roofline** must survive the cut: the two curved red wings and the teal caps, silhouetted or caught by a lamp. In `pair` and `breach-center` only the sign and the mascot carry the recognition.
5. **The standing figure** in `breach-path` is too central and too easy to read. Move it to the edge of the frame and further into the fog, at the limit of sight.
6. **The dropped leaflets** in `breach-path` are copies of one another, evenly spaced. Vary size and angle.
7. One judge asks for an internal resolution nearer 320x180 than 480x270, so it reads as the era's hardware and not a modern filter. Try both on `breach-center`, keep the one that is more disturbing and still lets the player read the sign, and say which and why in the packet.
8. Give the mascot's eye on the sign one catchlight at night, so it seems to watch.

The builder:

9. **Guests are specks** of about eight pixels at the default zoom. Make them bigger or higher in contrast, vary their colours, and put more of them on the paths and the plaza. "You can see people walking around the park" must be true at a glance.
10. **Every tree is the same scalloped crown in the same green**, and the spot is ringed by them like a diorama. Make several kinds that differ in crown shape, height and hue (palms, a darker broadleaf, an orange or flowering one), and let planting thin out into the field.
11. **Colour sits only on the hall.** Spread the reds, yellows and whites along the paths and the pen: planting, signs, parasols, bunting, banners. "Lots of bright colors."
12. **The far zoom's ground is an empty flat lime plane.** Give the ground quiet variation that survives distance (mown bands, a darker verge, a pond edge) without noise.
13. **Pip is the most cartoony thing on the panel**, and all five judges named him as the owner's likeliest objection ("not quite cartoony"). Draw the day mascot and the lettering calmer, nearer an emblem than a cartoon: a smaller grin, less bounce in the type. Keep the same face, because the night turns it.
14. **The pen's dark navy fence reads as a prison cage** on a happy map. Lighten it or give it bright trim by day, and save the menace for the night.
15. **Each pen needs one mark readable from above** (its number or its animal's emblem), since the player must tell pens apart at a glance once there are many.
16. The tyrant by day is flat-shaded and its crest is noisier than everything around it. Bring its detail in line with the buildings.

Cost:

17. Your ceilings are too loose for a whole park: a building at 18,000 triangles and 2 calls, an animal at 20 calls, a person at 10. The game runs in browsers without a GPU. Set tighter ceilings (a building in one call per look, an animal in about seven, guests instanced so a crowd of a hundred is a handful of calls) and hold them. Say how the night drops what is beyond the fog.

## Part 2. From a composition to a library

The look test placed everything by hand around one pen. The game places things on a grid, and it asks for each by name. Read `src/contract/assets.ts`, `src/contract/asset-names.ts` and `src/assets/registry.ts` first. The interface is:

```ts
export type Look = 'builder' | 'breach'
export interface AssetDef { name: AssetName; size: Size; make(variant?: number, look?: Look): AssetInstance }
getAsset(name, size, variant = 0, look = 'builder')
```

`AssetInstance` is `root` (pivot at the origin, on the ground, facing +Z, metres), `clips`, `setPose(clip, t)` as a pure function of the clip and absolute seconds, `clipLength`, `dispose`. A cell of the game's grid is 24 m. A fence bay spans 8 m. Names, sizes, pivots and clips are in `asset-names.ts`; keep each name's size, pivot and clips unless a size is wrong for your form, and then say so in your final message instead of changing the list.

Make the kit a library:

- **One asset, one file, both forms**, under `src/assets/looks/brochure/assets/`, one file per asset name (`building.visitor-center.ts` and so on), each exporting one `AssetDef`. Collect them with a glob import in one index file, so that later batches add files without editing a shared list. The first of your two permitted edits outside your paths: in `src/assets/registry.ts`, register that index so the picked look's asset replaces the retired asset of the same name. Keep the edit to a few lines.
- **The shared stock is made once per look** (your sheet, tiles and materials), however many assets ask for it, and is reachable from one place. The game's scenes will need to hand your night materials their lamps, fog and eye light, and your day materials their sun, so make that one small documented surface (for instance `lookStock(look)` returning the materials and a `setLights(...)`), not something each asset owns. Another agent is porting your two render setups into the game's scenes at the same time and will call this surface; it may not edit your files, so write the surface plainly and describe it in the packet under a heading "Using the look in a scene": what a scene must set up for each look (camera, renderer flags, render target size and scaling, the stencil shadow pass, the quantise pass, fog, lights) and what it calls.
- **This batch's assets**, each in both forms, replacing the retired asset of the same name:
  - `ground.park` (the meadow under everything), `ground.path` (one 24 m walk cell that joins its neighbours on any side without seams), `ground.pen` (paddock ground);
  - `fence.electric` (the 8 m bay your pen is made of, with its `on` and `dead` clips) and the gate as your look has it. There is no gate name on the list; put the gate where the list's nearest name belongs and say which, or say that a name is needed;
  - `building.visitor-center` (the hall, its footprint inside the listed size);
  - `person.guest` with at least three outfits by `variant`, the listed clips, drawn so a crowd is cheap;
  - `animal.apex` (the tyrant) with the listed clips; a clip you have not drawn may hold the idle pose for now, but `idle`, `walk` and a roar or `attack` must be real in the breach form;
  - `prop.lamp` with `dead` and `on`;
  - trees and planting: use the list's plant names where they fit; add no names.
- **The second permitted edit**: none of the other retired assets. Leave every other file under `src/assets/` as it is; they stand in until later batches.
- **The page proves the library.** Rebuild `look-brochure.html` so that every one of the seven views is assembled only through `getAsset(name, size, variant, look)` at grid positions (a pen of two by two cells fenced with bays, the hall on its footprint, path cells, lamps, trees, guests walking the path), with no hand-built scenery left in the page or in a composition file. If a view needs something the library cannot yet express, that is a finding: put it in your final message. Keep the seven view names and `pnpm shots:look:brochure`.
- Add one view, `builder-park`: twelve by eight cells with three pens of different sizes, a path loop, the hall, forty guests and thirty trees, at the far zoom, to show the look holding when it is a park and not a spot. Report its triangles and draw calls.

## Part 3. Photographs, then the packet

Run `pnpm shots:look:brochure` and look at every image yourself. Fix what the judges named and whatever else looks janky, flat, muddy or unreadable, and run it again; expect several rounds. This machine has no GPU and other agents are working: one browser at a time, 960x540, no rendering loops. Run `pnpm typecheck` and `pnpm test` before you finish; both must pass.

Then bring `docs/art/looks/brochure.md` up to date, at most 1,800 words: the revisions, the tighter budgets with measured numbers per view, "Making another attraction" true to the library (the exact steps to add one asset file), and "Using the look in a scene". Copy the eight frames to `docs/art/looks/brochure/`.

Your final message, at most fifteen lines: what changed for each numbered note (one clause each), the internal resolution you kept, measured triangles and calls for `builder`, `builder-park` and `breach-center`, what the library cannot yet express, what you are least happy with, and the commit.

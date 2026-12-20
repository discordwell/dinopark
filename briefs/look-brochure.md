This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: a pair of looks for Dinopark, shown as real rendered screens

Goal: Dinopark is a browser game in two halves, and the cut between them is the whole point. For the first hour the player builds a dinosaur park as a disembodied mind in an isometric city builder. Then the animals break out and, as a complete surprise, the game cuts to first person inside that same park. Its owner played the first build today and retired its art ("kind of janky ... you really maybe just start the visual stuff from scratch"). He asked for two looks whose contrast is the point. You are the art lead for one of three competing pairs. Each pair is judged blind from screenshots of one small spot of a park shown twice, and the winner becomes the look of every asset in the game, all of which you will then make.

## What he asked for, in his words

The builder: "It should feel visually kind of like almost 2D isometric, like a Pharaoh or Zeus, the city builders. You can zoom in and zoom out but the city builder aspect should be bright ... not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors." "You can see people walking around the park but it's all isometric city-builder style."

The breach: "when the break happens the PoV switches to low-poly PS style visuals." "when you do the lowish-poly first-person shooter segments, that is all fucked-up textures and kind of disturbing. When I say that I know that you're going to interpret fucked-up textures way too goddamn literally. The point is that you go from this sort of bright almost cartoony vision of what's going on to basically horror."

What that means for you:

- **The builder look** reads as a 2D isometric picture from the late-1990s city builders: a fixed isometric angle, no perspective, no camera tilt, no horizon, at every zoom level. Bright, clean, many colours, a happy place, small people walking about. The games he named are a reference for the kind of picture only. Make original art: copy none of their buildings, sprites, interface or palettes, and nothing Egyptian or Greek.
- **The breach look** is first person from the same era of games: first-PlayStation horror. Lowish polygon counts, low-resolution textures that suggest more than they show, darkness and fog that hide a short draw distance, harsh small pools of light, grime and wear on the same happy buildings, animals and faces that are slightly wrong, the camera at the height of prey. He warned you directly not to take "fucked-up textures" literally: no glitch art, no corrupted-image noise, no random pixel garbage. Disturbing, not broken.
- **It is the same park.** The player must recognise, from the ground at night, the cheerful buildings they placed. Every asset therefore has a builder form and a breach form that are plainly the same thing: same proportions, same landmarks, same signs. That recognition is where the horror comes from. Judge every choice by whether it widens the gap between the two pictures while keeping the two forms recognisably one object.

## Your direction

Builder: the fold-out map from a holiday park's brochure. Flat inks, clean fills, shadows as flat darker shapes, friendly signage and little mascots, cheerful to the point of being a sales pitch. Breach: a bad photocopy of that brochure that you are now inside: nearly one colour of green-grey murk, with a single colour allowed to survive, the mascots' painted smiles still on the walls, and wide dark gaps between weak lights.

The direction is where you start. Take it somewhere of your own. The other two pairs start from different directions and you will not see them.

## What to read first

- `docs/owner-notes.md` (his words) and `docs/design/03-rulings-from-the-owner.md` (R38, R40, R47, R48).
- `src/contract/assets.ts`, `src/assets/registry.ts`, `src/viewer/`, `tools/shots.ts`, and `src/lookpage/` with `look.html` (how the retired look's screen was built and photographed headless; use it as a guide to the plumbing, not to the art). An asset is procedural three.js code: models built from geometry in TypeScript, textures drawn on a canvas or generated in code, animation in code as a pure function of time (`setPose(clip, t)`). There are no model files and no image files. Add none, and fetch nothing from the network.
- The retired art under `src/assets/` and `docs/art/`: look once to see what "janky" meant, then leave it. Do not patch it toward the new look and do not reuse its forms.
- This machine has no GPU, so WebGL runs in software and is slow, and other agents are working: photograph at 960x540, one browser at a time, and do not loop on rendering.

## How the picture is made

The game is three.js in a browser and must run on a laptop and a phone. Within that, how you reach each look is yours, and it is part of what is judged:

- Builder: real 3D models under a fixed orthographic camera with flat, baked-looking light and crisp edges; or models rendered to sprites in code when the page loads and drawn as a 2D picture; or a mix. Whatever you choose must stay a clean isometric picture when zoomed in and when zoomed out, and must let a small person walk behind a building and in front of it correctly.
- Breach: the era's rendering as well as its models. Decide and state the internal resolution and how it is scaled, texture size and filtering, how vertices and texture coordinates are treated, colour depth and dithering, fog and draw distance, and how light is computed. Every one of these is a number in your packet.
- One asset, two forms: say how an asset's file yields both from shared proportions, so that forty more can be made the same way.

## What to make

Everything goes under your own folders, named for your pair: `docs/art/looks/brochure.md`, `src/assets/looks/brochure/`, `look-brochure.html` and `src/lookspage/brochure/`. Add one page input for your html file to `vite.config.ts` and one `shots:look:brochure` script to `package.json`. Change nothing else that exists.

1. **The packet**, `docs/art/looks/brochure.md`, at most 1,400 words, written so that another artist could make sixty more assets that match: each look in three sentences; the palette of each by role, as hex values; the rules of form for each and what is never done; how one asset yields both forms; textures (how made in code, what size, filtering); light and camera for each as numbers a scene can be set up from; the breach's render settings as numbers; motion; the interface's colours and type for the builder (clean, bright, few words); budgets you will hold in each look (triangles, draw calls, texture memory) for a building, a large animal, a person, a ground tile.
2. **One small spot of a park**, each asset in both forms:
   - the ground (grass) and a paved guest path, as tiles that join without seams;
   - one animal pen about 36 m by 36 m: a fence that looks as if it could hold the animal, with a gate;
   - one large predator in the pen, a tyrannosaur-like animal about 12 m long, original (no film's creature design), with `idle` and `walk` in the builder form and `idle`, `walk` and `roar` in the breach form. In the builder it should be a delight to look at. In the breach it should be the thing in the dark you do not want to see you;
   - the visitor center: the park's proudest building, with its sign ("Caldera Reserve" is the park's working name; you may rename the park if your look wants it, and say so);
   - guests: at least three who differ, with `walk` in the builder form. In the breach form, one figure standing still where no one should be standing;
   - one tree or planting, and one lamp.
3. **The page**, `look-brochure.html?view=<view>&t=<seconds>`: with `t` it renders exactly one frame at that time and sets `window.__viewerReady = true`, as the viewer page does; without `t` it plays. Views:
   - `builder`: the spot in the builder look at the default zoom, daylight, guests on the path, the animal in its pen. This is what the player looks at for the first hour: inviting, readable, alive.
   - `builder-near` and `builder-far`: the same, zoomed in until one building fills a third of the frame, and zoomed out until the spot is a quarter of the frame with plain ground around it. Both must still be clean isometric pictures.
   - `breach-gate`: the breach look, eye height 1.6 m, standing on the path looking at the pen's gate hanging open, the animal partly seen beyond it.
   - `breach-center`: the breach look, eye height, looking up at the visitor center from 15 m: recognisably the building from `builder`, and wrong.
   - `breach-path`: the breach look, eye height, looking along the path into fog, the standing figure at the edge of sight.
   - `pair`: one frame split down the middle, the visitor center in the builder look on the left and in the breach look on the right, for a judge to see that they are one building.
4. **Screenshots**: `pnpm shots:look:brochure` saves `shots/look/brochure/<view>.png` for each view at 960x540, and copies them to `docs/art/looks/brochure/`. Run it and look at every image yourself. Fix what looks janky, flat, muddy, generic or unreadable, and run it again. Expect several rounds; the screenshots are the deliverable and the judges see nothing else.

## The bar

- A judge shown `builder.png` thinks of a happy isometric city builder of that era and wants to play it. A judge shown `breach-center.png` after it is uneasy. A judge shown `pair.png` says "that is the same building".
- Nothing looks like a default: no grey boxes, no untextured primitives, no uniform noise standing in for a texture.
- `pnpm build && pnpm test && pnpm shots:look:brochure` exit 0. The page reports triangles, draw calls and texture memory for each view on `window.__stats`. Put those numbers in the packet.
- Commit your work on the branch you are on, in a few commits. Do not push. Do not merge. Do not touch other branches.

## Working rules

- Keep `.audit/look-brochure-notes.md` (git-ignored) and append what you tried and what you saw in each round of screenshots. If it exists, you are continuing: read it and carry on.
- Close every browser and server you start.

Your last message: at most ten lines. Each look in one sentence, how the builder picture is made, the breach's render settings, the counts, what you are least happy with, and the commit.

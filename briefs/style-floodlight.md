This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: a style packet for Dinopark, shown as a real rendered screen

Goal: Dinopark is a browser game in two halves. In the first the player builds a dinosaur park from a top-down view. In the second the park's largest animal breaks into the player's bunker and the player walks the same park in first person, hunted. You are the art lead for one of three competing looks. Each look is judged blind from screenshots of one pen with one animal, and the winner becomes the look of every asset in the game. You were asked because you are better at high-quality 3D in a JavaScript game than the agent writing this.

The owner's standing complaint about earlier 3D work was that it looked "paper doll" and needed to "really pop". Be ambitious. Silhouettes that read at a distance. Weight in the animation. The big animal frightening at eye level. Nothing that looks like flat cut-outs or default grey boxes.

## Your direction

A thriller made of light: wet concrete, steel and rain, sodium lamps and white floodlights, deep teal shade, animals modelled by rim light and glints so that their shape reads before their detail does. The builder shows the same park at a clear, cool morning, crisp as an architect's model.

The direction is where you start. Take it somewhere of your own. The other two packets start from different directions and you will not see them.

## What to read first

Run `pnpm install` in your working directory first (the package store is warm, so it takes seconds).

- `README.md` and `docs/design/00-frame.md`: what the game is. The frame's table of double meanings lists the objects a park is made of.
- `docs/dev/headless.md`, `src/contract/assets.ts`, `src/assets/registry.ts`, `src/assets/` and `src/viewer/`: the asset interface, the registry, the stand-in `demo.crate` asset and the viewer page. An asset is procedural three.js code: models built from geometry in TypeScript, textures drawn on a canvas or generated in code, animation in code as a pure function of time (`setPose(clip, t)`). There are no model files and no image files. Do not add any, and do not fetch any from the network.
- `tools/shots.ts`: how screenshots are taken headless. This machine has no GPU, so WebGL runs in software: keep to a few screenshots at 960x540 and do not loop on rendering.

## What to make

Everything goes under your own folders, named for your packet: `docs/art/style/floodlight.md`, `src/assets/style/floodlight/`, `style-floodlight.html` and `src/stylepage/floodlight/`. Add one page input for your html file to `vite.config.ts` and one `shots:style:floodlight` script to `package.json`. Change nothing else that exists.

1. **The style packet**, `docs/art/style/floodlight.md`, at most 1,200 words, written so that another artist could make forty more assets that match:
   - the look in three sentences;
   - the palette by role, as hex values: ground, foliage, concrete, steel, fence, hazard, hide colours for the large predator, for the small pack hunters and for the large herbivores, sky and fog by day in the builder and at the hour of the breach, the heads-up display;
   - the rules of form: how a body is built so that it has volume and overlapping masses, how edges and silhouettes are treated, what is never done;
   - materials and texture rules: how textures are made in code, at what size, how many materials per asset;
   - light: the builder's light and the breach's light, as numbers a scene can be set up from;
   - motion: how weight is shown, in rules an animator can follow;
   - budgets you will hold: triangles and draw calls for a large animal, a small animal, a fence piece, a building.
2. **One large predator**, registered as `animal.apex` in your folder's own registry file (do not edit the shared registry: export an `AssetDef[]` named `assets` from `src/assets/style/floodlight/index.ts`, and your page registers them). A tyrannosaur-like animal about 12 m long and 4 m at the hip, pivot on the ground under the hips, facing +Z. Clips: `idle` (breathing, weight shifting, head tracking), `walk`, `run`, `attack` (a lunging bite), `roar`, `death`. It is original: no film's creature design, no logos.
3. **One pen kit**, as separate assets: a fence segment 8 m long in a light tier and in a heavy tier (the heavy one must look as if it could hold the animal, the light one as if it could not), a gate, a guest viewing platform with a railing, a security station (a small hardened building with a lit sign), a few plants or trees, and a ground material for inside and outside the pen.
4. **The pen screen**, `style-floodlight.html?view=<view>&t=<seconds>`: one pen about 40 m by 30 m, fenced with your kit, the animal inside, the viewing platform against the fence, the security station nearby, plants, your lighting. With `t` it renders exactly one frame at that time and then sets `window.__viewerReady = true`, as the viewer page does. Views:
   - `builder`: the top-down builder camera, about 55 degrees down from 60 m away, daylight. This is what the player looks at for the first hour, so it must be inviting and readable: each object recognisable from above.
   - `eye-day`: from the viewing platform at eye height 1.7 m, the animal 10 m away mid-`walk`, daylight.
   - `eye-breach`: from the ground inside the open gate at eye height 1.7 m, your breach lighting, the animal 8 m away mid-`roar` or mid-`attack`, facing the camera. This is the frame that must frighten.
   - `chase`: your breach lighting, eye height, the animal 25 m away mid-`run` coming toward the camera down the fence line. The silhouette must read at this distance.
5. **Screenshots**: `pnpm shots:style:floodlight` saves `shots/style/floodlight/builder.png`, `eye-day.png`, `eye-breach.png`, `chase.png` at 960x540, plus `apex-<clip>-mid.png` for each clip from the viewer-style side angle. Run it and look at every image yourself. Fix what looks flat, doll-like, muddy or unreadable, and run it again. Expect to do this several times; the screenshots are the deliverable and the judges see nothing else at first.

## The bar

- `pnpm build && pnpm test && pnpm shots:style:floodlight` exit 0.
- The four screens exist and you have looked at them after your last change.
- The animal holds your own budget and the page reports the triangle and draw-call counts of the animal and of the whole scene on `window.__stats` after it renders. Put those numbers in the packet.
- Commit your work on the branch you are on, in a few commits. Do not push. Do not merge. Do not touch other branches.

## Working rules

- Keep `.audit/style-floodlight-notes.md` (git-ignored) and append what you tried and what you saw in each round of screenshots. If it exists, you are continuing: read it and carry on.
- Close every browser and server you start.

Your last message: at most ten lines. The packet's look in one sentence, the triangle and draw-call counts, what you are least happy with, and the commit.

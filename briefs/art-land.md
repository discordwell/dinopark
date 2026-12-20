This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the land

Goal: the owner's sentence for Dinopark's first half: "It should feel visually kind of like almost 2D isometric, like a Pharaoh or Zeus, the city builders ... bright ... not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors." Your buildings, animals and the way in do this. The land they stand on does not, and at the zooms a player builds at, the land is nine tenths of the frame. Frames of the real game: `docs/play/builder/9-way-in/` (open `01-first-frame-after.jpg`, `03-series-a-middle-mid-after.jpg`, `04-series-a-middle-far-after.jpg`, `06-day-two-mid-after.jpg`, `07-day-two-far-after.jpg`).

A person who had never seen the game was shown six frames and only that sentence, and asked what is least like it. Their answer, in short:
- The first frame's buildings (visitor center, gate, lab: "chunky, flat-shaded, saturated red, cream and teal, with readable signs") and the turquoise ponds and sand "match the owner's sentence exactly" and must not be lost.
- "About 45% is the dark sage surround, with tiny trees sprinkled evenly like confetti." It is "the dullest colour in the game" and the largest dull area in five of six frames.
- "About 45% is empty striped lawn with darker cloud blotches that look like dirt." "The built park is ~5% of the frame, a small stamp in an empty field."
- "The forests have stair-step tile edges and look like pixel blobs." "The river zigzags in tile steps, like a staircase rather than a river." "The two raised ridges are the same slab twice and look copy-pasted."
- BROKEN: "At far zoom the river water splits into light and dark triangle 'pinwheel' shapes" (04 right end; 07 along its whole length).
- "Guests are dark specks and the crowd on the top paths looks like ants." "Nothing colourful is big enough to read" at far zoom. "Pens 01 and 05 have only faint dotted outlines next to pen 03's solid wall, so they look unbuilt." The pen's number badge "looks like a debug marker painted on the world".
- Their three changes: (1) replace the dark surround with something bright and busy; (2) break up the lawn: drop the stripes and blotches, add colour, smooth forest and river edges off the tile grid; (3) colour in the crowd and the paths: "bright clothes, slightly bigger guests, umbrellas, stalls, flags and flowerbeds".

This job is the ground: what surrounds the site, the lawn inside it, the river, the forest, the ridges. Another job running beside yours (`art/crowd`) has the people, the walks' dressing and the fences: leave those to it.

Read first: `docs/owner-notes.md` (a `[...]` marks something set aside: do not design for it), `docs/art/looks/brochure.md` (your packet), and the frames above.

## What to make, most important first

1. **The surround** (`ground.verge` and whatever lies beyond it). The park is Caldera Reserve: decide what it sits in and draw that, bright and alive and plainly outside the park: for example the inside of an old crater with flowering jungle climbing its wall, or a coast with a beach and turquoise shallows; your choice, but it must be the kind of place a brochure would photograph, it must hold together at the widest zoom and at the first frame's zoom, and the road of the way in must arrive through it. Not a flat colour with trees sprinkled evenly. It costs nearly nothing to draw (the widest zoom shows all of it on a machine with no graphics card: say the triangles and calls before and after).
2. **The lawn inside the site** (`ground.park`). Drop the mowing stripes and the dark cloud blotches. A park not yet built is a meadow worth building in: warm grass with drifts of flowers, a few sandy and rocky patches, soft changes of tone that do not read as dirt, nothing that fights a building placed on it. What the builder lane must do to place any scattered pieces goes in the packet (a helper, as `arrivalPieces` and `leftPieces` are).
3. **The river** (`ground.water`, `ground.moat`). FIX FIRST: at far zoom the water breaks into light and dark triangles (frames 04 and 07). Then: banks that curve instead of stepping by the cell (the cells stay the rule's; the picture rounds the corners), shallows and sand at the edges like your pen ponds, and a slow ripple so water is the one piece of ground that moves (a clip or a time uniform the game passes: say which).
4. **The forest and the ridges** (`ground.forest`, `ground.ridge`). A forest's edge is trees thinning out, not a stair-stepped dark tile; a ridge has at least three variants so two in one frame are not the same slab, and its top is the park's grass.
5. **The same land at night**, only where the breach's print needs it to stay plainly the same place (the meadow's flowers gone grey, the river black and moving). Do not change a night frame you do not have to; account for every one that changes.

## How to work

- You are in a worktree on your own branch (`art/land`); commit as you go, do not push. Change assets and the kit under `src/assets/looks/brochure/` and your proof pages, and clip or variant lists and any new name in `src/contract/asset-names.ts`. Do not edit `src/game/` or `src/core/`: five lanes are working in them. What the game must do goes in your final notes and in `docs/art/looks/brochure.md` under "What the game must supply", precisely enough to implement without asking you.
- Keep every asset's name, size, pivot and existing clips; keep the limits in the packet. Every builder frame of the comparison tool that shows ground will change: that is the job; list them and show three before and after. Frames that show no ground must not change.
- **Photographs** on a proof page `look-land.html`: the small park of your packet and a larger park at the first frame's zoom, at the middle zoom and at the widest, by day, before and after, at 1440x900; the same three at night from eye height where you changed the night. Put them in `docs/art/looks/brochure/land/` with a short `review.md` (per item: what was there, what you made, what is still wrong). A second pass from your own photographs is required: look at the widest frame and ask what fraction of it is still dull, and fix that before you finish. One browser at a time, no rendering loops; this machine has no GPU and other agents are working.
- Do not copy any existing game's assets, tiles, palette layouts or look: the owner named two old city builders for the feeling only.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools` passes, before you finish.

Your final message, at most twelve lines: each item in one clause, the names, variants and clips added, what the game's lanes must now do (one line each), the frame cost before and after, what you are least happy with, and the commit.

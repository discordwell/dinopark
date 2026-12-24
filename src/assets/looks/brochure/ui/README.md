# Caldera Reserve on paper

[Frame](../../../../../docs/art/looks/brochure/ui/in-place.png) · [Contact sheets and review](../../../../../docs/art/looks/brochure/ui/review.md)

Import the four modules directly. Each value is a complete decorative SVG string with a viewBox, no pixel dimensions, no document IDs and `aria-hidden="true"`. Inline it in an existing named button or alongside the game's own copy. Use `display:block` and set the width with height auto, or set both dimensions to the sizes below. The same string can appear twice. There are no font requests, linked images, captions or runtime drawing dependencies.

| Module | Export | CSS pixels | Total UTF-8 bytes of the distinct SVG strings |
|---|---|---|---:|
| `advisor.ts` | `advisor` | 48 square in the bubble, 160 square on a card | 13,217 |
| `icons.ts` | `icons`, `glyph(tool)` | 28 or 56 square | 12,959 |
| `cards.ts` | `cards` | 216 × 136, scale proportionally | 26,181 |
| `emblem.ts` | `emblem` | 24 or 96 square | 2,266 |

The byte count includes repeated artwork in separate outputs. Each icon costs 295–840 bytes. The source shares the portrait, patterns and backgrounds. `print.ts` is the internal helper. It exports `svg`, `dot`, `path`, `line` and the color strings `navy`, `sea`, `teal`, `glass`, `cream`, `mint`, `gold`, `lemon`, `red`, `brick`, `orange`. These have no game IDs or fixed display sizes.

## Advisor and seal

Use `advisor.neutral` with instructions, `advisor.pleased` on a good result, `advisor.dry` after the apex arrival beat and `advisor.concerned` for a guest injury. Set the face when the line changes and restore neutral when it expires. Keep the game's silence and timing. The four strings share the head, coat, pencil, rims and circular border. Remove the extra CSS border from `.dp-advisor .face`. Only brows, eyes and mouth move. The tie picks up the roof red and the pencil keeps the familiar lab silhouette.

Use `emblem[24]` in the top bar and `emblem[96]` beside the existing title. The sun, crest and pale throat echo the entrance sign. The quiet profile has a small eye and a shallow smile. The tiny version drops the individual teeth, spots and highlight on the brow so the outline holds on a selected tile.

## Tools

The named `glyph` function in `icons.ts` accepts the game's `BuilderTool` and returns the same string as the corresponding lookup below. Import it in place of the old glyph function. It supplies `class="ic"`. Give `.dp-tile .ic` a 28 px square instead of the existing 24 px. Gold selection and disabled opacity stay on the button.

| Tool | Lookup in `icons` | Keys |
|---|---|---|
| Direct | `icons[tool.tool]` | `inspect`, `inspectPen`, `remove`, `walk`, `glass`, `station`, `tunnel` |
| Building | `icons[tool.building]` | `visitorCenter`, `lab`, `bunker`, `strongpoint` |
| Tier | `icons[tool.tier]` | `1` wire, `2` electric, `3` moat and wall |
| View | `icons[tool.kind]` | `platform`, `deck` |
| Pen | `icons[tool.species]` | `gallimimus`, `stegosaurus`, `triceratops`, `dilophosaurus`, `velociraptor`, `tyrannosaurus`, `diplodocus` |

The lab and visitor center stand at the start. Diplodocus has art ahead of its entry in `SpeciesId`. All three can be requested directly or through `glyph` without changing the current palette. A full side view gives the runner its legs and the long-neck its reach. The other profiles spend that space on plates, horns, crests, quills or the striped jaw. Each fence shows one bay. The walk uses the banner that marks the route on the ground.

The [mock](../../../../lookspage/ui/main.ts) uses the game's panel CSS, species, prices and original reaction over an existing park photograph. At 960 × 540 it uses a 260 px drawer, 4 px tile gaps and 13 px names so both long names clear the prices. The top bar and advisor sit at 55% while the drawer is open. The advisor takes its natural width within the existing cap. These are proof layout choices. The game still owns the controls and text.

## Stage cards

Place one print beside the existing copy. I chose 216 × 136 to fit inside the 610 px desktop panel with room for the title, figures and button. Preserve its aspect ratio when space is tight. The repeated caldera and palm line tie the cards to one park. The two ending panels use cooler inks with a low stand of palms.

| Card | Lookup | Picture |
|---|---|---|
| `demoDay` | `cards.demoDay[view.passed ? 'passed' : 'failed']` | Funding and approval, or a pencil returning to the plan |
| `ipo` | `cards.ipo[view.outcome]` | `public` bell, `bridge` three extra days and cash, `sold` key changing hands |
| `ending`, down in the town | `street(view.there)` | Its first lamp in the rain, whoever of the men stands under it, each by his hat, and the player coming into its light (R355) |
| `ending` | `cards.ending[view.out ?? view.ending]` | `contain` secured gate, `escape` helicopter leaving the pad, `town` the town's gate shut behind someone walking away from it (R223) |

The ending act has the ID, while the current ending `CardView` only carries the title. Prefer forwarding `act.card.ending` through the view. With today's view alone, select `contain` for “Contained” and `escape` for “Escaped”. A sale changes the figures on the ending card. The picture follows how the night ended.

## Console and proofs

The registry picks up the default definition in [bunker.console.ts](../assets/bunker.console.ts). Request `bunker.console` as usual at 3 × 1.6 × 1.2 metres, base pivot, +Z front. The three tubes fit under the dome's breakaway map. The two end tubes turn inwards. The meters sit to the left of the member's silhouette. The stationary desk and its lit faces are separate meshes so power can be restored without changing shared materials. Both poses are static. If batching, keep clip states separate and rebuild on a visibility change.

| Look | `idle` triangles / draws | `dead` triangles / draws | Stencil triangles | Extra texture bytes |
|---|---:|---:|---:|---:|
| Builder | 639 / 2 | 458 / 1 | 28 | 0 |
| Breach | 639 / 2 | 458 / 1 | 0 | 0 |

The durations are 3 s for `idle` and 1 s for `dead`, preserving the original contract with the caller. The existing `CLIP_LIGHTS` entry powers the screens' spill at local `[0, 1.3, 0.5, 2]` during `idle`. The screen traces, switch lamps and front strip switch off together. The map above belongs to the dome.

Run `pnpm shots:look:ui` for all seven frames or append a view name. Open `look-ui.html?view=in-place`, `advisor`, `icons`, `cards`, `emblem`, `bunker.console-builder` or `bunker.console-breach` as the view parameter. Append `&clip=dead` to either console URL to check the unpowered desk. The page renders once. The script builds and opens one browser page, checks display sizes, and writes the photographs to `shots/look/ui/` and `docs/art/looks/brochure/ui/`.

## Station staff

[Day](../../../../../docs/art/looks/brochure/faces/day.png) · [Night](../../../../../docs/art/looks/brochure/faces/night.png) · [Model comparisons](../../../../../docs/art/looks/brochure/faces/lineup.png) · [Three passes](../../../../../docs/art/looks/brochure/faces/review.md)

Import `detail` and `stationFrame` from [detail.ts](detail.ts). The number is the zero-based roster position used for the `person.detail` variant. The case-sensitive name returns the same object, so `detail[0] === detail.Okafor`. Keep that key with the member when assignments change. The game supplies the station assignment, visible name and accessible labels. There are no words, fonts, IDs, links or images in the SVGs.

The current [pre-breach test](../../../../core/view/spoilers.test.ts) checks every view string for roster names under R37. When introducing the names in the live game, allow the assigned member's name in the staff field and keep the check on unrelated copy. The art proofs use [the roster](../../../../core/data/risk.ts) directly and leave the live views unchanged.

- **Builder and console** — Use `detail[i]!.day` at 40 × 40 beside the name, 96 × 96 in the open station card. Inline the SVG, set it to block, and give it the full width of a square slot. Keep the existing circular edge.
- **[Open station](../../../../../docs/art/looks/brochure/faces/in-place-day.png)** — Put `stationFrame` in a relatively positioned box 116 px high. Its width follows the box. The proof uses 264 px and checks 240, 264 and 320. Overlay the 96 px print at (10, 10). Center the name between 110 px from the left and 10 px from the right, at top 62 px with 32 px line height. The shield stays centered above the name. The frame uses CSS pixel coordinates and percentages so stretching the name field leaves the face and crest intact. The pointer belongs to the [mock layout](../../../../lookspage/faces/proof.css) so the game can dock either side of a station.
- **[Breach](../../../../../docs/art/looks/brochure/faces/in-place-night.png)** — Use `.night` for the plain print, `.hit` on impact and `.lost` for a confirmed loss. Replace the whole SVG on a state change. The proof stamps Okafor's `.hit` at (7, 70) in a 320 × 180 frame at 40 × 40 before nearest-neighbour enlargement. No filters, extra rings or status text are needed.

The advisor's sunburst holds the staff together. Okafor gets the cooler stock to separate his gold beret from the rays. The three jacket widths, shirt, straps, hair and skin follow [the six models](../assets/person.detail.ts). Dana and Abara turn towards the left to show the headset boom and the curve of the band. The badge stays on the same pocket. The framing stops above the equipment belt.

The night press keeps the exact lines and expressions. It uses the breach shader's luminance weights, dark rays and sixteen greys. I reserved the shader's signal red for the roster marks so a plain Reyes never looks hurt. A red rim and a plaster beside the shoulder signal an injury while leaving the print bright. For a loss, the print dims and two strips of red cross out the lower half of the photograph. The eyes and hat remain visible so the player can still identify the person.

UTF-8 bytes per complete SVG, counted once per impression. The 24 portraits total 68,198 bytes. The separate frame costs 875 bytes.

| Index | Member | Day | Night | Hit | Lost |
|---:|---|---:|---:|---:|---:|
| 0 | Okafor | 2,835 | 2,718 | 3,010 | 2,851 |
| 1 | Reyes | 2,581 | 2,479 | 2,771 | 2,612 |
| 2 | Dana | 2,939 | 2,819 | 3,111 | 2,952 |
| 3 | Marsh | 2,917 | 2,794 | 3,086 | 2,927 |
| 4 | Abara | 2,768 | 2,663 | 2,955 | 2,796 |
| 5 | Lindqvist | 2,885 | 2,768 | 3,060 | 2,901 |

Run `pnpm shots:look:faces` for all five photographs or append view names. Open `look-faces.html?view=day`, replacing `day` with `night`, `lineup`, `in-place-day` or `in-place-night`. The night rows run from plain to hit to lost. The script checks the name aliases, bytes, print dimensions, frame fit and breach resolution. It uses one page at 960 × 540 and saves both `shots/look/faces/` and `docs/art/looks/brochure/faces/`.

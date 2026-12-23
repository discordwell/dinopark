# Bodies of their own

An animal the player bred or designed looks like nobody else's by day, and it is known again when it comes out of the dark
(`home/bodies`, 2026-12-23; rulings R306, R307). It draws what [11](../11-something-to-build.md) section 4 settles; the record is
`src/core/data/genes.ts`, which `home/breeding` owns. (measured) is from the tools named; the rest was judged by eye on frames.

| Address | What it opens |
|---|---|
| `?areas=1&seed=5&days=16&bred=1` | An island whose pens hold bred animals, by day |
| `?areas=1&seed=5&days=16&bred=1&cut=landing&attack=door&way=map&night=one` | The night on it |
| `look-bodies.html?rows=all&of=frill.frill,stripes.stripes` | A sheet: kinds down, traits across, at the pixels a real screen gives them |
| `look-bodies.html?night=1&metres=3,9,15,22&light=lamp` | The same animals in the night's own print |

`&bred=1` gives each pen one of eight designs (`src/core/testing/wellBred.ts`); it is a look and is saved nowhere.

## What a player sees

| Trait | By day | At night |
|---|---|---|
| Size | 0.82 to 1.18 of its kind; in its card's window a big one fills more of it | the same, but for scenes in which it touches somebody |
| Coat | body, and back with the crown | the same two colours, near or under a lamp |
| Marking | stripes, spots, a dark back, a mask; one copy on the tail (a mask: round the eyes), two all over; of two different ones the second is over the shoulders, and the card says so | the same bars on the same ribs |
| Crown | its kind's own larger, or another's: crest, horns, frill, plates, ruff | the same shapes in wet inks: the outline from 9 to 20 m |
| Build | a barrel 0.74 to 1.32 as wide, its back's line kept | the same |
| Throat | a small pink fold under the jaw; two copies a hanging red bag | the same, dark |
| Belly | one copy pale; two shine, and lay a cold light on the ground under it from dusk | two: the one light that comes nearer, gone at 20 m |
| Temper | fierce: head low, tail up, tramps along the rail; gentle: head up, comes to people | the same bearing at rest and at a walk; its warnings are its kind's |
| Voice | 360 cents up to 420 down: in its pen, as it calls, and once as its card opens | the same bend, on every sound it makes |

The young one in the yard has all of it already, small. An egg on the lamp shows that young one curled in its shell. Heads on
cards, crates and in the shop wear the crown and the marking; so does the board over a gate, the control room's screen, the
printed map, and the picture of the animal he wants.

## How it is made

- **The press knows whose body it cuts.** `getAsset(name, size, variant, look, traits)` puts the record on the `Press`; every
  cut reads it there. With none, nothing is laid on an animal and it is drawn as before.
- **A straightened body.** The first ring-joined shape of each piece notes where its corners lie across, up and along the
  animal's spine (`pelt`, in half-widths of its trunk). `bodies/markings.ts` turns that into a pattern for each printed point.
  The plan's one-piece cut carries it along, so a pattern does not swim when the far view takes over. The night's skins are
  measured against the same table (`SPANS`), and a test holds the day's bodies to it.
- **One drawing of each crown.** `bodies/crowns/shapes.ts` draws the five, by the measures of a skull, a back and a neck;
  `crowns/index.ts` has the day's measures, `src/game/horror/own.ts` the night's. At night the shapes are set on the bones.
- **A crown is cut into what is there.** Nothing hangs beside the body, so nothing in the posing had to learn of it. The
  tyrannosaur at night is the exception: its crown is one mesh more.

**Two hands drew the crowns**, the design model's beside this one, nine rounds each. This one was kept on all five kinds of
crown: the other's stood loose of the skull or edge-on and were in the animal's own ink, so they were not seen from the plan.
One thing was taken from it: fewer and larger plates on what runs.

## What was mended on the way

- **A coat of two colours was lost at night and on the printed map.** Both took only the six plain tins. Now both read what
  `setCoat` reads (tests in `horror.test.ts`, `bodies.test.ts`).
- **A hunter he bred was never met at night** on an island: its packs name no pen (R307, `born.test.ts`).
- **The card's window drew the plan's far cut** when the view was far off. The animal a card looks at is now always whole.
- **A long card's window showed the letter behind it** on a short screen; the letter waits while it would.
- **The card of an animal seen from close by was a bare box with a name in it**, on the island, once the breeding page was there:
  that page's `.near` laid the card out in a line (`areaCards.test.ts`).
- **What stood between two vertebrae of the diplodocus was flattened** when its neck or tail bent.

## What it costs (measured)

| | Twenty alike | Twenty different, everything at two copies |
|---|---|---|
| Triceratops, near: draw calls, triangles with their shadows | 120, 55,080 | 120, 59,016 |
| Velociraptor, near | 120, 60,200 | 120, 63,156 |
| Diplodocus, near | 100, 48,960 | 100, 52,592 |
| Triceratops, half height 200 m | 20, 19,520 | 20, 19,548 |
| Velociraptor, half height 200 m | 20, 18,920 | 20, 19,048 |
| Diplodocus, half height 200 m | 20, 20,560 | 20, 21,528 |

Pieces outside a square's frame are not counted. On the real page (`tools/areas/cost.ts`, seed 5, day 17) the landing is 267 draw
calls and 426,791 triangles, and 266 and 423,921 with every animal bred; the page's own work is 7.7 and 8.2 ms. At night an animal
is as many draws as its kind (one for a plant-eater, three for a raptor), 200 to 430 triangles more with a crown grown on it, and
one draw more for a crowned tyrannosaur. A body takes one and a half to three times as long to cut as its kind's; the plan
cuts them again as it crosses the 135 m step, as it always did. No graphics card was measured.

## Known, and left

- The rules of the night do not read size: a big one is hit and hears as its kind does. 11 section 6 gives that to the lane that
  joins the night.
- A painted hunter nobody bred (the zoo's) is still not among the strewn packs; that is the night as it is at the plain address.
- The animals under riders are their kind's own: a saddle is cut for a plain back, and plates or a ruff would stand through it.
- A statue of one of his animals (`home/scenery`) has its coat and not yet its crown: `getAsset` takes the `traits` there too.
- With one copy the difference is small on purpose; on a raptor from the whole island's height it is not seen, and its card says it.

# The built world: houses, floors and stairs (`&world=levels`)

Round eleven, one of three ways to make the night's zone a place (R229). `/?park=compact&attack=door&way=map&room=1&world=levels`.
Without `&world=levels` nothing changes. Everything here is this branch's guess and reversible.

## What it is

The zone from the guard's post to the town's gate is built up as a great zoo's middle is: you go in, through, under and over.

| By its shape | What it is for | What the player places by day that brings it |
|---|---|---|
| The river house: a glasshouse over the water, one lit door | The only way out of the post's yard. A round goes through its south hall. In by its door, or along the keepers' boards outside its glass | A glasshouse on the river, in a bridge's stead |
| The arcade by the water, shut kiosks (a door behind), washrooms, tall beds, hoardings | They close the streets in. Each kiosk and the washrooms can be gone into | Kiosks, a washroom block, beds and hoardings on walk squares |
| The food court: a kitchen with two doors, an open hall, a terrace over both | The terrace shows the zone, and shows you to it. A round climbs the guests' stairs and crosses it | A kiosk square grown to a food court |
| The carousel | A ring of animals to crouch among; a landmark from three sides | A carousel |
| The feeding walk: a low boardwalk along the long-neck's fence | Under it a crouching person goes and no raptor fits | A feeding deck drawn out along the pen's fence |
| The overwalk: a raised boardwalk from the terrace to the back lane | The quick way south over everyone's heads; boards or a rail beside you | A walk lifted a floor |
| The keepers' corridor: windows on pen 2 one side and on the lane the other | The staff's way into a pen, never meeting the street. Its ceiling is down: one goes under it | A keeper lane, roofed |
| The great house: a long-neck's bones in a hall two floors high | A pair feeds under the bones. Galleries round it, an upper room, a ledge over the hall, a bridge to the deck | The park's museum |
| The viewing deck out over pen 18 | Over: its rail is broken above the pen. Under: the keeper's gate its animals bent | A viewing deck on a pen |
| The gift shop, the keepers' shed, the staff's yard | The way to the town's gate | A shop square; a keeper's yard; a service yard |
| The zone's wall, 3.8 m | Closes the ground off from the rest of the park | Nothing: it comes with the zone's control room |

**Ways into the keeper area**, four that differ: through pen 2 by the keepers' corridor (unseen, slow, and the exit is far from
the gate); into pen 18 under the deck by the bent gate (short, across the dilophosaurs' round); into pen 18 over the deck's broken
rail (seen from far off while you are up there, heard when you land); through the shed into pen 6 past its own pair (nearest the
town's gate).

**Who walks it**, all of the park's own pairs: raptors through the river house and the walk (91 s a lap), raptors of the court over
the terrace and round the carousel (131 s), the dilophosaurs of the open pen round the great house (138 s), a pair feeding under the
bones, and pen 6's holders. Raptors go in at doors and up the guests' stairs. The dilophosaurs are too big for either: they look in
at the windows, and over a low wall when they are near it.

## The smallest honest form of height

- **Every built thing is a solid with an underside and a top** (`Collider.band`), and what can be stood on is a list of surfaces,
  flat or a stair. That is all. Your feet have a height (`PlayerState.feet`, `Actor.feet`); you stand on the highest surface a step
  (0.45 m) over them or lower, stop at what stands between your step and your head, and fall off an edge.
- **Sight, light and shots are lines between two heights** (`clearSight`, `lineReach` in `src/level/built.ts`). From that one rule: a
  counter hides you crouched and not standing; a floor hides what is on it from what is under it; a window is looked through; you
  shoot over a parapet.
- **One table is the house** (`src/core/data/levels/plans.ts`): walls with openings, floors, stairs, blocks, props. The rules make solids of
  it and the look draws it, so nothing drawn is walked through and nothing stops you unseen.
- **The animals walk a grid with a node for every floor**, one for what fits a door and one for what does not.
- Eyes go down when you crouch (0.95 m), and up again only where there is room to stand.
- Every wall, counter and parapet has its band at the same height, 1.1 m: what a crouching person fits behind is told by it.

A round is a function of the clock: a pair kept from it takes it up again at the nearest place. On its round it sees 75 degrees
either side of its nose, knows you within 3 m, and hears you walking upright within 6 m. The rest is the hunters' own rules.

## What was measured

`node tools/night-cover.ts --world none|levels` (the measures of home/world-enclosure's tool, asked on every floor): from every
standing place 3 m apart, a hunter 30 m off in 16 directions.

NUMBERS

## What it would take for every zone of every park

COST

Status: being played; the numbers below are filled in from the last run of the tools.

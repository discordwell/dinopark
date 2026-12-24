# One set of rules for a night you sneak through

> Since 2026-12-22 (R267) `&night=one` is this and its face together: [`one-night.md`](one-night.md).

Round thirteen, `home/night-rules` (2026-12-22), rulings R260 to R262; it carries out R255 and R256. The owner: "you're going to
be doing a lot of sneaking around, avoiding being spotted by prowling dinosaurs, until you can find a pen that will let you get
into the keeper area (to open the town gate you need to manually make all them signal all-clear)"; of the ground he had, "the
world feels flat".

**Play it:** `/?park=compact&attack=door&way=map&night=one` (or `sprawling`, `exposed`, or an island at its cut:
`?islandcut=thin|rich|fenced&attack=door&way=map&night=one`). Without `&night=one`, or without `&way=map`, nothing of it is there.

`&night=one` lays, in this order (`src/core/breach/oneNight.ts`): the map's night with its keeper rooms; the houses of a
ready-built heart (compact only); the bodies of what the night draws; the land of `home/land-by-rule` round all that; a height for
everything solid; the hunters' rounds.

## What was solved twice, and which was kept

| What | Kept | Deleted, and why |
| --- | --- | --- |
| Height of the ground | The land's one-metre grid (`src/core/land/ground.ts`) and the houses' floors and stairs (`src/level/built.ts`), asked through `src/core/ground/world.ts` | The levels' own floors over a flat ground, the land's own walk: a house could not stand on a hill's edge, nor a hill meet a stair |
| How high a solid stands | `Collider.band {from, to}`, world metres | The prowl's `tall`, the land's `top`: neither could say an underside, so nothing could be crept under |
| What sees what | `src/core/ground/sight.ts`: a line from one height to another, for hunters, light, shots, the big animal, hiding and you | `hiding.ts`, `land/sight.ts`, `land/shot.ts`, the levels' sight. Leaves that hide only from farther off (`Collider.soft`) came from the land |
| Your crouch | Eye 0.8 m, top 0.86 (the prowl's), a tap of C keeps you down | The levels' and the land's own eyes |
| Your walk and climb | One: a step of 0.45 m, edges dropped off and not climbed, a culvert crept through (the land's), stairs (the levels') | The land's feet on the player's state (`LandFooting`), the levels' walker |
| How animals find a way | `src/core/ground/ways.ts`: one net of half-metre cells in as many layers as there are floors, by the size of the body | The land's own animal walk; the levels' way through doors. The flat nav grid stays for the big animal and the plant-eaters |
| The hunters' mind | The prowl's (R231, R232) | The land's rounds, cone and search; the levels' rounds and cone |
| Rounds | The prowl's ring of places, laid over the net from `HousesLevel.rounds` (by hand, in the houses) and `LandLevel.stops` (by rule, on the land) | `land/rounds.ts`, `breach/rounds.ts` |
| The keeper rooms | `home/rooms`: every zone's | The prototype's one room (`&room=1`), its lever and its lid |
| A pen's own pair | The same mind, its ring inside its fence | The clock-driven walk in `holders.ts` (large animals keep it) |
| One falls to your gun (2026-12-24) | `animals/gunshy.ts`: who saw or heard it goes out of that gun's sight and round it. Two whole ones come at once, from two sides none fell on; one alone, or with no way to you, or with two dead there already, lies where you have to leave and looks round its corner. It comes when it sees you look well past it: its bark and its growl first. Else the long call, and home by a way you do not see. One that lies there without a sound is no company: what is sent by you in a quiet stretch still comes. Nearer than its spring it comes on | Each of the rest walking after the last into the same sight |
| How a pair leaves off that has lost you (2026-12-24) | `animals/ends.ts`: six ways, never the same twice running of those you could hear or see. It goes wide round and stands where you would come out; calls, walks off, stops, and is back from another side; calls the other to it; lies down where it is; noses along the way you went (soft ground keeps it, water and paving do not); or goes. The place says which it can, the night's own chance which it does | A snort or the long call, and home, every time |
| A tool that measures cover | `tools/night-cover.ts`, one, over this net and this sight (`home/land-by-rule` keeps it) | The two that went by their own walks |
| Switches | `&night=one` | `&prowl=1`, `&rooms=1`, `&room=1`, `&world=levels`, `&world=land` |

What a world needed that the prowl had not became data or a rule of the one ground: a round through a house, over a bridge or down
a ramp (`GivenRound`, `stops`); an animal that does not follow into a culvert (it does not fit, `HEIGHTS.fits`); one that holds
off at a doorway (`PROWLERS.curious.holdsMetres.houses`); one that goes about in a sunk yard (the net's lower layer).

## The interface with the land

`landOf(level, park)`, `landColliders(level, land)`, `flatKept(level, land, collider)`, `depthOf(land, pen)`
(`src/core/land/lay.ts`), called by `oneNight.ts` after the zones and the houses are laid. The land reads `level.rooms`,
`level.way` and `level.houses` (the ground the heart takes, `area`, and the doors in its wall, `doors`), and leaves the heart's
ground level. It gives back `pits`, `ways`, `crossings`, `ramps`, `stands`, `lamps` and `stops`. The rules read those and nothing
of how they were laid.

**The heart by hand.** Compact's zone 0 (pens 2, 4, 6 and 18, the western side) is the houses of `home/world-levels`, moved to where an
area's ready-built heart will stand: a mall one goes through, five doors out to the land (`src/core/data/houses/compact.ts`).
Its pens' gates open from inside the houses; pen 18's hangs bent. Another heart is a table like that one, and `heartOf`
(`src/core/breach/houses.ts`) says which park has it.

## The rooms under this ground

The hatches lie in the sunk pens, 2 to 3 m down, their gates at the foot of the pen's wall in a keepers' yard or a court with its
own steps or ramp. The room lies as much deeper as its deepest pen, so a tunnel never comes up through the ground. The ways in
stay different in kind (R234 to R236): a bent gate or a fallen fence to walk through; a shut gate by E, past sleepers or eaters or a
pair on its round; and, new with the land, a drain or a feed chute one creeps through that no hunter follows into.

## Whether it hurts (R256)

Scripted players that read the whole state (`node tools/play/one-night.ts`): the three test parks at five seeds each, seven parks of
scripted builders, the three islands at their cut at two seeds each. The means of a night; meetings are with a pair of hunters within 28 m.

| Who, where | Nights ended | Minutes | Hurts | Men lost | Nights lost | Meetings | Unnoticed | Looked | Lost it | Fought | Hurt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sneaks, compact | 5 of 5 | 20.4 | 2.2 | 0.4 | 0 | 14.0 | 40% | 6% | 17% | 23% | 14% |
| Sneaks, sprawling | 5 of 5 | 22.8 | 4.6 | 1.0 | 0 | 12.2 | 30% | 7% | 18% | 16% | 30% |
| Sneaks, exposed | 5 of 5 | 28.1 | 2.4 | 0 | 0 | 11.6 | 59% | 10% | 3% | 16% | 12% |
| Sneaks, built parks | 7 of 7 | 24.2 | 4.0 | 0.6 | 0 | 14.7 | 48% | 11% | 11% | 13% | 18% |
| Sneaks, islands | 6 of 6 | 17.0 | 2.0 | 0.5 | 0 | 6.0 | 47% | 0% | 3% | 25% | 25% |
| First-timer, compact | 5 of 5 | 13.0 | 6.0 | 1.4 | 0 | 10.6 | 15% | 6% | 6% | 21% | 53% |
| First-timer, sprawling | 5 of 5 | 17.4 | 5.8 | 1.4 | 0 | 9.2 | 20% | 9% | 11% | 13% | 48% |
| First-timer, exposed | 5 of 5 | 22.2 | 3.6 | 0.6 | 0 | 10.4 | 29% | 12% | 8% | 17% | 35% |
| First-timer, built parks | 7 of 7 | 19.5 | 8.1 | 1.4 | 0.3 | 15.1 | 17% | 16% | 7% | 16% | 44% |
| First-timer, islands | 6 of 6 | 14.5 | 2.8 | 0.3 | 0 | 5.2 | 19% | 13% | 3% | 16% | 48% |
| Runs, the three parks | 15 of 15 | 13.9 | 4.8 | 0.9 | 0 | 11.5 | 6% | 6% | 32% | 20% | 36% |

Every night was ended, 71 of 71. No blow came without a voice or a growl of its pair in the twelve seconds before, and from a bark to the
blow it announced went five to seven seconds. The one who sneaks spends eight to ten minutes of a night within 28 m of a pair, four fifths of that
crouched. A first-timer in a park a builder has filled is hurt eight times, which may be too much for a first night:
`PROWLERS.eyes.standMetres` (21 m) is the number to turn.

A look at the night, not a gate. What these players cannot say is what a person finds hard; a fresh player will be worse than the
sneaking one at being quiet and better at leaving.

What hurts them: being heard or seen crossing open ground between two things to hide behind; the pair that casts about when one
place is kept too long (`PROWLERS.linger`: 9 m, 75 s); the pair that stands at the hatch one came by.

## What playing it found, and what was mended

Whole sneaking nights were photographed from what the player had before it (`tools/look/night-places.ts --played sneak --every
20`), and two were played to the ending card by the page's own keys (`tools/rooms/hand.ts` beside `tools/proof/hand.ts --step`: it
steers by the page's record, goes bent double near a hunter and never shoots): sprawling in 15.5 minutes, hurt twice; compact in 19.6,
with two men dead, four of those minutes stood at a fence by the steering tool's own mistake.

- **Four hunters stood half an hour at a bridge's rail** over a yard they meant to leap into: the way knew the rail on the planks and not
  where it runs on over the bank. Rails now stop whoever is at their height; a bound goes over no rail and through no planks; a leap keeps
  its heading till it lands (`ground.test.ts`).
- **A lip beside a ramp's head held you where the way went over it.** You step up from the foot in front of you, and an edge holds
  while a foot is on it.
- **A shut pen's pair walked out under its own fence,** which stood on the wall over them (`rooms.test.ts`).
- **Crouched by a tap of C, you could not leave a keepers' room:** E took you up to the lid and the same C took you down again. Under a lid C
  counts only when it is pressed afresh.
- **A pen's pair stood a minute at its own hatch,** which lies on the line between two corners of its round. The round goes round it now.
- **One who ran was hurt no more than one who sneaked** (3.4 times a night to 2.7). A pair that hunts you now hears you run as far off as any
  pair does (`PROWLERS.hunt.runHeardMetres`, 12 to 24): the runner is hurt 4.2 times, the sneaker as before.
- **From a room the feet overhead were heard twice,** once as if in the room. Now through the roof alone, and voices muffled.
- **The big animal stood in the walled post's yard** at the start. It begins beyond the wall and does not come into a heart.

## What it costs

- **The rules:** 1.2 ms a tick in the mean, 0.6 on the flat map's night (a rented machine of 8 cores under load; a laptop takes about a
  third of that). One tick in ten thousand takes some 100 ms there: a pair finding a way across half the park.
- **Laying the night:** 8 to 12 s there, 4.5 s for the flat night: about 4 s and 1.5 s on an idle laptop. A third is the land, a third the rounds
  and the net, the rest what the flat night does too. It is done once, when the night is cut, so it wants a moment that hides it or a worker
  before the break (the day's land is laid in one: `src/game/builder/dayGround.ts`).
- **A frame:** 1.45 times the flat night's, 1.31 times its triangles (31,000 to 24,000), over 24 places on three parks, drawn without a GPU
  (the joined night's: [`one-night.md`](one-night.md)).
- **A saved night** would be 3.2 MB as JSON, and a browser keeps about 5: before this night is played outside the test door, a save should keep
  the flat night it was laid from and lay it again.

To give it to every zone of every park: nothing by hand for the land and the rooms, which are laid by rule for any park, the areas of the
island too (`cutArea`, then `withOneNight`: 8 of 8 tried were laid, 7 played to their end by the scripted first-timer; in the eighth a pen's
court has no steps down). A ready-built heart is one table of houses, rounds and doors; compact's, four pens' ground, was most of a day's
work by hand.

## Not done

- No fresh player has played it. Whether it frightens, and whether a person finds the ways in, is not known.
- The scripted players do not use the feed chutes or the drains by choice; they go by gates.
- A heart stands on compact alone; the other parks, and the island's own hearts, are land throughout.
- Nothing is told to a player that was not before: that C crouches and a tap of it stays is still said nowhere in first person.

# The built world: houses, floors and stairs (`&world=levels`)

**Joined, 2026-12-22 (`home/night-rules`, R260 to R262).** The houses stand now as a ready-built heart, compact's western zone on `&way=map&night=one`, among the land;
`&world=levels` is gone, with its own walk, sight and rounds: [`../round-13/night-rules.md`](../round-13/night-rules.md). What follows is
what the houses are and how they were made.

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
the terrace and round the carousel (131 s), the dilophosaurs of the open pen round the great house and under the deck (121 s), a
pair from the shop past the washrooms to the town's gate (104 s), and a pair feeding under the bones. Raptors go in at doors and up the guests' stairs. The dilophosaurs are too big for either: they look in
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

| | Today's zone | The built world |
|---|---|---|
| Hunter 30 m off hidden in half the directions or more, on your feet | 1% of places | 85% on the ground, 91% on decks and upper floors |
| The same, crouched | 1% | 92% and 96% |
| Longest stretch with no cover within 3 m, straight on to pen 18 | 272 m | 11 m (the post's own yard, before the first door) |
| ... by the staff's side to pen 2 | | 11 m (the same) |
| ... over, by the terrace and the overwalk | | 19 m (the bridge to the deck, a floor up) |
| ... from the lever to the town's gate | 89 m | 7 m |

10 section 6 asks four places of five and 12 m. The open pen itself (72 m of paddock) is left out of the first two rows: 1% in
both, as it is a paddock; its hatch stands 9 m inside the fence, in the dark under the deck.

`node tools/built-walk.ts` walks it in the rules alone, begun at eight moments ten seconds apart, and never fires. `straight`
walks on whatever is near. `watcher` crouches out of a near hunter's sight, off its way, and goes on when it has turned; it is a
poor watcher (it never looks at where the pair will turn next) and no person.

| Way | Who | Post to the town's gate | Pairs that noticed it | Hurts | Out |
|---|---|---|---|---|---|
| By the street | straight | 4.4 min | 2.3 | 0.8 | 8 of 8 |
| By the street | watcher | 5.5 min | 2.0 | 0.6 | 8 of 8 |
| Over the top | straight | 5.4 min | 2.4 | 0.8 | 8 of 8 |
| Over the top | watcher | 7.2 min | 4.9 | 1.1 | 8 of 8 |
| By the staff's side | straight | 4.8 min | 1.3 | 0.4 | 8 of 8 |
| By the staff's side | watcher | 5.6 min | 1.5 | 0.9 | 8 of 8 |
| Through the shed into pen 6 | straight | 4.5 min | 3.1 | 0.6 | 8 of 8 |
| Through the shed into pen 6 | watcher | 5.9 min | 5.6 | 0.6 | 8 of 8 |

What the walkers say:

- The ways differ: the staff's side is noticed about half as often as the street.
- **Ducking where you stand does not pay.** The watcher does no better than walking on: hidden from where the pair is now, it is seen as
  the pair comes round. In all 24 notices looked at, an animal's eyes met the walker's; out of its sight nobody was found. What
  pays is knowing the round: the sneaking run below did, and was never noticed. A fresh player may well play like the watcher at
  first, so this is the thing to ask playtesters about.

## Played on the real screen

Two walks from the guard's post to the ending's card, played a step at a time on the real page, their steps kept.

- **Sneaking**: 8.7 minutes of night, no shot, never noticed, no hurt. Watched the raptors cross the
  river house from behind a case, went when they had turned; under the feeding walk past the court; waited behind a hoarding for the
  dilophosaurs to leave the back lane; under the deck by the bent gate; down, the wheel, up; through the great house past the pair that
  feeds; waited out the pair at the shop; the town's gate.
- **Straight on, stopping for nothing**: 4.4 minutes. Warned at in the river house, hurt on the river's walk; met by the dilophosaurs in
  the back lane, where a man pulled you out and did not get up; hurt again outside the shop; out.

The sneaking walk was worked out against the rounds in the rules before it was played, by somebody who built the place. It proves
the zone can be crossed unseen, not that a newcomer will do it.

What playing it changed: a warned pair crowded you in a doorway, a metre off (it holds 6.5 m off now, with a test); crates shut the
river's walk; posts beside a planter caught you; 'a lit station mends you' was said where no station stands; the houses were brown
on the paper map; the staff's sign could not be read from the lane; the way out of the post's yard had no lamp over its door.

## What it would take for every zone of every park

1. **The day's pieces.** The builder has walks, pens, decks, keeper lanes, stations and kiosks. It would gain the houses above
   (glasshouse, food court, carousel, museum, shop, washrooms, raised walks): `built.house` already draws each by day and by
   night from the one plan, so a card and a rule for where it may stand is what is missing.
2. **A placer.** From what the player placed to houses on the ground, by rule: a deck becomes the viewing deck over its pen's
   fence; a keeper lane the corridor along it; a bridge the river house; a walk square kiosks and beds; the building where a zone's
   pens meet the great house; a long walk beside a pen the feeding walk. The four street plans here (`riverWalk`, `courtYard`,
   `backLane`, `heart`) are placed by hand for compact and are what the placer must learn: they would be cut into one-cell pieces
   (24 m, straight, corner, crossing, dead end), each checked by the tool to break sight every 10 to 15 m.
3. **Rounds by rule.** `walked` (src/core/breach/levels.ts) already joins any stops by the way an animal walks. The stops would come
   from the zone: a water's edge, a pen's front, a stair's head, a door. The laps here are 91 to 131 s; whether a newcomer learns
   one in a single watch is a question for playtesters.
4. **A check that nothing is shut off**, run when a night is laid: from the zone's way in to each pen's gate, to the way out, on the
   person's grid. It is the test here (`levels.test.ts`), asked of a level.
5. **The zone's wall and its two gates** with every zone's control room.

### What it costs to run

| | Today's zone | The built world |
|---|---|---|
| Triangles in a frame, mean and most, 21 views of the zone | 24k, 32k | 82k, 110k |
| Draw calls in a frame, mean and most | 57, 110 | 46, 89 |
| Milliseconds a frame, drawn by a processor and not a graphics card, median of 11 views, read twice | 20 and 15 | 16 and 23 |
| The rules, a tick of the night (33 ms long), standing still | 0.08 ms | 0.08 ms |
| Laying the night | 1.50 s | 1.58 s |

The frame times were read in turn (built, today's, today's, built) on a shared machine that draws in software. The two readings of
one world differ as much as the two worlds do, so no cost can be told, and none is ruled out below about 8 ms there. On a graphics card it
is not measured; there the 3.4 times as many triangles are what to watch.

The kept sneaking walk plays through the rules at 0.07 ms a tick, and its worst step at 1.9; the straight one's worst step, with a pair
after you, at 6.1. The twenty plans are 203k triangles, some 210k as the 26 houses placed, one mesh a house; a park of six
such zones would hold about 1.3 million, those out of view not drawn. The walking grid takes 50 to 75 ms a size of animal to lay, a zone.

## What is not done

- One zone, one park. No zone has its state (lamps out, pens emptied) change while you are below.
- What saw you go down does not wait at that hatch. A pair that lost you walks back to its round without searching the houses
  (home/prowl's work).
- The keeper's gates, hatches, tunnel and room are the prototype's grey stand-ins (home/room-art's work), and now stand inside houses.
- Rain is not drawn under a roof, but is heard the same there. Walls do not muffle what is behind them.
- A lamp's light goes through a wall in the picture (the look's lamps cast no shadow); in the rules it does not.
- The big animal never comes into the zone.
- A man who steps in for you is drawn on your floor; his scene was not staged for a stair.

## Where it meets the other branches

- `src/core/breach/animals/step.ts` (home/prowl): sight in `sightClocks` and `sees`, the round in `onItsRound`, the walk in `walkTo`, a leap
  in `leapTo` and `openTo`. Each is one call behind `level.levels`. If the prowlers' rounds win, `rounds.ts` keeps only its eyes.
- `src/core/breach/player.ts`, `sight.ts`, `shot.ts`, `src/core/view/firstPersonView.ts`, `src/game/app/testDoor.ts` (home/world-land and
  home/world-enclosure): all three give a person a height or a crouch. `Collider.band` and `clearSight` would carry a hedge or a
  wall as they stand; ground with real height would become more surfaces under `floorUnder`.
- `src/core/breach/room.ts` (home/rooms): `withRoom` takes a function that moves the gates and hatches; they are refused from a deck above.

## Undo

Drop `&world=levels` from `src/game/app/testDoor.ts` and `src/core/breach/levels.ts`; every other change is read only under `BreachLevel.levels`.
